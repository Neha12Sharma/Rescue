# ResQ – Intelligent Emergency Response & Disaster Coordination Platform

## Project Overview
ResQ is a full‑stack platform for citizens to report emergencies and for authorities, responders, and hospitals to coordinate responses. This repository contains the **Phase 1 foundation** – a clean React/Vite frontend and an Express/MongoDB backend with basic routing.

## Folder Structure
```
resq/
├── client/                 # React frontend (Vite)
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page‑level components (Landing, Dashboard, etc.)
│   │   ├── layouts/        # Layout wrappers
│   │   ├── services/       # API call helpers (Axios)
│   │   ├── context/        # Global React context (auth, etc.)
│   │   ├── hooks/          # Custom React hooks
│   │   ├── utils/          # Utility functions
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.cjs
│   └── postcss.config.cjs
│
├── server/                 # Node/Express backend
│   ├── controllers/        # Request handling (future)
│   ├── models/             # Mongoose schemas
│   ├── routes/             # Express routers
│   │   └── health.js       # Health check endpoint
│   ├── middleware/         # Auth, validation, etc.
│   ├── services/           # Business logic (future)
│   ├── utils/              # Helper functions
│   ├── config/             # Config files (future)
│   ├── server.js           # Entry point
│   └── package.json
│
├── .gitignore
└── README.md               # (this file)
```

## Dependencies
### Frontend (`client`)
- **react**, **react‑dom** – core UI library
- **vite** – dev server & bundler
- **react‑router‑dom** – client‑side routing
- **axios** – HTTP client for API calls
- **lucide‑react** – icon set
- **tailwindcss**, **postcss**, **autoprefixer** – utility‑first styling

### Backend (`server`)
- **express** – HTTP server framework
- **mongoose** – MongoDB ODM
- **dotenv** – environment‑variable loading
- **cors** – Cross‑origin resource sharing

## How to Run
### Prerequisites
- Node.js 20 (or newer) – the current environment uses v20.12.2.
- npm (bundled with Node)
- MongoDB instance (local or remote). Create a `.env` file in `server/` with:
```env
MONGODB_URI=mongodb://localhost:27017/resq
PORT=5000
```
### Frontend
```bash
cd client
npm install          # installs dependencies (already done)
npm run dev          # starts Vite dev server (http://localhost:5173)
```
### Backend
```bash
cd server
npm install          # installs dependencies (already done)
node server.js        # starts Express server (http://localhost:5000)
```
The backend currently exposes a single health endpoint:
```
GET /api/health   →  { status: "ok", message: "Server is healthy" }
```
You can test it with:
```bash
curl http://localhost:5000/api/health
```
### Verify Frontend ↔ Backend
The frontend is configured to call the health endpoint (you can add a simple `fetch('/api/health')` in a component to confirm connectivity).

## What is Functional Now
- Project scaffolding with React Vite and Express.
- Tailwind CSS configured for the client.
- Basic React Router with placeholder pages for all required routes (Landing, dashboards, report flow, admin, responder, hospital pages).
- Backend server runs on port 5000 with CORS enabled.
- `/api/health` endpoint returns JSON confirming the server is up.
- Folder structure follows the architecture rules you specified.

## Next Steps (Phase 2) – Suggested
1. **Add authentication** – register / login endpoints, JWT handling, and React context for auth state.
2. **Implement Incident model** – create Mongoose schema and CRUD routes.
3. **Build the citizen reporting UI** – dynamic form that switches fields based on selected disaster type.
4. **Connect the reporting form to the backend** – POST `/api/incidents`.
5. **Create admin dashboard UI** – list incidents, view details, basic status management.
6. **Add role‑based route protection** – middleware on backend, protected routes on frontend.
7. **Write a README section for environment variables** – guide for MongoDB URI, JWT secret, etc.
8. **Add basic error handling and input validation** – using middleware like `express-validator`.

Feel free to let me know which of these you’d like to tackle next, or any adjustments you want before proceeding.
