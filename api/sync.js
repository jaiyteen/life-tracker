const { readSchedule, writeSchedule } = require("../lib/schedule-store");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  const { key, sub, blocks, history, baseRevision, week } = req.body || {};
  const versioned = Number.isSafeInteger(baseRevision) && baseRevision >= 0;
  if (!process.env.APP_KEY || key !== process.env.APP_KEY)
    return res.status(401).json({ error: "bad key" });
  if ((!versioned && !sub) || (sub && !sub.endpoint) || !Array.isArray(blocks))
    return res.status(400).json({ error: "bad body" });
  if (versioned && (typeof week !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(week)))
    return res.status(400).json({ error: "invalid schedule week" });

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
  if (versioned ? clean.length !== blocks.length : !clean.length)
    return res.status(400).json({ error: "invalid blocks" });

  const { raw, data: prev } = await readSchedule();
  const revision = prev.updatedAt || 0;
  // Once a device has upgraded, older clients must refresh before replacing a snapshot.
  if ((!versioned && prev.syncVersion) || (versioned && baseRevision !== revision))
    return res.status(409).json({ error: "schedule changed" });

  // Merge this device into the subscription list (max 5 devices).
  let subs = Array.isArray(prev.subs) ? prev.subs : prev.sub ? [prev.sub] : [];
  if (sub && !subs.some((s) => s && s.endpoint === sub.endpoint)) subs.push(sub);
  subs = subs.slice(-5);

  const updatedAt = Math.max(Date.now(), revision + 1);
  const saved = await writeSchedule(raw, {
    ...prev,
    subs,
    blocks: clean,
    history: history && typeof history === "object" ? history : prev.history || {},
    updatedAt,
    ...(versioned ? { syncVersion: 2, week } : {}),
  });
  if (!saved) return res.status(409).json({ error: "schedule changed" });
  res.json({ ok: true, updatedAt, blocks: clean.length, devices: subs.length });
};
