/* ==========================================================================
   Config — edit these to personalize the site
   ========================================================================== */
const SITE_CONFIG = {
  artistName: "Meghana Reddy",
  email: "thisis.meghanacreates@gmail.com",
  instagram: "https://instagram.com/thisis_meghanacreates",
  // Commission form: sign up free at formspree.io, create a form, and paste
  // its ID here (the part after /f/ in the form's address, e.g. "xyzabcde").
  // Until it's filled in, the form shows a copy-and-email message instead.
  formspreeId: "xgaynwpz"
};

/* ==========================================================================
   Nav toggle (mobile)
   ========================================================================== */
function initNav() {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  links.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => links.classList.remove("open"))
  );
}

/* ==========================================================================
   Scroll reveal
   ========================================================================== */
function initReveal() {
  const items = document.querySelectorAll(".reveal, .brush");
  if (!items.length) return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const delay = el.classList.contains("art-card") ? (Array.from(el.parentNode.children).indexOf(el) % 2) * 120 : 0;
          setTimeout(() => el.classList.add("in-view"), delay);
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  items.forEach((el) => io.observe(el));
}

/* ==========================================================================
   Artwork rendering helpers
   ========================================================================== */
function artFillStyle(art) {
  if (art.image) {
    return `background-image: url('${art.image}');`;
  }
  return `background: linear-gradient(155deg, ${art.placeholderColor} 0%, ${shade(art.placeholderColor, -18)} 100%);`;
}

// small helper to darken a hex color for a subtle gradient
function shade(hex, percent) {
  const num = parseInt(hex.replace("#", ""), 16);
  let r = (num >> 16) + percent;
  let g = ((num >> 8) & 0x00ff) + percent;
  let b = (num & 0x0000ff) + percent;
  r = Math.max(Math.min(255, r), 0);
  g = Math.max(Math.min(255, g), 0);
  b = Math.max(Math.min(255, b), 0);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

function badgeMarkup(art) {
  if (!art.forSale) return "";
  if (art.status === "sold") return `<span class="badge sold">Sold</span>`;
  return `<span class="badge available">Available</span>`;
}

function cardMarkup(art, showPrice, i = 0) {
  const shape = (i % 6) + 1;
  return `
    <button class="art-card reveal shape-${shape}" data-id="${art.id}" aria-label="View details for ${art.title}">
      <div class="frame">
        <div class="art-fill" style="${artFillStyle(art)}"></div>
        ${badgeMarkup(art)}
      </div>
      <div class="placard">
        <h3>${art.title}</h3>
        <div class="meta">${art.medium} — ${art.size} — ${art.year}</div>
        ${showPrice && art.forSale ? `<div class="price">${art.status === "sold" ? "Sold" : art.price}</div>` : ""}
      </div>
    </button>
  `;
}

/* ==========================================================================
   Lightbox
   ========================================================================== */
function buildLightbox() {
  if (document.querySelector(".lightbox")) return;
  const lb = document.createElement("div");
  lb.className = "lightbox";
  lb.innerHTML = `
    <div class="lightbox-inner">
      <button class="lightbox-close" aria-label="Close">&times;</button>
      <div class="lightbox-art"></div>
      <h3></h3>
      <div class="meta"></div>
      <p class="desc"></p>
      <div class="lb-actions"></div>
    </div>
  `;
  document.body.appendChild(lb);
  lb.addEventListener("click", (e) => {
    if (e.target === lb) closeLightbox();
  });
  lb.querySelector(".lightbox-close").addEventListener("click", closeLightbox);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });
}

