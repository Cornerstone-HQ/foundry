# Setup

Requires Node.js 24 LTS or newer.

| Command | What it does |
| --- | --- |
| `npm ci` | Install exact dependencies |
| `npm run dev` | Development server at http://localhost:5173 |
| `npm test` | Data-layer and workflow tests |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serve the production build |

## Loading your workspace

A new browser starts empty. Create ventures in the app, or open **Backup & data**, choose a Foundry JSON file and select **Merge**.

Each web address has its own storage: the development server and the deployed site do not share data. Move data between them with export and import.

The folder can live in a synced drive, but `node_modules/` is large; excluding it from sync avoids churn.
