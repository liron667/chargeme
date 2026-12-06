// Builds assets/stations.json from the Ministry of Energy's open dataset on data.gov.il
// (https://data.gov.il/dataset/agg_charge_stations, CC-BY). Locations only: no live status or prices until the NAP is live.
//
//   npm run import                       # downloads the KMZ (data.gov.il may block non-Israeli IPs)
//   npm run import -- ~/Downloads/agg_charge_stations_kmz.zip   # or use a file you downloaded in the browser
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { XMLParser } from 'fast-xml-parser';

const KMZ_URL =
  'https://e.data.gov.il/dataset/6910f861-4a90-4c40-a2c6-09dbc4bcd4a7/resource/027822f8-86d6-4866-9659-89bd1483b37e/download/agg_charge_stations_kmz.zip';
const CSV_API =
  'https://data.gov.il/api/3/action/datastore_search?resource_id=528482f2-d410-4d62-8b17-566ab23a1c52&limit=10000';

const dir = mkdtempSync(join(tmpdir(), 'evil-'));
let zip = process.argv[2];
if (!zip) {
  const r = await fetch(KMZ_URL);
  if (!r.ok) throw new Error(`KMZ download HTTP ${r.status}: download it in a browser and pass the path`);
  zip = join(dir, 'kmz.zip');
  writeFileSync(zip, Buffer.from(await r.arrayBuffer()));
}

const unzipAll = (file, to) => execFileSync('unzip', ['-o', '-q', file, '-d', to]);
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(join(d, f.name)) : [join(d, f.name)]));
unzipAll(zip, dir);
for (const kmz of walk(dir).filter((f) => f.endsWith('.kmz'))) unzipAll(kmz, dir);
const kml = walk(dir).find((f) => f.endsWith('.kml'));
if (!kml) throw new Error('no .kml inside the archive');

const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' }).parse(readFileSync(kml, 'utf8'));
const placemarks = [];
(function collect(n) {
  if (Array.isArray(n)) return n.forEach(collect);
  if (n && typeof n === 'object')
    for (const [k, v] of Object.entries(n)) k === 'Placemark' ? placemarks.push(...[v].flat()) : collect(v);
})(xml);

// Attributes may be in <ExtendedData> (SimpleData / Data) depending on the export.
const attrs = (p) => {
  const out = {};
  const ed = p.ExtendedData ?? {};
  for (const d of [ed.SchemaData?.SimpleData, ed.Data].flat().filter(Boolean))
    out[d.name] = String(d['#text'] ?? d.value ?? '');
  return out;
};

// The CSV (datastore API) has operator / address / counts, joined by OBJECTID or name.
const rows = (await fetch(CSV_API).then((r) => r.json())).result.records;
const byId = new Map(rows.map((r) => [String(r.OBJECTID), r]));
const byName = new Map(rows.map((r) => [r.name, r]));

const now = new Date().toISOString();
const locations = placemarks.flatMap((p, i) => {
  const a = attrs(p);
  const [lng, lat] = String(p.Point?.coordinates ?? '').trim().split(',').map(Number);
  if (!lat || !lng) return [];
  const name = String(a.name ?? p.name ?? '');
  const row = byId.get(String(a.OBJECTID)) ?? byName.get(name) ?? {};
  const fast = Number(a.cnt_fast ?? row.cnt_fast ?? 0), slow = Number(a.cnt_slow ?? row.cnt_slow ?? 0);
  const evse = (j, dc) => ({
    uid: `${i}-${j}`,
    status: 'UNKNOWN',
    last_updated: now,
    connectors: [{ id: '1', standard: dc ? 'IEC_62196_T2_COMBO' : 'IEC_62196_T2', power_type: dc ? 'DC' : 'AC_3_PHASE', last_updated: now }],
  });
  return [{
    id: `GOV${a.OBJECTID ?? row.OBJECTID ?? i}`,
    name,
    address: String(a.Address ?? row.Address ?? ''),
    city: '',
    coordinates: { latitude: lat.toFixed(6), longitude: lng.toFixed(6) },
    operator: { name: String(a.op ?? row.op ?? '') },
    last_updated: now,
    evses: [...Array(fast)].map((_, j) => evse(j, true)).concat([...Array(slow)].map((_, j) => evse(fast + j, false))),
  }];
});

if (!locations.length) throw new Error(`parsed 0 stations from ${placemarks.length} placemarks; inspect ${kml}`);
writeFileSync('assets/stations.json', JSON.stringify({ locations, tariffs: [] }));
console.log(`wrote ${locations.length} stations (of ${placemarks.length} placemarks, ${rows.length} CSV rows)`);
