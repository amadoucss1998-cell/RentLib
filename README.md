# RentLib

Find apartments, rooms and houses for rent in Liberia. Landlords and agents list places; renters search, chat in the app and book viewings.

- Web app: React + Vite, hosted on Vercel
- Backend: Supabase (project `rentlib`): Postgres with row-level security, realtime chat, storage for photos
- Sign-in: phone number + password (edge function `signup`), password reset with a security question (edge function `recover`)

```
npm install
npm run dev
```

## Demo data

The app runs on demo data unless it is built with `VITE_DATA=live`. In demo mode it never contacts Supabase: records stay in the browser (localStorage, photos in IndexedDB). See `src/lib/demo.js` and `src/lib/demoData.js`. Set `VITE_DATA=live` before this goes to real users.

## Rentals v1

- Rent is for 6 months or 1 year. The database accepts "6 months" once `supabase/migrations/20261229200000_rent_terms_and_reports.sql` is applied.
- The app's name is set in `src/lib/brand.js`. The logo drawing is in `src/components/ui.jsx` and `public/favicon.svg`.
- The home page shows a Three.js apartment (`src/three/apartment.js`). The still picture `public/apartment.webp` shows first, and stays on data saver, slow connections, low-memory phones and reduced motion. Redraw it with `tools/poster.mjs`.
- Sample homes (`src/lib/samples.js`) appear only while there are no available listings. Their photos are generated.
- Map pictures come from OpenStreetMap's public server, which is meant for light use. Move to a paid map provider before heavy traffic.
