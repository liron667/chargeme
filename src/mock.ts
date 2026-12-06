// Mock of the national NAP feed (OCPI 2.3 Locations + Tariffs). Operators and prices are invented.
// Charger statuses re-roll every TICK so the app behaves like a live feed.
import { Evse, EvseStatus, Location, Tariff } from './ocpi';

export const TICK = 20_000;

const OPERATORS = ['וולט נט (דמו)', 'זרם פלוס (דמו)', 'אמפר (דמו)', 'טעינה ירוקה (דמו)'];

const tariff = (id: string, type: 'ENERGY' | 'TIME', price: number, tax: Tariff['tax_included'] = 'NO'): Tariff => ({
  id,
  currency: 'ILS',
  tax_included: tax,
  elements: [{ price_components: [{ type, price, vat: 18 }] }],
});

// [AC tariff, DC tariff] per operator; the 4th operator bills by time on AC.
const TARIFFS: Tariff[] = [
  tariff('op0-ac', 'ENERGY', 1.39), tariff('op0-dc', 'ENERGY', 2.05),
  tariff('op1-ac', 'ENERGY', 1.29), tariff('op1-dc', 'ENERGY', 1.89),
  tariff('op2-ac', 'ENERGY', 1.55, 'YES'), tariff('op2-dc', 'ENERGY', 2.35, 'YES'),
  tariff('op3-ac', 'TIME', 9, 'YES'), tariff('op3-dc', 'ENERGY', 2.19),
];

// [name, address, city, lat, lng, AC count, DC count]
const SITES: [string, string, string, number, number, number, number][] = [
  ['חניון עזריאלי', 'דרך מנחם בגין 132', 'תל אביב', 32.0745, 34.7917, 6, 2],
  ['דיזנגוף סנטר', 'דיזנגוף 50', 'תל אביב', 32.0753, 34.7752, 4, 0],
  ['שרונה', 'קפלן 17', 'תל אביב', 32.0716, 34.7865, 4, 2],
  ['נמל תל אביב', 'יורדי הסירה 1', 'תל אביב', 32.0972, 34.7735, 6, 0],
  ['קניון רמת אביב', 'איינשטיין 40', 'תל אביב', 32.1125, 34.7958, 4, 2],
  ['קניון איילון', 'אבא הלל 301', 'רמת גן', 32.0999, 34.8268, 8, 4],
  ['קניון גבעתיים', 'דרך יצחק רבין 53', 'גבעתיים', 32.0707, 34.8114, 4, 0],
  ['שבעת הכוכבים', 'תובל 4', 'הרצליה', 32.1626, 34.8438, 4, 2],
  ['מרינה הרצליה', 'שדרות התמרים 2', 'הרצליה', 32.1636, 34.7965, 2, 2],
  ['רננים', 'אחוזה 160', 'רעננה', 32.1867, 34.8706, 4, 0],
  ['G כפר סבא', 'ויצמן 197', 'כפר סבא', 32.1803, 34.9079, 4, 2],
  ['עיר ימים', 'בני ברמן 2', 'נתניה', 32.2826, 34.8456, 6, 2],
  ['קניון סירקין', 'משה סנה 1', 'פתח תקווה', 32.0995, 34.8656, 4, 4],
  ['יס פלאנט', 'היוצרים 4', 'ראשון לציון', 31.9888, 34.7726, 4, 2],
  ['קניון הזהב', 'דוד סחרוב 21', 'ראשון לציון', 31.9902, 34.7745, 6, 0],
  ['פארק המדע', 'מרכז מדע 2', 'רחובות', 31.9093, 34.8061, 4, 2],
  ['ביג פאשן', 'בני ברית 1', 'אשדוד', 31.7917, 34.6418, 4, 4],
  ['מרינה אשקלון', 'הנמל 1', 'אשקלון', 31.6834, 34.5577, 2, 2],
  ['עזריאלי מודיעין', 'לב העיר 2', 'מודיעין', 31.9006, 35.0076, 6, 2],
  ['קניון מלחה', 'דרך אגודת ספורט בית"ר 1', 'ירושלים', 31.7515, 35.1875, 8, 2],
  ['ממילא', 'אלרוב ממילא', 'ירושלים', 31.7778, 35.224, 4, 0],
  ['הר חוצבים', 'הרטום 8', 'ירושלים', 31.8, 35.2028, 2, 4],
  ['ביג בית שמש', 'יגאל אלון 1', 'בית שמש', 31.7466, 34.9884, 4, 2],
  ['גרנד קניון', 'דרך שמחה גולן 54', 'חיפה', 32.7896, 35.0074, 6, 2],
  ['מת"ם', 'שער הכרמל', 'חיפה', 32.7891, 34.9585, 4, 2],
  ['לב המפרץ', 'ההסתדרות 55', 'חיפה', 32.7928, 35.0369, 4, 4],
  ['מול החוף', 'הרברט סמואל 15', 'חדרה', 32.436, 34.9196, 2, 2],
  ['פארק עסקים קיסריה', 'הגביש 3', 'קיסריה', 32.4893, 34.9268, 4, 2],
  ['מרכז זכרון', 'המייסדים 40', 'זכרון יעקב', 32.5717, 34.9531, 2, 0],
  ['יקנעם הייטק', 'המדע 1', 'יקנעם', 32.6585, 35.1094, 2, 2],
  ['ביג נוף הגליל', 'דרך הציונות 1', 'נוף הגליל', 32.7075, 35.324, 4, 2],
  ['קניון העמקים', 'יהושע חנקין 8', 'עפולה', 32.6078, 35.2892, 2, 2],
  ['טיילת טבריה', 'הגליל 1', 'טבריה', 32.7922, 35.5312, 2, 2],
  ['לב כרמיאל', 'נשיאי ישראל 1', 'כרמיאל', 32.9135, 35.2958, 2, 2],
  ['קניון קריית שמונה', 'תל חי 1', 'קריית שמונה', 33.2073, 35.5694, 2, 2],
  ['קניון ארנה נהריה', 'שדרות הגעתון 1', 'נהריה', 33.0069, 35.0947, 4, 0],
  ['ביג באר שבע', 'דרך חברון 21', 'באר שבע', 31.2447, 34.8116, 6, 4],
  ['גרנד קניון באר שבע', 'טוביהו 125', 'באר שבע', 31.2518, 34.7726, 4, 2],
  ['מצפה רמון מרכז', 'שדרות בן גוריון 1', 'מצפה רמון', 30.6103, 34.8013, 0, 2],
  ['יטבתה', 'כביש 90', 'יטבתה', 29.8955, 35.0607, 0, 4],
  ['קניון הקרח', 'קמפן 8', 'אילת', 29.5509, 34.9521, 4, 2],
  ['מול הים', 'שדרות התמרים 1', 'אילת', 29.5533, 34.9568, 4, 2],
];

