const LIST_KEY = "ks_farm:messages";

function getRedisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

async function redisCommand(config, commandParts) {
  const res = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(commandParts)
  });
  if (!res.ok) {
    throw new Error(`Redis error: ${res.status}`);
  }
  const data = await res.json();
  return data.result;
}

async function readMessages(config) {
  const raw = await redisCommand(config, ["GET", LIST_KEY]);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeMessages(config, messages) {
  await redisCommand(config, ["SET", LIST_KEY, JSON.stringify(messages)]);
}

function isAuthorized(req) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const provided = req.headers["x-admin-password"];
  return typeof provided === "string" && provided === expected;
}

export default async function handler(req, res) {
  const config = getRedisConfig();
  if (!config) {
    return res.status(503).json({
      error: "Database not configured. Add Upstash Redis (KV) in Vercel Storage."
    });
  }

  try {
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

      // Honeypot check
      if (body._honey) {
        return res.status(200).json({ ok: true });
      }

      const name = String(body.name || "").trim();
      const phone = String(body.phone || "").trim();
      const interest = String(body.interest || "").trim();
      const message = String(body.message || "").trim();

      if (name.length < 2 || phone.length < 7 || !interest || message.length < 10) {
        return res.status(400).json({ error: "Please fill in all required fields." });
      }

      const newMsg = {
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        phone,
        interest,
        message,
        status: "new",
        createdAt: new Date().toISOString()
      };

      const existing = await readMessages(config);
      const updated = [newMsg, ...existing].slice(0, 500);
      await writeMessages(config, updated);

      return res.status(201).json({ ok: true, message: newMsg });
    }

    if (!isAuthorized(req)) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (req.method === "GET") {
      const messages = await readMessages(config);
      return res.status(200).json({ messages });
    }

    if (req.method === "PATCH") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      const { id, status } = body;
      if (!id || !["new", "read", "replied"].includes(status)) {
        return res.status(400).json({ error: "Invalid id or status." });
      }
      const existing = await readMessages(config);
      const updated = existing.map((m) => (m.id === id ? { ...m, status } : m));
      await writeMessages(config, updated);
      return res.status(200).json({ ok: true });
    }

    if (req.method === "DELETE") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      if (body.all) {
        await writeMessages(config, []);
        return res.status(200).json({ ok: true });
      }
      if (!body.id) {
        return res.status(400).json({ error: "Missing message id." });
      }
      const existing = await readMessages(config);
      const updated = existing.filter((m) => m.id !== body.id);
      await writeMessages(config, updated);
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST, PATCH, DELETE");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
