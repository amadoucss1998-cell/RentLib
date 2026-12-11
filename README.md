# RentLib

Find apartments, rooms and houses for rent in Liberia. Landlords and agents list places; renters search, chat in the app and book viewings.

- Web app: React + Vite, hosted on Vercel
- Backend: Supabase (project `rentlib`): Postgres with row-level security, realtime chat, storage for photos
- Sign-in: phone number + password (edge function `signup`), password reset with a security question (edge function `recover`)

```
npm install
npm run dev
```
