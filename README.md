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

- On your phone and laptop, open **More → Link sync** and enter the same
  APP_KEY. Sync also uses a key already saved by Notifications.
- Block statuses, notes, and history are saved locally and sync when the device
  is online. Changes made on different devices to different notes or fields can
  sync together. If a device edits a note while another deletes it, sync keeps
  the edited note.
- In the mobile day agenda, tap **Done** beside a block. **Undo** is available
  for eight seconds and restores its previous status.
- Notifications go to **every device** that has tapped "Notifications"
  (up to 5), and skip blocks already marked Done or Missed.
- Ticks from previous days **reset automatically** when a new day starts —
  no need to remember the "New Week" button (it still works as a manual
  reset).
- If a notification send fails (e.g. network hiccup), it retries on the next
  minute instead of being lost.

## When your day changes

For today, open **Schedule → Today → Day changed**. For an earlier date,
open **History**, select the date, and choose **Day changed**. Enter what
actually happened and the time it took. The rest of today's schedule stays
editable after you save. Select **Unexpected / unplanned** to
record a disruption, such as a power outage, without counting it as completed
time. In the overlap review, mark the blocks you completed **Done**, leave the
others as planned, skip them for that day, or reschedule them as one-offs.

Skipped and rescheduled occurrences count as neither Done nor Missed. The
weekly template stays in place. In **Schedule**, tapping a block in a reviewed
time window opens History. Blocks outside the reviewed window open their
details, where you can update that date's status and notes. **View destination**
in History opens the date of a rescheduled copy.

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

## Notes on blocks

Every block can hold notes — a place to park a thought until that block arrives
(e.g. "read the John Maxwell principle, then apply it" on Thursday 2:30 PM).

- Open a block (tap it) and use the **Notes** section: type, press Enter or
  **Add note**. Tick a note when it is done (it strikes through), or × it away.
- Blocks with open notes show a **📝 count** badge in the corner of the grid.
- Notes are saved with the block, so they survive reloads, the weekly
  **New Week** reset, phone⇄laptop sync, JSON export/import and CSV export
  (the CSV has a `Notes` column).
- Nothing else about a block changed — status, category, tag and times work
  exactly as before.

## Offline use

The app is offline-first. Open it once with a connection and the service worker
caches the app itself, so after that it opens and works with **no data at all**.

- Ticks, notes, added tasks and edits are written to the device immediately.
- A small **⚡ offline** chip appears in the header while there is no connection.
- Back online: it syncs quietly, the chip disappears, nothing else changes.
- Notifications still need a connection (the server sends them), but the app
  and all your planning do not.
- Nothing ever marks a block as Missed by itself — online or offline. Only your
  own tap changes a status. There is no catch-up when you reconnect.

## Google Tasks sync (Android)

`google-tasks-sync.gs` copies your week into a Google Tasks list called
"Weekly Schedule", and keeps it in step — including blocks you add yourself.

