/* KHAN — site behaviour: header state, mobile nav, language menu,
   scroll reveals, counters, marquee, form handling. No dependencies. */
(function () {
  'use strict';
  var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RTL = document.documentElement.getAttribute('dir') === 'rtl';
  var LANG = document.documentElement.getAttribute('lang') || 'en';
  var AR = '٠١٢٣٤٥٦٧٨٩';

  /* ---------- header ---------- */
  var header = document.querySelector('.header');
  function onScroll() {
    if (!header) return;
    header.classList.toggle('stuck', window.scrollY > 24);
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile nav ---------- */
  var burger = document.querySelector('.burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    document.querySelectorAll('.mainnav a').forEach(function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('nav-open');
        document.body.style.overflow = '';
      });
    });
  }

  /* ---------- language menu ---------- */
  var lang = document.querySelector('.lang');
  if (lang) {
    var lbtn = lang.querySelector('.lang-btn');
    lbtn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = lang.getAttribute('data-open') === 'true';
      lang.setAttribute('data-open', open ? 'false' : 'true');
      lbtn.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
    document.addEventListener('click', function () {
      lang.setAttribute('data-open', 'false');
      lbtn.setAttribute('aria-expanded', 'false');
    });
    addEventListener('keydown', function (e) {
      if (e.key === 'Escape') lang.setAttribute('data-open', 'false');
    });
  }

  /* ---------- number formatting ---------- */
  function fmt(n) {
    var s = Math.round(n).toLocaleString('en-US');
    return LANG === 'en' ? s : s.replace(/,/g, '٬').replace(/\d/g, function (d) { return AR[+d]; });
  }

  /* ---------- reveal + counters ---------- */
  function stagger(list, step, base) {
    list.forEach(function (el, i) { el.style.setProperty('--d', ((base || 0) + i * step) + 'ms'); });
  }
  document.querySelectorAll('[data-stagger]').forEach(function (group) {
    var step = parseInt(group.getAttribute('data-stagger'), 10) || 100;
    stagger(Array.prototype.slice.call(group.children), step, 0);
  });

  var counted = new WeakSet();
  function countUp(el) {
    if (counted.has(el)) return;
    counted.add(el);
    var target = parseFloat(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    if (isNaN(target)) return;
    if (REDUCE) { el.textContent = fmt(target) + suffix; return; }
    var dur = 1600, t0 = performance.now();
    function step(t) {
      var p = Math.min(1, (t - t0) / dur);
      el.textContent = fmt(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  document.querySelectorAll('[data-count]').forEach(function (el) { el.textContent = fmt(0); });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        e.target.querySelectorAll('[data-count]').forEach(countUp);
        if (e.target.hasAttribute('data-count')) countUp(e.target);
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('[data-rv], [data-count]').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('[data-rv]').forEach(function (el) { el.classList.add('in'); });
    document.querySelectorAll('[data-count]').forEach(countUp);
  }

  /* hero reveals immediately */
  requestAnimationFrame(function () {
    document.body.classList.add('loaded');
    document.querySelectorAll('.hero [data-rv], .phead [data-rv]').forEach(function (el) { el.classList.add('in'); });
  });

  /* ---------- marquee: duplicate content so the loop is seamless ---------- */
  document.querySelectorAll('.marquee-t').forEach(function (m) {
    m.innerHTML = m.innerHTML + m.innerHTML;
  });

  /* ---------- project filter ---------- */
  var filters = document.querySelectorAll('[data-filter]');
  if (filters.length) {
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = btn.getAttribute('data-filter');
        filters.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        document.querySelectorAll('[data-cat]').forEach(function (item) {
          var show = val === 'all' || item.getAttribute('data-cat') === val;
          item.style.display = show ? '' : 'none';
        });
      });
    });
  }


  /* ---------- lightbox gallery ---------- */
  (function () {
    var groups = {};
    document.querySelectorAll('[data-lb]').forEach(function (el) {
      var g = el.getAttribute('data-lb');
      (groups[g] = groups[g] || []).push(el);
    });
    if (!Object.keys(groups).length) return;

    var box = document.createElement('div');
    box.className = 'lb';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML =
      '<button class="lb-close" aria-label="Close">&times;</button>' +
      '<button class="lb-prev" aria-label="Previous"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>' +
      '<button class="lb-next" aria-label="Next"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>' +
      '<figure></figure><span class="lb-count"></span>';
    document.body.appendChild(box);
    var fig = box.querySelector('figure');
    var count = box.querySelector('.lb-count');
    var list = [], at = 0, opener = null;

    function show(i) {
      at = (i + list.length) % list.length;
      var el = list[at];
      var img = el.querySelector('img');
      var cap = el.getAttribute('data-caption') || '';
      fig.innerHTML = (img
        ? '<img src="' + img.getAttribute('src') + '" alt="' + (img.getAttribute('alt') || '') + '">'
        : '<div class="lb-ph"><span class="fallback"></span></div>')
        + (cap ? '<figcaption>' + cap + '</figcaption>' : '');
      count.textContent = list.length > 1 ? (at + 1) + ' / ' + list.length : '';
      box.querySelector('.lb-prev').hidden = list.length < 2;
      box.querySelector('.lb-next').hidden = list.length < 2;
    }
    function open(el) {
      list = groups[el.getAttribute('data-lb')];
      opener = el;
      box.setAttribute('open', '');
      document.body.classList.add('lb-open');
      show(list.indexOf(el));
      box.querySelector('.lb-close').focus();
    }
    function close() {
      box.removeAttribute('open');
      document.body.classList.remove('lb-open');
      if (opener) opener.focus();
    }
    Object.keys(groups).forEach(function (g) {
      groups[g].forEach(function (el) { el.addEventListener('click', function () { open(el); }); });
    });
    box.querySelector('.lb-close').addEventListener('click', close);
    box.querySelector('.lb-prev').addEventListener('click', function (e) { e.stopPropagation(); show(at - 1); });
    box.querySelector('.lb-next').addEventListener('click', function (e) { e.stopPropagation(); show(at + 1); });
    box.addEventListener('click', function (e) { if (e.target === box || e.target === fig) close(); });
    addEventListener('keydown', function (e) {
      if (!box.hasAttribute('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(at + (RTL ? -1 : 1));
      if (e.key === 'ArrowLeft') show(at + (RTL ? 1 : -1));
    });
  })();

  /* ---------- before / after slider ---------- */
  document.querySelectorAll('.cmp').forEach(function (c) {
    var dragging = false;
    function set(pct) {
      pct = Math.max(0, Math.min(100, pct));
      c.style.setProperty('--pos', pct + '%');
      c.setAttribute('aria-valuenow', Math.round(pct));
    }
    function fromEvent(e) {
      var r = c.getBoundingClientRect();
      var x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      set((x / r.width) * 100);
    }
    c.addEventListener('mousedown', function (e) { dragging = true; fromEvent(e); e.preventDefault(); });
    addEventListener('mousemove', function (e) { if (dragging) fromEvent(e); });
    addEventListener('mouseup', function () { dragging = false; });
    c.addEventListener('touchstart', function (e) { dragging = true; fromEvent(e); }, { passive: true });
    c.addEventListener('touchmove', function (e) { if (dragging) fromEvent(e); }, { passive: true });
    addEventListener('touchend', function () { dragging = false; });
    c.addEventListener('keydown', function (e) {
      var now = parseFloat(c.style.getPropertyValue('--pos')) || 50;
      if (e.key === 'ArrowLeft') { set(now - 4); e.preventDefault(); }
      if (e.key === 'ArrowRight') { set(now + 4); e.preventDefault(); }
      if (e.key === 'Home') { set(0); e.preventDefault(); }
      if (e.key === 'End') { set(100); e.preventDefault(); }
    });
    set(50);
  });

  /* ---------- hero drift ----------
     The branch mark lifts and turns a little as the hero scrolls away. Slow
     and small: it should register as depth, not as an animation. */
  (function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var motif = document.querySelector('.bhero-motif');
    var bg = document.querySelector('.bhero .pattern, .bhero');
    if (!motif) return;
    var ticking = false;
    function frame() {
      var y = window.scrollY;
      if (y < 900) {
        motif.style.transform = 'translate3d(0,' + (y * 0.16).toFixed(1) + 'px,0) rotate(' + (y * 0.012).toFixed(2) + 'deg)';
        motif.style.opacity = Math.max(0, 1 - y / 760);
      }
      ticking = false;
    }
    addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(frame); }
    }, { passive: true });
    frame();
  })();

  /* ---------- search ----------
     The whole archive is a small JSON file per language, fetched the first
     time someone opens the box and then searched in the browser. Arabic and
     Kurdish are normalised so that harakat, alef variants and the Kurdish
     letters do not stop a match. */
  (function () {
    var sheet = document.getElementById('search-sheet');
    if (!sheet) return;
    var input = document.getElementById('search-input');
    var out = document.getElementById('search-results');
    /* the page tells us which index to read, so a language tag like "ckb"
       never sends a Kurdish visitor to the English archive */
    var indexUrl = sheet.getAttribute('data-index') || '/assets/search-en.json';
    var rows = null, loading = false, lastFocus = null;

    function norm(s) {
      return (s || '').toLowerCase()
        .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')  /* harakat */
        .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')                   /* alef forms */
        .replace(/[\u0649\u06CC]/g, '\u064A')                                /* ya forms */
        .replace(/[\u06A9]/g, '\u0643')                                       /* kaf */
        .replace(/[\u0629]/g, '\u0647')                                       /* ta marbuta */
        .replace(/\u200c/g, '')
        .normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    }

    function load() {
      if (rows || loading) return;
      loading = true;
      fetch(indexUrl)
        .then(function (r) { return r.json(); })
        .then(function (d) { rows = d; loading = false; run(); })
        .catch(function () { loading = false; });
    }

    function run() {
      var q = norm(input.value).trim();
      if (q.length < 2) { out.innerHTML = ''; return; }
      if (!rows) { load(); return; }
      var parts = q.split(/\s+/);
      var hits = [];
      rows.forEach(function (r) {
        var hay = norm(r.t + ' ' + r.s + ' ' + r.k + ' ' + r.m);
        var score = 0, ok = true;
        parts.forEach(function (p) {
          var i = hay.indexOf(p);
          if (i < 0) { ok = false; return; }
          score += (norm(r.t).indexOf(p) === 0 ? 40 : norm(r.t).indexOf(p) > -1 ? 20 : 5);
        });
        if (ok) hits.push({ r: r, score: score });
      });
      hits.sort(function (a, b) { return b.score - a.score; });
      if (!hits.length) {
        out.innerHTML = '<p class="search-none">' + (sheet.getAttribute('data-empty') || '') + '</p>';
        return;
      }
      out.innerHTML = hits.slice(0, 12).map(function (h) {
        return '<a class="search-hit" href="' + h.r.u + '">' +
          '<span class="k">' + h.r.k + (h.r.m ? ' &middot; ' + h.r.m : '') + '</span>' +
          '<strong>' + h.r.t + '</strong>' +
          (h.r.s ? '<em>' + h.r.s.slice(0, 110) + (h.r.s.length > 110 ? '…' : '') + '</em>' : '') +
          '</a>';
      }).join('');
    }

    function open() {
      lastFocus = document.activeElement;
      sheet.hidden = false;
      document.body.classList.add('search-on');
      load();
      setTimeout(function () { input.focus(); }, 30);
    }
    function close() {
      sheet.hidden = true;
      document.body.classList.remove('search-on');
      input.value = ''; out.innerHTML = '';
      if (lastFocus) lastFocus.focus();
    }

    document.querySelectorAll('[data-search-open]').forEach(function (b) {
      b.addEventListener('click', open);
    });
    document.querySelectorAll('[data-search-close]').forEach(function (b) {
      b.addEventListener('click', close);
    });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) close(); });
    input.addEventListener('input', run);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !sheet.hidden) close();
      if ((e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && sheet.hidden) {
        var tag = (document.activeElement.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;
        e.preventDefault(); open();
      }
    });
    out.addEventListener('keydown', function (e) {
      var links = [].slice.call(out.querySelectorAll('.search-hit'));
      var i = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (links[i + 1] || links[0]).focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (links[i - 1] || input).focus(); }
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        var first = out.querySelector('.search-hit');
        if (first) { e.preventDefault(); first.focus(); }
      }
    });
  })();

  /* ---------- map ----------
     Vector tiles from OpenFreeMap: free, no API key, no request limits. The
     style is loaded and then recoloured into KHAN's palette, so the map reads
     as one of our own drawings rather than a borrowed road atlas. Labels are
     dropped entirely, which also avoids right-to-left label shaping. */
  (function () {
    var el = document.getElementById('khan-map');
    if (!el) return;
    var data;
    try { data = JSON.parse(document.getElementById('khan-map-data').textContent); } catch (e) { return; }

    var PALETTE = {
      paper:  '#efe8da',
      land:   '#e9e1d0',
      water:  '#d6cfbd',
      green:  '#e3ddc9',
      road:   '#dcd3c0',
      roadHi: '#d2c8b2',
      build:  '#e2d9c6'
    };

    function brand(map) {
      var layers = map.getStyle().layers || [];
      layers.forEach(function (ly) {
        var id = ly.id, type = ly.type;
        try {
          if (type === 'symbol') { map.setLayoutProperty(id, 'visibility', 'none'); return; }
          if (type === 'background') { map.setPaintProperty(id, 'background-color', PALETTE.paper); return; }
          if (/water|ocean|sea|river|lake/i.test(id)) {
            if (type === 'fill') map.setPaintProperty(id, 'fill-color', PALETTE.water);
            if (type === 'line') map.setPaintProperty(id, 'line-color', PALETTE.water);
            return;
          }
          if (/park|wood|forest|grass|green|landcover|landuse/i.test(id)) {
            if (type === 'fill') map.setPaintProperty(id, 'fill-color', PALETTE.green);
            return;
          }
          if (/building/i.test(id)) {
            if (type === 'fill') {
              map.setPaintProperty(id, 'fill-color', PALETTE.build);
              map.setPaintProperty(id, 'fill-opacity', 0.9);
            }
            if (type === 'fill-extrusion') map.setLayoutProperty(id, 'visibility', 'none');
            return;
          }
          if (type === 'line') {
            map.setPaintProperty(id, 'line-color', /motorway|trunk|primary/i.test(id) ? PALETTE.roadHi : PALETTE.road);
            return;
          }
          if (type === 'fill') map.setPaintProperty(id, 'fill-color', PALETTE.land);
        } catch (e) { /* a layer that doesn't take this property — skip it */ }
      });
    }

    function marker(site, i, onPick) {
      var wrap = document.createElement('button');
      wrap.type = 'button';
      wrap.className = 'map-pinbtn';
      wrap.setAttribute('aria-label', site.title);
      wrap.style.setProperty('--i', i);
      wrap.innerHTML = '<span class="map-pin"><b>' + site.n + '</b></span>';
      wrap.addEventListener('click', function (e) { e.stopPropagation(); onPick(i, true); });
      return wrap;
    }

    function start() {
      if (typeof maplibregl === 'undefined') { el.innerHTML = ''; return; }

      var map = new maplibregl.Map({
        container: el,
        style: 'https://tiles.openfreemap.org/styles/positron',
        center: [data.center[1], data.center[0]],
        zoom: data.zoom - 0.6,
        attributionControl: false,
        scrollZoom: false,
        cooperativeGestures: true
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
      map.addControl(new maplibregl.AttributionControl({
        compact: true,
        customAttribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
      }));

      var pins = [], popup = null;
      var rows = [].slice.call(document.querySelectorAll('.map-row[data-site]'));

      function pick(i, fly) {
        pins.forEach(function (p, k) { p.el.classList.toggle('is-active', k === i); });
        rows.forEach(function (r) { r.classList.toggle('is-on', r.getAttribute('data-site') === String(i)); });
        var s = data.sites[i];
        if (!s) return;
        if (popup) popup.remove();
        popup = new maplibregl.Popup({ offset: 30, closeButton: false, className: 'khan-pop' })
          .setLngLat([s.lng, s.lat])
          .setHTML('<div class="map-pop"><div class="m">' + s.kind + ' &middot; ' + s.place + '</div>' +
                   '<h4>' + s.title + '</h4>' +
                   (s.url ? '<a href="' + s.url + '">' + data.more + ' &rarr;</a>' : '') + '</div>')
          .addTo(map);
        if (fly) map.flyTo({ center: [s.lng, s.lat], zoom: Math.max(map.getZoom(), 16), duration: 700 });
      }

      map.on('load', function () {
        brand(map);
        /* the map settles into place instead of snapping to it */
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          map.easeTo({ zoom: map.getZoom() + 0.6, duration: 1400, easing: function (t) { return 1 - Math.pow(1 - t, 3); } });
        }
        data.sites.forEach(function (s, i) {
          var node = marker(s, i, pick);
          pins.push({ el: node.firstChild, m: new maplibregl.Marker({ element: node, anchor: 'bottom' })
            .setLngLat([s.lng, s.lat]).addTo(map) });
        });
        if (data.sites.length > 1) {
          var b = new maplibregl.LngLatBounds();
          data.sites.forEach(function (s) { b.extend([s.lng, s.lat]); });
          map.fitBounds(b, { padding: 70, maxZoom: 16, duration: 1400 });
        }
      });

      rows.forEach(function (r) {
        var i = parseInt(r.getAttribute('data-site'), 10);
        if (isNaN(i)) return;
        r.addEventListener('mouseenter', function () { pick(i, false); });
        r.addEventListener('focus', function () { pick(i, false); });
        r.addEventListener('click', function (e) {
          if (window.matchMedia('(min-width:860px)').matches) { e.preventDefault(); pick(i, true); }
        });
      });
    }

    if (typeof maplibregl !== 'undefined') start();
    else {
      var s = document.getElementById('maplibre-js');
      if (s) s.addEventListener('load', start);
    }
  })();

  /* ---------- forms (Netlify Forms compatible; graceful without a backend) ---------- */
  document.querySelectorAll('form[data-ajax]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = form.querySelector('[data-note]');
      var btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.style.opacity = '.6'; }
      fetch(form.getAttribute('action') || '/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      }).then(function () {
        form.reset();
        if (note) { note.hidden = false; note.textContent = form.getAttribute('data-success'); }
      }).catch(function () {
        if (note) { note.hidden = false; note.textContent = form.getAttribute('data-error'); }
      }).finally(function () {
        if (btn) { btn.disabled = false; btn.style.opacity = ''; }
      });
    });
  });
})();
