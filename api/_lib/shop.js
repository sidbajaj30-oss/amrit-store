// Shared server-side helpers (not a public route: folders starting with "_" are ignored by Vercel).
import { createClient } from "@supabase/supabase-js";

export function getAdmin() {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

async function readKey(admin, key, fallback) {
  const { data, error } = await admin.from("kv_store").select("value").eq("key", key).maybeSingle();
  if (error || !data || data.value == null) return fallback;
  try {
    return typeof data.value === "string" ? JSON.parse(data.value) : data.value;
  } catch (e) {
    return fallback;
  }
}

export async function loadShopData(admin) {
  const [catalog, settings, coupons] = await Promise.all([
    readKey(admin, "catalog", []),
    readKey(admin, "settings", {}),
    readKey(admin, "coupons", []),
  ]);
  return {
    catalog: Array.isArray(catalog) ? catalog : [],
    settings: settings && typeof settings === "object" ? settings : {},
    coupons: Array.isArray(coupons) ? coupons : [],
  };
}

// Prices, shipping and discount are ALWAYS calculated here from the database,
// never trusted from the browser.
export function computeOrder({ items, couponCode }, { catalog, settings, coupons }) {
  if (!Array.isArray(items) || items.length === 0) return { error: "Your cart is empty." };
  if (items.length > 40) return { error: "Too many items in one order." };
  const lines = [];
  let subtotal = 0;
  for (const it of items) {
    const qty = Math.floor(Number(it?.qty));
    const idx = Math.floor(Number(it?.variantIdx));
    if (!(qty >= 1 && qty <= 50) || !(idx >= 0)) return { error: "Invalid item in cart." };
    const product = catalog.find((p) => p && p.id === it.id);
    const variant = product && Array.isArray(product.variants) ? product.variants[idx] : null;
    if (!product || !variant) return { error: "An item in your cart is no longer available. Please refresh and try again." };
    if (product.inStock === false) return { error: `${product.name} is out of stock right now.` };
    const price = Number(variant.price);
    if (!(price >= 0)) return { error: "Invalid price for an item." };
    lines.push({ name: product.name, label: variant.label, price, qty });
    subtotal += price * qty;
  }
  const threshold = Number(settings.freeShippingThreshold ?? 1500);
  const charge = Number(settings.shippingCharge ?? 79);
  const shipping = subtotal === 0 || subtotal > threshold ? 0 : charge;

  let discount = 0;
  let appliedCode = null;
  const code = String(couponCode || "").trim().toUpperCase();
  if (code) {
    const c = coupons.find((x) => x && String(x.code).toUpperCase() === code && x.active);
    if (!c) return { error: "That coupon code isn't valid or has expired." };
    const value = Number(c.value) || 0;
    discount = Math.min(subtotal, c.type === "percent" ? Math.round((subtotal * value) / 100) : value);
    appliedCode = c.code;
  }
  const total = Math.max(0, subtotal + shipping - discount);
  return { lines, subtotal, shipping, discount, couponCode: appliedCode, total };
}

export function normalizePhone(raw) {
  return String(raw || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
}

export const SITE_URL = (process.env.SITE_URL || "https://amritdryfruits.com").replace(/\/$/, "");
