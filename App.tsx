import { useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Pressable, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useFonts, SecularOne_400Regular } from '@expo-google-fonts/secular-one';
import {
  Assistant_400Regular, Assistant_600SemiBold, Assistant_700Bold, Assistant_800ExtraBold,
} from '@expo-google-fonts/assistant';
import { loadStations, refreshMs, source } from './src/data';
import { distanceKm, nearest, Station, StationStatus } from './src/ocpi';
import { mapStyle } from './src/mapStyle';
import {
  Brand, Chip, Count, hhmm, Icon, LoadingSheet, NearBar, OfflineBanner, Pin, PIN, PIN_ACTIVE, s, SearchPanel, STATUS,
  StationList, StationSheet, T, Tabs,
} from './src/ui';

const SOURCE_LABEL = { live: 'מאגר העמדות הלאומי', mock: 'נתוני דמו', bundled: 'data.gov.il' }[source];
type Pos = { lat: number; lng: number };
const RADIUS_KM = 30; // default area around the user / searched place
const FALLBACK_NEAREST = 5; // if nothing is within the radius
type Region = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
const regionAround = (p: Pos): Region => ({
  latitude: p.lat,
  longitude: p.lng,
  latitudeDelta: (2 * RADIUS_KM) / 111,
  longitudeDelta: (2 * RADIUS_KM) / (111 * Math.cos((p.lat * Math.PI) / 180)),
});
const inRegion = (r: Region, x: Pos) =>
  Math.abs(x.lat - r.latitude) <= r.latitudeDelta * 0.6 && Math.abs(x.lng - r.longitude) <= r.longitudeDelta * 0.6;

