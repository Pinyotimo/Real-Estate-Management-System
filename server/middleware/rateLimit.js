// Small in-memory rate limiter (per IP + key) for sign-in and sign-up.
// Fine for one server; use Redis or the host's limiter when running several.
const buckets = new Map();

// skipSuccessful: only count requests that end in an error (e.g. wrong password),
// so people who sign in often aren't locked out.
const rateLimit = ({ windowMs = 15 * 60 * 1000, max = 10, key = () => "", skipSuccessful = false } = {}) => (req, res, next) => {
  // req.ip respects app.set("trust proxy"), so a client can't dodge the limit by faking X-Forwarded-For.
  const ip = req.ip || req.socket.remoteAddress || "?";
  const id = `${req.baseUrl}${req.path}|${ip}|${key(req)}`;
  const now = Date.now();
  let entry = buckets.get(id);
  if (!entry || entry.reset < now) {
    entry = { count: 0, reset: now + windowMs };
    buckets.set(id, entry);
  }
  if (entry.count >= max) {
    res.set("Retry-After", Math.ceil((entry.reset - now) / 1000));
    return res.status(429).json({ success: false, message: "Too many attempts. Please wait a few minutes and try again." });
  }
  entry.count += 1;
  if (skipSuccessful) {
    res.on("finish", () => {
      if (res.statusCode < 400) entry.count = Math.max(0, entry.count - 1);
    });
  }
  return next();
};

// Drop expired entries now and then.
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
}, 60 * 1000).unref();

module.exports = rateLimit;
