import React, { useEffect, useRef, useState } from "react";

/*
  NewHome.jsx  —  new Amrit homepage (visual layer only).
  It does NOT touch Supabase, Razorpay, storageShim or any data logic.
  All data arrives through props from App.jsx. Remove the <NewHome/> line
  in App.jsx and the old homepage is back.
*/

const rupee = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
const imgOf = (p) => (Array.isArray(p?.images) && p.images[0]) || p?.image || "";

function useReveal() {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setShown(true); return; }
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, shown];
}

function R({ children, delay = 0, as: Tag = "div", className = "", style }) {
  const [ref, shown] = useReveal();
  return (
    <Tag ref={ref} className={`nh-rv ${shown ? "nh-in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms`, ...style }}>
      {children}
    </Tag>
  );
}

function Stars({ value = 5, size = 14 }) {
  return (
    <span aria-label={`${value} out of 5`} style={{ color: "#C9A24B", fontSize: size, letterSpacing: 2 }}>
      {"★".repeat(Math.round(value))}
      <span style={{ opacity: 0.25 }}>{"★".repeat(5 - Math.round(value))}</span>
    </span>
  );
}


function CountUp({ to, suffix = "" }) {
  const [ref, shown] = useReveal();
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!shown) return;
    const reduce = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setV(to); return; }
    let raf = 0; const t0 = performance.now(), dur = 1400;
    const tick = (t) => { const k = Math.min(1, (t - t0) / dur); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shown, to]);
  return <span ref={ref}>{v.toLocaleString("en-IN")}{suffix}</span>;
}

function statBig(v) {
  const t = String(v || "").trim();
  if (!t) return null;
  const m = t.match(/^(\d[\d,]*)(\+?)$/);
  return m ? <CountUp to={Number(m[1].replace(/,/g, ""))} suffix={m[2]} /> : t;
}

const STATE_ALIAS = { "ladakh": "jammu and kashmir", "jammu & kashmir": "jammu and kashmir", "dadra and nagar haveli and daman and diu": "dadra and nagar haveli", "daman and diu": "dadra and nagar haveli", "orissa": "odisha", "uttaranchal": "uttarakhand", "pondicherry": "puducherry", "nct of delhi": "delhi" };
const normState = (n) => { const k = String(n || "").trim().toLowerCase(); return STATE_ALIAS[k] || k; };

function IndiaMap({ stats }) {
  const [map, setMap] = useState(null);
  const [sel, setSel] = useState(null);
  useEffect(() => { import("./indiaMap.js").then((m) => setMap(m.default)).catch(() => {}); }, []);
  const byName = {};
  stats.forEach((s) => {
    const k = normState(s.state);
    const o = byName[k] || { orders: 0, customers: 0 };
    o.orders += Number(s.orders) || 0; o.customers += Number(s.customers) || 0;
    byName[k] = o;
  });
  const max = Math.max(1, ...Object.values(byName).map((o) => o.orders));
  const top = Object.entries(byName).sort((a, b) => b[1].orders - a[1].orders)[0];
  const active = sel || (map && top ? map.locations.find((l) => normState(l.name) === top[0]) : null);
  const info = active ? byName[normState(active.name)] : null;
  if (!map) return <div className="nh-map-wait" />;
  return (
    <div className="nh-map-grid">
      <div className="nh-map-box">
        <svg viewBox={map.viewBox} role="img" aria-label="Map of India showing states Amrit has delivered to" className="nh-map-svg">
          {map.locations.map((l) => {
            const o = byName[normState(l.name)];
            const on = !!(o && o.orders);
            const isSel = active && active.id === l.id;
            return (
              <path key={l.id} d={l.path}
                className={`nh-st ${on ? "on" : ""} ${isSel ? "sel" : ""}`}
                style={on ? { fill: `rgba(227,197,122,${0.35 + 0.65 * (o.orders / max)})` } : undefined}
                tabIndex={0}
                onMouseEnter={() => setSel(l)} onFocus={() => setSel(l)} onClick={() => setSel(l)}>
                <title>{l.name}</title>
              </path>
            );
          })}
        </svg>
      </div>
      <div className="nh-map-info">
        {active ? (
          <>
            <span className="nh-eyebrow">{active.name}</span>
            {info && info.orders ? (
              <>
                <div className="nh-map-big"><CountUp key={active.id} to={info.orders} /></div>
                <p className="nh-map-sub">{info.orders === 1 ? "Order" : "Orders"} from {info.customers} happy customer{info.customers === 1 ? "" : "s"}</p>
              </>
            ) : (
              <p className="nh-map-sub" style={{ marginTop: 14 }}>No Amrit orders from here yet.</p>
            )}
          </>
        ) : null}
        <p className="nh-map-hint">Tap or hover a state. Gold states have received Amrit parcels.</p>
      </div>
    </div>
  );
}


export const DEFAULT_GUIDE_GOALS = [
  { id: "hair", label: "Hair & skin glow", foods: "almond, walnut, cashew, pumpkin",
    blurb: "Almonds and walnuts are good sources of vitamin E and healthy fats, and cashews add zinc: nutrients your skin and hair need as part of a balanced diet.",
    portion: "A small handful (25\u201330 g) a day, mixed.",
    tip: "Soak 4\u20135 almonds overnight and have them with breakfast. Drink plenty of water too." },
  { id: "bones", label: "Bones & joints", foods: "fig, almond, walnut, date",
    blurb: "Figs and almonds provide calcium and magnesium, and walnuts give plant omega-3 fats. Bones and muscles need these as part of a balanced diet.",
    portion: "2 figs or dates plus a small handful (about 20 g) of almonds and walnuts a day.",
    tip: "Pair with milk or curd. Regular movement and some morning sunshine help too." },
  { id: "eyes", label: "Eye care", foods: "apricot, pistachio, almond, raisin",
    blurb: "Dried apricots are rich in vitamin A, and pistachios and almonds provide vitamin E and lutein-type antioxidants: nutrients that support normal vision as part of a balanced diet.",
    portion: "2\u20133 dried apricots and a small handful (about 20 g) of pistachios or almonds a day.",
    tip: "Choose unsalted nuts. Regular eye check-ups and less screen time matter more than any single food." },
  { id: "energy", label: "Energy & stamina", foods: "date, raisin, cashew, almond",
    blurb: "Dates and raisins give natural quick energy, while cashews and almonds add protein and healthy fats that keep you full for longer.",
    portion: "2\u20133 dates and a small handful (about 25 g) of nuts, in the mid-morning or before a workout.",
    tip: "Dates and raisins have natural sugar, so enjoy them in moderation." },
  { id: "heart", label: "Heart-friendly snacking", foods: "walnut, almond, pistachio",
    blurb: "Walnuts, almonds and pistachios are unsalted sources of healthy unsaturated fats and fibre, a smart swap for fried snacks in a balanced diet.",
    portion: "A small handful (about 30 g) a day, instead of fried snacks.",
    tip: "Choose plain, unsalted nuts." },
  { id: "kids", label: "Kids' growth & focus", foods: "almond, walnut, raisin, fig",
    blurb: "Almonds, walnuts, raisins and figs are tasty, nutrient-dense foods that add protein, healthy fats, iron and fibre to a child's diet.",
    portion: "A small portion (10\u201315 g) a day. For children under 5, crush or powder nuts and never give them whole.",
    tip: "Mix into milk, porridge or a homemade ladoo." },
];

