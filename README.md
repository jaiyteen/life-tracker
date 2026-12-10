# Weekly Schedule: push notifications setup

Folder contents: index.html (your app), sw.js, manifest.webmanifest, icons, api/ (3 small server functions), package.json.
Do NOT upload keys-DO-NOT-UPLOAD.txt to GitHub. It is only for Step 4.

1. Put every file in this folder into a GitHub repo (the api folder included).
2. On vercel.com, import that repo and deploy. You get a link like https://your-app.vercel.app
3. In your Vercel project, open Storage, add **Upstash Redis** (free plan) and connect it to the project.
4. In Settings > Environment Variables add these four, copying values from keys-DO-NOT-UPLOAD.txt:
   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (put your real email after mailto:), APP_KEY (choose your own long password).
   Optional: LEAD_MIN = how many minutes before a block to notify (default 5).
   Then redeploy (Deployments > the latest one > Redeploy).
5. Timer: Vercel's free plan cannot run a job every minute, so use the free site cron-job.org.
   Create a job: URL  https://your-app.vercel.app/api/cron?key=YOUR_APP_KEY  , every 1 minute.
6. On your phone open the link. iPhone: Share > Add to Home Screen, then open the app from that icon.
   Tap "Notifications", type your APP_KEY once, and allow notifications.

Notes
- Each time you change a block or tick Done/Missed, the app re-sends your plan; notifications skip blocks already marked Done or Missed.
- One phone is subscribed at a time: the last device that taps Notifications.
- Ticks and history still live in each browser. Push does not sync those between phone and laptop.
