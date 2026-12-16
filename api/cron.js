const webpush = require("web-push");
const { Redis } = require("@upstash/redis");
const r = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
});

module.exports = async (req, res) => {
  if (!process.env.APP_KEY || req.query.key !== process.env.APP_KEY)
    return res.status(401).end();

  const d = await r.get("wat:data");
  if (!d || !Array.isArray(d.blocks))
    return res.json({ sent: 0, note: "nothing synced yet" });

  // Support multiple devices (new format) and the old single-sub format.
  let subs = Array.isArray(d.subs) ? d.subs : d.sub ? [d.sub] : [];
  if (!subs.length) return res.json({ sent: 0, note: "no device subscribed" });

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:you@example.com",
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const L = new Date(Date.now() + 36e5); // Lagos is UTC+1, no daylight saving
  const day = L.getUTCDay(),
    m = L.getUTCHours() * 60 + L.getUTCMinutes(),
    dk = L.toISOString().slice(0, 10);
  const LEAD = +process.env.LEAD_MIN || 5,
    WIN = 15;
  let sent = 0;

  for (const b of d.blocks) {
    if (b.day !== day) continue;
    // one-off activities only fire on their own date
    if (b.date && b.date !== dk) continue;
    // Server-side skip: never notify for blocks already ticked Done/Missed.
    if (b.status === "Done" || b.status === "Missed") continue;
    const at = b.start - LEAD;
    if (m < at || m >= at + WIN) continue;

    const sk = "wat:sent:" + dk + ":" + b.id;
    if (!(await r.set(sk, 1, { nx: true, ex: 172800 }))) continue; // already sent

    const left = b.start - m;
    const payload = JSON.stringify({
      title: (left > 0 ? "In " + left + " min: " : "Now: ") + b.title,
      body: b.body,
      tag: b.id,
    });

    let ok = false;
    const dead = [];
    for (const s of subs) {
      try {
        await webpush.sendNotification(s, payload, { TTL: 600, urgency: "high" });
        ok = true;
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) dead.push(s);
      }
    }
    if (dead.length) {
      subs = subs.filter((s) => !dead.includes(s));
      await r.set("wat:data", { ...d, subs });
    }
    if (ok) sent++;
    else await r.del(sk); // transient failure -> allow retry next minute
  }

  res.json({ sent, at: dk + " " + m });
};
