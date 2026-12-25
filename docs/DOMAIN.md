# Plan: give Foundry its own address

Status: **not started.** Nothing has been bought or changed.

## Why

Browser storage is shared by everything served from the same host. All project sites under one `username.github.io` therefore share storage, so another page published there could read or erase Foundry's data. A host that serves only Foundry removes that. It does not encrypt the data or protect it from browser extensions, other users of the device, or cleared site data.

## Choose an address

| Option | Cost | Notes |
| --- | --- | --- |
| A. Subdomain of a domain you own, such as `foundry.example.com` (recommended) | Domain registration, if you do not have one | Keeps the address if hosting moves later |
| B. A separate GitHub organization used only for Foundry, served at `orgname.github.io/foundry` | Free | No DNS work. Publish nothing else there. The address is tied to GitHub |

## Before changing anything (both options)

The new address starts with empty storage, and the old one may redirect to it, leaving its data out of reach.

1. Open the current site in every browser and device where you have entered data.
2. **Backup & data → Export backup.**
3. Check that the file is in your downloads and keep it somewhere private.

## Option A: your own domain

1. In your GitHub **profile** settings, under **Pages**, choose **Add a domain**. Add the `TXT` record shown at your DNS provider, then **Verify**. Keep the record; it stops others from claiming the domain on GitHub Pages.
2. At your DNS provider add a `CNAME` record: name `foundry`, value `username.github.io` (your account name, without the repository). Do not use wildcard records.
3. Check it from PowerShell: `Resolve-DnsName foundry.example.com`.
4. In the repository: **Settings → Pages → Custom domain**, enter `foundry.example.com`.
5. When the certificate is ready, turn on **Enforce HTTPS**. DNS and HTTPS can take up to 24 hours.

No `CNAME` file or code change is needed: deployment uses GitHub Actions and asset paths are relative.

Do not set the custom domain on your `username.github.io` site instead. Project sites would inherit it and still share one host.

## Option B: separate organization

1. Create a free GitHub organization.
2. Transfer the `foundry` repository to it.
3. In the repository, confirm **Settings → Pages → Source** is **GitHub Actions**, then run the deployment workflow.
4. Update the local remote: `git remote set-url origin https://github.com/ORGNAME/foundry.git`.

## Afterwards

1. Open the new address and confirm it is empty and loads over HTTPS.
2. **Backup & data → Import**, choose your export, **Merge into workspace**.
3. Check venture, task and document counts against the old workspace.
4. Bookmark the new address. Your reminder setting is per browser, so set it again.
