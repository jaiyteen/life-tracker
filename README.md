# Weekly Schedule (WAT) — push notifications setup

Folder contents: `index.html` (your app), `sw.js`, `manifest.webmanifest`, icons,
`api/` (4 small server functions: cron, sync, state, vapid), `package.json`.

> Do NOT upload `keys-DO-NOT-UPLOAD.txt` to GitHub. It is only for Step 4.

## 0. Generate your VAPID keys (one time)

On your computer, run:

```
npx web-push generate-vapid-keys
```

It prints a public key and a private key. Save both (plus your email and your
own long APP_KEY password) into a file called `keys-DO-NOT-UPLOAD.txt` — you
will copy the values in Step 4. Keep this file off GitHub.

## 1. Put the files on GitHub

Put every file in this folder into a GitHub repo (the `api` folder included).

## 2. Deploy on Vercel

On vercel.com, import that repo and deploy. You get a link like
`https://your-app.vercel.app`

## 3. Add the database

In your Vercel project, open Storage, add **Upstash Redis** (free plan) and
connect it to the project.

## 4. Add environment variables

In Settings > Environment Variables add these four, copying values from
`keys-DO-NOT-UPLOAD.txt`:

- `VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`
- `VAPID_SUBJECT` (put your real email after `mailto:`)
- `APP_KEY` (choose your own long password)

Optional: `LEAD_MIN` = how many minutes before a block to notify (default 5).

Then redeploy (Deployments > the latest one > Redeploy).

## 5. Timer

Vercel's free plan cannot run a job every minute, so use the free site
cron-job.org. Create a job: URL
`https://your-app.vercel.app/api/cron?key=YOUR_APP_KEY`, every 1 minute.

## 6. Turn on notifications on your phone

On your phone open the link. iPhone: Share > Add to Home Screen, then open the
app from that icon. Tap "Notifications", type your APP_KEY once, and allow
notifications.

## How it works now

- Each time you change a block or tick Done/Missed, the app syncs your full
  plan (blocks, ticks and history) to the server, so **phone and laptop stay
  in sync** — the most recently changed device wins.
- Notifications go to **every device** that has tapped "Notifications"
  (up to 5), and skip blocks already marked Done or Missed.
- Ticks from previous days **reset automatically** when a new day starts —
  no need to remember the "New Week" button (it still works as a manual
  reset).
- If a notification send fails (e.g. network hiccup), it retries on the next
  minute instead of being lost.

## Data compatibility (JSON import)

Import accepts old and new shapes, so a backup from any earlier version still
lands in the right boxes:

- an array of blocks, or an object with `blocks` / `data` / `schedule` / `items`
- day as `3`, `"3"`, `"Wednesday"`, `"Wed"` or 1-7 numbering (auto-detected)
- time as `300`, `"300"`, `"05:00"`, `"5:00"`, `"5:00 AM"`, `"17:30"`
- category as a key (`spiritual`) or a display name (`"Spiritual Depth"`)
- a block with **no** category at all is matched against the weekly template by
  day + start time, then by title, so it gets its proper colour back
- `history` from an older export is merged and its colours normalised too

## 🧩 Repair button

Sits next to "New Week". It fixes blocks that lost their colour and restores
days that are empty or short of blocks compared to the weekly template
(it asks first before adding blocks back to a partial day).

## Recovering your old progress

The old deployment (life-everything-hub.vercel.app) is a different web address,
so its browser storage does not follow you to the new link. To bring the old
days over: open the old site, Export JSON, then Import JSON on the new one.
History merges in and past days appear in 📅 as they were.
