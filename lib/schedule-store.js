const { Redis } = require("@upstash/redis");

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN,
  automaticDeserialization: false,
});

const key = "wat:data";
const compareAndSet = `
local current = redis.call("GET", KEYS[1]) or ""
if current ~= ARGV[1] then return 0 end
redis.call("SET", KEYS[1], ARGV[2])
return 1
`;

async function readSchedule() {
  const raw = await redis.get(key);
  return { raw: raw || "", data: raw ? JSON.parse(raw) : {} };
}

async function writeSchedule(raw, data) {
  return (await redis.eval(compareAndSet, [key], [raw, JSON.stringify(data)])) === 1;
}

async function removeSubscriptions(endpoints) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { raw, data } = await readSchedule();
    const subs = Array.isArray(data.subs) ? data.subs : data.sub ? [data.sub] : [];
    const remaining = subs.filter(sub => sub && !endpoints.includes(sub.endpoint));
    if (remaining.length === subs.length) return;
    if (await writeSchedule(raw, { ...data, subs: remaining })) return;
  }
}

module.exports = { readSchedule, writeSchedule, removeSubscriptions };