function openLightbox(art) {
  const lb = document.querySelector(".lightbox");
  lb.querySelector(".lightbox-art").setAttribute("style", artFillStyle(art));
  lb.querySelector("h3").textContent = art.title;
  lb.querySelector(".meta").textContent = `${art.medium} — ${art.size} — ${art.year}`;
  lb.querySelector(".desc").textContent = art.description || "";

  const actions = lb.querySelector(".lb-actions");
  actions.innerHTML = "";
  if (art.forSale && art.status === "available") {
    const subject = encodeURIComponent(`Purchase inquiry: ${art.title}`);
    const body = encodeURIComponent(
      `Hi, I'm interested in buying "${art.title}" (${art.price}). Could you let me know if it's still available?`
    );
    actions.innerHTML = `<a class="btn btn-primary" href="mailto:${SITE_CONFIG.email}?subject=${subject}&body=${body}">Inquire to purchase — ${art.price}</a>
      <p class="lb-email" style="width:100%">Or email ${SITE_CONFIG.email} and mention “${art.title}”.</p>`;
  } else if (art.forSale && art.status === "sold") {
    actions.innerHTML = `<span class="btn" style="opacity:.6" aria-disabled="true">Sold</span>`;
  }

  lb.classList.add("open");
}

function closeLightbox() {
  document.querySelector(".lightbox")?.classList.remove("open");
}

function wireCardClicks(container, artworks) {
  container.addEventListener("click", (e) => {
    const card = e.target.closest(".art-card");
    if (!card) return;
    const art = artworks.find((a) => a.id === card.dataset.id);
    if (art) openLightbox(art);
  });
}

/* ==========================================================================
   Gallery page
   ========================================================================== */
function initGalleryPage() {
  const grid = document.querySelector("[data-gallery-grid]");
  if (!grid) return;
  buildLightbox();

  const categories = ["All", ...new Set(ARTWORKS.map((a) => a.category))];
  const filterBar = document.querySelector("[data-filter-bar]");
  if (filterBar) {
    filterBar.innerHTML = categories
      .map((c, i) => `<button class="${i === 0 ? "active" : ""}" data-filter="${c}">${c}</button>`)
      .join("");
  }

  function render(filter) {
    const list = filter && filter !== "All" ? ARTWORKS.filter((a) => a.category === filter) : ARTWORKS;
    grid.innerHTML = list.length
      ? list.map((a, i) => cardMarkup(a, false, i)).join("")
      : `<div class="empty-state">No pieces in this category yet — check back soon.</div>`;
    initReveal();
  }

  filterBar?.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    filterBar.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    render(btn.dataset.filter);
  });

  wireCardClicks(grid, ARTWORKS);
  render("All");
}

/* ==========================================================================
   Shop page
   ========================================================================== */
function initShopPage() {
  const grid = document.querySelector("[data-shop-grid]");
  if (!grid) return;
  buildLightbox();

  const forSale = ARTWORKS.filter((a) => a.forSale);
  grid.innerHTML = forSale.length
    ? forSale.map((a, i) => cardMarkup(a, true, i)).join("")
    : `<div class="empty-state">Nothing listed for sale right now — check back soon.</div>`;

  wireCardClicks(grid, forSale);
  initReveal();
}

/* ==========================================================================
   Home page preview grid (first 4 pieces)
   ========================================================================== */
function initHomePreview() {
  const grid = document.querySelector("[data-preview-grid]");
  if (!grid) return;
  buildLightbox();
  const preview = ARTWORKS.slice(0, 4);
  grid.innerHTML = preview.map((a, i) => cardMarkup(a, false, i)).join("");
  wireCardClicks(grid, preview);
}

/* ==========================================================================
   Commission form
   ========================================================================== */
function initCommissionForm() {
  const form = document.querySelector("[data-commission-form]");
  if (!form) return;

  const status = form.querySelector(".form-status");
  const button = form.querySelector('button[type="submit"]');
  const copyBox = form.querySelector("[data-copy-box]");
  const copyText = form.querySelector("[data-copy-text]");

  const say = (text, kind) => {
    status.textContent = text;
    status.className = `form-status show ${kind}`;
  };

  const showCopyFallback = (data) => {
    const lines = [
      `Commission request from ${data.get("Name") || ""}`,
      "",
      ...[...data.entries()].map(([k, v]) => `${k}: ${v || "Not specified"}`)
    ];
    copyText.value = lines.join("\n");
    copyBox?.classList.add("show");
  };

  copyBox?.querySelector("[data-copy-message]")?.addEventListener("click", (e) => {
    copyToClipboard(copyText.value, e.currentTarget, "Copied!");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);

    if (!SITE_CONFIG.formspreeId) {
      say("Thanks! Please copy the message below and email it to me, and I'll reply within 2–3 days.", "ok");
      showCopyFallback(data);
      return;
    }

    button.disabled = true;
    say("Sending…", "ok");
    try {
      const res = await fetch(`https://formspree.io/f/${SITE_CONFIG.formspreeId}`, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: data
      });
      if (!res.ok) throw new Error(`Formspree responded ${res.status}`);
      say("Thank you, your request is on its way! I'll reply by email within 2–3 days.", "ok");
      form.reset();
      copyBox?.classList.remove("show");
    } catch (err) {
      say("Something went wrong sending the form. You can copy the message below and email it to me instead.", "err");
      showCopyFallback(data);
    } finally {
      button.disabled = false;
    }
  });
}

