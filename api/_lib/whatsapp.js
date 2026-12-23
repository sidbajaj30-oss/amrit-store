// WhatsApp Business Cloud API (Meta). If the environment variables are not set,
// every function quietly does nothing, so orders never fail because of messaging.
import { SITE_URL } from "./shop.js";

const rupee = (n) => "\u20B9" + Number(n || 0).toLocaleString("en-IN");

export async function sendTemplate(phone10, templateName, params) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneId || !templateName || !/^\d{10}$/.test(phone10)) return { sent: false, reason: "not configured" };
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
      method: "POST",
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: "91" + phone10,
        type: "template",
        template: {
          name: templateName,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "en" },
          components: [{ type: "body", parameters: params.map((t) => ({ type: "text", text: String(t) })) }],
        },
      }),
    });
    clearTimeout(timer);
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("WhatsApp send failed", res.status, body.slice(0, 300));
      return { sent: false, reason: "provider error" };
    }
    return { sent: true };
  } catch (e) {
    console.error("WhatsApp send error", e?.message);
    return { sent: false, reason: "error" };
  }
}

export const trackLink = (code) => `${SITE_URL}/track?code=${encodeURIComponent(code)}`;

// Template 1 (name: amrit_order_confirmation), body with 4 variables:
//   Hi {{1}}, thank you for your Amrit order {{2}} of {{3}}. Track it anytime here: {{4}}
export function notifyOrderPlaced(order) {
  return sendTemplate(
    String(order.customer?.phone || ""),
    process.env.WHATSAPP_TEMPLATE_ORDER || "amrit_order_confirmation",
    [String(order.customer?.name || "there").split(" ")[0], order.order_code, rupee(order.total), trackLink(order.order_code)]
  );
}

const STATUS_TEXT = {
  confirmed: "confirmed and is being packed",
  shipped: "shipped and is on its way to you",
  delivered: "delivered. Thank you for choosing Amrit!",
};

// Template 2 (name: amrit_order_update), body with 4 variables:
//   Hi {{1}}, an update on your Amrit order {{2}}: it has been {{3}}. Track it here: {{4}}
export function notifyOrderStatus(order, status) {
  const text = STATUS_TEXT[status];
  if (!text) return Promise.resolve({ sent: false, reason: "no message for this status" });
  return sendTemplate(
    String(order.customer?.phone || ""),
    process.env.WHATSAPP_TEMPLATE_UPDATE || "amrit_order_update",
    [String(order.customer?.name || "there").split(" ")[0], order.order_code, text, trackLink(order.order_code)]
  );
}
