# SYTYCC Frontend

React and TypeScript interface for the SYTYCC online judge. The Django API and execution service live in separate repositories.

Run these commands with a Node version supported by Vite:

```bash
npm install
npm run dev
npm run build
```

The development site runs at http://localhost:5173. Vite forwards `/api` to http://127.0.0.1:8000 by default. Set `API_PROXY_TARGET` to use another Django development server.

For the full Compose setup, clone this repository alongside `sytycc-backend` and `sytycc-judge`, then follow the backend README.
