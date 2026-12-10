const { Redis } = require("@upstash/redis");
const r = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
});

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  const { key, sub, blocks, history, updatedAt } = req.body || {};
  if (!process.env.APP_KEY || key !== process.env.APP_KEY)
    return res.status(401).json({ error: "bad key" });
  if (!sub || !sub.endpoint || !Array.isArray(blocks))
    return res.status(400).json({ error: "bad body" });

  // Keep only well-formed blocks so a bad sync can never break the cron job.
  const clean = blocks
    .filter(
      (b) =>
        b &&
        typeof b.id === "string" &&
        Number.isInteger(b.day) &&
        b.day >= 0 &&
        b.day <= 6 &&
        Number.isFinite(b.start) &&
        Number.isFinite(b.end) &&
        b.end > b.start &&
        typeof b.title === "string" &&
        typeof b.cat === "string" &&
        b.end <= 1440
    )
    .slice(0, 500);
  if (!clean.length) return res.status(400).json({ error: "no valid blocks" });

  // Merge this device into the subscription list (max 5 devices).
  const prev = (await r.get("wat:data")) || {};
  let subs = Array.isArray(prev.subs) ? prev.subs : prev.sub ? [prev.sub] : [];
  if (!subs.some((s) => s && s.endpoint === sub.endpoint)) subs.push(sub);
  subs = subs.slice(-5);

  await r.set("wat:data", {
    subs,
    blocks: clean,
    history: history && typeof history === "object" ? history : prev.history || {},
    updatedAt: Number.isFinite(updatedAt) ? updatedAt : Date.now(),
  });
  res.json({ ok: true, blocks: clean.length, devices: subs.length });
};
