# SplitEasy — Week 2: Save the Data

Full-stack MERN version of **SplitEasy** with a React + Vite frontend (`client/`) and an Express + Mongoose + MongoDB Atlas backend (`server/`). People and expenses are persisted in MongoDB and survive page refreshes.

## Folder Structure

```text
spliteasy-week2/
├── client/          # React + Vite frontend
│   └── .env.example
├── server/          # Express + Mongoose API
│   └── .env.example
└── README.md
```

## Prerequisites

- Node.js 18+ and npm
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (with your IP allowed in Network Access and a database user created)

## 1. Setup & Run the Backend (`server/`)

```bash
cd server
npm install
```

Create `server/.env` from `server/.env.example`:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/spliteasy?retryWrites=true&w=majority
CLIENT_ORIGIN=http://localhost:5173
```

Start the API server:

```bash
npm run dev
```

You should see:
`Connected to MongoDB`
`SplitEasy server listening on http://localhost:5000`

## 2. Setup & Run the Frontend (`client/`)

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://localhost:5000` automatically (or set `VITE_API_URL` in `client/.env` from `client/.env.example`).

## API Endpoints

| Method & Path | What it does | Success Status |
| --- | --- | --- |
| `GET /api/people` | List all people | `200` |
| `POST /api/people` | Add a person (`{ name }`), rejects duplicates | `201` |
| `DELETE /api/people/:id` | Remove a person and their expenses | `200` |
| `GET /api/expenses` | List all expenses, newest first | `200` |
| `POST /api/expenses` | Add an expense (`{ description, amount, paidBy }`) | `201` |
| `PUT /api/expenses/:id` | Edit an expense | `200` |
| `DELETE /api/expenses/:id` | Delete an expense | `200` |

Invalid input returns `400` with `{ "error": "..." }` and non-existent IDs return `404`.

## Tests & Production Build

```bash
# Backend API tests
cd server && npm test

# Frontend logic tests & production build
cd client && npm test && npm run build
```
