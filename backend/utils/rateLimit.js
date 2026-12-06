// Limiteur de débit en mémoire (une instance du serveur).
// Chaque clé dispose de `max` requêtes par fenêtre de `windowMs`.
const createRateLimiter = ({
  windowMs,
  max,
  message = "Trop de tentatives. Veuillez réessayer plus tard.",
  keyGenerator = (req) => req.ip,
}) => {
  const hits = new Map();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, windowMs);
  cleanup.unref();

  const limiter = (req, res, next) => {
    const key = keyGenerator(req);
    const now = Date.now();
    let entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;

    if (entry.count > max) {
      res.set("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({ message });
    }

    next();
  };

  limiter.reset = () => hits.clear();

  return limiter;
};

module.exports = createRateLimiter;
