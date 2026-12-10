const { Redis } = require("@upstash/redis");
const r = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
});

// Lets a second device (phone <-> laptop) pull the latest synced state.
module.exports = async (req, res) => {
  if (!process.env.APP_KEY || req.query.key !== process.env.APP_KEY)
    return res.status(401).json({ error: "bad key" });
  const d = await r.get("wat:data");
  if (!d || !d.updatedAt) return res.json({ ok: false });
  res.json({ ok: true, updatedAt: d.updatedAt, blocks: d.blocks || [], history: d.history || {} });
};
