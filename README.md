# Shop DB Inspector (Frontend)

Web UI on **port 3050** to inspect and manage products and categories from [shop-backend](../shop-backend) (port 3000).

## Quick start

**Terminal 1 — backend:**

```bash
cd shop-backend
npm start
```

**Terminal 2 — this UI:**

```bash
cd shop-frontend_inspect_db
npm install
npm start
```

Open **http://localhost:3050/**

## Features

- View all categories and products from the API
- Search and filter products (GET query or POST `/api/products/search`)
- Add / delete categories and products
- Connection status to backend

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3050` | Frontend server port |
| `BACKEND_URL` | `http://localhost:3000` | shop-backend base URL |

Example:

```bash
BACKEND_URL=http://localhost:3001 npm start
```

## Requirements

- Node.js 18+
- shop-backend running with CORS enabled (included in backend `server.js`)
