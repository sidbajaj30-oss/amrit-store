// /api/sitemap.js  (served at /sitemap.xml)
import { getAdmin, loadShopData, SITE_URL } from "./_lib/shop.js";

const slug = (p) => String(p?.name || p?.id || "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || String(p?.id || "");

export default async function handler(req, res) {
  const pages = ["", "/shop", "/about", "/reviews", "/track"];
  let products = [];
  try {
    const admin = getAdmin();
    if (admin) products = (await loadShopData(admin)).catalog.filter((p) => p && p.id && p.inStock !== false);
  } catch (e) { /* sitemap still lists the main pages */ }
  const urls = [
    ...pages.map((p) => SITE_URL + p),
    ...products.map((p) => `${SITE_URL}/product/${encodeURIComponent(slug(p))}`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`;
  res.setHeader("Content-Type", "application/xml");
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate");
  return res.status(200).send(xml);
}
