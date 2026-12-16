const { Redis } = require("@upstash/redis");

module.exports = async (req, res) => {
  if (!process.env.APP_KEY || req.query.key !== process.env.APP_KEY)
    return res.status(401).json({ error: "bad key" });

  const r = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
  });

  const [d, beat] = await Promise.all([r.get("wat:data"), r.get("wat:beat")]);
  const subs = Array.isArray(d && d.subs) ? d.subs.length : d && d.sub ? 1 : 0;
  const at = beat && beat.at ? beat.at : null;

  res.status(200).json({
    now: Date.now(),
    subs,
    beat: beat || null,
    ageMin: at ? Math.round((Date.now() - at) / 60000) : null,
  });
};
