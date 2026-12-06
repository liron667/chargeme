// Run: npm run check
import assert from 'node:assert/strict';
import { distanceKm, nearest, kwhPrice, stationStatus, toStation, Evse, Tariff } from './ocpi';

const e = (status: Evse['status']): Evse => ({ uid: status, status, connectors: [] });

assert.equal(stationStatus([e('CHARGING'), e('AVAILABLE')]), 'available');
assert.equal(stationStatus([e('CHARGING'), e('OUTOFORDER')]), 'busy');
assert.equal(stationStatus([e('OUTOFORDER'), e('INOPERATIVE')]), 'down');
assert.equal(stationStatus([e('OUTOFORDER'), e('UNKNOWN')]), 'unknown');
assert.equal(stationStatus([e('REMOVED')]), 'unknown');
assert.equal(stationStatus([]), 'unknown');

const t = (tax: Tariff['tax_included'], type: 'ENERGY' | 'TIME', price: number): Tariff => ({
  id: `${tax}-${type}-${price}`,
  currency: 'ILS',
  tax_included: tax,
  elements: [{ price_components: [{ type, price, vat: 18 }] }],
});
assert.equal(kwhPrice(t('NO', 'ENERGY', 1.5)), 1.77);
assert.equal(kwhPrice(t('YES', 'ENERGY', 1.5)), 1.5);
assert.equal(kwhPrice(t('NO', 'TIME', 12)), undefined);

const cheap = t('NO', 'ENERGY', 1), dear = t('NO', 'ENERGY', 2), time = t('YES', 'TIME', 9);
const tariffs = new Map([cheap, dear, time].map((x) => [x.id, x]));
const s = toStation(
  {
    id: 'L1', address: 'A', city: 'C', last_updated: '', coordinates: { latitude: '32.1', longitude: '34.8' },
    evses: [
      { uid: '1', status: 'AVAILABLE', connectors: [{ id: '1', standard: 'x', power_type: 'DC', max_electric_power: 150000, tariff_ids: [dear.id] }] },
      { uid: '2', status: 'CHARGING', connectors: [{ id: '1', standard: 'x', power_type: 'AC_3_PHASE', max_electric_power: 22000, tariff_ids: [cheap.id] }] },
      { uid: '3', status: 'REMOVED', connectors: [] },
    ],
  },
  tariffs,
);
assert.deepEqual([s.status, s.free, s.total, s.maxKw, s.hasDc, s.pricePerKwh, s.timeBased], ['available', 1, 2, 150, true, 1.18, false]);
assert.equal(s.priceVaries, true);

const onlyTime = toStation(
  { id: 'L2', address: 'A', city: 'C', last_updated: '', coordinates: { latitude: '32', longitude: '34' },
    evses: [{ uid: '1', status: 'UNKNOWN', connectors: [{ id: '1', standard: 'x', power_type: 'AC_3_PHASE', tariff_ids: [time.id] }] }] },
  tariffs,
);
assert.deepEqual([onlyTime.pricePerKwh, onlyTime.timeBased], [undefined, true]);

const tlvJlm = distanceKm({ lat: 32.0853, lng: 34.7818 }, { lat: 31.7683, lng: 35.2137 });
assert.ok(tlvJlm > 52 && tlvJlm < 56, String(tlvJlm));
const pts = [{ id: 'jlm', lat: 31.77, lng: 35.21 }, { id: 'tlv', lat: 32.08, lng: 34.78 }, { id: 'hfa', lat: 32.79, lng: 34.99 }];
assert.deepEqual(nearest(pts, { lat: 32.07, lng: 34.79 }, 2).map((p) => p.id), ['tlv', 'jlm']);
console.log('ocpi checks passed');

// Mock feed: every tariff reference resolves, statuses move between ticks, same tick is stable.
import { mockFeed, TICK } from './mock';
const a = mockFeed(0), b = mockFeed(TICK * 5);
const ids = new Set(a.tariffs.map((x) => x.id));
assert.ok(a.locations.length >= 40);
assert.ok(a.locations.every((l) => l.evses!.every((e) => e.connectors.every((c) => c.tariff_ids!.every((id) => ids.has(id))))));
assert.deepEqual(mockFeed(1).locations, mockFeed(TICK - 1).locations);
assert.notDeepEqual(a.locations.map((l) => l.evses!.map((e) => e.status)), b.locations.map((l) => l.evses!.map((e) => e.status)));
const ms = a.locations.map((l) => toStation(l, new Map(a.tariffs.map((x) => [x.id, x]))));
for (const k of ['available', 'busy', 'unknown'] as const) assert.ok(ms.some((m) => m.status === k), k);
assert.ok(ms.some((m) => m.timeBased) && ms.some((m) => m.pricePerKwh === undefined && !m.timeBased));
console.log('mock checks passed:', ms.length, 'stations');
