// Design tokens + components from the טוען design handoff (Downloads/toen-design).
import { ActivityIndicator, FlatList, Linking, Pressable, StyleSheet, Text, TextInput, TextStyle, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { EvseStatus, Station, StationStatus } from './ocpi';

export const T = {
  bg: '#0B1220',
  surface: '#131C30',
  surface2: '#1B2640',
  border: '#26324D',
  borderStrong: '#33405E',
  text: '#F3F6FB',
  muted: '#A3AFC4',
  lime: '#C6F432',
};
export const STATUS: Record<StationStatus, { color: string; tint: string; label: string }> = {
  available: { color: '#3FD98A', tint: 'rgba(63,217,138,0.16)', label: 'פנוי' },
  busy: { color: '#F5B53D', tint: 'rgba(245,181,61,0.16)', label: 'בשימוש' },
  down: { color: '#FF6B6B', tint: 'rgba(255,107,107,0.16)', label: 'תקול' },
  unknown: { color: '#8792A6', tint: 'rgba(135,146,166,0.18)', label: 'אין נתון' },
};
const CHARGER: Record<EvseStatus, StationStatus> = {
  AVAILABLE: 'available', CHARGING: 'busy', BLOCKED: 'busy', RESERVED: 'busy',
  OUTOFORDER: 'down', INOPERATIVE: 'down', PLANNED: 'unknown', REMOVED: 'unknown', UNKNOWN: 'unknown',
};
export const F = {
  display: 'SecularOne_400Regular',
  body: 'Assistant_400Regular',
  semi: 'Assistant_600SemiBold',
  bold: 'Assistant_700Bold',
  heavy: 'Assistant_800ExtraBold',
};
const rtl: TextStyle = { textAlign: 'right', writingDirection: 'rtl' };
export const hhmm = (d?: Date) => (d ? d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', hour12: false }) : '');

// ---------- icons (paths from the design) ----------
export const Icon = {
  check: (c: string) => (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M5 12l5 5 9-10" />
    </Svg>
  ),
  bolt: (c: string, s = 18) => (
    <Svg width={s} height={s} viewBox="0 0 24 24" fill={c}>
      <Path d="M13 2L4 14h7l-1 8 9-12h-7z" />
    </Svg>
  ),
  locate: (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={T.lime} strokeWidth={2.2} strokeLinecap="round">
      <Circle cx={12} cy={12} r={4} />
      <Path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </Svg>
  ),
  back: (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={T.text} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M9 5l7 7-7 7" />
    </Svg>
  ),
  navigate: (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill={T.bg}>
      <Path d="M3 11l18-8-8 18-2-8z" />
    </Svg>
  ),
  clock: (
    <Svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke={T.lime} strokeWidth={2} strokeLinecap="round">
      <Circle cx={12} cy={12} r={9} />
      <Path d="M12 7v5l3 2" />
    </Svg>
  ),
  search: (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={T.text} strokeWidth={2.2} strokeLinecap="round">
      <Circle cx={11} cy={11} r={7} />
      <Path d="M20 20l-4-4" />
    </Svg>
  ),
  close: (c: string = T.text, sz = 22) => (
    <Svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2.4} strokeLinecap="round">
      <Path d="M6 6l12 12M18 6L6 18" />
    </Svg>
  ),
  pin: (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill={T.lime}>
      <Path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
    </Svg>
  ),
  offline: (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#F5B53D" strokeWidth={2.2} strokeLinecap="round">
      <Path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0" />
      <Path d="M3 3l18 18" />
      <Circle cx={12} cy={19} r={1} fill="#F5B53D" />
    </Svg>
  ),
};

// ---------- small pieces ----------
export function Chip({ on, label, icon, onPress }: { on: boolean; label: string; icon: 'check' | 'bolt'; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[s.chip, on && s.chipOn]}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
    >
      {icon === 'check' ? Icon.check(on ? T.bg : T.text) : Icon.bolt(on ? T.bg : T.lime)}
      <Text style={[s.chipText, on && { color: T.bg, fontFamily: F.heavy }]}>{label}</Text>
    </Pressable>
  );
}

