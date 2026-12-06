// Subset of OCPI 2.3 Locations + Tariffs: the format Israel's national charging database (NAP) publishes.

export type EvseStatus =
  | 'AVAILABLE' | 'BLOCKED' | 'CHARGING' | 'INOPERATIVE' | 'OUTOFORDER'
  | 'PLANNED' | 'REMOVED' | 'RESERVED' | 'UNKNOWN';

export type Connector = {
  id: string;
  standard: string;
  power_type: 'AC_1_PHASE' | 'AC_2_PHASE' | 'AC_2_PHASE_SPLIT' | 'AC_3_PHASE' | 'DC';
  max_electric_power?: number; // watts
  tariff_ids?: string[];
};

export type Evse = { uid: string; status: EvseStatus; connectors: Connector[] };

export type Location = {
  id: string;
  name?: string;
  address: string;
  city: string;
  coordinates: { latitude: string; longitude: string };
  operator?: { name: string };
  evses?: Evse[];
  last_updated: string;
};

export type PriceComponent = { type: 'ENERGY' | 'FLAT' | 'PARKING_TIME' | 'TIME'; price: number; vat?: number };
export type Tariff = {
  id: string;
  currency: string;
  tax_included: 'YES' | 'NO' | 'N/A';
  elements: { price_components: PriceComponent[] }[];
};

export type StationStatus = 'available' | 'busy' | 'down' | 'unknown';

export type Station = {
  id: string;
  name: string;
  address: string;
  operator: string;
  lat: number;
  lng: number;
  status: StationStatus;
  chargers: EvseStatus[];
  free: number;
  total: number;
  maxKw: number;
  hasDc: boolean;
  pricePerKwh?: number; // incl. VAT, cheapest connector
  priceVaries: boolean; // connectors have different per-kWh prices (e.g. AC vs DC)
  timeBased: boolean; // has a tariff, but no per-kWh component
  updated: string;
};

const BUSY: EvseStatus[] = ['CHARGING', 'BLOCKED', 'RESERVED'];
const DOWN: EvseStatus[] = ['INOPERATIVE', 'OUTOFORDER'];

export function stationStatus(evses: Evse[]): StationStatus {
  const live = evses.filter((e) => e.status !== 'REMOVED' && e.status !== 'PLANNED');
  if (live.some((e) => e.status === 'AVAILABLE')) return 'available';
  if (live.some((e) => BUSY.includes(e.status))) return 'busy';
  if (live.length && live.every((e) => DOWN.includes(e.status))) return 'down';
  return 'unknown';
}

export function kwhPrice(t: Tariff): number | undefined {
  const energy = t.elements.flatMap((e) => e.price_components).filter((c) => c.type === 'ENERGY');
  if (!energy.length) return undefined;
  const c = energy[0]; // ponytail: first ENERGY component; ignores time-of-day restrictions
  const vat = t.tax_included === 'NO' ? (c.vat ?? 0) / 100 : 0;
  return Math.round(c.price * (1 + vat) * 100) / 100;
}

export function toStation(loc: Location, tariffs: Map<string, Tariff>): Station {
  const evses = (loc.evses ?? []).filter((e) => e.status !== 'REMOVED');
  const connectors = evses.flatMap((e) => e.connectors);
  const ts = [...new Set(connectors.flatMap((c) => c.tariff_ids ?? []))]
    .map((id) => tariffs.get(id))
    .filter((t): t is Tariff => !!t);
  const prices = ts.map(kwhPrice).filter((p): p is number => p !== undefined);
  return {
    id: loc.id,
    name: loc.name || loc.address,
    address: [loc.address, loc.city].filter(Boolean).join(', '),
    operator: loc.operator?.name ?? '',
    lat: Number(loc.coordinates.latitude),
    lng: Number(loc.coordinates.longitude),
    status: stationStatus(evses),
    chargers: evses.map((e) => e.status),
    free: evses.filter((e) => e.status === 'AVAILABLE').length,
    total: evses.length,
    maxKw: Math.max(0, ...connectors.map((c) => (c.max_electric_power ?? 0) / 1000)),
    hasDc: connectors.some((c) => c.power_type === 'DC'),
    pricePerKwh: prices.length ? Math.min(...prices) : undefined,
    priceVaries: new Set(prices).size > 1,
    timeBased: ts.length > 0 && prices.length === 0,
    updated: loc.last_updated,
  };
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function nearest<S extends { lat: number; lng: number }>(list: S[], pos: { lat: number; lng: number }, n: number) {
  return list
    .map((x) => ({ ...x, dist: distanceKm(pos, x) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, n);
}
