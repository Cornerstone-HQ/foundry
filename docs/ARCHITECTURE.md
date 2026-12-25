# Architecture

React, TypeScript, Vite, Tailwind CSS, Lucide and React Router. A static site with no backend.

```
UI (pages, components)
   │  reads state, calls create / update / remove
Repository      src/data/store.ts     in-memory state, activity log, reference repair
   │  commit(operations)
StorageAdapter  src/data/storage.ts   IndexedDB today
```

## Decisions

| Decision | Reason | Cost |
| --- | --- | --- |
| One record per entity, scoped by `ventureId` | A task appears in venture and portfolio views with no copies | Views filter on read |
| Whole workspace held in memory | Instant search and filtering; simple code | Revisit at many thousands of records or many large images |
| `StorageAdapter` has only `load` and `commit` | A hosted backend can replace IndexedDB | A backend will need per-record queries, permissions and conflict handling |
| Writes are queued and atomic | No lost updates or half-finished conversions | |
| Hash routing, relative base | Works on GitHub Pages | URLs contain `#` |
| One schema-driven editor | Every record type gets consistent create, edit and delete | Unusual layouts need their own component |
| Imports are validated and normalized before writing | A bad file changes nothing and cannot inject unsafe images or links | Unknown fields are dropped |
| Images resized and stored inline | One backup file holds everything | Larger backups |
| Ventures are archived, never deleted | History is preserved | |
| No business data in the repository | The repository is public | Ventures are loaded by import |

## Adding things

- **Blueprint:** add an entry to `BLUEPRINTS` in `src/data/blueprints.ts`.
- **Record type:** add its type, defaults in `schema.ts`, fields in `fields.ts`, raise `DB_VERSION`, and render it with `Records`.
- **Department:** add to `DEPARTMENTS`; remove `planned` once it has records.

## Not present

Authentication, cloud sync, collaboration, roles, organizations, file storage, billing and encryption. The adapter is a seam for these, not an implementation of them. Other open tabs reload after a write, but an editor already open saves its own values.
