# ChargeMe

Hebrew (RTL) Android/iOS app that shows Israel's public EV charging stations on a map, with live availability and price per kWh. Built with Expo / React Native.

- Data format: OCPI 2.3 Locations + Tariffs, as published by Israel's national charging database (mandatory operator reporting from 1.1.2027).
- Until API access is approved, the app runs on a live-like mock feed (`src/mock.ts`). `npm run import` builds a static station list from the Ministry of Energy dataset on data.gov.il.
- `worker/` is a small Cloudflare Worker proxy that holds the national-database token. The token never ships in the app.

```bash
npm install
npx expo start      # run in Expo Go
npm run check       # logic checks
```

Privacy policy: https://liron667.github.io/chargeme/privacy/