function NutritionGuide({ products, settings, goToProduct, addToCart, waDigits }) {
  const custom = Array.isArray(settings.guideGoals) ? settings.guideGoals.filter((g) => g && g.label) : [];
  const goals = custom.length ? custom : DEFAULT_GUIDE_GOALS;
  const [sel, setSel] = useState([]);
  const [caution, setCaution] = useState(false);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const toggle = (id) => {
    setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id].slice(-3)));
    setAdded(false);
    setBusy(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setBusy(false), 700);
  };

  const chosen = goals.filter((g) => sel.includes(g.id));
  const inStock = products.filter((p) => p.inStock !== false && Array.isArray(p.variants) && p.variants.length > 0);
  const blend = [];
  chosen.forEach((g) => {
    String(g.foods || "").split(",").map((k) => k.trim().toLowerCase()).filter(Boolean).forEach((kw) => {
      const hit = inStock.find((p) => !blend.includes(p) && (String(p.name).toLowerCase().includes(kw) || String(p.category || "").toLowerCase().includes(kw)));
      if (hit) blend.push(hit);
    });
  });
  const shown = blend.slice(0, 5);
  const total = shown.reduce((a, p) => a + (Number(p.variants[0].price) || 0), 0);
  const waLink = waDigits ? `https://wa.me/${waDigits.length === 10 ? "91" + waDigits : waDigits}?text=${encodeURIComponent("Hi, I need help choosing dry fruits for my family.")}` : "";

  return (
    <section className="nh-sec nh-sec-tint nh-guide" id="guide">
      <div className="nh-wrap">
        <R className="nh-guide-head">
          <span className="nh-eyebrow dark">Amrit Nutrition Guide</span>
          <h2 className="nh-h2">What are you eating <em>for?</em></h2>
          <p className="nh-guide-sub">Pick a goal (up to 3) and get an instant blend, how much to eat and how to enjoy it.</p>
        </R>

        <div className="nh-chips" role="group" aria-label="Choose your goals">
          {goals.map((g) => (
            <button key={g.id} type="button" aria-pressed={sel.includes(g.id)} className={`nh-chip ${sel.includes(g.id) ? "on" : ""}`} onClick={() => toggle(g.id)}>
              {g.label}
            </button>
          ))}
        </div>

        <label className="nh-caution-row">
          <input type="checkbox" checked={caution} onChange={(e) => setCaution(e.target.checked)} />
          <span>I have a nut allergy, a medical condition, take regular medicines, or I'm pregnant</span>
        </label>

        {caution ? (
          <div className="nh-gres nh-fade">
            <h3>Please check with your doctor or dietitian first</h3>
            <p>Dry fruits are healthy for most people, but the right foods and amounts depend on your health. Once you have their go-ahead, we're happy to help you choose.</p>
            {waLink && <a className="nh-btn nh-btn-gold" href={waLink} target="_blank" rel="noopener noreferrer">Chat with us on WhatsApp</a>}
          </div>
        ) : chosen.length === 0 ? (
          <p className="nh-guide-hint">Tap a goal above to see your blend.</p>
        ) : busy ? (
          <div className="nh-gres nh-typing" aria-live="polite"><span /><span /><span /><em>Preparing your blend&hellip;</em></div>
        ) : (
          <div className="nh-gres nh-fade" aria-live="polite">
            <h3>Your blend{chosen.length > 1 ? ` for ${chosen.map((g) => g.label.toLowerCase()).join(" + ")}` : `: ${chosen[0].label}`}</h3>
            <ul className="nh-why">
              {chosen.map((g) => <li key={g.id}><b>{g.label}.</b> {g.blurb}</li>)}
            </ul>
            {shown.length > 0 ? (
              <>
                <div className="nh-bl">
                  {shown.map((p) => (
                    <button key={p.id} type="button" className="nh-bl-item" onClick={() => goToProduct(p.id)}>
                      <span className="nh-bl-img">{imgOf(p) ? <img src={imgOf(p)} alt="" loading="lazy" /> : <b>{(p.name || "A")[0]}</b>}</span>
                      <span className="nh-bl-n">{p.name}</span>
                      <span className="nh-bl-p">{rupee(p.variants[0].price)} <small>{p.variants[0].label}</small></span>
                    </button>
                  ))}
                </div>
                <button type="button" className="nh-btn nh-btn-gold nh-bl-add" onClick={() => { shown.forEach((p) => addToCart(p, 0, 1)); setAdded(true); }}>
                  {added ? "Added to cart \u2713" : `Add this blend to cart \u00b7 ${rupee(total)}`}
                </button>
              </>
            ) : (
              <p className="nh-guide-hint" style={{ textAlign: "left" }}>These products are being stocked. Message us and we'll suggest the best fit.</p>
            )}
            <div className="nh-how">
              <div><span>How much</span>{chosen.map((g) => <p key={g.id}>{chosen.length > 1 ? <b>{g.label}: </b> : null}{g.portion}</p>)}</div>
              <div><span>How to enjoy</span>{chosen.map((g) => <p key={g.id}>{chosen.length > 1 ? <b>{g.label}: </b> : null}{g.tip}</p>)}</div>
            </div>
          </div>
        )}
        <p className="nh-guide-note">General nutrition information, not medical advice or a treatment for any condition. Dry fruits support a balanced diet; amounts shown are typical for healthy adults.</p>
      </div>
    </section>
  );
}

