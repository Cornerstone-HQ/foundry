# Address

Foundry is served at **https://cornerstone-hq.github.io/foundry/** from the `Cornerstone-HQ` organization.

## Why a separate organization

Browser storage is shared by everything served from the same host. A host that serves only Foundry means other projects' pages cannot read or erase its data. **Publish no other Pages site in this organization.** This does not encrypt the data or protect it from browser extensions, other users of the device, or cleared site data.

## Data from the previous address

Storage does not follow a change of address. Anything entered at the earlier `github.io` address stays in that browser under the old host. A temporary read-only page there (repository `mackenziefields/foundry`) lets that browser download it; delete that repository once the data is retrieved. Backups exported before the move import normally: **Backup & data → Import → Merge into workspace**.

## Moving to your own domain later

A domain such as `foundry.example.com` keeps the address stable even if hosting changes. It again starts with empty storage, so export first.

1. In the organization's settings, under **Pages**, add and verify the domain with the `TXT` record shown.
2. At your DNS provider add a `CNAME` record from `foundry` to `cornerstone-hq.github.io`.
3. In the repository: **Settings → Pages → Custom domain**, then turn on **Enforce HTTPS** when the certificate is ready.
