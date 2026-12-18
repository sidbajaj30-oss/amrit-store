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

      {/* GIFTING */}
      <section className="nh-gift" id="gifting">
        <div className="nh-wrap nh-gift-center">
          <R>
            <span className="nh-eyebrow">Gifting</span>
            <h2 className="nh-h2 light">Gifts that carry <em>blessings</em></h2>
            <p className="nh-gift-p">
              Festivals, weddings, a first salary, a thank-you &mdash; dry fruits are a gift that says you cared. Choose a pack, we&rsquo;ll seal it fresh.
            </p>
            <div className="nh-occ">
              {["Festivals", "Weddings", "First salary", "Thank-you"].map((o) => <span key={o}>{o}</span>)}
            </div>
            <button className="nh-btn nh-btn-gold" onClick={onGift}>
              {giftLabel} <span aria-hidden>&rarr;</span>
            </button>
          </R>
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
                <span className="nh-eyebrow dark">Customer love</span>
                <h2 className="nh-h2">What people <em>say</em></h2>
                <div style={{ marginTop: 8 }}><Stars value={avgRating} /> <span className="nh-muted">{avgRating.toFixed(1)} from {reviews.length} review{reviews.length === 1 ? "" : "s"}</span></div>
              </div>
              <button className="nh-link" onClick={() => goTo("reviews")}>Write a review &rarr;</button>
            </R>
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
        </section>
      )}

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
  .nh-strip-grid{grid-template-columns:1fr 1fr;row-gap:12px}
  .nh-gift-grid{grid-template-columns:1fr}
  .nh-sec{padding:60px 0}
}
@media(prefers-reduced-motion:reduce){
  .nh-rv,.nh-up,.nh-line>span{animation:none!important;transition:none!important;opacity:1!important;transform:none!important}
  .nh-cat:hover .nh-cat-arch,.nh-prod:hover{transform:none!important}
}
`;
