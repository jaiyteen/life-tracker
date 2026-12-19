const { readSchedule } = require("../lib/schedule-store");

// Lets a second device (phone <-> laptop) pull the latest synced state.
module.exports = async (req, res) => {
  if (!process.env.APP_KEY || req.query.key !== process.env.APP_KEY)
    return res.status(401).json({ error: "bad key" });
  res.setHeader("Cache-Control", "no-store");
  const { data: d } = await readSchedule();
  if (!d || !d.updatedAt) return res.json({ ok: false });
  res.json({ ok: true, updatedAt: d.updatedAt, blocks: d.blocks || [], history: d.history || {}, week: d.week });
};