export function Tabs({ tab, onChange }: { tab: 'map' | 'list'; onChange: (t: 'map' | 'list') => void }) {
  return (
    <View style={s.tabs} accessibilityRole="tablist">
      {(['map', 'list'] as const).map((t) => (
        <Pressable
          key={t}
          onPress={() => onChange(t)}
          style={[s.tab, tab === t && s.tabOn]}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === t }}
        >
          <Text style={[s.tabText, tab === t && { color: T.bg, fontFamily: F.heavy }]}>{t === 'map' ? 'מפה' : 'רשימה'}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Count({ total, free }: { total: number; free: number }) {
  return (
    <Text style={s.count}>
      {total} עמדות · <Text style={{ color: STATUS.available.color, fontFamily: F.heavy }}>{free} פנויות</Text>
    </Text>
  );
}

export function Brand({ demo }: { demo: boolean }) {
  return (
    <View style={s.brandRow}>
      <Text style={s.brand}>ChargeMe</Text>
      {demo && <Text style={s.demo}>נתוני דמו</Text>}
    </View>
  );
}

export function OfflineBanner({ since }: { since: string }) {
  return (
    <View style={s.offline} accessibilityRole="alert">
      {Icon.offline}
      <Text style={s.offlineText}>אין חיבור · מידע שמור מ־{since}</Text>
    </View>
  );
}

const effective = (st: Station, stale: boolean): StationStatus => (stale ? 'unknown' : st.status);

export function StatusPill({ st, stale, small }: { st: Station; stale: boolean; small?: boolean }) {
  const k = effective(st, stale);
  const label = stale
    ? 'סטטוס לא עדכני'
    : k === 'unknown'
      ? STATUS.unknown.label
      : `${STATUS[k].label} · ${st.free}/${st.total}`;
  return (
    <View style={[s.pill, small && s.pillSmall, { backgroundColor: STATUS[k].tint }]}>
      <View style={[s.pillDot, { backgroundColor: STATUS[k].color }]} />
      <Text style={[s.pillText, small && { fontSize: 15 }, { color: stale ? '#C9D2E3' : STATUS[k].color }]}>{label}</Text>
    </View>
  );
}

function Bars({ st, stale, height, labels }: { st: Station; stale: boolean; height: number; labels?: boolean }) {
  const perRow = Math.min(Math.max(st.chargers.length, 1), labels ? 4 : 8);
  return (
    <View style={s.bars}>
      {st.chargers.map((c, i) => {
        const k = stale ? 'unknown' : CHARGER[c];
        return (
          <View
            key={i}
            style={{ width: `${100 / perRow}%`, paddingHorizontal: 4, gap: 8 }}
            accessible
            accessibilityLabel={`עמדה ${i + 1}: ${STATUS[k].label}`}
          >
            <View style={{ height, borderRadius: height / 2, backgroundColor: STATUS[k].color }} />
            {labels && <Text style={s.barLabel}>{`${i + 1} · ${STATUS[k].label}`}</Text>}
          </View>
        );
      })}
    </View>
  );
}

// ---------- map pin ----------
export const PIN = 48;
export const PIN_ACTIVE = 60;
export function Pin({ st, active, stale }: { st: Station; active: boolean; stale: boolean }) {
  const k = effective(st, stale);
  const n = k === 'unknown' ? '–' : String(st.free);
  if (!active)
    return (
      <View style={[s.pin, { backgroundColor: STATUS[k].color }]}>
        <Text style={s.pinText}>{n}</Text>
      </View>
    );
  return (
    <View style={s.pinActiveWrap}>
      <View style={s.pinHalo}>
        <View style={[s.pinActive, { backgroundColor: STATUS[k].color }]}>
          <Text style={[s.pinText, { fontSize: 26 }]}>{n}</Text>
        </View>
      </View>
      {st.pricePerKwh !== undefined && <Text style={s.pinTag}>₪{st.pricePerKwh.toFixed(2)}</Text>}
    </View>
  );
}

// ---------- station sheet ----------
function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View style={s.stat}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={s.statValue}>
        {value}
        {unit && <Text style={s.statUnit}> {unit}</Text>}
      </Text>
    </View>
  );
}

function Price({ st }: { st: Station }) {
  const big = st.priceVaries ? 64 : 84; // leave room for 'החל מ־'
  if (st.pricePerKwh !== undefined)
    return (
      <View style={s.priceRow}>
        {st.priceVaries && <Text style={s.priceFrom}>החל מ־</Text>}
        <Text style={[s.price, { fontSize: big, lineHeight: big * 1.05 }]}>₪{st.pricePerKwh.toFixed(2)}</Text>
        <Text style={s.priceUnit}>לקוט״ש</Text>
      </View>
    );
  if (st.timeBased)
    return (
      <View style={s.noteBox}>
        {Icon.clock}
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[s.noteTitle, { color: T.lime, fontSize: 28 }]}>תמחור לפי זמן</Text>
          <Text style={s.noteBody}>החיוב לפי משך החיבור ולא לפי קוט״ש. התעריף המלא באפליקציית המפעיל.</Text>
        </View>
      </View>
    );
  return (
    <View style={s.dashedBox}>
      <Text style={s.noteTitle}>המחיר טרם דווח</Text>
      <Text style={s.noteBody}>המפעיל עוד לא פרסם תעריף במאגר הלאומי. המחיר יופיע כאן ברגע שידווח.</Text>
    </View>
  );
}

