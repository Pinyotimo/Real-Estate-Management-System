// Paystack in TEST mode. Reads the secret key from the environment only.
//   PAYSTACK_SECRET_KEY  sk_test_...  (server only, never in the client)
//   CLIENT_URL           where Paystack sends the tenant back, e.g. https://your-app.vercel.app
// A live key (sk_live_...) is refused on purpose until live payments are reviewed.
const crypto = require("crypto");

const key = () => (process.env.PAYSTACK_SECRET_KEY || "").trim();

const paystackMode = () => {
  const k = key();
  if (k.startsWith("sk_test_")) return "test";
  if (k.startsWith("sk_live_")) {
    console.warn("PAYSTACK_SECRET_KEY is a live key. Live payments aren't enabled yet, so checkout stays in simulation.");
  }
  return "simulation";
};

const call = async (method, path, body) => {
  const res = await fetch(`https://api.paystack.co${path}`, {
    method,
    headers: { Authorization: `Bearer ${key()}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status === false) {
    const err = new Error(data.message || `Paystack returned ${res.status}`);
    err.status = 502;
    throw err;
  }
  return data.data;
};

// amount in KES; Paystack wants the smallest unit (cents)
const initialize = ({ email, amount, reference, callbackUrl, metadata }) =>
  call("POST", "/transaction/initialize", {
    email,
    amount: Math.round(amount * 100),
    currency: "KES",
    reference,
    callback_url: callbackUrl,
    metadata,
    channels: ["card", "mobile_money"],
  });

const verify = (reference) => call("GET", `/transaction/verify/${encodeURIComponent(reference)}`);

// Paystack rejects addresses on reserved test domains (e.g. the demo accounts' @oasis.test),
// so those payers get a stand-in address. Receipts still go by the Oasis account, not this email.
const RESERVED_TLD = /\.(test|example|invalid|localhost|local)$/i;
const payerEmail = (user) => {
  const email = String(user?.email || "").trim().toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) && !RESERVED_TLD.test(email)) return email;
  return `tenant-${String(user?._id || "guest")}@example.com`;
};

// Webhook signature: HMAC SHA512 of the raw body with the secret key
const validSignature = (rawBody, signature) => {
  if (!key() || !signature || !rawBody) return false;
  const expected = crypto.createHmac("sha512", key()).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const clientUrl = () => {
  const raw = (process.env.CLIENT_URL || "").trim().replace(/\/+$/, "");
  return /^https?:\/\//.test(raw) ? raw : "";
};

module.exports = { paystackMode, initialize, verify, validSignature, clientUrl, payerEmail };