One-time setup (5 min, runs entirely inside your own Google account):
1. script.google.com → New project → paste `google-tasks-sync.gs`.
2. Fill in APP_KEY (the key you typed into the app's Notifications button) and
   check APP_URL.
3. Run `setup` once → allow permissions. It then runs every 15 minutes.

What it does:
- one task per planned block for the next DAYS_AHEAD days (default 2), due at
  the block's start time in Lagos time
- a block you tick Done or Missed disappears from Tasks
- a block you delete in the app disappears from Tasks
- a block you ADD in the app appears automatically
- notes you write on a block become the task notes
- hand-made tasks in that list are never touched

Requirements: Link sync on at least one device so the app syncs your plan to
the server. Notifications can also link the device.

## Adding activities (and how long they last)

- **＋ Add block** in the toolbar (was accidentally hidden before — now always visible).
- **Or tap any empty slot** in the grid (desktop) or an empty row in the day timeline
  (mobile) — the editor opens already set to that day and time.

In the editor, "Runs for" decides how long the activity exists:

| Option | Meaning |
|---|---|
| Every week (template) | the normal behaviour — repeats forever, like every other block |
| Just today (one-off) | exists only on today's date, gone tomorrow |
| A number of days | one block on each of the next N calendar days |
| A number of weeks | the same weekday, N weeks in a row (starting from the next occurrence) |
| A number of months | the same weekday, ≈ N × 4.3 weeks |

How one-offs behave:

- They are stored with a real date, so they only appear in the week they belong to.
- Past one-offs are cleaned up automatically when you open the app.
- Their details show the date, e.g. "Tuesday 2026-12-15 (one-off) · 7:30 PM–8:30 PM".
- Reminders respect the date: the cron job skips a one-off on every other day.
- They survive reloads, sync, JSON export/import and the weekly reset
  (New Week drops any that are already in the past).

## The week rolls over by itself

Weeks run **Sunday → Saturday**. When the app is opened in a new week — or left
running across midnight Saturday — every tick goes back to Planned automatically,
and a toast says so. You do not need to press "New Week".

- Same week: ticks stay exactly where you put them (so the week summary means something).
- New week: everything resets once, and the previous week stays in 📅 history.
- A device that has never recorded a week adopts the current one instead of wiping
  anything, so a second phone cannot erase your ticks.
- "New Week" remains only as a manual reset for mid-week, if you ever want one.

## Notifications: timing, and what to check when one is late

The sender (`/api/cron`) runs on a schedule. It looks at the blocks due in the next few minutes
and pushes a notification for each one. Three things decide whether a notification feels on time.

**1. Lead time.** A notification is due `LEAD_MIN` minutes before a block starts (default **10**)
and stays due for `WIN_MIN` minutes (default **9**). It is never sent once the block has already
begun. So for a 7:00 AM block, the sender fires somewhere between 6:50 and 6:58.

**2. How often the sender runs.** Point cron-job.org at

```
https://life-tracker-two-gules.vercel.app/api/cron?key=YOUR_APP_KEY
```

every **5 minutes**. That is the single biggest factor. At 15 minutes the sender can miss the
whole window and the notification never arrives at all.

**3. The phone.** Android throttles background apps it thinks are idle. Fix once, per phone:

- install the app to the Home Screen (Chrome menu → Add to Home screen) — installed apps get
  better treatment than tabs
- Settings → Apps → Chrome (or the app) → Battery → **Unrestricted**
- Settings → Apps → Chrome → Battery → turn off "Pause app activity if unused"
- Settings → Notifications → Chrome → make sure the site's channel is not muted or set to Silent
- turn off Data Saver for the browser

### Is the sender even alive?

Open the app with notifications on. If the sender has not run for more than 20 minutes, a
persistent bar says so and names the last run time, with a **Test now** button. Nothing is shown
if notifications were never enabled.

You can also check by hand:

```
/api/cron?key=YOUR_APP_KEY&test=1     -> sends one notification immediately
/api/ping?key=YOUR_APP_KEY            -> { subs, beat, ageMin } — is the sender running?
```

`Test now` arriving in a second or two means the push channel is fine and the schedule is the
problem. `Test now` arriving minutes late means the phone is delaying it — do the battery step.

### Tapping a notification

It opens the app straight on that block. If the app is already open, it jumps to it rather than
opening a second window.

## Week at a glance (the heat strip)

At the top of the Week tab there is now a small grid: one row per core area, one column per day.
Each square is shaded by how much of that area you actually ticked that day.

| Square | Meaning |
|---|---|
| Solid, dark | all of that area's time done |
| Lighter | part of it done |
| Hollow (outline only) | scheduled, but nothing ticked |
| Dashed | nothing scheduled that day |
| Amber underline | something there was marked Missed |

This is the "where did the week actually go" view — it shows a quiet area at a glance in a way a
percentage cannot. The table underneath (Daily core floors) stays exactly as it was.

## Rescuing a missed block

Open any block whose status is **Missed** and a **→ Move to next free slot** button appears.

- tap it: the app finds the next genuine gap, shows you exactly which slot it found, and waits
- **Move it here** puts the block there, back to Planned, same duration
- **Keep as missed** changes nothing

Rules: it never lands on an occupied slot, it looks at today first and then the following days,
and it moves **this week only** — next week's template is untouched. Move the whole occurrence and
the original slot is released; you never end up with two copies. Missing periods are remembered as
`mv` on the block and `link` on the moved copy, and an updated export still imports cleanly.

### Ticks are stamped with the week they were made in

Every tick now records which week it belongs to. If a tick ever survives into a later week
(it used to happen when the app was updated mid-week and had never stored a week), it clears
itself on the next open instead of sitting there looking like today's work. A tick made this
week is never touched.
