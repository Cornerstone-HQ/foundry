# Applications: design and migration

## Departments and applications

Departments describe how a business is organized. Applications add specialized records that serve several departments. Both read the same core records; nothing is copied into a second database.

| Core record (shared) | Used by |
| --- | --- |
| project | Clearance checklists and assets; Commission estimates and engagements |
| product, campaign | Clearance checklists and assets |
| client | Commission estimates, engagements, client profitability |
| task | Reminders from either application (`appId`, `recordRef` on the task) |
| finance entry | A license cost, project cost or payment can link to one entry |
| document | Supporting references on assets, licenses, permissions, engagements |

`campaigns` and `clients` are new, small core records shown in Marketing & Growth and Sales & Customers.

## Registry and activation

`src/apps/registry.ts` defines each application: id, name, description, purpose, icon, category, departments, version, sections, record types, dependencies and default preferences. An `installations` record per venture and application (`ventureId:appId`) stores enabled state, installation date and preferences. No record means "not installed", so existing ventures need no rewrite. Disabling hides navigation, reminders derived from app records and search results. It deletes nothing.

To add an application: define its record types, add a registry entry, and provide one component for its sections.

## Migration (storage version 1 to 2)

- The upgrade only **creates** new IndexedDB object stores. No existing store is cleared or rewritten, and no record ID changes.
- New task fields (`appId`, `recordRef`) are filled in with empty values when read. Stored tasks change only when you next edit them.
- Backups become version 2. Version 1 files still import; their new collections are empty. **Replace** with a version 1 file removes application records, and the app says so first.
- A tab still running the previous release loses its database connection when the upgrade happens. It reports that a change was not saved; reload it.
- A test creates a version 1 database, upgrades it and compares every record.

## Commission formulas

Amounts are USD, rounded to cents. Cancelled engagements are left out of totals.

| Figure | Formula |
| --- | --- |
| Agreed engagement value | original agreed fee + approved change-order fees |
| Projected direct costs | estimated direct costs + approved change-order expenses |
| Projected hours | estimated hours + approved change-order hours |
| Projected labor | projected hours × engagement internal hourly cost |
| Projected contribution | agreed value − projected direct − projected labor |
| Actual labor to date | Σ recorded hours × that entry's hourly cost |
| Contribution on recorded costs | agreed value − recorded direct − actual labor |
| Margin | contribution ÷ agreed value; not shown when the value is zero |
| Effective hourly earnings | (agreed value − direct costs) ÷ hours; not shown without hours |
| Received | Σ payments that have a received date |

Contribution is not profit: overhead, tax and other costs may be missing.

## Clearance rules

Statuses and classifications are what you record. Nothing is ever labelled legally cleared. Expiry is calculated from recorded dates.
