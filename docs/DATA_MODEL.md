# Data model

Types live in `src/data/types.ts`. Every record has `id`, `createdAt` and `updatedAt`. Dates chosen by the user are `YYYY-MM-DD` strings. An empty string means "none". An empty `ventureId` means the record belongs to the portfolio.

| Collection | Holds | Refers to |
| --- | --- | --- |
| ventures | Profile, stage, branding, enabled departments, strategy text, exit checks, `archivedAt` | |
| tasks | Status, priority, due date, tags | venture, department, project, milestone, parent task |
| projects | Status, due date | venture, department |
| milestones | Target date, reached | venture, project |
| folders | Nested folders | venture, parent folder |
| docs | Notes, research, interviews, personas, playbooks, policies, templates | venture, folder, department, linked records (`collection:id`) |
| ideas | Incubator fields | venture, once converted |
| competitors | Pricing, positioning, strengths, weaknesses, audience, differentiation | venture |
| goals | Objectives, quarterly and annual goals, priority flag | venture |
| kpis, decisions | Indicators; decision history | venture |
| product | Features, backlog, requests, bugs, releases, feedback, experiments, products | venture |
| finance | Revenue or expense; one-time, monthly or annual; USD | venture |
| activity | Last 200 changes | venture |

Application records (installations, clients, campaigns, Clearance and Commission) are defined in `src/apps/types.ts`; their relationships are listed in `src/apps/refs.ts`. See [Applications](APPLICATIONS.md).

Deleting a record clears references to it: subtasks are deleted with their parent; documents and subfolders move up a level.

## Backup format

```json
{ "format": "foundry-backup", "version": 2, "exportedAt": "…", "data": { "ventures": [], "tasks": [] } }
```

Missing collections and fields receive defaults. Files from a newer version are refused.