export default function NewHome({
  products = [],
  categoryTiles = [],
  categoryImages = {},
  settings = {},
  banners = [],
  BannerCarousel = null,
  recipes = [],
  reviews = [],
  avgRating = 0,
  stateStats = [],
  logo = "",
  onCategory,
  goTo,
  goToProduct,
  addToCart,
}) {
  const noop = () => {};
  goTo = goTo || noop; goToProduct = goToProduct || noop; addToCart = addToCart || noop;
  const [heroOk, setHeroOk] = useState(true);
  const [scrollY, setScrollY] = useState(0);
  useEffect(() => {
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setScrollY(window.scrollY)); };
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, []);

  const inStock = products.filter((p) => p.inStock !== false);
  const pool = inStock.filter((p) => p.bestseller).length ? inStock.filter((p) => p.bestseller) : inStock;
  const rest = inStock.filter((p) => !pool.includes(p));
  const ranked = [...pool, ...rest];
  const best = [...ranked.filter((p) => imgOf(p)), ...ranked.filter((p) => !imgOf(p))].slice(0, 4);
  const heroFallback = imgOf(best[0]);
  const giftProduct = products.find((p) => /gift/i.test(p.category || "") && p.inStock !== false);
  const parallax = Math.min(scrollY, 600) * 0.12;

  const isPreviewHost = typeof window !== "undefined" && window.location.hostname.includes("vercel.app") && /demomap/.test(window.location.search);
  const demoStats = isPreviewHost ? [{ state: "Madhya Pradesh", orders: 42, customers: 31 }, { state: "Maharashtra", orders: 18, customers: 14 }, { state: "Gujarat", orders: 9, customers: 8 }, { state: "Karnataka", orders: 6, customers: 5 }, { state: "Delhi", orders: 4, customers: 4 }] : null;
  const extra = Array.isArray(settings.mapExtra) ? settings.mapExtra.filter((x) => x && x.state) : [];
  const mapStats = demoStats || [...(Array.isArray(stateStats) ? stateStats : []), ...extra];
  const statesReached = new Set(mapStats.filter((s) => s.orders > 0).map((s) => normState(s.state))).size;
  const totalCustomers = mapStats.reduce((a, s) => a + (Number(s.customers) || 0), 0);
  const hampers = inStock.filter((p) => /gift|hamper|box/i.test(p.category || "")).slice(0, 4);
  const stats = [
    statBig(settings.statYears ?? "40+") ? { big: statBig(settings.statYears ?? "40+"), label: settings.statYearsLabel ?? "Years of Sheetalam Mart" } : null,
    statBig(settings.statParcels ?? "Thousands") ? { big: statBig(settings.statParcels ?? "Thousands"), label: settings.statParcelsLabel ?? "of parcels sent across India" } : null,
    settings.fssai && (settings.statFssai ?? "FSSAI") ? { big: settings.statFssai ?? "FSSAI", label: "Licensed \u00b7 " + settings.fssai } : null,
    statesReached >= 3 ? { big: <CountUp to={statesReached} />, label: "States delivered to" } : null,
    totalCustomers >= 10 ? { big: <CountUp to={totalCustomers} />, label: "Happy customers online" } : null,
    reviews.length >= 5 ? { big: avgRating.toFixed(1) + "/5", label: `Average rating \u00b7 ${reviews.length} reviews` } : null,
  ].filter(Boolean);
  const occasions = [
    { e: "Union of grace", t: "Roka & Weddings", d: "Sweetness to bless the union of two families." },
    { e: "Blessings to elders", t: "First Salary", d: "A first-earnings gift for the hands that raised you." },
    { e: "Executive distinction", t: "The Promotion", d: "A thoughtful way to celebrate a milestone." },
    { e: "Auspicious abundance", t: "Diwali & Beyond", d: "Festive gifting for every celebration." },
  ];

  const giftTile = categoryTiles.find((p) => /gift|hamper|box/i.test(p.category || ""));
  const waDigits = (settings.whatsapp || "").replace(/[^0-9]/g, "");
  const giftLabel = giftTile ? "Explore gifts" : waDigits ? "Enquire about gifts" : "Explore gifts";
  const onGift = () => {
    if (giftTile) { onCategory && onCategory(giftTile.category); goTo("catalog"); }
    else if (waDigits) window.open(`https://wa.me/${waDigits.length === 10 ? "91" + waDigits : waDigits}?text=${encodeURIComponent("Hi, I'd like to enquire about Amrit gift packs.")}`, "_blank", "noopener");
    else goCatalog();
  };
  const goCatalog = () => { onCategory && onCategory("ALL"); goTo("catalog"); };

  return (
    <div className="nh">
      <style>{css}</style>
      {typeof window !== "undefined" && window.location.hostname.includes("vercel.app") && products.length === 0 && (
        <div style={{ background: "#fff3cd", color: "#5c4400", padding: "10px 16px", fontSize: 13, textAlign: "center" }}>
          Preview notice: no products received. Products are still loading, or the &lt;NewHome ... /&gt; block in App.jsx is missing its props (Edit C).
        </div>
      )}

      {/* HERO */}
      <section className="nh-hero">
        <div className="nh-glow nh-glow1" />
        <div className="nh-glow nh-glow2" />
        <div className="nh-wrap nh-hero-grid">
          <div className="nh-hero-copy">
            <span className="nh-eyebrow nh-up" style={{ animationDelay: "0.05s" }}>Amrit &middot; Dry Fruits &amp; Berries</span>
            <h1 className="nh-h1">
              <span className="nh-line"><span style={{ animationDelay: "0.15s" }}>Nature&rsquo;s gold,</span></span>
              <span className="nh-line"><span style={{ animationDelay: "0.3s" }}><em>hand-sorted</em></span></span>
              <span className="nh-line"><span style={{ animationDelay: "0.45s" }}>For you and your Family.</span></span>
            </h1>
            <p className="nh-sub nh-up" style={{ animationDelay: "0.7s" }}>
              Premium almonds, cashews, walnuts, dates and berries &mdash; picked over by hand and sealed fresh. Quality matters.
            </p>
            <div className="nh-cta nh-up" style={{ animationDelay: "0.85s" }}>
              <button className="nh-btn nh-btn-gold" onClick={goCatalog}>Shop all <span aria-hidden>&rarr;</span></button>
              <button className="nh-btn nh-btn-ghost" onClick={() => goTo("about")}>Our story</button>
            </div>
          </div>

          <div className="nh-hero-art nh-up" style={{ animationDelay: "0.4s" }}>
            <div className="nh-arch">
              <div className="nh-arch-ring" />
              <div className="nh-arch-in" style={{ transform: `translateY(${parallax * 0.4}px)` }}>
                {!heroOk && heroFallback && <img src={heroFallback} alt="" className="nh-arch-fallback" />}
              </div>
              {heroOk && (
                <img
                  src="/hero-bowl.png"
                  alt="A bowl of premium dry fruits"
                  className="nh-bowl"
                  style={{ transform: `translateY(${-parallax}px)` }}
                  onError={() => setHeroOk(false)}
                />
              )}
            </div>
            <span className="nh-spark nh-s1" /><span className="nh-spark nh-s2" /><span className="nh-spark nh-s3" />
          </div>
        </div>
        <div className="nh-scroll" aria-hidden><span /></div>
      </section>

      {/* TRUST STRIP */}
      <section className="nh-strip">
        <div className="nh-wrap nh-strip-grid">
          {["Hand-sorted", "Sealed for freshness", "Lab-tested", "Fairly priced"].map((t, i) => (
            <R key={t} delay={i * 80} className="nh-strip-item"><i />{t}</R>
          ))}
        </div>
      </section>

      {banners.length > 0 && BannerCarousel && <BannerCarousel banners={banners} />}

      {/* CATEGORIES */}
      {categoryTiles.length > 0 && (
        <section className="nh-sec">
          <div className="nh-wrap">
            <R className="nh-head">
              <div>
                <span className="nh-eyebrow dark">Shop by category</span>
                <h2 className="nh-h2">Pick your <em>favourite</em></h2>
              </div>
              <button className="nh-link" onClick={goCatalog}>View all &rarr;</button>
            </R>
            <div className="nh-cats">
              {categoryTiles.map((p, i) => {
                const src = categoryImages[p.category] || imgOf(p);
                return (
                  <R key={p.category} delay={i * 70}>
                    <button className="nh-cat" onClick={() => { onCategory && onCategory(p.category); goTo("catalog"); }}>
                      <span className={`nh-cat-arch ${src ? "" : "nh-cat-ph"}`}>
                        {src ? <img src={src} alt={p.category} loading="lazy" /> : (logo ? <img src={logo} alt="" className="nh-ph-logo" /> : <b>{(p.category || "A")[0]}</b>)}
                      </span>
                      <span className="nh-cat-name">{p.category}</span>
                    </button>
                  </R>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* BESTSELLERS */}
      {best.length > 0 && (
        <section className="nh-sec nh-sec-tint">
          <div className="nh-wrap">
            <R className="nh-head">
              <div>
                <span className="nh-eyebrow dark">Popular right now</span>
                <h2 className="nh-h2">Fresh from <em>our shelf</em></h2>
              </div>
              <button className="nh-link" onClick={goCatalog}>See everything &rarr;</button>
            </R>
            <div className="nh-prods">
              {best.map((p, i) => {
                const v = p.variants?.[0];
                return (
                  <R key={p.id} delay={i * 80}>
                    <div className="nh-prod">
                      <button className="nh-prod-img" onClick={() => goToProduct(p.id)} aria-label={p.name}>
                        {imgOf(p) ? <img src={imgOf(p)} alt={p.name} loading="lazy" /> : <b>{(p.name || "A")[0]}</b>}
                      </button>
                      <div className="nh-prod-b">
                        <h3 onClick={() => goToProduct(p.id)}>{p.name}</h3>
                        {v && (
                          <div className="nh-price">
                            <strong>{rupee(v.price)}</strong>
                            {v.mrp && v.mrp > v.price && <s>{rupee(v.mrp)}</s>}
                            <span>{v.label}</span>
                          </div>
                        )}
                        <button className="nh-add" onClick={() => addToCart(p, 0, 1)}>Add to cart</button>
                      </div>
                    </div>
                  </R>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* NUTRITION GUIDE */}
      <NutritionGuide products={products} settings={settings} goToProduct={goToProduct} addToCart={addToCart} waDigits={waDigits} />

      {/* GIFTING */}
      <section className="nh-gift" id="gifting">
        <div className="nh-wrap">
          <R className="nh-gift-head">
            <div>
              <span className="nh-eyebrow">Gifting &amp; hampers</span>
              <h2 className="nh-h2 light">Gifts that carry <em>blessings</em></h2>
            </div>
            <button className="nh-btn nh-btn-gold" onClick={onGift}>{giftLabel} <span aria-hidden>&rarr;</span></button>
          </R>
          <div className="nh-gcards" style={{ "--n": Math.min((hampers.length || 4), 4), maxWidth: (hampers.length || 4) < 4 ? (hampers.length || 4) * 310 : undefined, margin: "0 auto" }}>
            {(hampers.length ? hampers : occasions).map((h, i) => {
              const real = hampers.length > 0;
              const v = real ? h.variants?.[0] : null;
              const price = real ? (v?.price ?? h.price) : null;
              return (
                <R key={real ? h.id : h.t} delay={i * 90}>
                  <div className="nh-gcard" onClick={() => (real ? goToProduct(h.id) : onGift())} role="button" tabIndex={0}
                    onKeyDown={(e) => { if (e.key === "Enter") (real ? goToProduct(h.id) : onGift()); }}>
                    <div className="nh-gimg">
                      {real && imgOf(h) ? <img src={imgOf(h)} alt={h.name} loading="lazy" /> : logo ? <img className="nh-gph" src={logo} alt="" /> : null}
                      <span className="nh-gnum">{String(i + 1).padStart(2, "0")}</span>
                    </div>
                    <div className="nh-gbody">
                      <span className="nh-geye">{real ? (h.category || "Hamper") : h.e}</span>
                      <h3>{real ? h.name : h.t}</h3>
                      <p>{real ? (h.description || h.desc || "") : h.d}</p>
                      {real && price ? <strong className="nh-gprice">From {rupee(price)}</strong> : null}
                    </div>
                  </div>
                </R>
              );
            })}
          </div>
        </div>
      </section>

      {/* RECIPES (admin-managed) */}
      {recipes.length > 0 && (
        <section className="nh-sec">
          <div className="nh-wrap">
            <R className="nh-head"><div><span className="nh-eyebrow dark">Ways to enjoy</span><h2 className="nh-h2">From our <em>kitchen</em></h2></div></R>
            <div className="nh-recipes">
              {recipes.map((r, i) => (
                <R key={r.id} delay={i * 80}>
                  <div className="nh-recipe">
                    {r.image && <img src={r.image} alt={r.title} loading="lazy" />}
                    <div><h3>{r.title}</h3>{r.desc && <p>{r.desc}</p>}</div>
                  </div>
                </R>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* REAL REVIEWS ONLY */}
      {reviews.length > 0 && (
        <section className="nh-sec nh-sec-tint">
          <div className="nh-wrap">
            <R className="nh-head">
              <div>
                <span className="nh-eyebrow dark">Word of mouth</span>
                <h2 className="nh-h2">Loved across the <em>country</em></h2>
                <div style={{ marginTop: 8 }}><Stars value={avgRating} /> <span className="nh-muted">{avgRating.toFixed(1)} from {reviews.length} review{reviews.length === 1 ? "" : "s"}</span></div>
              </div>
              <button className="nh-link" onClick={() => goTo("reviews")}>Write a review &rarr;</button>
            </R>
          </div>
          {reviews.length >= 5 ? (
            <div className="nh-marq">
              <div className="nh-marq-track" style={{ animationDuration: `${Math.max(30, reviews.length * 7)}s` }}>
                {[...reviews, ...reviews].map((r, i) => (
                  <figure className="nh-rev nh-rev-m" key={r.id + "-" + i} aria-hidden={i >= reviews.length ? "true" : undefined}>
                    <Stars value={r.rating} />
                    <blockquote>&ldquo;{r.text}&rdquo;</blockquote>
                    <figcaption>&mdash; {r.name}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          ) : (
            <div className="nh-wrap">
              <div className="nh-revs">
                {reviews.slice(0, 3).map((r, i) => (
                  <R key={r.id} delay={i * 80}>
                    <figure className="nh-rev">
                      <Stars value={r.rating} />
                      <blockquote>&ldquo;{r.text}&rdquo;</blockquote>
                      {r.image && <img src={r.image} alt="" loading="lazy" />}
                      <figcaption>&mdash; {r.name}</figcaption>
                    </figure>
                  </R>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* STATS + MAP */}
      <section className="nh-trust">
        <div className="nh-wrap">
          <div className="nh-stats">
            {stats.map((x, i) => (
              <R key={i} delay={i * 80} className="nh-stat">
                <div className="nh-stat-big">{x.big}</div>
                <i />
                <div className="nh-stat-l">{x.label}</div>
              </R>
            ))}
          </div>
          {statesReached >= 3 && (
            <R style={{ marginTop: 70 }}>
              <div style={{ textAlign: "center", marginBottom: 28 }}>
                <span className="nh-eyebrow">Amrit across India</span>
                <h2 className="nh-h2 light">Parcels that <em>travel</em></h2>
                {demoStats && <p className="nh-map-hint">Sample data &mdash; preview only</p>}
              </div>
              <IndiaMap stats={mapStats} />
            </R>
          )}
        </div>
      </section>

      {/* INSTAGRAM */}
      {settings.instagram && (
        <section className="nh-ig">
          <R>
            {logo && <img src={logo} alt="Amrit" style={{ display: "block", margin: "0 auto", width: 104, height: 104, borderRadius: "50%", objectFit: "cover", boxShadow: "0 0 0 3px rgba(227,197,122,.55), 0 14px 30px rgba(0,0,0,.35)" }} />}
            <h2 className="nh-h2 light" style={{ marginTop: 20 }}>Join the <em>Fam</em></h2>
            <p className="nh-gift-p" style={{ margin: "8px auto 20px" }}>New arrivals and the occasional offer &mdash; on Instagram.</p>
            <a className="nh-btn nh-btn-gold" href={`https://instagram.com/${settings.instagram.replace(/^@/, "")}`} target="_blank" rel="noopener noreferrer">Follow {settings.instagram}</a>
          </R>
        </section>
      )}
    </div>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,500;0,600;1,500&family=Poppins:wght@300;400;500;600&display=swap');
.nh{--g:#0F3A2E;--g2:#0B2A22;--gold:#C9A24B;--gold2:#E3C57A;--ivory:#F7F0DE;--ink:#1B1712;font-family:Poppins,system-ui,sans-serif;color:var(--ink);overflow-x:clip;margin-bottom:-20px}
.nh *{box-sizing:border-box}
.nh h1,.nh h2,.nh h3{font-family:Lora,Georgia,serif;font-weight:500;margin:0}
.nh em{font-style:italic;color:var(--gold)}
.nh button{font-family:inherit;cursor:pointer}
.nh-wrap{max-width:1180px;margin:0 auto;padding:0 20px}
.nh-logo{display:block;width:72px;height:72px;border-radius:50%;object-fit:cover;margin-bottom:14px;box-shadow:0 0 0 2px rgba(227,197,122,.6)}
.nh-eyebrow{display:inline-block;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--gold2)}
.nh-eyebrow.dark{color:#8a6a1f}

/* reveal + load animations */
.nh-rv{opacity:0;transform:translateY(28px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1)}
.nh-rv.nh-in{opacity:1;transform:none}
.nh-up{opacity:0;animation:nhUp .9s cubic-bezier(.2,.7,.2,1) forwards}
@keyframes nhUp{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
.nh-line{display:block;overflow:hidden;padding-bottom:.08em}
.nh-line>span{display:block;transform:translateY(110%);animation:nhLine .9s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes nhLine{to{transform:none}}

/* hero */
.nh-hero{position:relative;background:radial-gradient(120% 90% at 70% 20%,#15513f 0%,var(--g) 45%,var(--g2) 100%);color:var(--ivory);overflow:hidden;padding:64px 0 90px}
.nh-glow{position:absolute;border-radius:50%;filter:blur(70px);opacity:.35;pointer-events:none}
.nh-glow1{width:380px;height:380px;background:#C9A24B;top:-120px;right:-80px;animation:nhFloat 9s ease-in-out infinite}
.nh-glow2{width:300px;height:300px;background:#1f7a5f;bottom:-120px;left:-60px;animation:nhFloat 11s ease-in-out infinite reverse}
@keyframes nhFloat{50%{transform:translate(24px,-18px) scale(1.08)}}
.nh-hero-grid{display:grid;grid-template-columns:1.05fr .95fr;gap:24px;align-items:center;position:relative}
.nh-h1{font-size:clamp(34px,5vw,62px);line-height:1.06;margin:18px 0 28px}
.nh-sub{font-size:15.5px;line-height:1.7;max-width:480px;color:rgba(247,240,222,.82);margin:0}
.nh-cta{display:flex;gap:12px;flex-wrap:wrap;margin-top:28px}
.nh-btn{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:999px;padding:14px 26px;font-size:14px;font-weight:500;text-decoration:none;transition:transform .25s,box-shadow .25s,background .25s}
.nh-btn span{transition:transform .25s}
.nh-btn:hover span{transform:translateX(4px)}
.nh-btn-gold{background:linear-gradient(135deg,var(--gold2),var(--gold));color:#1b1712;box-shadow:0 8px 24px rgba(201,162,75,.3)}
.nh-btn-gold:hover{transform:translateY(-2px);box-shadow:0 12px 30px rgba(201,162,75,.45)}
.nh-btn-ghost{background:transparent;color:var(--ivory);border:1px solid rgba(247,240,222,.4)}
.nh-btn-ghost:hover{background:rgba(247,240,222,.1)}
.nh-hero-art{position:relative;height:min(520px,70vw);display:flex;justify-content:center}
.nh-arch{position:relative;width:min(340px,78%);height:100%}
.nh-arch-ring{position:absolute;inset:-12px;border:1px solid rgba(227,197,122,.45);border-radius:999px 999px 24px 24px;animation:nhPulse 5s ease-in-out infinite}
@keyframes nhPulse{50%{opacity:.35;transform:scale(1.03)}}
.nh-arch-in{position:absolute;inset:0;border-radius:999px 999px 20px 20px;overflow:hidden;background:linear-gradient(180deg,#1b6a54,#0c2f26);box-shadow:0 30px 60px rgba(0,0,0,.35);will-change:transform}
.nh-arch-fallback{width:100%;height:100%;object-fit:cover;opacity:.55}
.nh-bowl{position:absolute;left:-9%;bottom:6%;width:124%;max-width:none!important;height:auto!important;filter:drop-shadow(0 22px 24px rgba(0,0,0,.45));animation:nhBowl 6s ease-in-out infinite;will-change:transform;z-index:2}
@keyframes nhBowl{50%{bottom:9%}}
.nh-spark{position:absolute;width:8px;height:8px;border-radius:50%;background:var(--gold2);box-shadow:0 0 14px var(--gold2);animation:nhSpark 4s ease-in-out infinite}
.nh-s1{top:14%;left:6%}.nh-s2{top:40%;right:2%;animation-delay:1.2s}.nh-s3{bottom:26%;left:0;animation-delay:2.2s}
@keyframes nhSpark{0%,100%{opacity:0;transform:scale(.4) translateY(0)}50%{opacity:1;transform:scale(1) translateY(-14px)}}
.nh-scroll{position:absolute;bottom:18px;left:50%;width:22px;height:36px;border:1.5px solid rgba(247,240,222,.45);border-radius:14px;transform:translateX(-50%)}
.nh-scroll span{position:absolute;left:50%;top:7px;width:3px;height:7px;margin-left:-1.5px;border-radius:2px;background:var(--gold2);animation:nhScroll 1.8s infinite}
@keyframes nhScroll{0%{opacity:0;transform:translateY(0)}30%{opacity:1}100%{opacity:0;transform:translateY(12px)}}

/* strip */
.nh-strip{background:var(--g2);color:var(--ivory);border-top:1px solid rgba(227,197,122,.2)}
.nh-strip-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding-top:18px;padding-bottom:18px}
.nh-strip-item{display:flex;align-items:center;justify-content:center;gap:10px;font-size:13px;letter-spacing:.04em}
.nh-strip-item i{width:6px;height:6px;border-radius:50%;background:var(--gold)}

/* sections */
.nh-sec{padding:84px 0;background:#fffdf7}
.nh-sec-tint{background:var(--ivory)}
.nh-head{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:38px}
.nh-h2{font-size:clamp(28px,4vw,42px);line-height:1.15;margin-top:8px!important}
.nh-h2.light{color:var(--ivory)}
.nh-link{background:none;border:0;color:var(--g);font-size:14px;font-weight:500;padding:4px 0;border-bottom:1px solid var(--gold)}
.nh-muted{font-size:13px;opacity:.65;margin-left:6px}

/* categories */
.nh-cats{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:28px 20px}
.nh-cat{background:none;border:0;padding:0;width:100%;display:flex;flex-direction:column;align-items:center;gap:14px}
.nh-cat-arch{width:100%;aspect-ratio:1/1;border-radius:22px;overflow:hidden;background:#f3ead2;border:1px solid rgba(201,162,75,.35);display:flex;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(15,58,46,.10);transition:transform .5s cubic-bezier(.2,.7,.2,1),box-shadow .5s,border-color .5s}
.nh-cat-arch img{width:100%;height:100%;object-fit:contain;transition:transform .8s cubic-bezier(.2,.7,.2,1)}
.nh-cat-ph{background:linear-gradient(160deg,#15513f,#0b2a22)}
.nh-cat-arch img.nh-ph-logo{width:46%!important;height:auto!important;max-width:none!important;border-radius:50%;opacity:.9;box-shadow:0 0 0 2px rgba(227,197,122,.5)}
.nh-cat:hover .nh-cat-arch{transform:translateY(-8px);box-shadow:0 20px 34px rgba(15,58,46,.22);border-color:var(--gold)}
.nh-cat:hover .nh-cat-arch img:not(.nh-ph-logo){transform:scale(1.06)}
.nh-cat-name{font-size:14px;font-weight:500}

/* products */
.nh-prods{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:22px}
.nh-prod{background:#fff;border-radius:18px;overflow:hidden;border:1px solid rgba(27,23,18,.08);transition:transform .4s,box-shadow .4s;height:100%;display:flex;flex-direction:column}
.nh-prod:hover{transform:translateY(-6px);box-shadow:0 20px 40px rgba(15,58,46,.14)}
.nh-prod-img{display:block;width:100%;aspect-ratio:1;border:0;padding:0;background:#efe6cf;overflow:hidden;font-size:48px;font-family:Lora,serif;color:var(--gold)}
.nh-prod-img img{width:100%;height:100%;object-fit:cover;transition:transform .8s cubic-bezier(.2,.7,.2,1)}
.nh-prod:hover .nh-prod-img img{transform:scale(1.07)}
.nh-prod-b{padding:16px;display:flex;flex-direction:column;gap:8px;flex:1}
.nh-prod-b h3{font-size:17px;cursor:pointer}
.nh-price{display:flex;align-items:baseline;gap:8px}
.nh-price strong{font-size:17px;color:var(--g)}
.nh-price s{font-size:12px;opacity:.5}
.nh-price span{font-size:12px;opacity:.6;margin-left:auto}
.nh-add{margin-top:auto;border:1px solid var(--g);background:transparent;color:var(--g);border-radius:999px;padding:10px;font-size:13px;font-weight:500;transition:all .25s}
.nh-add:hover{background:var(--g);color:var(--ivory)}

/* gifting */
.nh-gift{background:radial-gradient(100% 120% at 20% 0%,#15513f,var(--g2));padding:90px 0;color:var(--ivory)}
.nh-gift-center{text-align:center}
.nh-gift-center .nh-gift-p{margin:14px auto 22px}
.nh-occ{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-bottom:28px}
.nh-occ span{border:1px solid rgba(227,197,122,.45);color:var(--gold2);border-radius:999px;padding:8px 18px;font-size:13px}
.nh-gift-grid{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}
.nh-gift-p{font-size:15px;line-height:1.75;color:rgba(247,240,222,.8);max-width:460px;margin:14px 0 26px}
.nh-gift-frame{position:relative;width:100%;max-width:340px;aspect-ratio:3/4;margin:0 auto;border-radius:999px 999px 22px 22px;overflow:hidden;border:1px solid rgba(227,197,122,.5);background:#0b2a22}
.nh-gift-frame:not(.nh-gift-empty) img{position:absolute;inset:10px;width:calc(100% - 20px)!important;height:calc(100% - 20px)!important;max-width:none!important;object-fit:cover;border-radius:999px 999px 14px 14px}
.nh-gift-bowl{width:100%;max-width:none!important;height:auto;filter:drop-shadow(0 18px 20px rgba(0,0,0,.45));animation:nhBowl2 6s ease-in-out infinite}
@keyframes nhBowl2{50%{transform:translateY(-8px)}}
.nh-gift-empty{position:relative;display:flex;align-items:center;justify-content:center;font-family:Lora,serif;font-size:36px;color:var(--gold2)}

/* recipes / reviews */
.nh-recipes{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:22px}
.nh-recipe{background:#fff;border-radius:18px;overflow:hidden;border:1px solid rgba(27,23,18,.08);height:100%}
.nh-recipe img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}
.nh-recipe div{padding:16px}.nh-recipe h3{font-size:18px}.nh-recipe p{font-size:13.5px;line-height:1.6;opacity:.75;margin:6px 0 0}
.nh-revs{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:22px}
.nh-rev{margin:0;background:#fff;border:1px solid rgba(27,23,18,.08);border-radius:18px;padding:22px;height:100%}
.nh-rev blockquote{margin:12px 0;font-size:14.5px;line-height:1.7}
.nh-rev img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;margin-bottom:10px}
.nh-rev figcaption{font-size:12.5px;opacity:.6}

.nh-ig{background:var(--g2);padding:70px 20px;text-align:center;color:var(--ivory)}

@media(max-width:820px){
  .nh-hero{padding:40px 0 80px}
  .nh-hero-grid{grid-template-columns:1fr;text-align:left}
  .nh-hero-art{height:380px;order:-1;margin-bottom:8px}
  .nh-strip-grid{grid-template-columns:1fr 1fr;gap:10px;padding-top:18px;padding-bottom:20px}
  .nh-strip-item{justify-content:center;gap:8px;font-size:12.5px;letter-spacing:.02em;white-space:nowrap;border:1px solid rgba(227,197,122,.28);border-radius:999px;padding:11px 8px;background:rgba(255,255,255,.04)}
  .nh-strip-item i{width:5px;height:5px;flex:none}
  .nh-gift-grid{grid-template-columns:1fr}
  .nh-sec{padding:60px 0}
}
@media(prefers-reduced-motion:reduce){
  .nh-rv,.nh-up,.nh-line>span{animation:none!important;transition:none!important;opacity:1!important;transform:none!important}
  .nh-cat:hover .nh-cat-arch,.nh-prod:hover{transform:none!important}
}

/* gifting cards */
.nh-gift-head{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;flex-wrap:wrap;margin-bottom:34px}
.nh-gcards{display:grid;grid-template-columns:repeat(var(--n,4),1fr);gap:22px}
.nh-gcard{background:rgba(255,255,255,.04);border:1px solid rgba(227,197,122,.22);border-radius:22px;overflow:hidden;height:100%;cursor:pointer;transition:transform .35s,border-color .35s,box-shadow .35s;display:flex;flex-direction:column}
.nh-gcard:hover{transform:translateY(-6px);border-color:rgba(227,197,122,.7);box-shadow:0 18px 36px rgba(0,0,0,.35)}
.nh-gimg{position:relative;aspect-ratio:4/3;background:#0b2a22;display:flex;align-items:center;justify-content:center;overflow:hidden}
.nh-gimg img{width:100%;height:100%;object-fit:cover;transition:transform .8s}
.nh-gcard:hover .nh-gimg img{transform:scale(1.06)}
.nh-gimg img.nh-gph{width:84px;height:84px;border-radius:50%;object-fit:cover;opacity:.9;box-shadow:0 0 0 2px rgba(227,197,122,.5)}
.nh-gcard:hover .nh-gimg img.nh-gph{transform:none}
.nh-gnum{position:absolute;top:14px;left:16px;font-family:Lora,serif;font-size:14px;color:var(--gold2);text-shadow:0 1px 6px rgba(0,0,0,.6)}
.nh-gbody{padding:20px 22px 24px;display:flex;flex-direction:column;gap:8px;flex:1}
.nh-geye{font-size:10.5px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}
.nh-gbody h3{font-size:21px;color:var(--ivory)}
.nh-gbody p{margin:0;font-size:13.5px;line-height:1.65;color:rgba(247,240,222,.72)}
.nh-gprice{margin-top:auto;color:var(--gold2);font-weight:500;font-size:14px;padding-top:6px}

/* scrolling reviews */
.nh-marq{overflow:hidden;margin-top:6px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent);mask-image:linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)}
.nh-marq-track{display:flex;gap:22px;width:max-content;animation:nhMarq linear infinite;padding:6px 0 10px}
.nh-marq:hover .nh-marq-track{animation-play-state:paused}
.nh-rev-m{width:320px;flex:none;height:auto}
@keyframes nhMarq{to{transform:translateX(calc(-50% - 11px))}}

/* stats + map */
.nh-trust{background:var(--g2);padding:80px 0 70px;color:var(--ivory);border-top:1px solid rgba(227,197,122,.18)}
.nh-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:34px 20px;text-align:center}
.nh-stat-big{font-family:Lora,serif;font-size:clamp(34px,5vw,52px);color:var(--gold2);line-height:1.1}
.nh-stat i{display:block;width:34px;height:1px;background:rgba(227,197,122,.5);margin:14px auto}
.nh-stat-l{font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:rgba(247,240,222,.75);line-height:1.6}
.nh-map-grid{display:grid;grid-template-columns:1.1fr .9fr;gap:34px;align-items:center}
.nh-map-box{max-width:520px;margin:0 auto;width:100%}
.nh-map-svg{width:100%;height:auto;display:block}
.nh-st{fill:rgba(247,240,222,.1);stroke:rgba(227,197,122,.35);stroke-width:.7;transition:fill .25s,stroke .25s;outline:none;cursor:pointer}
.nh-st.on{stroke:rgba(227,197,122,.9)}
.nh-st.sel,.nh-st:hover{stroke:#fff;stroke-width:1.3}
.nh-map-info{text-align:left}
.nh-map-big{font-family:Lora,serif;font-size:72px;line-height:1;color:var(--gold2);margin-top:10px}
.nh-map-sub{font-size:15px;color:rgba(247,240,222,.8);margin:8px 0 0}
.nh-map-hint{font-size:12.5px;color:rgba(247,240,222,.55);margin:22px 0 0}
.nh-map-wait{min-height:300px}
.nh-credit{text-align:center;font-size:11px;color:rgba(247,240,222,.4);margin:26px 0 0}
@media(max-width:980px){.nh-gcards{grid-template-columns:repeat(2,1fr)!important;max-width:none!important}}
@media(max-width:820px){.nh-map-grid{grid-template-columns:1fr}.nh-map-info{text-align:center}}
@media(max-width:520px){.nh-gcards{grid-template-columns:1fr!important}.nh-rev-m{width:270px}}
@media(prefers-reduced-motion:reduce){.nh-marq{overflow-x:auto}.nh-marq-track{animation:none!important}.nh-gcard:hover{transform:none}}

/* nutrition guide */
.nh-guide{background:linear-gradient(180deg,#f7f0de 0%,#fbf6e8 100%)}
.nh-guide-head{text-align:center;max-width:640px;margin:0 auto 26px}
.nh-guide-sub{margin:10px 0 0;color:rgba(33,29,26,.7);font-size:15px}
.nh-chips{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:860px;margin:0 auto}
.nh-chip{font:inherit;font-size:14px;padding:11px 20px;border-radius:999px;border:1px solid rgba(15,58,46,.25);background:#fff;color:#0F3A2E;cursor:pointer;transition:all .25s}
.nh-chip:hover{border-color:#C9A24B;transform:translateY(-2px)}
.nh-chip.on{background:#0F3A2E;color:#F7F0DE;border-color:#0F3A2E;box-shadow:0 8px 20px rgba(15,58,46,.25)}
.nh-caution-row{display:flex;gap:10px;align-items:flex-start;justify-content:center;max-width:620px;margin:20px auto 0;font-size:13px;color:rgba(33,29,26,.7);cursor:pointer;text-align:left}
.nh-caution-row input{margin-top:3px;accent-color:#0F3A2E}
.nh-guide-hint{text-align:center;margin:26px 0 0;color:rgba(33,29,26,.55);font-size:14px}
.nh-gres{max-width:860px;margin:26px auto 0;background:#fff;border:1px solid rgba(201,162,75,.45);border-radius:24px;padding:28px;box-shadow:0 14px 36px rgba(15,58,46,.08)}
.nh-gres h3{font-family:Lora,serif;font-size:22px;color:#0F3A2E;margin:0 0 12px}
.nh-fade{animation:nhFade .5s ease both}
@keyframes nhFade{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.nh-typing{display:flex;align-items:center;gap:6px;padding:22px 28px}
.nh-typing span{width:8px;height:8px;border-radius:50%;background:#C9A24B;animation:nhDot 1s infinite ease-in-out}
.nh-typing span:nth-child(2){animation-delay:.15s}.nh-typing span:nth-child(3){animation-delay:.3s}
.nh-typing em{margin-left:8px;font-style:normal;color:rgba(33,29,26,.6);font-size:14px}
@keyframes nhDot{0%,80%,100%{transform:scale(.6);opacity:.5}40%{transform:scale(1);opacity:1}}
.nh-why{list-style:none;margin:0 0 20px;padding:0;display:flex;flex-direction:column;gap:8px;font-size:14.5px;line-height:1.65;color:rgba(33,29,26,.8)}
.nh-why b{color:#0F3A2E}
.nh-bl{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}
.nh-bl-item{font:inherit;text-align:left;background:#fbf6e8;border:1px solid rgba(15,58,46,.12);border-radius:16px;padding:10px;cursor:pointer;display:flex;flex-direction:column;gap:6px;transition:transform .25s,border-color .25s}
.nh-bl-item:hover{transform:translateY(-3px);border-color:#C9A24B}
.nh-bl-img{aspect-ratio:1;border-radius:12px;overflow:hidden;background:#0F3A2E;display:flex;align-items:center;justify-content:center;color:#E3C57A;font-family:Lora,serif;font-size:28px}
.nh-bl-img img{width:100%;height:100%;object-fit:cover}
.nh-bl-n{font-size:13px;line-height:1.35;color:#211d1a;min-height:35px}
.nh-bl-p{font-size:13px;font-weight:500;color:#0F3A2E}.nh-bl-p small{font-weight:400;opacity:.6}
.nh-bl-add{margin:18px 0 6px;width:100%}
.nh-how{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:18px;padding-top:18px;border-top:1px dashed rgba(15,58,46,.2);font-size:14px;line-height:1.6;color:rgba(33,29,26,.8)}
.nh-how span{display:block;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#A9772F;margin-bottom:6px}
.nh-how p{margin:0 0 6px}
.nh-guide-note{max-width:700px;margin:18px auto 0;text-align:center;font-size:11.5px;line-height:1.6;color:rgba(33,29,26,.5)}
@media(max-width:700px){.nh-gres{padding:20px 16px;border-radius:20px}.nh-how{grid-template-columns:1fr}.nh-chip{padding:10px 16px;font-size:13.5px}}
@media(prefers-reduced-motion:reduce){.nh-fade{animation:none}.nh-typing span{animation:none}}
`;
