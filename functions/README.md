# SmartLab Backend Deployment

## Option 1: Firebase Functions v2 (Blaze Plan)
1. Set the OpenAI secret:
   ```bash
   firebase functions:secrets:set OPENAI_API_KEY
   ```
2. Deploy functions and hosting:
   ```bash
   firebase deploy --only functions,hosting
   ```
   `firebase.json` rewrites `/api/**` to the `api` Cloud Function before the SPA catch-all.
   `OPENAI_MODEL` defaults to `gpt-4o-mini` and can be overridden via Firebase Functions params.

## Option 2: Separately Hosted Node Backend (Render / Railway / Fly.io)
If Firebase Blaze / Cloud Functions is not available:
1. Deploy `server/index.js` (`npm start`) to your Node host with `OPENAI_API_KEY` and `OPENAI_MODEL` set.
2. Set `VITE_API_URL=https://your-backend-host.example.com` when running `npm run build` before `firebase deploy --only hosting`.