/* Copy text and briefly confirm on the button */
function copyToClipboard(text, button, done) {
  const original = button.textContent;
  const finish = (msg) => {
    button.textContent = msg;
    setTimeout(() => (button.textContent = original), 1800);
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => finish(done), () => finish("Select and copy"));
  } else {
    finish("Select and copy");
  }
}

/* ==========================================================================
   Contact info fill-in
   ========================================================================== */
function initContactInfo() {
  document.querySelectorAll("[data-email]").forEach((el) => {
    if (el.tagName === "A") el.href = `mailto:${SITE_CONFIG.email}`;
    else el.textContent = SITE_CONFIG.email;
  });
  document.querySelectorAll("[data-email-link]").forEach((el) => {
    el.href = `mailto:${SITE_CONFIG.email}`;
  });
  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    btn.addEventListener("click", () => copyToClipboard(SITE_CONFIG.email, btn, "Copied!"));
  });
  document.querySelectorAll("[data-instagram]").forEach((el) => {
    if (el.tagName === "A") el.href = SITE_CONFIG.instagram;
  });
  document.querySelectorAll("[data-artist-name]").forEach((el) => {
    el.textContent = SITE_CONFIG.artistName;
  });
}

/* ==========================================================================
   Footer year
   ========================================================================== */
function initFooterYear() {
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });
}

/* ==========================================================================
   Loader — fades out once the page (and its paintings) have loaded,
   or after 2.5 seconds at most so nobody waits on a slow connection
   ========================================================================== */
function initLoader() {
  const loader = document.querySelector(".loader");
  if (!loader) return;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    loader.classList.add("done");
    document.body.classList.remove("is-loading");
    setTimeout(() => loader.remove(), 900);
  };
  if (document.readyState === "complete") setTimeout(finish, 400);
  else window.addEventListener("load", () => setTimeout(finish, 300));
  setTimeout(finish, 2500);
}

/* ==========================================================================
   Nav turns solid once you scroll
   ========================================================================== */
function initScrollEffects() {
  const nav = document.querySelector(".site-nav");
  if (!nav) return;
  const banner = document.querySelector(".hero-reveal");
  const update = () => {
    const limit = banner ? banner.offsetHeight - nav.offsetHeight - 10 : 20;
    nav.classList.toggle("scrolled", window.scrollY > limit);
  };
  window.addEventListener("scroll", update, { passive: true });
  update();
}

/* ==========================================================================
   Home banner: a soft window that shows the second painting through the
   first, following the cursor. Drifts on its own on phones or when idle.
   ========================================================================== */
