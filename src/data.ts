import { Location, Station, Tariff, toStation } from './ocpi';
import { mockFeed, TICK } from './mock';

type Feed = { locations: Location[]; tariffs: Tariff[] };

// EXPO_PUBLIC_API_URL = your proxy (worker/) in front of the national NAP. Never put the NAP token in the app.
const API = process.env.EXPO_PUBLIC_API_URL;

// No API: EXPO_PUBLIC_DATA=datagov uses assets/stations.json (npm run import), otherwise the live-like mock.
export const source = API ? 'live' : process.env.EXPO_PUBLIC_DATA === 'datagov' ? 'bundled' : 'mock';
export const refreshMs = source === 'live' ? 60_000 : source === 'mock' ? TICK : 0;

export async function loadStations(): Promise<Station[]> {
  const feed: Feed =
    source === 'live'
      ? await fetch(`${API}/feed`).then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        })
      : source === 'mock'
        ? mockFeed()
        : require('../assets/stations.json');
  const tariffs = new Map(feed.tariffs.map((t) => [t.id, t]));
  return feed.locations.map((l) => toStation(l, tariffs)).filter((s) => s.lat && s.lng);
}
