// /api/razorpay-webhook.js
// Razorpay calls this by itself when a payment succeeds, even if the customer closed the browser.
// Set it up in Razorpay Dashboard > Settings > Webhooks (event: payment.captured / order.paid).
import crypto from "crypto";
import { getAdmin } from "./_lib/shop.js";
import { markPaid } from "./_lib/payment.js";

export const config = { api: { bodyParser: false } };

function readRaw(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const admin = getAdmin();
  if (!secret || !admin) return res.status(500).end();

  const raw = await readRaw(req);
  const expected = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  const given = String(req.headers["x-razorpay-signature"] || "");
  const a = Buffer.from(expected), b = Buffer.from(given);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(400).end();

  try {
    const event = JSON.parse(raw.toString("utf8"));
    if (event.event === "payment.captured" || event.event === "order.paid") {
      const pay = event.payload?.payment?.entity;
      const orderId = pay?.order_id || event.payload?.order?.entity?.id;
      if (orderId && pay?.id) await markPaid(admin, orderId, pay.id);
    }
  } catch (e) {
    console.error("webhook error", e?.message || e);
    return res.status(500).end();
  }
  return res.status(200).json({ ok: true });
}
