# Foundry

A local-first business operating system for founders: one headquarters over several ventures, and a workspace for each.

**Data stays in your browser.** There are no accounts, no server and no synchronization. Do not use this version for confidential customer records, sensitive financial documents or passwords.

Live app: https://cornerstone-hq.github.io/foundry/

## What works today

- Portfolio headquarters: ventures, priorities, deadlines, task inbox, financial summary, recent activity
- Ventures: create, edit, archive, restore, logo, cover and accent colour; gallery, list and lifecycle board
- Blueprints: general business, and software / digital product
- Tasks and subtasks, projects, milestones, calendar, search (Ctrl/Cmd+K) and filters
- Knowledge base with folders, document types, tags and linked records
- Strategy profile, goals, KPIs and decision history
- Product roadmap and records, competitor profiles and comparison, idea incubator with conversion to a venture
- Manual revenue and expense entries, and an exit-readiness checklist
- Applications you turn on per venture:
  - **Clearance:** assets, licenses, releases, project checklists, expirations and reminders
  - **Commission:** services, estimates, engagements, change orders, time, costs, payments and profitability
- JSON backup export and import, with a reminder when changes have not been backed up

Marketing, Sales, Operations, Legal and People have tasks and documents now; their dedicated records are planned.

## Run it

```
npm ci
npm run dev
```

## Documentation

- [Product requirements](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Data model](docs/DATA_MODEL.md)
- [Applications](docs/APPLICATIONS.md)
- [Roadmap](docs/ROADMAP.md)
- [Setup](docs/SETUP.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Address and data isolation](docs/DOMAIN.md)

## Privacy rule for contributors

This repository contains application code only. Real business data belongs in backup files kept outside Git (`private/` is ignored). Tests use fictional businesses.
