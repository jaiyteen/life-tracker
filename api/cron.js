const { removeSubscriptions } = require("../lib/schedule-store");
const webpush = require("web-push");
const { Redis } = require("@upstash/redis");

// Built lazily so importing this file (e.g. in a test) never opens a connection.
function db() {
  return new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
  });
}

// Timing window, pure and testable.
// A notification is due `lead` minutes before a block starts and stays due for `win`
// minutes after that. It is never sent once the block has already begun.
function inWindow(start, mins, lead, win) {
  const at = start - lead;
  if (mins < at || mins >= at + win) return null;
  if (mins >= start) return null;
  return start - mins;
}

function timing() {
  const lead = Math.max(1, Math.min(120, +process.env.LEAD_MIN || 10));
  const win = Math.max(1, Math.min(lead, +process.env.WIN_MIN || 9));
  return { lead, win };
}

function lagosNow() {
  const L = new Date(Date.now() + 36e5); // Lagos is UTC+1 all year, no daylight saving
  return {
    day: L.getUTCDay(),
    mins: L.getUTCHours() * 60 + L.getUTCMinutes(),
    dk: L.toISOString().slice(0, 10),
  };
}

module.exports = async (req, res) => {
  if (!process.env.APP_KEY || req.query.key !== process.env.APP_KEY)
    return res.status(401).json({ error: "bad key" });

  const r = db();
  const { lead, win } = timing();

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:you@example.com",
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const d = await r.get("wat:data");
  const subs = Array.isArray(d && d.subs) ? d.subs : d && d.sub ? [d.sub] : [];
  const { day, mins, dk } = lagosNow();

  // ---- test mode: send one notification right now, no schedule involved ----
  if (req.query.test) {
    if (!subs.length) return res.json({ tested: 0, note: "no device subscribed" });
    const payload = JSON.stringify({
      title: "Test notification ✅",
      body: "If this arrived within a few seconds, the push channel is fine.",
      tag: "wat-test",
      id: null,
      url: "/",
    });
    let tested = 0;
    for (const s of subs) {
      try {
        await webpush.sendNotification(s, payload, { TTL: 120, urgency: "high" });
        tested++;
      } catch (e) {}
    }
    await r.set("wat:beat", { at: Date.now(), dk, mins, sent: 0, test: tested });
    return res.json({ tested });
  }

  // ---- heartbeat: written on every run so the app can spot a stalled sender ----
  const beat = async (sent) =>
    r.set("wat:beat", { at: Date.now(), dk, mins, sent, lead, win, subs: subs.length });

  if (!d || !Array.isArray(d.blocks) || !d.blocks.length) {
    await beat(0);
    return res.json({ sent: 0, note: "nothing synced yet", lead, win });
  }
  if (!subs.length) {
    await beat(0);
    return res.json({ sent: 0, note: "no device subscribed", lead, win });
  }

  let sent = 0;
  let due = 0;

  const today = d.history?.[dk];
  const reviewed = today?.reviewed && Array.isArray(today.blocks) ? today.blocks : [];
  const windows = reviewed.filter(block => block?.actual);
  const decisions = new Map(reviewed.filter(block => block && !block.actual &&
    (block.reviewAction || windows.some(log => log.start < block.end && log.end > block.start)))
    .map(block => [block.id, block.reviewAction || block.status]));

  for (const b of d.blocks) {
    if (b.day !== day) continue;
    if (b.date && b.date !== dk) continue; // one-off activities only fire on their own date
    const status = decisions.get(b.id) || b.status;
    if (["Done", "Missed", "Skipped", "Rescheduled"].includes(status)) continue;

    const left = inWindow(b.start, mins, lead, win);
    if (left === null) continue;
    due++;

    const sk = "wat:sent:" + dk + ":" + b.id;
    if (!(await r.set(sk, 1, { nx: true, ex: 172800 }))) continue; // already sent today

    const payload = JSON.stringify({
      title: "In " + left + " min: " + b.title,
      body: b.body,
      tag: "wat-" + dk + "-" + b.id,
      id: b.id,
      url: "/?b=" + encodeURIComponent(b.id),
    });

    let ok = false;
    const dead = [];
    for (const s of subs) {
      try {
        await webpush.sendNotification(s, payload, {
          TTL: Math.max(120, lead * 60),
          urgency: "high", // punch through Android Doze instead of waiting for a batch
        });
        ok = true;
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) dead.push(s);
      }
    }
    if (dead.length) await removeSubscriptions(dead.map(s => s.endpoint));
    if (ok) sent++;
    else await r.del(sk); // transient failure -> allow a retry on the next run
  }

  await beat(sent);
  res.json({ sent, due, at: dk + " " + mins, lead, win, subs: subs.length });
};

module.exports.inWindow = inWindow;
module.exports.timing = timing;
