# Jharkhand Tourism Platform

A full-stack MERN (MongoDB, Express, React, Node.js) application to promote and manage tourism in Jharkhand: destinations, a handicraft marketplace, vendor/admin/tourist flows, feedback/reviews, and an itinerary planner + chatbot.

## Live Demo
- Frontend: https://jharkhandgo.vercel.app
- Backend API health: https://jharkhand-tourism-backend.vercel.app/api/health
- Deployed free on Vercel with MongoDB Atlas, seeded with sample data (destinations, handicrafts, homestays, events, users, orders, itineraries, feedback and reviews) to demonstrate the admin, vendor and tourist flows. Sample data is demo content, not real bookings or businesses.
- **AI note (honest status):** Gemini/Groq API keys are **not configured on the live demo**. The live chatbot therefore uses its built-in rule-based replies and the itinerary planner uses its template fallback built from destination records. The code supports Gemini/Groq when you set your own keys locally (see `backend/.env.example`), but the live site does not run live AI.

## Project Structure
- `backend/`: Express.js API, Mongoose models, routes, services, `seed.js`
- `frontend/`: React (Create React App) + TailwindCSS

## Prerequisites
- Node.js 20 LTS recommended (backend requires >= 18)
- MongoDB running locally, or a MongoDB Atlas URI

## Getting Started

### Backend
```bash
cd backend
npm install
cp .env.example .env   # then edit .env: MONGODB_URI, a long random JWT_SECRET, FRONTEND_URL
npm start              # or: npm run dev
```
API runs on http://localhost:5000 — check http://localhost:5000/api/health.
`JWT_SECRET` has no default; auth routes fail until you set one. Gemini/Groq keys are optional (fallback behaviour above).

### Frontend
```bash
cd frontend
npm install
cp .env.example .env   # REACT_APP_API_URL=http://localhost:5000/api  (note the /api suffix)
npm start
```
Frontend runs on http://localhost:3000.

### Optional: seed sample destinations
```bash
cd backend
npm run seed
```
⚠️ `seed.js` **deletes all existing Destination documents** and inserts 3 sample destinations. Only run it against a throwaway/local database, never production.

### Tests
```bash
cd backend
npm test
```
Smoke tests cover `/api/health` and JSON error responses without needing a database or secrets. There are no frontend tests yet.

### Docker (backend only, optional)
```bash
# put MONGODB_URI and JWT_SECRET in a local .env next to docker-compose.yml (never commit it)
docker compose up --build
```
Compose restarts the backend `unless-stopped`, health-checks `/api/health`, and requires `MONGODB_URI`/`JWT_SECRET` from your environment — no default secrets are baked in. The frontend is deployed on Vercel; run it locally with `npm start` as above.

## Features
- **MERN stack** with TailwindCSS UI, Leaflet maps, charts
- **Authentication**: JWT-based, with tourist/vendor/admin roles
- **Marketplace & orders**: handicraft listings, vendor notifications, reviews
- **Itinerary planner + chatbot**: template/rule-based fallback by default; Gemini/Groq used only if you configure your own API keys
- **Hardening**: Helmet, CORS allowlist (`FRONTEND_URL`), rate limiting on `/api/`

## Contributing
Feel free to open issues or submit pull requests with improvements.

## License
MIT License

## Architecture
React (CRA) + Tailwind frontend (`frontend/`) → Axios (`frontend/src/services/api.js`, `REACT_APP_API_URL` including `/api`) → Express API (`backend/server.js`; routes/models/services under `backend/`) → MongoDB Atlas (Mongoose). Optional Gemini/Groq services live in `backend/services/` with rule-based/template fallbacks. Frontend and backend deploy as separate Vercel projects; backend also has a Dockerfile + `docker-compose.yml`.

## Environment variables
Backend (`backend/.env.example`): `PORT`, `MONGODB_URI`, `JWT_SECRET` (required, no default), `JWT_EXPIRE`, `FRONTEND_URL` (CORS allowlist), `NODE_ENV`, optional `GEMINI_API_KEY(S)`/`GEMINI_MODEL`, `GROQ_API_KEY`/`GROQ_MODEL`/`GROQ_MODELS`/`CHATBOT_GROQ_MODELS`. Frontend (`frontend/.env.example`): `REACT_APP_API_URL`. Never commit a real `.env`.

## Limitations
- Live demo is seeded sample data (destinations, handicrafts, homestays, events, users, orders, itineraries, feedback, reviews) — not real bookings, businesses or payments.
- Gemini/Groq keys are **not configured live**: chatbot replies are rule-based and itineraries use the template fallback. Set your own keys locally for live AI.
- Uploaded images under `backend/uploads/` are runtime data and are not part of the source snapshot; the live demo may not persist new uploads on serverless storage.
- `seed.js` deletes existing Destination documents — throwaway databases only.

## Author
Gaikwad Siddanth — https://github.com/siddanthgaikwad · https://www.linkedin.com/in/siddanthgaikwad
