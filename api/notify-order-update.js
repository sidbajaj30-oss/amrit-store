// /api/notify-order-update.js
// Called from the admin panel after an order's status changes; sends the WhatsApp update.
import { getAdmin } from "./_lib/shop.js";
import { notifyOrderStatus } from "./_lib/whatsapp.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const admin = getAdmin();
  if (!admin) return res.status(500).json({ error: "Server configuration missing." });
  const { orderId, status, requesterToken } = req.body || {};
  if (!orderId || !status || !requesterToken) return res.status(400).json({ error: "Missing fields." });
  try {
    const { data: u, error: uErr } = await admin.auth.getUser(requesterToken);
    if (uErr || !u?.user) return res.status(401).json({ error: "Not signed in." });
    const { data: prof } = await admin.from("profiles").select("role").eq("id", u.user.id).maybeSingle();
    if (!prof) return res.status(403).json({ error: "Not allowed." });
    const { data: order } = await admin.from("orders").select("*").eq("id", orderId).maybeSingle();
    if (!order) return res.status(404).json({ error: "Order not found." });
    if (order.status !== status) return res.status(409).json({ error: "Order status does not match." });
    const result = await notifyOrderStatus(order, status);
    return res.status(200).json(result);
  } catch (e) {
    console.error("notify-order-update failed", e?.message || e);
    return res.status(500).json({ error: "Could not send the update." });
  }
}
