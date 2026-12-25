# Deployment

`.github/workflows/deploy.yml` tests and builds every push and pull request. Pushes to `main` are published to GitHub Pages.

One-time setting: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

The build uses relative asset paths and hash routing, so it works under any sub-path without server rewrites.

## Things to know before relying on the public site

- The site and, on a free plan, the repository are public. Visitors get an empty app; your data is never uploaded.
- All project sites under one `username.github.io` share a browser origin. Any other page published there can read Foundry's stored data. Before storing anything that matters, serve Foundry from its own custom domain or subdomain, and only publish code you trust on the shared origin. Changing address starts with empty storage, so export first.
