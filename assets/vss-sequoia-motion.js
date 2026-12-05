/* VSS visual motion layer — no content, navigation, authentication or data mutation. */
(()=> {
  'use strict';
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const init = () => {
    /* The legacy enhancement script injects a small inline style block at DOM ready.
       Move this stylesheet after it so the unified theme remains the final visual layer. */
    const themeLink = document.querySelector('link[href*="vss-sequoia-system.css"]');
    if (themeLink) document.head.appendChild(themeLink);
    document.documentElement.classList.add('vss-motion-ready');
    if (reduce || !('IntersectionObserver' in window)) return;
    const page = document.body;
    const selectors = page.classList.contains('vss-public-page')
      ? ['main section', '.quick-card', '.card', '.value', '.initiative', '.team-card', '.contact-line']
      : page.classList.contains('vss-member-page')
        ? ['#memberPageIntro', '.panel', '.portal-feed', '.member-guide-panel', '.info-card', '.student-stat']
        : page.classList.contains('vss-admin-page')
          ? ['.page-head', '.stat', '.panel', '.login']
          : ['.intro', '.card', '.choice', '.note'];
    const nodes = [...new Set(selectors.flatMap(selector => [...document.querySelectorAll(selector)]))]
      .filter(node => !node.closest('[hidden],.hidden,[aria-hidden="true"]'));
    if (!nodes.length) return;
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('vss-in-view');
        obs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });
    nodes.forEach((node, index) => {
      node.classList.add('vss-motion-target');
      node.style.transitionDelay = (Math.min(index % 5, 4) * 45) + 'ms';
      observer.observe(node);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();