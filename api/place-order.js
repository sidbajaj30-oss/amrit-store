// /api/place-order.js
// The ONLY way orders are created. The browser sends what is in the cart; the server
// looks up real prices in the database, works out the total, saves the order and (for
// online payment) creates the matching Razorpay payment.
import Razorpay from "razorpay";
import { getAdmin, loadShopData, computeOrder, normalizePhone } from "./_lib/shop.js";
import { notifyOrderPlaced } from "./_lib/whatsapp.js";

const clean = (v, max) => String(v ?? "").trim().slice(0, max);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const admin = getAdmin();
  if (!admin) return res.status(500).json({ error: "Server is missing database configuration." });

  const body = req.body || {};
  if (body.website) return res.status(400).json({ error: "Could not place this order." }); // honeypot

  const c = body.customer || {};
  const customer = {
    name: clean(c.name, 80),
    phone: normalizePhone(c.phone),
    address: clean(c.address, 300),
    city: clean(c.city, 80),
    pincode: clean(c.pincode, 6),
    state: clean(c.state, 60),
  };
  if (customer.name.length < 2) return res.status(400).json({ error: "Enter your full name." });
  if (!/^[6-9]\d{9}$/.test(customer.phone)) return res.status(400).json({ error: "Enter a valid 10-digit mobile number." });
  if (customer.address.length < 5) return res.status(400).json({ error: "Enter your delivery address." });
  if (!customer.city) return res.status(400).json({ error: "Enter your city." });
  if (!/^[1-9]\d{5}$/.test(customer.pincode)) return res.status(400).json({ error: "Enter a valid 6-digit pincode." });
  if (!customer.state) return res.status(400).json({ error: "Select your state." });

  const method = ["cod", "upi", "card"].includes(body.paymentMethod) ? body.paymentMethod : null;
  if (!method) return res.status(400).json({ error: "Choose a payment method." });

  try {
    // Simple abuse guard: no more than 3 orders from one phone number in 10 minutes.
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count } = await admin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("customer->>phone", customer.phone)
      .gte("created_at", since);
    if ((count || 0) >= 3) return res.status(429).json({ error: "Too many orders from this number. Please try again in a few minutes." });

    const data = await loadShopData(admin);
    const calc = computeOrder({ items: body.items, couponCode: body.couponCode }, data);
    if (calc.error) return res.status(400).json({ error: calc.error });

    let orderCode = "";
    for (let i = 0; i < 6; i++) {
      const candidate = "AMR-" + Math.floor(100000 + Math.random() * 900000);
      const { data: exists } = await admin.from("orders").select("id").eq("order_code", candidate).maybeSingle();
      if (!exists) { orderCode = candidate; break; }
    }
    if (!orderCode) return res.status(500).json({ error: "Could not create an order code. Please try again." });

    const row = {
      order_code: orderCode,
      status: method === "cod" ? "new" : "pending_payment",
      payment_method: method,
      customer,
      items: calc.lines,
      subtotal: calc.subtotal,
      shipping: calc.shipping,
      discount: calc.discount,
      coupon_code: calc.couponCode,
      total: calc.total,
    };
    const { error: insErr } = await admin.from("orders").insert(row);
    if (insErr) throw insErr;

    if (method === "cod") {
      await notifyOrderPlaced(row);
      return res.status(200).json({ orderCode, total: calc.total });
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) return res.status(500).json({ error: "Online payment is not available right now. Please choose Cash on Delivery." });
    const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const rOrder = await rzp.orders.create({ amount: Math.round(calc.total * 100), currency: "INR", receipt: orderCode });
    await admin.from("orders").update({ razorpay_order_id: rOrder.id }).eq("order_code", orderCode);
    return res.status(200).json({
      orderCode,
      total: calc.total,
      razorpay: { orderId: rOrder.id, amount: rOrder.amount, currency: rOrder.currency, keyId },
    });
  } catch (err) {
    console.error("place-order failed", err?.message || err);
    return res.status(500).json({ error: "Could not place the order. Please try again." });
  }
}