function initRevealBanner() {
  const stage = document.querySelector("[data-reveal]");
  if (!stage) return;
  const top = stage.querySelector(".layer.top");
  const ring = stage.querySelector(".reveal-ring");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover)").matches;
  const hint = document.querySelector(".reveal-hint");
  if (hint && !canHover) hint.textContent = "Touch the painting to look through it";

  let w = stage.clientWidth, h = stage.clientHeight;
  const baseR = () => Math.min(200, Math.max(70, Math.min(w, h) * 0.18));
  let x = w * 0.5, y = h * 0.5, r = 0;
  let tx = x, ty = y, tr = baseR() * 0.75;
  let pointerInside = false;
  let t0 = performance.now();

  new ResizeObserver(() => { w = stage.clientWidth; h = stage.clientHeight; }).observe(stage);

  const toLocal = (e) => {
    const b = stage.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  stage.addEventListener("pointermove", (e) => {
    [tx, ty] = toLocal(e);
    pointerInside = true;
    tr = baseR();
  });
  stage.addEventListener("pointerdown", (e) => {
    [tx, ty] = toLocal(e);
    pointerInside = true;
    tr = baseR() * 1.08;
  });
  // The menu sits on top of the painting, so moving onto it counts as
  // leaving. Park the blob where it was instead of letting it drift off.
  let parked = false;
  stage.addEventListener("pointerleave", (e) => {
    pointerInside = false;
    parked = !!(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(".site-nav"));
    tr = baseR() * 0.75;
  });
  const navEl = document.querySelector(".site-nav");
  navEl?.addEventListener("pointerleave", (e) => {
    if (!(e.relatedTarget && stage.contains(e.relatedTarget))) parked = false;
  });
  window.addEventListener("scroll", () => { parked = false; }, { passive: true });

  // Wobbly, uneven blob: 9 points whose distance from the centre drifts
  // independently, stretched in the direction the cursor is moving.
  const POINTS = 9;
  const seeds = Array.from({ length: POINTS }, (_, i) => ({
    speed: 0.6 + ((i * 37) % 10) / 10,
    phase: i * 1.7,
    bias: 0.9 + ((i * 53) % 7) / 30
  }));
  let vx = 0, vy = 0, lastX = x, lastY = y;

  const blobPath = (cx, cy, radius, time) => {
    const speed = Math.hypot(vx, vy);
    const stretch = Math.min(speed / 70, 0.22);
    const dir = Math.atan2(vy, vx);
    const pts = seeds.map((sd, i) => {
      const ang = (i / POINTS) * Math.PI * 2;
      const wobble = 1 + 0.12 * Math.sin(time * sd.speed + sd.phase) + 0.05 * Math.sin(time * sd.speed * 2.3 + sd.phase * 0.5);
      const along = Math.cos(ang - dir);
      const rr = radius * sd.bias * wobble * (1 + stretch * along * Math.abs(along));
      return [cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr];
    });
    // smooth closed curve through the points (Catmull-Rom -> Bezier)
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < POINTS; i++) {
      const p0 = pts[(i - 1 + POINTS) % POINTS], p1 = pts[i], p2 = pts[(i + 1) % POINTS], p3 = pts[(i + 2) % POINTS];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    return d + "Z";
  };

  const draw = (now = performance.now()) => {
    vx += ((x - lastX) - vx) * 0.1;
    vy += ((y - lastY) - vy) * 0.1;
    lastX = x; lastY = y;
    top.style.clipPath = r < 1 ? "circle(0px at 50% 50%)" : `path("${blobPath(x, y, r, now / 1000)}")`;
    ring.style.transform = `translate(${x}px, ${y}px)`;
    ring.style.opacity = pointerInside && canHover ? 1 : 0;
  };

  if (still) {
    x = w * 0.62; y = h * 0.45; r = baseR();
    draw();
    stage.addEventListener("pointermove", () => { x = tx; y = ty; r = tr; draw(); });
    return;
  }

  const tick = (now) => {
    if (!pointerInside && !parked) {
      const t = (now - t0) / 1000;
      tx = w * (0.5 + 0.28 * Math.sin(t * 0.35));
      ty = h * (0.5 + 0.22 * Math.sin(t * 0.52 + 1.3));
    }
    const k = pointerInside ? 0.18 : 0.05;
    x += (tx - x) * k;
    y += (ty - y) * k;
    r += (tr - r) * 0.08;
    draw(now);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ==========================================================================
   Boot
   ========================================================================== */
initLoader();

document.addEventListener("DOMContentLoaded", () => {
  initNav();
  initScrollEffects();
  initRevealBanner();
  initContactInfo();
  initFooterYear();
  initHomePreview();
  initGalleryPage();
  initShopPage();
  initCommissionForm();
  initReveal();
});