export default function App() {
  const [fonts] = useFonts({
    SecularOne_400Regular, Assistant_400Regular, Assistant_600SemiBold, Assistant_700Bold, Assistant_800ExtraBold,
  });
  const [stations, setStations] = useState<Station[]>();
  const [error, setError] = useState<string>();
  const [refreshedAt, setRefreshedAt] = useState<Date>();
  const [offlineSince, setOfflineSince] = useState<string>();
  const [tab, setTab] = useState<'map' | 'list'>('map');
  const [selectedId, setSelectedId] = useState<string>();
  const [onlyFree, setOnlyFree] = useState(false);
  const [dcOnly, setDcOnly] = useState(false);
  const [me, setMe] = useState<Pos>();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [place, setPlace] = useState<Pos & { label: string }>(); // searched location; overrides GPS as origin
  const [geoBusy, setGeoBusy] = useState(false);
  const [geoError, setGeoError] = useState<string>();
  const [settled, setSettled] = useState(false); // freeze custom markers after first paint (Android perf)
  const map = useRef<MapView>(null);
  const lastOk = useRef<Date>(undefined);

  const load = () =>
    loadStations().then(
      (data) => {
        lastOk.current = new Date();
        setStations(data);
        setRefreshedAt(lastOk.current);
        setOfflineSince(undefined);
        setError(undefined);
      },
      (e) => {
        // keep showing cached data, marked stale; only error out if we never loaded anything
        if (lastOk.current) setOfflineSince(hhmm(lastOk.current));
        else setError(String(e?.message ?? e));
      },
    );
  useEffect(() => {
    load();
    if (!refreshMs) return;
    const t = setInterval(load, refreshMs); // live: regs require operators to update within 60s
    return () => clearInterval(t);
  }, []);

  // GPS: expo-location only asks permission; the position comes from the map's own location layer
  // (onUserLocationChange). expo-location's position calls trigger Android's Google "Location Accuracy"
  // prompt and fail if the user declines it; the map layer doesn't.
  const [locOk, setLocOk] = useState(false); // enable the map's location layer only after permission (Android)
  const askLocation = () =>
    Location.requestForegroundPermissionsAsync()
      .then((r) => {
        setLocOk(r.status === 'granted');
        return r;
      })
      .catch(() => null);
  useEffect(() => {
    askLocation();
  }, []);
  const onUserLocation = (c?: { latitude: number; longitude: number }) => {
    if (!c) return;
    const pos = { lat: c.latitude, lng: c.longitude };
    setMe((prev) => (prev && distanceKm(prev, pos) < 0.2 ? prev : pos)); // ignore jitter under 200 m
  };

  const visible = useMemo(
    () => (stations ?? []).filter((x) => (!onlyFree || x.status === 'available') && (!dcOnly || x.hasDc)),
    [stations, onlyFree, dcOnly],
  );
  const origin = place ?? me;
  // List + header count: stations within RADIUS_KM of the origin (GPS or searched place), nearest first.
  const sorted = useMemo(() => {
    const all = visible
      .map((x) => ({ ...x, dist: origin ? distanceKm(origin, x) : undefined }))
      .sort((a, b) => (a.dist ?? 0) - (b.dist ?? 0));
    if (!origin) return all;
    const near = all.filter((x) => x.dist! <= RADIUS_KM);
    return near.length ? near : all.slice(0, FALLBACK_NEAREST);
  }, [visible, origin]);
  // Map: only render pins inside the current viewport (keeps 2,000+ real stations fast).
  const [region, setRegion] = useState<Region>();
  const onMap = useMemo(
    () => (region ? visible.filter((x) => inRegion(region, x) || x.id === selectedId) : visible),
    [visible, region, selectedId],
  );
  const onMapKey = onMap.map((x) => x.id).join();
  const stale = !!offlineSince;
  const freeCount = stale ? 0 : sorted.filter((x) => x.status === 'available').length;
  const selected = stations?.find((x) => x.id === selectedId);

  useEffect(() => {
    setSettled(false);
    const t = setTimeout(() => setSettled(true), 2000); // Android snapshots markers; too early = blank text
    return () => clearTimeout(t);
  }, [stations, onlyFree, dcOnly, selectedId, stale, fonts, onMapKey]); // newly mounted pins need a fresh snapshot

  // Frame once: a RADIUS_KM area around the user if we have a GPS fix near any station, else all of Israel.
  // If the fix arrives after the country view, re-frame around the user once.
  const framed = useRef<'none' | 'country' | 'me'>('none');
  const frameAround = (pos: Pos, animated: boolean) => {
    const near = nearest(stations ?? [], pos, 1);
    if (!near.length || near[0].dist > 150) return false; // outside Israel: user frame makes no sense
    map.current?.animateToRegion(regionAround(pos), animated ? 500 : 0);
    return true;
  };
  const frame = () => {
    if (!stations?.length || !map.current || framed.current === 'me' || place) return;
    if (me && frameAround(me, framed.current === 'country')) framed.current = 'me';
    else if (framed.current === 'none') {
      framed.current = 'country';
      map.current.fitToCoordinates(
        stations.map((x) => ({ latitude: x.lat, longitude: x.lng })),
        { edgePadding: { top: 260, right: 60, bottom: 260, left: 60 }, animated: false },
      );
    }
  };
  useEffect(frame, [stations, me]);

  // Search: stations matching the text locally, or geocode the text as a place (device geocoder, no API key).
  const q = query.trim();
  const matches = useMemo(() => {
    if (q.length < 2) return [];
    return (stations ?? [])
      .filter((x) => [x.name, x.address, x.operator].some((f) => f.includes(q)))
      .slice(0, 5);
  }, [stations, q]);
  const searchPlace = async () => {
    if (!q || geoBusy) return;
    setGeoBusy(true);
    setGeoError(undefined);
    try {
      await askLocation(); // Android requires location permission before geocoding
      const hits = await Location.geocodeAsync(q.includes('ישראל') ? q : `${q}, ישראל`).catch(() => []);
      const hit = hits[0] ?? (await Location.geocodeAsync(q).catch(() => []))[0];
      if (!hit) return setGeoError('לא מצאנו את המקום. נסו שם עיר או כתובת מלאה.');
      const p = { lat: hit.latitude, lng: hit.longitude, label: q };
      if (!frameAround(p, true)) return setGeoError(`אין עמדות טעינה ליד „${q}”.`);
      setPlace(p);
      setSelectedId(undefined);
      setSearchOpen(false);
      setTab('map');
    } finally {
      setGeoBusy(false);
    }
  };
  const closeSearch = () => {
    setSearchOpen(false);
    setGeoError(undefined);
  };
  const clearPlace = () => {
    setPlace(undefined);
    setQuery('');
    if (me) frameAround(me, true);
  };

  const pick = (st: Station) => {
    setSearchOpen(false);
    setTab('map');
    setSelectedId(st.id);
    // place the pin ~20% from the top so the sheet doesn't cover it
    const { width, height } = Dimensions.get('window');
    const d = 0.03;
    const latSpan = (d * height) / width;
    map.current?.animateToRegion({ latitude: st.lat - latSpan * 0.3, longitude: st.lng, latitudeDelta: latSpan, longitudeDelta: d });
  };

  if (!fonts) return <View style={{ flex: 1, backgroundColor: T.bg }} />;

  const filters = (
    <View style={s.chips}>
      <Chip on={onlyFree} icon="check" label="פנוי עכשיו" onPress={() => setOnlyFree(!onlyFree)} />
      <Chip on={dcOnly} icon="bolt" label="טעינה מהירה DC" onPress={() => setDcOnly(!dcOnly)} />
    </View>
  );

  const searchButton = (
    <Pressable
      style={[s.backBtn, { backgroundColor: T.surface2, borderWidth: 0 }]}
      onPress={() => {
        setTab('map');
        setSearchOpen(true);
      }}
      accessibilityLabel="חיפוש כתובת"
      accessibilityRole="button"
    >
      {Icon.search}
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: T.bg }}>
      <MapView
        ref={map}
        style={{ flex: 1 }}
        initialRegion={{ latitude: 31.4, longitude: 34.9, latitudeDelta: 3.9, longitudeDelta: 1.8 }}
        customMapStyle={mapStyle}
        showsUserLocation={locOk}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        onMapReady={frame}
        onRegionChangeComplete={(r) => setRegion(r)}
        onUserLocationChange={(e) => onUserLocation(e.nativeEvent.coordinate)}
        onPress={() => setSelectedId(undefined)}
      >
        {onMap.map((x) => {
          const active = x.id === selectedId;
          const h = active && x.pricePerKwh !== undefined ? PIN_ACTIVE + 12 + 6 + 26 : active ? PIN_ACTIVE + 12 : PIN;
          const center = active ? (PIN_ACTIVE + 12) / 2 : PIN / 2;
          return (
            <Marker
              key={x.id}
              coordinate={{ latitude: x.lat, longitude: x.lng }}
              anchor={{ x: 0.5, y: center / h }}
              zIndex={active ? 10 : 1}
              tracksViewChanges={!settled}
              onPress={(e) => {
                e.stopPropagation();
                pick(x);
              }}
              accessibilityLabel={`${x.name}: ${x.free} פנויות`}
            >
              <Pin st={x} active={active} stale={stale} />
            </Marker>
          );
        })}
        {place && (
          <Marker coordinate={{ latitude: place.lat, longitude: place.lng }} anchor={{ x: 0.5, y: 0.5 }} zIndex={5} tracksViewChanges={!settled}>
            <View style={s.placePin} />
          </Marker>
        )}
      </MapView>

      {tab === 'map' && !selected && (
        <>
          <View style={{ position: 'absolute', top: 48, left: 16, right: 16, gap: 12 }}>
            {searchOpen ? (
              <SearchPanel
                query={query}
                setQuery={(t) => {
                  setQuery(t);
                  setGeoError(undefined);
                }}
                matches={matches}
                busy={geoBusy}
                error={geoError}
                onPlace={searchPlace}
                onStation={pick}
                onClose={closeSearch}
              />
            ) : (
              <>
                <View style={s.card}>
                  <View style={{ gap: 2 }}>
                    <Brand demo={source === 'mock'} />
                    <Count total={sorted.length} free={freeCount} />
                  </View>
                  {searchButton}
                </View>
                {filters}
                {place && <NearBar label={place.label} onClear={clearPlace} />}
                {offlineSince && <OfflineBanner since={offlineSince} />}
              </>
            )}
          </View>

          {!searchOpen && (<>
          <Pressable
            style={[s.iconBtn, { position: 'absolute', left: 16, bottom: 196 }]}
            onPress={() => {
              setPlace(undefined);
              if (me) frameAround(me, true);
              else askLocation();
            }}
            accessibilityLabel="מרכזו את המפה במיקום שלי"
            accessibilityRole="button"
          >
            {Icon.locate}
          </Pressable>

          <View style={{ position: 'absolute', left: 16, right: 16, bottom: 20, gap: 12 }}>
            <View style={s.legend}>
              {(Object.keys(STATUS) as StationStatus[]).map((k) => (
                <View key={k} style={s.legendItem}>
                  <View style={[s.legendDot, { backgroundColor: STATUS[k].color }]} />
                  <Text style={s.legendText}>{STATUS[k].label}</Text>
                </View>
              ))}
            </View>
            <Tabs tab={tab} onChange={setTab} />
          </View>
          </>)}

          {!stations && !error && <LoadingSheet />}
          {error && (
            <Pressable style={[s.sheet, { paddingVertical: 28 }]} onPress={load}>
              <Text style={s.noteBody}>לא הצלחנו להתחבר למאגר ({error}). הקישו לנסות שוב.</Text>
            </Pressable>
          )}
        </>
      )}

      {tab === 'map' && selected && (
        <>
          <Pressable
            style={[s.backBtn, { position: 'absolute', top: 48, right: 16 }]}
            onPress={() => setSelectedId(undefined)}
            accessibilityLabel="חזרה למפה"
            accessibilityRole="button"
          >
            {Icon.back}
          </Pressable>
          <StationSheet
            st={selected}
            stale={stale}
            offlineSince={offlineSince}
            updated={hhmm(refreshedAt)}
            sourceLabel={SOURCE_LABEL}
          />
        </>
      )}

      {tab === 'list' && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: T.bg }}>
          <StationList
            data={sorted}
            stale={stale}
            onPick={pick}
            header={
              <View style={{ paddingTop: 48, paddingBottom: 14, paddingHorizontal: 4, gap: 14 }}>
                <View style={{ flexDirection: 'row-reverse', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                  <View style={{ gap: 2 }}>
                    <Brand demo={source === 'mock'} />
                    <Count total={sorted.length} free={freeCount} />
                    {origin && (
                      <Text style={[s.legendText, { color: T.muted, textAlign: 'right' }]}>
                        {place ? `ממוין לפי מרחק מ־${place.label}` : 'ממוין לפי מרחק'}
                      </Text>
                    )}
                  </View>
                  {searchButton}
                </View>
                {filters}
                {place && <NearBar label={place.label} onClear={clearPlace} />}
                {offlineSince && <OfflineBanner since={offlineSince} />}
              </View>
            }
          />
          <View style={{ position: 'absolute', left: 16, right: 16, bottom: 20 }}>
            <Tabs tab={tab} onChange={setTab} />
          </View>
        </View>
      )}
      <StatusBar style="light" />
    </View>
  );
}