export function StationSheet({ st, stale, offlineSince, updated, sourceLabel }: {
  st: Station; stale: boolean; offlineSince?: string; updated: string; sourceLabel: string;
}) {
  return (
    <View style={s.sheet}>
      <View style={s.handle} />
      {offlineSince && <OfflineBanner since={offlineSince} />}
      <View style={{ gap: 8 }}>
        <StatusPill st={st} stale={stale} />
        <Text style={[s.title, rtl]} numberOfLines={2}>{st.name}</Text>
        <Text style={[s.meta, rtl]} numberOfLines={1}>{[st.address, st.operator].filter(Boolean).join(' · ')}</Text>
      </View>
      <Price st={st} />
      <View style={s.stats}>
        <Stat label="סוג" value={st.hasDc ? 'DC' : 'AC'} />
        <Stat label="הספק מרבי" value={st.maxKw ? String(st.maxKw) : '—'} unit={st.maxKw ? 'kW' : undefined} />
        <Stat label="עמדות" value={st.total ? String(st.total) : '—'} />
      </View>
      {st.chargers.length > 0 && <Bars st={st} stale={stale} height={12} labels />}
      <View style={{ gap: 10, marginTop: 4 }}>
        <Pressable
          style={({ pressed }) => [s.primary, pressed && { opacity: 0.85 }]}
          onPress={() => Linking.openURL(`https://waze.com/ul?ll=${st.lat},${st.lng}&navigate=yes`)}
          accessibilityRole="link"
        >
          {Icon.navigate}
          <Text style={s.primaryText}>נווטו עם Waze</Text>
        </Pressable>
        <Text style={s.footer}>{[updated && `עודכן ${updated}`, sourceLabel].filter(Boolean).join(' · ')}</Text>
      </View>
    </View>
  );
}

export function LoadingSheet() {
  return (
    <View style={s.sheet} accessibilityState={{ busy: true }}>
      <View style={[s.skel, { width: 120, height: 34, borderRadius: 17 }]} />
      <View style={[s.skel, { width: '70%', height: 30 }]} />
      <View style={[s.skel, { width: '85%', height: 18 }]} />
      <View style={[s.skel, s.loadingBox]}>
        {Icon.bolt(T.lime, 28)}
        <Text style={[s.noteTitle, { color: T.lime, fontSize: 26 }]}>טוען נתונים…</Text>
      </View>
      <View style={s.stats}>
        {[0, 1, 2].map((i) => <View key={i} style={[s.skel, { flex: 1, height: 62, borderRadius: 14 }]} />)}
      </View>
      <View style={[s.skel, { height: 62, borderRadius: 20 }]} />
      <Text style={s.footer}>מתחבר למאגר הלאומי</Text>
    </View>
  );
}

