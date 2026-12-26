/* ECOM STORE — 60fps Scroll Progress, Scroll Reveal, Button Ripple & KPI Counters */
(function () {
  if (window.__ecomAnimLoaded) return;
  window.__ecomAnimLoaded = true;

  // 1. Scroll-linked progress bar (rAF scaleX)
  const bar = document.createElement("div");
  bar.id = "ecomScrollProgress";
  document.addEventListener("DOMContentLoaded", () => {
    document.body.appendChild(bar);
    let ticking = false;
    const updateBar = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateBar);
      }
    }, { passive: true });
    updateBar();

    // 2. Scroll Reveal Observer
    const targets = document.querySelectorAll(
      ".product-card, .store-product-card, .stat-card, .kpi-card, .order-card, .store-footer"
    );
    if ("IntersectionObserver" in window && targets.length) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });
      targets.forEach((el, i) => {
        el.classList.add("ecom-reveal");
        el.style.transitionDelay = Math.min(i * 45, 270) + "ms";
        io.observe(el);
      });
    }

    // 3. Button Click Ripple Effect
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn, .btn-add-cart, .btn-store-primary, .btn-primary, button[type='submit']");
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const dot = document.createElement("span");
      dot.className = "ecom-ripple-dot";
      dot.style.left = (e.clientX - rect.left - 18) + "px";
      dot.style.top = (e.clientY - rect.top - 18) + "px";
      btn.appendChild(dot);
      setTimeout(() => dot.remove(), 580);
    });

    // 4. Observe dynamic product cards rendered by Firebase
    // MutationObserver disabled for zero-lag scrolling
  });
})();
