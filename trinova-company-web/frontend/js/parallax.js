(function () {
  'use strict';

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // Smart host-aware failover link for Trinova Fintech (keeps DomaiNesia URL untouched on production domain)
  (function initFintechFailoverLinks() {
    var host = (window.location && window.location.hostname) || '';
    var targetUrl = null;
    var targetLabel = null;
    if (host.indexOf('.vercel.app') !== -1) {
      targetUrl = 'https://trinova-fintech.vercel.app/';
      targetLabel = 'trinova-fintech.vercel.app';
    } else if (host.indexOf('.workers.dev') !== -1) {
      targetUrl = 'https://trinova-fintech.bahdi-isyahdhuri25.workers.dev/';
      targetLabel = 'trinova-fintech.bahdi-isyahdhuri25.workers.dev';
    }
    if (!targetUrl) return;

    function rewriteLinks() {
      var links = document.querySelectorAll('a[href*="fintech.trinovadigitama.my.id"]');
      for (var i = 0; i < links.length; i++) {
        var a = links[i];
        a.setAttribute('href', targetUrl);
        var sm = a.querySelector('small');
        if (sm && sm.textContent && sm.textContent.indexOf('fintech.trinovadigitama.my.id') !== -1) {
          sm.textContent = targetLabel;
        }
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', rewriteLinks, { once: true });
    } else {
      rewriteLinks();
    }
    window.setTimeout(rewriteLinks, 350);
    window.setTimeout(rewriteLinks, 1200);
  })();

  if (window.location && window.location.search && window.location.search.indexOf('loginBackdrop=') !== -1) return;

  var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (mqReduce && mqReduce.matches) return;

  var SPECS = [
    { sel: '.marketing .hero-section', secSel: '.marketing .hero-section', prop: '--px-bg', mode: 'hero', desktopAmp: 160, mobileAmp: 95, dir: 1 },
    { sel: '.marketing .hero-section .hero-copy', secSel: '.marketing .hero-section', prop: 'transform', mode: 'hero', desktopAmp: 36, mobileAmp: 16, dir: -1 },
    { sel: '.marketing .hero-section .preview', secSel: '.marketing .hero-section', prop: 'transform', mode: 'hero', desktopAmp: 68, mobileAmp: 28, dir: 1 },

    { sel: '.marketing .about-section .about-copy', secSel: '.marketing .about-section', prop: 'transform', mode: 'sec', desktopAmp: 24, mobileAmp: 12, dir: 1 },
    { sel: '.marketing .about-section .mission', secSel: '.marketing .about-section', prop: 'transform', mode: 'sec', desktopAmp: 44, mobileAmp: 22, dir: -1 },

    { sel: '.marketing .services-section', secSel: '.marketing .services-section', prop: '--px-bg', mode: 'sec', desktopAmp: 140, mobileAmp: 110, dir: 1 },
    { sel: '.marketing .service-grid > .division:nth-child(1)', secSel: '.marketing .services-section', prop: 'transform', mode: 'sec', desktopAmp: 14, mobileAmp: 0, dir: 1, only: 'desktop' },
    { sel: '.marketing .service-grid > .division:nth-child(2)', secSel: '.marketing .services-section', prop: 'transform', mode: 'sec', desktopAmp: 36, mobileAmp: 0, dir: -1, only: 'desktop' },
    { sel: '.marketing .service-grid > .division:nth-child(3)', secSel: '.marketing .services-section', prop: 'transform', mode: 'sec', desktopAmp: 14, mobileAmp: 0, dir: 1, only: 'desktop' },
    { sel: '.marketing .services-section .division-heading', secSel: null, prop: 'transform', mode: 'sec', desktopAmp: 0, mobileAmp: 14, dir: 1, only: 'mobile', all: true },

    { sel: '.marketing .team-section', secSel: '.marketing .team-section', prop: '--px-bg', mode: 'sec', desktopAmp: 100, mobileAmp: 72, dir: 1 },
    { sel: '.marketing .team-grid > article:nth-child(1)', secSel: '.marketing .team-section', prop: 'transform', mode: 'sec', desktopAmp: 10, mobileAmp: 0, dir: 1, only: 'desktop' },
    { sel: '.marketing .team-grid > article:nth-child(2)', secSel: '.marketing .team-section', prop: 'transform', mode: 'sec', desktopAmp: 24, mobileAmp: 0, dir: -1, only: 'desktop' },
    { sel: '.marketing .team-grid > article:nth-child(3)', secSel: '.marketing .team-section', prop: 'transform', mode: 'sec', desktopAmp: 10, mobileAmp: 0, dir: 1, only: 'desktop' },

    { sel: '.marketing .contact-section', secSel: '.marketing .contact-section', prop: '--px-bg', mode: 'sec', desktopAmp: 110, mobileAmp: 78, dir: 1 },
    { sel: '.marketing .contact-intro', secSel: '.marketing .contact-section', prop: '--px-bg', mode: 'sec', desktopAmp: 110, mobileAmp: 78, dir: 1 },
    { sel: '.marketing .contact-intro', secSel: '.marketing .contact-section', prop: 'transform', mode: 'sec', desktopAmp: 18, mobileAmp: 10, dir: 1 },
    { sel: '.marketing .contact-form', secSel: '.marketing .contact-section', prop: 'transform', mode: 'sec', desktopAmp: 24, mobileAmp: 12, dir: -1 }
  ];

  var items = [];
  var secMap = {};
  var vh = window.innerHeight || 800;
  var isMobile = (window.innerWidth || 1280) <= 780;
  var heroHeight = 560;
  var rafId = 0;
  var resizeTimer = 0;
  var hydrated = false;
  var snappedInitial = false;

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function collect() {
    items = [];
    secMap = {};
    for (var i = 0; i < SPECS.length; i++) {
      var s = SPECS[i];
      if (s.secSel && !secMap[s.secSel]) {
        var secEl = document.querySelector(s.secSel);
        if (secEl) secMap[s.secSel] = { el: secEl, center: 0, height: 1 };
      }
      var els = s.all ? document.querySelectorAll(s.sel) : [document.querySelector(s.sel)];
      for (var j = 0; j < els.length; j++) {
        var el = els[j];
        if (!el) continue;
        items.push({
          el: el,
          secSel: s.secSel,
          prop: s.prop,
          mode: s.mode,
          desktopAmp: s.desktopAmp,
          mobileAmp: s.mobileAmp,
          dir: s.dir,
          only: s.only || null,
          useSelf: !s.secSel,
          center: 0,
          height: 1,
          current: 0,
          lastWritten: null
        });
      }
    }
  }

  function measure() {
    vh = window.innerHeight || 800;
    isMobile = (window.innerWidth || 1280) <= 780;
    var scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;

    for (var k in secMap) {
      if (!Object.prototype.hasOwnProperty.call(secMap, k)) continue;
      var sec = secMap[k];
      var r = sec.el.getBoundingClientRect();
      sec.height = r.height > 1 ? r.height : 1;
      sec.center = (r.top + scrollY) + sec.height * 0.5;
    }

    if (secMap['.marketing .hero-section']) {
      heroHeight = secMap['.marketing .hero-section'].height;
    }

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.useSelf) {
        var er = it.el.getBoundingClientRect();
        var isFg = it.prop === 'transform';
        var nTop = er.top + scrollY - (isFg ? it.current : 0);
        it.height = er.height > 1 ? er.height : 1;
        it.center = nTop + it.height * 0.5;
      } else if (it.secSel && secMap[it.secSel]) {
        it.height = secMap[it.secSel].height;
        it.center = secMap[it.secSel].center;
      }
    }
  }

  function computeTarget(it, scrollY, viewCenter) {
    if (it.only === 'desktop' && isMobile) return 0;
    if (it.only === 'mobile' && !isMobile) return 0;

    var amp = isMobile ? it.mobileAmp : it.desktopAmp;
    if (!amp) return 0;

    if (it.mode === 'hero') {
      var heroDenom = Math.max(heroHeight, vh * 0.75);
      var heroT = clamp(scrollY / heroDenom, 0, 1);
      return heroT * amp * it.dir;
    }

    var denom = vh * 0.75 + it.height * 0.35;
    if (denom < 1) denom = 1;
    var t = clamp((viewCenter - it.center) / denom, -1, 1);
    return t * amp * it.dir;
  }

  function writeLayer(it, val) {
    if ((it.only === 'desktop' && isMobile) || (it.only === 'mobile' && !isMobile)) {
      if (it.lastWritten !== null) {
        it.lastWritten = null;
        if (it.prop === 'transform') {
          it.el.style.transform = '';
        } else {
          it.el.style.removeProperty(it.prop);
        }
      }
      return;
    }
    var rounded = Math.round(val * 10) / 10;
    if (rounded === it.lastWritten) return;
    it.lastWritten = rounded;
    if (it.prop === 'transform') {
      it.el.style.transform = 'translate3d(0,' + rounded + 'px,0)';
    } else {
      it.el.style.setProperty(it.prop, rounded + 'px');
    }
  }

  function step() {
    rafId = 0;
    if (!hydrated || !items.length) return;
    var scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
    var viewCenter = scrollY + vh * 0.5;
    var factor = isMobile ? 0.22 : 0.13;
    var moving = false;

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var target = computeTarget(it, scrollY, viewCenter);
      if (!snappedInitial) {
        it.current = target;
      } else {
        var diff = target - it.current;
        if (Math.abs(diff) < 0.1) {
          it.current = target;
        } else {
          it.current += diff * factor;
          moving = true;
        }
      }
      writeLayer(it, it.current);
    }

    snappedInitial = true;
    if (moving) {
      rafId = window.requestAnimationFrame(step);
    }
  }

  function requestTick() {
    if (!hydrated) return;
    if (!rafId) {
      rafId = window.requestAnimationFrame(step);
    }
  }

  function onScroll() {
    if (!hydrated) {
      hydrated = true;
      measure();
    }
    requestTick();
  }

  function onResize() {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      resizeTimer = 0;
      measure();
      requestTick();
    }, 120);
  }

  function onToggle(ev) {
    var target = ev && ev.target;
    if (target && target.classList && target.classList.contains('faq-item')) {
      window.requestAnimationFrame(function () {
        measure();
        requestTick();
      });
    }
  }

  function start() {
    collect();
    if (!items.length) return;
    measure();

    function activate() {
      hydrated = true;
      measure();
      requestTick();
    }

    if (document.readyState === 'complete') {
      window.requestAnimationFrame(activate);
    } else {
      window.addEventListener('load', function () {
        window.requestAnimationFrame(activate);
      }, { once: true });
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        measure();
        if (hydrated) requestTick();
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('toggle', onToggle, true);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!document.hidden && hydrated) {
        requestTick();
      }
    });

    if (mqReduce && mqReduce.addEventListener) {
      mqReduce.addEventListener('change', function (e) {
        if (e.matches) {
          if (rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
          }
          for (var i = 0; i < items.length; i++) {
            var it = items[i];
            it.current = 0;
            it.lastWritten = null;
            if (it.prop === 'transform') {
              it.el.style.transform = '';
            } else {
              it.el.style.removeProperty(it.prop);
            }
          }
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
