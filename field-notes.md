# Field notes — v26, next few days

## What to actually watch

**Notifications.** The real test isn't whether one arrives — it's whether one fails to.
If you notice a block *start* with no alarm, note the time and the block. That single data point
tells me whether it's the schedule, the cron, or the phone.

**The check-in blocks** (Settings → Review check-ins) are the newest thing and the likeliest
to annoy you. They share a buffer slot on most days. Two questions after a few days:
- Is ~22:00 the right time, or is it arriving when you're half asleep?
- Is a 30-minute block for a 20-second action too heavy visually? It can become a 5-minute
  one, but only if the 30-minute grid is relaxed first.

**Backups accumulate one a day.** After 3 days open Settings → Backups and you should see 3 rows.
If you see 1, the daily capture is only firing on first load and I need to fix the trigger.

**Weekly review** only means something after a full week. Look at it Sunday evening, not before.

## Known limits (not bugs)

- **Offline alarms need the app open.** Android freezes background tabs; nothing can wake you
  with the app closed except a server push, and that needs signal.
- **Missed notification = gone.** The window is 10 minutes before a block, closing 2 minutes
  before. No catch-up by design.
- **Backups live on this device only.** Clearing site data deletes them. Export is the real
  insurance — worth doing once at the end of the test period.
- **Home screen icon** needs the app removed and re-added, even after the cache bump.

## If something breaks

Send me: **what you tapped, what you expected, what happened** — plus a Settings → Export JSON
if the schedule itself looks wrong. Don't try to fix data by hand; that's what Backups is for.

Rollback is always: Settings → Backups → Restore, or the previous `index.html` from the repo.

## Still open, when you want them

- Second trigger verification — I can read your Actions page any time, no key needed
- Google Calendar mirror
- Quick capture (one field, one tap)
- The 60-day GitHub Actions inactivity trap
