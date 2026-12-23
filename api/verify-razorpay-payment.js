// /api/verify-razorpay-payment.js
// Called by the browser right after payment. Checks Razorpay's signature, then marks the order paid.
import crypto from "crypto";
import { getAdmin } from "./_lib/shop.js";
import { markPaid } from "./_lib/payment.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const admin = getAdmin();
  if (!keySecret || !admin) return res.status(500).json({ error: "Payments are not configured on the server yet." });

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return res.status(400).json({ verified: false, error: "Missing payment details." });
  }
  const expected = crypto.createHmac("sha256", keySecret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(String(razorpay_signature));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(400).json({ verified: false, error: "Payment verification failed." });
  }
  try {
    const order = await markPaid(admin, razorpay_order_id, razorpay_payment_id);
    if (!order) return res.status(404).json({ verified: false, error: "Order not found for this payment." });
    return res.status(200).json({ verified: true, orderCode: order.order_code });
  } catch (e) {
    console.error("verify failed", e?.message || e);
    return res.status(500).json({ verified: false, error: "Could not record the payment." });
  }
}