// ---------- search ----------
export function SearchPanel({ query, setQuery, matches, busy, error, onPlace, onStation, onClose }: {
  query: string; setQuery: (q: string) => void; matches: Station[]; busy: boolean; error?: string;
  onPlace: () => void; onStation: (st: Station) => void; onClose: () => void;
}) {
  const q = query.trim();
  return (
    <View style={{ gap: 10 }}>
      <View style={[s.card, { paddingVertical: 8, paddingHorizontal: 8 }]}>
        <TextInput
          style={s.input}
          value={query}
          onChangeText={setQuery}
          placeholder="חיפוש עיר, כתובת או עמדה"
          placeholderTextColor={T.muted}
          autoFocus
          returnKeyType="search"
          onSubmitEditing={() => q && onPlace()}
          accessibilityLabel="חיפוש"
        />
        <Pressable style={s.backBtn} onPress={onClose} accessibilityLabel="סגירת החיפוש" accessibilityRole="button">
          {Icon.close()}
        </Pressable>
      </View>
      {!!q && (
        <View style={s.results}>
          <Pressable style={s.resultRow} onPress={onPlace} accessibilityRole="button" disabled={busy}>
            {busy ? <ActivityIndicator color={T.lime} /> : Icon.pin}
            <Text style={[s.resultTitle, { flex: 1 }]} numberOfLines={1}>עמדות ליד „{q}”</Text>
          </Pressable>
          {error && <Text style={[s.noteBody, { paddingHorizontal: 16, paddingBottom: 12 }]}>{error}</Text>}
          {matches.map((st) => (
            <Pressable key={st.id} style={[s.resultRow, s.resultBorder]} onPress={() => onStation(st)} accessibilityRole="button">
              <View style={[s.legendDot, { backgroundColor: STATUS[st.status].color }]} />
              <View style={{ flex: 1 }}>
                <Text style={s.resultTitle} numberOfLines={1}>{st.name}</Text>
                <Text style={[s.rowMeta, rtl]} numberOfLines={1}>{st.address}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

export function NearBar({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <View style={s.nearBar}>
      {Icon.pin}
      <Text style={[s.offlineText, { flex: 1 }]} numberOfLines={1}>ליד: {label}</Text>
      <Pressable onPress={onClear} hitSlop={12} accessibilityLabel="ניקוי החיפוש" accessibilityRole="button">
        {Icon.close(T.muted, 20)}
      </Pressable>
    </View>
  );
}

// ---------- list ----------
const km = (d?: number) => (d === undefined ? '' : `${d < 10 ? d.toFixed(1) : Math.round(d).toLocaleString('he-IL')} ק״מ`);

export function StationList({ data, stale, onPick, header }: {
  data: (Station & { dist?: number })[]; stale: boolean; onPick: (st: Station) => void; header: React.ReactElement;
}) {
  return (
    <FlatList
      data={data}
      keyExtractor={(x) => x.id}
      ListHeaderComponent={header}
      contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, gap: 12 }}
      renderItem={({ item: st }) => (
        <Pressable style={({ pressed }) => [s.row, pressed && { opacity: 0.8 }]} onPress={() => onPick(st)} accessibilityRole="button">
          <View style={s.rowTop}>
            <StatusPill st={st} stale={stale} small />
            <Text style={s.dist}>{km(st.dist)}</Text>
          </View>
          <View style={s.rowMid}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[s.rowName, rtl]} numberOfLines={1}>{st.name}</Text>
              <Text style={[s.rowMeta, rtl]} numberOfLines={1}>
                {[st.hasDc ? 'DC' : 'AC', st.maxKw ? `${st.maxKw} kW` : '', st.operator].filter(Boolean).join(' · ')}
              </Text>
            </View>
            {st.pricePerKwh !== undefined ? (
              <View style={s.rowPrice}>
                <Text style={s.rowPriceNum}>₪{st.pricePerKwh.toFixed(2)}</Text>
                <Text style={s.rowPriceUnit}>לקוט״ש</Text>
              </View>
            ) : (
              <Text style={s.rowNoPrice}>{st.timeBased ? 'לפי זמן' : 'המחיר טרם דווח'}</Text>
            )}
          </View>
          {st.chargers.length > 0 && <Bars st={st} stale={stale} height={8} />}
        </Pressable>
      )}
    />
  );
}

const shadow = { shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 15, shadowOffset: { width: 0, height: 10 }, elevation: 12 };

export const s = StyleSheet.create({
  // header + chips
  card: {
    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 12,
    paddingVertical: 14, paddingHorizontal: 18, backgroundColor: T.surface, borderWidth: 1, borderColor: T.border,
    borderRadius: 22, ...shadow,
  },
  brandRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  brand: { fontFamily: F.display, fontSize: 30, lineHeight: 36, color: T.lime },
  demo: {
    fontFamily: F.bold, fontSize: 13, color: T.muted, borderWidth: 1, borderColor: T.borderStrong,
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden',
  },
  count: { fontFamily: F.semi, fontSize: 16, color: T.muted, ...rtl },
  chips: { flexDirection: 'row-reverse', gap: 10 },
  chip: {
    height: 48, paddingHorizontal: 18, borderRadius: 24, flexDirection: 'row-reverse', alignItems: 'center', gap: 8,
    backgroundColor: T.surface, borderWidth: 1, borderColor: T.borderStrong,
  },
  chipOn: { backgroundColor: T.lime, borderColor: T.lime },
  chipText: { fontFamily: F.bold, fontSize: 17, color: T.text },

  // bottom: legend + tabs
  legend: {
    flexDirection: 'row-reverse', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 16,
    backgroundColor: T.surface, borderWidth: 1, borderColor: T.border, borderRadius: 18,
  },
  legendItem: { flexDirection: 'row-reverse', alignItems: 'center', gap: 7 },
  legendDot: { width: 14, height: 14, borderRadius: 7 },
  legendText: { fontFamily: F.bold, fontSize: 15, color: T.text },
  tabs: {
    flexDirection: 'row-reverse', gap: 6, padding: 6, backgroundColor: T.surface, borderWidth: 1,
    borderColor: T.border, borderRadius: 22,
  },
  tab: { flex: 1, height: 52, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: T.lime },
  tabText: { fontFamily: F.bold, fontSize: 18, color: T.text },
  iconBtn: {
    width: 56, height: 56, borderRadius: 18, backgroundColor: T.surface, borderWidth: 1, borderColor: T.border,
    alignItems: 'center', justifyContent: 'center', ...shadow,
  },
  backBtn: {
    width: 52, height: 52, borderRadius: 16, backgroundColor: T.surface, borderWidth: 1, borderColor: T.border,
    alignItems: 'center', justifyContent: 'center',
  },

  offline: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14,
    borderRadius: 16, backgroundColor: T.surface2, borderWidth: 1, borderColor: '#3A4766',
  },
  offlineText: { fontFamily: F.bold, fontSize: 16, color: T.text, ...rtl },

  // pins
  pin: {
    width: PIN, height: PIN, borderRadius: PIN / 2, borderWidth: 3, borderColor: T.bg,
    alignItems: 'center', justifyContent: 'center',
  },
  pinText: { fontFamily: F.display, fontSize: 21, color: T.bg, includeFontPadding: false },
  pinActiveWrap: { alignItems: 'center', gap: 6 },
  pinHalo: {
    width: PIN_ACTIVE + 12, height: PIN_ACTIVE + 12, borderRadius: (PIN_ACTIVE + 12) / 2,
    backgroundColor: 'rgba(198,244,50,0.22)', alignItems: 'center', justifyContent: 'center',
  },
  pinActive: {
    width: PIN_ACTIVE, height: PIN_ACTIVE, borderRadius: PIN_ACTIVE / 2, borderWidth: 4, borderColor: T.lime,
    alignItems: 'center', justifyContent: 'center',
  },
  pinTag: {
    fontFamily: F.heavy, fontSize: 14, color: T.text, backgroundColor: T.bg, borderWidth: 1, borderColor: T.borderStrong,
    borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, overflow: 'hidden',
  },

  // pill
  pill: {
    alignSelf: 'flex-end', flexDirection: 'row-reverse', alignItems: 'center', gap: 8, height: 34,
    paddingHorizontal: 14, borderRadius: 17,
  },
  pillSmall: { height: 30, paddingHorizontal: 12, borderRadius: 15, gap: 7 },
  pillDot: { width: 10, height: 10, borderRadius: 5 },
  pillText: { fontFamily: F.heavy, fontSize: 16 },

  // sheet
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 12, paddingHorizontal: 22, paddingBottom: 26,
    backgroundColor: T.surface, borderTopWidth: 1, borderColor: '#2B3757', borderTopLeftRadius: 30,
    borderTopRightRadius: 30, gap: 18, ...shadow,
  },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#3A4766' },
  title: { fontFamily: F.display, fontSize: 28, lineHeight: 34, color: T.text },
  meta: { fontFamily: F.body, fontSize: 17, color: T.muted },
  priceRow: { flexDirection: 'row-reverse', alignItems: 'baseline', gap: 10 },
  price: { fontFamily: F.display, color: T.lime, letterSpacing: -1, includeFontPadding: false },
  priceUnit: { fontFamily: F.bold, fontSize: 22, color: T.text },
  priceFrom: { fontFamily: F.bold, fontSize: 18, color: T.muted },
  noteBox: { flexDirection: 'row-reverse', gap: 14, alignItems: 'flex-start', padding: 18, borderRadius: 20, backgroundColor: T.surface2 },
  dashedBox: { padding: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: '#4A5878', borderRadius: 20, gap: 6 },
  noteTitle: { fontFamily: F.display, fontSize: 34, lineHeight: 40, color: '#C9D2E3', ...rtl },
  noteBody: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: T.muted, ...rtl },
  stats: { flexDirection: 'row-reverse', gap: 10 },
  stat: { flex: 1, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: T.surface2, gap: 2 },
  statLabel: { fontFamily: F.semi, fontSize: 14, color: T.muted, ...rtl },
  statValue: { fontFamily: F.display, fontSize: 24, color: T.text, ...rtl },
  statUnit: { fontFamily: F.bold, fontSize: 15 },
  bars: { flexDirection: 'row-reverse', flexWrap: 'wrap', marginHorizontal: -4, rowGap: 10 },
  barLabel: { fontFamily: F.bold, fontSize: 14, color: T.muted, ...rtl },
  primary: {
    height: 64, borderRadius: 20, backgroundColor: T.lime, flexDirection: 'row-reverse', alignItems: 'center',
    justifyContent: 'center', gap: 10,
  },
  primaryText: { fontFamily: F.heavy, fontSize: 21, color: T.bg },
  footer: { fontFamily: F.body, fontSize: 15, color: T.muted, textAlign: 'center' },
  skel: { backgroundColor: T.surface2, borderRadius: 10, alignSelf: 'flex-end' },
  loadingBox: { alignSelf: 'stretch', height: 96, borderRadius: 20, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 12 },

  // search
  input: {
    flex: 1, height: 52, paddingHorizontal: 12, fontFamily: F.semi, fontSize: 18, color: T.text,
    textAlign: 'right', writingDirection: 'rtl',
  },
  results: { backgroundColor: T.surface, borderWidth: 1, borderColor: T.border, borderRadius: 22, overflow: 'hidden', ...shadow },
  resultRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 10 },
  resultBorder: { borderTopWidth: 1, borderColor: T.border },
  resultTitle: { fontFamily: F.bold, fontSize: 17, color: T.text, ...rtl },
  nearBar: {
    flexDirection: 'row-reverse', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14,
    borderRadius: 16, backgroundColor: T.surface, borderWidth: 1, borderColor: T.lime,
  },
  placePin: {
    width: 26, height: 26, borderRadius: 13, backgroundColor: T.lime, borderWidth: 6, borderColor: T.bg,
  },

  // list
  row: { gap: 12, paddingVertical: 16, paddingHorizontal: 18, borderRadius: 22, backgroundColor: T.surface, borderWidth: 1, borderColor: T.border },
  rowTop: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  dist: { fontFamily: F.display, fontSize: 18, color: T.text },
  rowMid: { flexDirection: 'row-reverse', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  rowName: { fontFamily: F.heavy, fontSize: 20, lineHeight: 24, color: T.text },
  rowMeta: { fontFamily: F.body, fontSize: 15, color: T.muted },
  rowPrice: { flexDirection: 'row-reverse', alignItems: 'baseline', gap: 4 },
  rowPriceNum: { fontFamily: F.display, fontSize: 34, lineHeight: 38, color: T.lime },
  rowPriceUnit: { fontFamily: F.bold, fontSize: 13, color: T.text },
  rowNoPrice: {
    fontFamily: F.bold, fontSize: 15, color: T.muted, paddingVertical: 6, paddingHorizontal: 10,
    borderWidth: 1, borderStyle: 'dashed', borderColor: '#4A5878', borderRadius: 10,
  },
});
