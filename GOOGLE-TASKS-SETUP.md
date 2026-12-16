# Google Tasks sync — complete setup

This copies your week into a Google Tasks list called **"Weekly Schedule"** and keeps
it in step — including any block you add yourself. It runs inside your own Google
account, so no keys leave your control and nobody else sees your data.

Total time: about 6 minutes, once.

---

## Before you start

Three things must already be true.

1. **The app is deployed and syncing.** Open the app → tap 🔔 Notifications → enter your
   APP_KEY → allow. (Notifications being on is what makes the app sync your plan to
   the server, which this script reads.)
2. **Your APP_KEY**, the value you set in Vercel as the environment variable `APP_KEY`.
   With the current build, tapping 🔔 in the app shows you the saved key so you can copy it.
3. **Check the server answers.** Open this in a browser, replacing `YOUR_KEY`:

   ```
   https://life-tracker-two-gules.vercel.app/api/state?key=YOUR_KEY
   ```

   - JSON containing `"updatedAt"` → ready
   - `{"error":"bad key"}` → the key is wrong, or Vercel was not redeployed after changing it
   - `{"ok":false}` → right key, but the app has never synced; open the app and tap 🔔

---

## Step 1 — create the project

1. Go to **script.google.com** → **New project**.
2. **Rename it first**, before anything else: click *Untitled project* at the top left,
   type `Weekly Schedule Tasks`, press Enter. (Skipping this is why projects become
   impossible to find later.)

## Step 2 — paste the code

1. In the editor, select everything in `Code.gs` and delete it.
2. Paste the entire contents of `google-tasks-sync.gs`.
3. **Ctrl+S to save.** Unsaved code silently disappears.

## Step 3 — allow Tasks access via the manifest

This version talks to Google Tasks directly, so there is **no "Tasks API" service to
add** and no Cloud project. It just needs permission declared in the manifest:

1. Left rail → **Project Settings** (gear icon).
2. Tick **"Show 'appsscript.json' manifest file in editor"**.
3. Go back to **Editor**, open `appsscript.json` (it appears in the file list).
4. Replace its entire contents with the block at the bottom of `google-tasks-sync.gs`
   (it's the JSON inside the big comment — three OAuth scopes).
5. **Ctrl+S.**

## Step 4 — fill in the config

At the top of the code, in the section marked `// ============ CONFIG ============`:

```js
const APP_URL = "https://life-tracker-two-gules.vercel.app";  // no trailing slash
const APP_KEY = "your-real-key-here";                          // in quotes
const LIST_NAME = "Weekly Schedule";
const DAYS_AHEAD = 2;   // how many days to mirror (1 = today only, 7 = whole week)
const AREAS = [];       // [] = every block. Or: ["spiritual","academic","leader","skills","finance"]
```

Save again (Ctrl+S).

## Step 5 — run `setup` once

1. The dropdown above the code shows a function name — choose **`setup`**.
2. Click **Run**.
3. **Review permissions** → choose your account → *"Google hasn't verified this app"* →
   **Advanced** → **Go to Weekly Schedule Tasks (unsafe)** → **Allow**.

The "unsafe" screen is normal: it is your own script asking for access to your own Tasks.

`setup` does two things: the first sync, **and** installs the every-15-minutes timer.

## Step 6 — confirm

All three should be true:

- Green **"Execution completed"** at the bottom
- **Executions** tab shows a successful run
- **Google Tasks** app has a list called **"Weekly Schedule"** with today's and
  tomorrow's blocks in it

---

## What it does on every run

| In the app | In Google Tasks |
|---|---|
| Planned block | task created, due at the block start time (Lagos time) |
| Block you add yourself | task appears automatically |
| Block ticked Done or Missed | task removed |
| Block deleted | task removed |
| Note written on a block | appears inside the task's notes |
| Task you created by hand in that list | never touched |

## Changing the settings later

Edit the config lines and save. `DAYS_AHEAD` controls how far ahead it mirrors;
`AREAS` limits it to specific categories (useful to keep the list short — travel,
meals and buffers are the noisy ones).

To stop syncing altogether: left rail → **Triggers** (clock icon) → delete the
`syncScheduleToTasks` trigger. Nothing is deleted from Tasks when you do that.

## Troubleshooting

| Message | Cause |
|---|---|
| `Google Tasks refused access (401/403)` | Re-run `setup` and allow the Tasks permission; check the manifest step |
| `Could not read your schedule (HTTP 401)` | `APP_KEY` wrong, or Vercel not redeployed |
| `Could not read your schedule (HTTP 400)` | `APP_URL` has a trailing slash or is missing `https://` |
| `Could not read your schedule (HTTP 404)` | `APP_URL` points at the wrong site |
| `Script function not found: setup` | File not saved |
| Nothing happens, no error | Trigger not installed — run `setup` again, then check the Triggers tab |
| Duplicate tasks in the list | Code pasted and `setup` run in two different projects; delete the trigger in the spare one |
| Tasks appear an hour off | `TZ_OFFSET_MIN` should be `60` for Lagos |

## Where the tasks come from

The app syncs your plan to your own private Redis database; this script reads that
through `/api/state`. It never writes anything back to the app — so a change you make
in Tasks does not alter your schedule. The app is always the source of truth.