// Small deterministic PRNG so a given (charger, tick) always gets the same status.
function rand(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

function roll(uid: string, tick: number): EvseStatus {
  const r = rand(`${uid}:${tick}`);
  if (r < 0.48) return 'AVAILABLE';
  if (r < 0.82) return 'CHARGING';
  if (r < 0.87) return 'BLOCKED';
  if (r < 0.9) return 'RESERVED';
  if (r < 0.96) return 'OUTOFORDER';
  return 'UNKNOWN';
}

export function mockFeed(now = Date.now()): { locations: Location[]; tariffs: Tariff[] } {
  const tick = Math.floor(now / TICK);
  const updated = new Date(tick * TICK).toISOString();
  const locations = SITES.map(([name, address, city, lat, lng, ac, dc], i): Location => {
    const op = i % OPERATORS.length;
    const offline = i % 13 === 7; // a couple of sites whose operator isn't reporting live status
    const noPrice = i % 11 === 5; // and a few with no tariff reported yet
    const evse = (n: number, isDc: boolean): Evse => {
      const uid = `MOCK${i}-${isDc ? 'DC' : 'AC'}${n}`;
      return {
        uid,
        status: offline ? 'UNKNOWN' : roll(uid, tick),
        connectors: [{
          id: '1',
          standard: isDc ? 'IEC_62196_T2_COMBO' : 'IEC_62196_T2',
          power_type: isDc ? 'DC' : 'AC_3_PHASE',
          max_electric_power: isDc ? [60000, 120000, 180000][i % 3] : 22000,
          tariff_ids: noPrice ? [] : [`op${op}-${isDc ? 'dc' : 'ac'}`],
        }],
      };
    };
    return {
      id: `MOCK${i}`,
      name,
      address,
      city,
      coordinates: { latitude: lat.toFixed(6), longitude: lng.toFixed(6) },
      operator: { name: OPERATORS[op] },
      last_updated: updated,
      evses: [...Array(ac)].map((_, n) => evse(n, false)).concat([...Array(dc)].map((_, n) => evse(n, true))),
    };
  });
  return { locations, tariffs: TARIFFS };
}
