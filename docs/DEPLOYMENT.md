# Deployment

`.github/workflows/deploy.yml` tests and builds every push and pull request. Pushes to `main` are published to GitHub Pages.

One-time setting: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

The build uses relative asset paths and hash routing, so it works under any sub-path without server rewrites.

## Things to know before relying on the public site

- The site and, on a free plan, the repository are public. Visitors get an empty app; your data is never uploaded.
- Sites on one `github.io` host share browser storage, so publish nothing else in the hosting organization. See [address](DOMAIN.md).
