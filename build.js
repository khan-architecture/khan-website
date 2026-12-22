#!/usr/bin/env node
/* ============================================================================
   KHAN — static site builder for the hub-and-branches ecosystem.

   KHAN is the parent platform. Six branches — Architecture, Documentation,
   Magazine, BIM, Activities, Competitions — each get their own landing page,
   sub-navigation, colour and motif, while sharing one set of components.

   No dependencies. Reads JSON from /content, writes static HTML to /dist.
   Run:  node build.js        (add --serve to preview on http://localhost:8080)
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');
const LANGS = ['en', 'ku', 'ar'];
const RTL = { en: false, ku: true, ar: true };
const LANG_NAME = { en: 'English', ku: 'کوردی', ar: 'العربية' };
const LANG_SHORT = { en: 'EN', ku: 'KU', ar: 'AR' };
const HTML_LANG = { en: 'en', ku: 'ckb', ar: 'ar' };

/* ---------------------------------------------------------------- content */
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', p), 'utf8'));
const settings = read('settings.json');
/* Absolute origin, used for canonical tags, hreflang, Open Graph and the sitemap. */
const SITE = ((settings.site && settings.site.url) || '').replace(/\/+$/, '');
const ui = read('ui.json');
const branches = read('branches.json').items;
const BR = {}; branches.forEach(b => { BR[b.slug] = b; });
/* Look a top-level nav label up by slug — never by index, because the
   branch list changes length when a branch is added. */
/* Branch colour variables are generated from content/branches.json, so a
   colour changed in the admin panel reaches the site and a new branch can
   never fall back to the parent brand by accident. */
const BRANCH_VARS = branches.map(b =>
  `.br-${b.slug}{--brand:${b.color.hero};--brand-accent:${b.color.accent};` +
  `--brand-ink:${b.color.ink};--brand-soft:${b.color.soft}}`).join('');

/* A branch section's label, looked up by slug. Never index into b.nav: the
   list changes length whenever a section is added or removed. */
function sec(b, slug) {
  const n = (b.nav || []).find(x => x.slug === slug);
  return n ? n.label : { en: slug, ku: slug, ar: slug };
}

function navLabel(slug) {
  const n = ui.nav.find(x => x.slug === slug);
  return n ? n.label : { en: slug, ku: slug, ar: slug };
}
const projects = read('projects.json').items;
const news = read('news.json').items.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
const publications = read('publications.json').items;
const articles = read('articles.json').items.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
const events = read('events.json').items.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
const competitions = read('competitions.json').items;
const records = read('records.json').items;
const services = read('services.json').items;
const timeline = read('timeline.json').items;
const indexes = read('pages/indexes.json');
const page = n => read('pages/' + n + '.json');

/* ---------------------------------------------------------------- helpers */
function t(node, lang) {
  if (node == null) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  return node[lang] != null ? node[lang] : (node.en != null ? node.en : '');
}
const S = (key, lang) => t(ui.strings[key], lang);
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function url(lang, p) {
  p = (p || '').replace(/^\/+|\/+$/g, '');
  return '/' + lang + (p ? '/' + p : '') + '/';
}
const asset = p => '/assets/' + p.replace(/^\/+/, '');
function fmtNum(n, lang) {
  const s = Number(n).toLocaleString('en-US');
  return lang === 'en' ? s : s.replace(/,/g, '٬').replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
}
function fmtDate(iso, lang, opts) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00Z');
  const loc = lang === 'en' ? 'en-GB' : 'ar';
  try {
    return new Intl.DateTimeFormat(loc, Object.assign(
      { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }, opts || {})).format(d);
  } catch (e) { return iso; }
}
function dateRange(a, b, lang) {
  if (!b) return fmtDate(a, lang);
  const sameMonth = a.slice(0, 7) === b.slice(0, 7);
  return sameMonth
    ? fmtDate(a, lang, { month: undefined, year: undefined }).replace(/\D*$/, '') + '–' + fmtDate(b, lang)
    : fmtDate(a, lang) + ' – ' + fmtDate(b, lang);
}

/* ---------------------------------------------------------------- assets */
/* The official KHAN artwork, converted from the supplied .eps to vector SVG.
   Both use fill="currentColor", so CSS decides the colour. */
const MARK = fs.readFileSync(path.join(ROOT, 'src/img/mark.svg'), 'utf8');
const WORDMARK = fs.readFileSync(path.join(ROOT, 'src/img/wordmark.svg'), 'utf8');
const MOTIF = {};
branches.forEach(b => {
  MOTIF[b.slug] = fs.readFileSync(path.join(ROOT, 'src/img/motifs', b.motif + '.svg'), 'utf8');
});
const ICON = {
  arrow: '<svg class="ar" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4h4l2 5-2.5 1.5a12 12 0 0 0 6 6L15 14l5 2v4a1 1 0 0 1-1 1A17 17 0 0 1 3 5a1 1 0 0 1 1-1Z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/></svg>',
  arch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 21V11a8 8 0 0 1 16 0v10"/><path d="M9 21v-9a3 3 0 0 1 6 0v9"/></svg>',
  reuse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 9a8 8 0 0 1 13-3l3 3"/><path d="M20 15a8 8 0 0 1-13 3l-3-3"/><path d="M20 3v6h-6M4 21v-6h6"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 20c0-9 6-15 16-15 0 10-6 16-16 15Z"/><path d="M9 15c2-3 5-5 8-6"/></svg>',
  people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5.5a3.2 3.2 0 0 1 0 6M18 20a5.8 5.8 0 0 0-2-4.3"/></svg>',
  open: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 14h8"/></svg>',
  survey: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M3 8V4h4M21 8V4h-4M3 16v4h4M21 16v4h-4"/><circle cx="12" cy="12" r="2.4"/></svg>',
  cube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8 20.5 7v10L12 21.2 3.5 17V7Z"/><path d="M3.5 7 12 11.4 20.5 7M12 11.4V21.2"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 9 4.5-9 4.5-9-4.5Z"/><path d="m3 12.2 9 4.5 9-4.5M3 16.6l9 4.5 9-4.5"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 6v6c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6Z"/><path d="m9 12 2.2 2.2L15.5 10"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 8.5h3.4L8 6h8l1.6 2.5H21v11H3Z"/><circle cx="12" cy="13.5" r="3.4"/></svg>',
  map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 6-2.5 6 2.5 6-2.5v14L15 20l-6-2.5L3 20Z"/><path d="M9 3.5v14M15 6v14"/></svg>',
  archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="4" width="18" height="4.6" rx="1"/><path d="M5 8.6V20h14V8.6M10 12.5h4"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10.5 5 8.4 4.3 4 4.3V18c4.4 0 6.5.7 8 2.2 1.5-1.5 3.6-2.2 8-2.2V4.3c-4.4 0-6.5.7-8 2.2Z"/><path d="M12 6.5v13.7"/></svg>',
  pinSolid: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 21V11a8 8 0 0 1 16 0v10h-6v-8a2 2 0 0 0-4 0v8Z"/></svg>',
  compare: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6 4 12l5 6M15 6l5 6-5 6"/></svg>',
  globe: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18Z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.7c0-.9.3-1.6 1.6-1.6h1.6V4.2c-.3 0-1.3-.1-2.4-.1-2.4 0-4.1 1.5-4.1 4.2v2.5H7.4V14h2.8v8z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.9 8.7H3.6V21h3.3zM5.3 3a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8M21 13.9c0-3.2-1.7-4.7-4-4.7-1.8 0-2.7 1-3.1 1.7V8.7h-3.3V21h3.3v-6.6c0-1.5.8-2.3 2-2.3s1.8.8 1.8 2.3V21H21z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12s0-3-.4-4.4a2.6 2.6 0 0 0-1.8-1.8C18.3 5.4 12 5.4 12 5.4s-6.3 0-7.8.4a2.6 2.6 0 0 0-1.8 1.8C2 9 2 12 2 12s0 3 .4 4.4a2.6 2.6 0 0 0 1.8 1.8c1.5.4 7.8.4 7.8.4s6.3 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8C22 15 22 12 22 12M10 15.2V8.8l5.2 3.2z"/></svg>'
};

/* ---------------------------------------------------------------- image size
   Reading each image's real pixel size at build time lets every <img> carry
   width and height, so the browser reserves the right space and the page does
   not jump as pictures arrive. No dependencies: just the file headers. */
const DIM_CACHE = {};
function dims(src) {
  if (!src) return null;
  if (src in DIM_CACHE) return DIM_CACHE[src];
  let out = null;
  try {
    const rel = src.replace(/^\/assets\//, '');
    const file = path.join(ROOT, 'src', rel);
    const b = fs.readFileSync(file);
    if (b[0] === 0x89 && b[1] === 0x50) {
      out = { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };           // PNG
    } else if (b[0] === 0xFF && b[1] === 0xD8) {                         // JPEG
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xFF) { i++; continue; }
        const m = b[i + 1];
        if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) {
          out = { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
          break;
        }
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch (e) { out = null; }
  DIM_CACHE[src] = out;
  return out;
}

/* ---------------------------------------------------------------- issues
   The printed magazine, shown as what it is: four covers on a shelf. */
const ISSUES = {
  eyebrow: { en: 'In print', ku: 'چاپکراو', ar: 'مطبوعة' },
  title:   { en: 'Three issues in print. The fourth is ready.',
             ku: 'سێ ژمارە چاپ کراون. چوارەم ئامادەیە.',
             ar: 'ثلاثة أعداد مطبوعة. والرابع جاهز.' },
  lede:    { en: 'Khan Magazine is written and published in Kurdish, because the language of architecture should exist in our own.',
             ku: 'گۆڤاری خان بە کوردی دەنووسرێت و بڵاو دەکرێتەوە، چونکە زاراوەی تەلارسازی دەبێت بە زمانی خۆمان هەبێت.',
             ar: 'تُكتب مجلة خان وتُنشر بالكردية، لأن لغة العمارة ينبغي أن توجد بلغتنا.' },
  items: [
    { n: '01', ready: false }, { n: '02', ready: false },
    { n: '03', ready: false }, { n: '04', ready: true }
  ],
  ready: { en: 'Ready for print', ku: 'ئامادەی چاپ', ar: 'جاهز للطبع' },
  issue: { en: 'Issue', ku: 'ژمارە', ar: 'العدد' }
};

function issuesShelf(lang) {
  const covers = ISSUES.items.map((it, i) => {
    const img = `/assets/img/uploads/khan-magazine-issue-${i + 1}.jpg`;
    const alt = t(ISSUES.issue, lang) + ' ' + it.n;
    return `<figure class="issue" data-rv style="--d:${i * 110}ms">
      <div class="issue-pic">${picture(img, sizeAttr(img) + ' loading="lazy" decoding="async"', alt, '(max-width: 860px) 44vw, 260px')}</div>
      <figcaption><span class="n">${esc(t(ISSUES.issue, lang))} ${esc(it.n)}</span>${
        it.ready ? `<span class="issue-tag">${esc(t(ISSUES.ready, lang))}</span>` : ''}</figcaption>
    </figure>`;
  }).join('');
  return `<section class="sec" style="padding-top:0"><div class="wrap">
    ${secHead({ eyebrow: ISSUES.eyebrow, title: ISSUES.title, lede: ISSUES.lede }, lang,
      `<a class="btn btn-ghost" href="${url(lang, 'magazine/issues')}">${esc(t(sec(BR.magazine, 'issues'), lang))}${ICON.arrow}</a>`)}
    <div class="shelf">${covers}</div>
  </div></section>`;
}

/* ---------------------------------------------------------------- doc intro
   What the Documentation branch is, in three sentences, before the map. */
const DOC_INTRO = {
  eyebrow: { en: 'What this branch does', ku: 'ئەم لقە چی دەکات', ar: 'ما يقوم به هذا الفرع' },
  title: {
    en: 'Before a building is repaired, it is recorded.',
    ku: 'پێش ئەوەی بینایەک نۆژەن بکرێتەوە، تۆمار دەکرێت.',
    ar: 'قبل أن يُرمَّم مبنى، يُوثَّق.'
  },
  paras: {
    en: [
      'We measure on site, photograph every elevation, and build three-dimensional models — so that what we know about a building outlives the fabric itself.',
      'Each record holds the drawings a conservation team can work from: plans, sections, elevations and a model, all made to conservation standard and kept open to researchers.',
      'The map below shows where these buildings stand. Open any one of them to see its survey, its drawings and its model.'
    ],
    ku: [
      'لە شوێنەکەدا پێوانە دەکەین، هەموو ڕوویەک وێنە دەگرین و مۆدێلی سێ ڕەهەندی دروست دەکەین — تاکو ئەو زانیارییەی دەربارەی بینایەک هەمانە لە خودی پێکهاتەکەی زیاتر بمێنێتەوە.',
      'هەر تۆمارێک ئەو نەخشانە هەڵدەگرێت کە تیمێکی پاراستن دەتوانێت لەسەریان کار بکات: پلان، بڕگە، ڕووەکان و مۆدێلێک، هەموویان بە ستانداردی پاراستن و کراوە بۆ توێژەران.',
      'نەخشەی خوارەوە پیشان دەدات ئەم بینایانە لە کوێن. هەر یەکێکیان بکەرەوە بۆ بینینی پشکنین و نەخشە و مۆدێلەکەی.'
    ],
    ar: [
      'نقيس في الموقع، ونصوّر كل واجهة، ونبني نماذج ثلاثية الأبعاد — ليبقى ما نعرفه عن المبنى أطول من نسيجه ذاته.',
      'يحمل كل سجل الرسومات التي يعمل عليها فريق الحفاظ: مخططات ومقاطع وواجهات ونموذج، كلها وفق معايير الحفاظ ومتاحة للباحثين.',
      'تُظهر الخريطة أدناه أين تقف هذه المباني. افتح أياً منها لترى مسحها ورسوماتها ونموذجها.'
    ]
  }
};

function docIntro(lang) {
  const ps = (DOC_INTRO.paras[lang] || DOC_INTRO.paras.en)
    .map((p, i) => `<p data-rv style="--d:${i * 90}ms">${esc(p)}</p>`).join('');
  return `<section class="sec" style="padding-top:0"><div class="wrap">
    ${secHead({ eyebrow: DOC_INTRO.eyebrow, title: DOC_INTRO.title }, lang)}
    <div class="rt doc-intro">${ps}</div>
  </div></section>`;
}

/* ---------------------------------------------------------------- map
   One quiet, label-light basemap with numbered KHAN pins and a list beside it.
   Buildings without coordinates are simply left off the map, never guessed. */
const MAP_UI = {
  eyebrow: { en: 'The archive on the ground', ku: 'ئەرشیفەکە لەسەر زەوی', ar: 'الأرشيف على الأرض' },
  title:   { en: 'Where these buildings stand', ku: 'ئەم بینایانە لە کوێن', ar: 'أين تقف هذه المباني' },
  pending: { en: 'Location being confirmed', ku: 'شوێنەکە پشتڕاست دەکرێتەوە', ar: 'يجري تأكيد الموقع' },
  all:     { en: 'All buildings', ku: 'هەموو بیناکان', ar: 'كل المباني' }
};

function mapBlock(lang, o) {
  o = o || {};
  const pinned = records.filter(r => r.coords && r.coords.lat != null && r.coords.lng != null);
  const rows = records.map((r, i) => {
    const on = pinned.indexOf(r) > -1;
    const n = on ? String(pinned.indexOf(r) + 1).padStart(2, '0') : '--';
    return `<a class="map-row${on ? '' : ' is-off'}" href="${url(lang, 'documentation/buildings/' + r.slug)}"
        data-site="${on ? pinned.indexOf(r) : ''}">
        <span class="n">${n}</span>
        <span class="t"><strong>${esc(t(r.title, lang))}</strong>
        <em>${esc(on ? t(r.place, lang) : t(MAP_UI.pending, lang))}</em></span>
        ${ICON.arrow}</a>`;
  }).join('');

  const sites = pinned.map((r, i) => ({
    n: String(i + 1).padStart(2, '0'),
    lat: r.coords.lat, lng: r.coords.lng,
    title: t(r.title, lang), kind: t(r.kind, lang), place: t(r.place, lang),
    url: url(lang, 'documentation/buildings/' + r.slug)
  }));
  const payload = JSON.stringify({
    center: [36.1911, 44.0092], zoom: 14, sites: sites,
    more: t(ui.strings.viewRecord, lang)
  }).replace(/</g, '\\u003c');

  return `<section class="sec${o.full ? '' : ' sec-tight'}"><div class="wrap">
    ${o.full ? '' : secHead({ eyebrow: MAP_UI.eyebrow, title: MAP_UI.title }, lang,
      `<a class="btn btn-ghost" href="${url(lang, 'documentation/map')}">${esc(t(sec(BR.documentation, 'map'), lang))}${ICON.arrow}</a>`)}
    <div class="map-shell" data-rv>
      <div class="map-wrap">
        <div id="khan-map" role="application" aria-label="${esc(t(MAP_UI.title, lang))}"></div>
      </div>
      <div class="map-list">${rows}</div>
    </div>
    <script type="application/json" id="khan-map-data">${payload}</script>
  </div></section>`;
}

/* ---------------------------------------------------------------- explore */
/* Each documented building carries its own 3D model and virtual tour, instead
   of them living in separate sections. `access` is "free" or "members"; the
   members state is the hook for charging later, and today it simply says so. */
const EXPLORE_UI = {
  heading: { en: 'Explore this building', ku: 'ئەم بینایە بگەڕێ', ar: 'استكشف هذا المبنى' },
  eyebrow: { en: 'Model, tour & drawings', ku: 'مۆدێل، گەشت و نەخشە', ar: 'نموذج وجولة ورسومات' },
  open:    { en: 'Open', ku: 'بیکەرەوە', ar: 'افتح' },
  get:     { en: 'Download', ku: 'دایبگرە', ar: 'نزّل' },
  soon:    { en: 'In preparation', ku: 'لە ئامادەکردندایە', ar: 'قيد الإعداد' },
  free:    { en: 'Free', ku: 'بێبەرامبەر', ar: 'مجاني' },
  members: { en: 'Members', ku: 'ئەندامان', ar: 'للأعضاء' },
  ask:     { en: 'Request access', ku: 'داوای دەستگەیشتن بکە', ar: 'اطلب الوصول' }
};

function exploreBlock(r, lang) {
  const list = r.explore || [];
  if (!list.length) return '';
  const cards = list.map((x, i) => {
    const icon = x.type === 'tour' ? ICON.camera : (x.type === 'drawings' ? ICON.doc : ICON.cube);
    const live = !!(x.url && x.url.trim());
    const paid = x.access === 'members';
    const badge = `<span class="ex-badge${paid ? ' is-paid' : ''}">${esc(t(paid ? EXPLORE_UI.members : EXPLORE_UI.free, lang))}</span>`;
    const action = live
      ? `<a class="btn btn-primary" href="${esc(x.url)}"${x.type === 'drawings' ? ' download' : (/^https?:/.test(x.url) ? ' target="_blank" rel="noopener"' : '')}>${esc(t(x.type === 'drawings' ? EXPLORE_UI.get : EXPLORE_UI.open, lang))}${ICON.arrow}</a>`
      : (paid
        ? `<a class="btn btn-ghost" href="${url(lang, 'contact')}">${esc(t(EXPLORE_UI.ask, lang))}${ICON.arrow}</a>`
        : `<span class="ex-soon">${esc(t(EXPLORE_UI.soon, lang))}</span>`);
    return `<div class="ex-card${live ? ' is-live' : ''}" data-rv style="--d:${i * 110}ms">
      <span class="ico">${icon}</span>
      <div class="ex-head"><h3>${esc(t(x.title, lang))}</h3>${badge}</div>
      <p>${esc(t(x.note, lang))}</p>
      <div class="ex-act">${action}</div>
    </div>`;
  }).join('');
  return `<section class="sec" style="padding-top:0"><div class="wrap">
    ${secHead({ eyebrow: EXPLORE_UI.eyebrow, title: EXPLORE_UI.heading }, lang)}
    <div class="ex-grid">${cards}</div>
  </div></section>`;
}

/* ---------------------------------------------------------------- partials */
/* Serve WebP where a sibling file exists and fall back to the original, so
   the drawings arrive at about half the weight without anyone losing a photo. */
const PIC_WIDTHS = [640, 1000, 1600];
function picture(src, attrs, alt, sizes) {
  const onDisk = p => fs.existsSync(path.join(ROOT, 'src', p.replace(/^\/assets\//, '')));
  const base = src.replace(/\.(jpe?g|png)$/i, '');
  const img = `<img src="${esc(src)}" alt="${esc(alt || '')}"${attrs}>`;
  if (base === src) return img;

  /* every width we actually generated, so a phone never downloads a print-size drawing */
  const set = PIC_WIDTHS
    .map(w => ({ w: w, p: `${base}-${w}.webp` }))
    .filter(x => onDisk(x.p))
    .map(x => `${esc(x.p)} ${x.w}w`);
  const full = base + '.webp';
  if (onDisk(full)) {
    const d = dims(src);
    set.push(`${esc(full)}${d ? ' ' + d.w + 'w' : ''}`);
  }
  if (!set.length) return img;

  return `<picture><source srcset="${set.join(', ')}" sizes="${esc(sizes || '(max-width: 860px) 100vw, min(1270px, 92vw)')}" type="image/webp">${img}</picture>`;
}

function sizeAttr(src) {
  const d = dims(src);
  return d ? ` width="${d.w}" height="${d.h}"` : '';
}

function media(image, ratio, alt) {
  const cls = 'ph ' + (ratio || 'r-4-3');
  if (image) {
    const d = dims(image);
    const size = d ? ` width="${d.w}" height="${d.h}"` : '';
    return `<div class="${cls}">${picture(image, size + ' loading="lazy" decoding="async"', alt || '')}</div>`;
  }
  return `<div class="${cls}" role="img" aria-label="${esc(alt || '')}"><span class="fallback"></span></div>`;
}

function header(lang, current, alt, branch) {
  const navItems = ui.nav.map(n => {
    const active = n.slug === current ? ' aria-current="page"' : '';
    return `<li><a href="${url(lang, n.slug)}"${active}>${esc(t(n.label, lang))}</a></li>`;
  }).join('');
  const langLinks = LANGS.map(l => {
    const href = (alt && alt[l]) || url(l, '');
    return `<a href="${href}" lang="${HTML_LANG[l]}"${l === lang ? ' aria-current="true"' : ''}>${esc(LANG_NAME[l])}</a>`;
  }).join('');
  const chip = branch
    ? `<a class="branch-chip" href="${url(lang, branch.slug)}">${MOTIF[branch.slug]}<span>${esc(t(branch.name, lang))}</span></a>`
    : '';
  return `
<header class="header">
  <div class="wrap header-in">
    <div class="brand-lockup">
      <a class="brand" href="${url(lang, '')}" aria-label="KHAN">
        <span class="wm">${WORDMARK}</span>
        <span class="tl">${esc(t(settings.brand.tagline, lang))}</span>
      </a>
      ${chip}
    </div>
    <nav class="mainnav" aria-label="Main">
      <div style="width:100%">
        <ul>${navItems}</ul>
        <a class="btn m-donate" href="${url(lang, 'donate')}">${esc(S('donate', lang))}${ICON.arrow}</a>
      </div>
    </nav>
    <div class="head-actions">
      <div class="lang" data-open="false">
        <button class="lang-btn" type="button" aria-expanded="false" aria-haspopup="true">
          ${ICON.globe}<span>${esc(LANG_SHORT[lang])}</span>
        </button>
        <div class="lang-menu" role="menu">${langLinks}</div>
      </div>
      <button class="search-btn" type="button" aria-label="${esc(S('search', lang))}" data-search-open>
        ${ICON.search}
      </button>
      <a class="btn btn-primary donate-btn" href="${url(lang, 'donate')}">${esc(S('donate', lang))}</a>
      <button class="burger" type="button" aria-expanded="false" aria-label="${esc(S('menu', lang))}"><i></i><i></i><i></i></button>
    </div>
  </div>
</header>
<div class="search-sheet" id="search-sheet" hidden data-empty="${esc(S('searchEmpty', lang))}" data-index="${asset('search-' + lang + '.json')}">
  <div class="search-panel" role="dialog" aria-modal="true" aria-label="${esc(S('search', lang))}">
    <div class="search-top">
      ${ICON.search}
      <input type="search" id="search-input" autocomplete="off" spellcheck="false"
             placeholder="${esc(S('searchPlaceholder', lang))}" aria-label="${esc(S('search', lang))}">
      <button type="button" class="search-close" data-search-close aria-label="${esc(S('close', lang))}">&times;</button>
    </div>
    <div class="search-results" id="search-results" role="listbox" aria-label="${esc(S('search', lang))}"></div>
    <div class="search-foot">${esc(S('searchHint', lang))}</div>
  </div>
</div>`;
}

function subnav(lang, branch, currentSection) {
  if (!branch) return '';
  const items = branch.nav.map(n => {
    const active = n.slug === currentSection ? ' aria-current="page"' : '';
    return `<a href="${url(lang, branch.slug + '/' + n.slug)}"${active}>${esc(t(n.label, lang))}</a>`;
  }).join('');
  const overview = currentSection === '' ? ' aria-current="page"' : '';
  return `<nav class="subnav" aria-label="${esc(t(branch.name, lang))}">
    <div class="wrap subnav-in">
      <a class="home" href="${url(lang, '')}">${ICON.home}<span>${esc(S('backToHub', lang))}</span></a>
      <a href="${url(lang, branch.slug)}"${overview}>${esc(t(branch.name, lang))}</a>
      ${items}
    </div></nav>`;
}

function footer(lang) {
  const brNav = branches.map(b => `<li><a href="${url(lang, b.slug)}">${esc(t(b.name, lang))}</a></li>`).join('');
  const orgNav = ui.footerNav.map(n => `<li><a href="${url(lang, n.slug)}">${esc(t(n.label, lang))}</a></li>`)
    .concat([`<li><a href="${url(lang, 'about')}">${esc(t(navLabel('about'), lang))}</a></li>`]).join('');
  const socials = settings.social.map(s =>
    `<a href="${esc(s.url)}" aria-label="${esc(s.name)}" rel="noopener" target="_blank">${ICON[s.icon] || ''}</a>`).join('');
  const c = settings.contact;
  return `
<footer class="footer">
  <div class="wrap">
    <div class="fgrid">
      <div>
        <a class="brand" href="${url(lang, '')}" aria-label="KHAN">
          <span class="wm">${WORDMARK}</span>
          <span class="tl">${esc(t(settings.brand.tagline, lang))}</span></a>
        <p class="about">${esc(t(settings.brand.shortDescription, lang))}</p>
        <div class="socials">${socials}</div>
      </div>
      <div><h4>${esc(S('branches', lang))}</h4><ul>${brNav}</ul></div>
      <div><h4>${esc(S('organization', lang))}</h4><ul>${orgNav}</ul></div>
      <div><h4>${esc(S('getInTouch', lang))}</h4><ul>
        <li><a href="mailto:${esc(c.email)}" dir="ltr">${esc(c.email)}</a></li>
        <li><a href="tel:${esc(c.phone.replace(/\s/g, ''))}" dir="ltr">${esc(c.phone)}</a></li>
        <li>${esc(t(c.address, lang))}</li>
        <li>${esc(t(c.hours, lang))}</li>
      </ul></div>
    </div>
    <div class="fbot">
      <span>© ${new Date().getFullYear()} KHAN. ${esc(S('rights', lang))}</span>
      <span>${esc(t(settings.legal.registration, lang))}</span>
    </div>
  </div>
</footer>`;
}

/* ---------------------------------------------------------- structured data
   JSON-LD tells Google what a page *is*, not just what it says — so a building
   can appear as a place with coordinates and an article with its author and date. */
const ORG_ID = SITE + '/#organization';
function orgNode(lang) {
  return {
    '@type': ['Organization', 'NGO'], '@id': ORG_ID,
    name: 'KHAN', alternateName: t(settings.brand.tagline, lang),
    url: SITE + url(lang, ''),
    logo: SITE + asset('img/logo.svg'),
    description: t(settings.brand.shortDescription, lang),
    email: settings.contact.email,
    telephone: settings.contact.phone,
    address: { '@type': 'PostalAddress', addressLocality: 'Erbil', addressRegion: 'Kurdistan Region', addressCountry: 'IQ' },
    sameAs: settings.social.map(s => s.url).filter(u => u && !/^https?:\/\/(www\.)?(instagram|facebook|linkedin|youtube)\.com\/?$/.test(u))
  };
}
function crumbs(lang, trail) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((c, i) => ({
      '@type': 'ListItem', position: i + 1, name: c.name, item: SITE + c.url
    }))
  };
}
function jsonld(nodes) {
  const graph = nodes.filter(Boolean);
  if (!graph.length) return '';
  return `\n<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
    .replace(/</g, '\\u003c')}</script>`;
}

function layout(o) {
  const lang = o.lang;
  const dir = RTL[lang] ? 'rtl' : 'ltr';
  const self = (o.alt && o.alt[lang]) || url(lang, '');
  /* a page with a picture of its own shares that; everything else shares the house card */
  const shareImg = SITE + (o.share
    ? (o.share.charAt(0) === '/' ? o.share : asset(o.share))
    : asset('img/share.jpg'));
  const alts = LANGS.map(l => `<link rel="alternate" hreflang="${HTML_LANG[l]}" href="${SITE + ((o.alt && o.alt[l]) || url(l, ''))}">`).join('\n  ')
    + `\n  <link rel="alternate" hreflang="x-default" href="${SITE + url('en', '')}">`
    + `\n  <link rel="canonical" href="${SITE + self}">`
    + `\n  <meta property="og:url" content="${SITE + self}">`
    + `\n  <meta property="og:site_name" content="KHAN">`
    + `\n  <meta property="og:locale" content="${HTML_LANG[lang]}">`;
  const cls = ['hero-dark'].concat(o.branch ? ['br-' + o.branch.slug] : []).join(' ');
  return `<!DOCTYPE html>
<html lang="${HTML_LANG[lang]}" dir="${dir}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(o.title)}</title>
  <meta name="description" content="${esc(o.description || '')}">
  <meta property="og:title" content="${esc(o.title)}">
  <meta property="og:description" content="${esc(o.description || '')}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="KHAN">
  <meta property="og:url" content="${esc(SITE + self)}">
  <meta property="og:locale" content="${esc(HTML_LANG[lang].replace('-', '_'))}">
  <meta property="og:image" content="${esc(shareImg)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="KHAN — Knowledge of Heritage, Architecture and Nature">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(o.title)}">
  <meta name="twitter:description" content="${esc(o.description || '')}">
  <meta name="twitter:image" content="${esc(shareImg)}">
  <meta name="theme-color" content="${esc(o.branch ? o.branch.color.hero : '#510400')}">
  <link rel="icon" href="${asset('img/favicon.svg')}" type="image/svg+xml">
  ${alts}
  <link rel="preload" href="${asset('fonts/outfit-latin-700-normal.woff2')}" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${asset('fonts/poppins-latin-400-normal.woff2')}" as="font" type="font/woff2" crossorigin>${lang === 'en' ? '' : `
  <link rel="preload" href="${asset('fonts/noto-kufi-arabic-arabic-400-normal.woff2')}" as="font" type="font/woff2" crossorigin>`}
  <link rel="stylesheet" href="${asset('css/site.css')}">
  <style>${BRANCH_VARS}</style>${o.leaflet ? `
  <link rel="stylesheet" href="${asset('vendor/maplibre/maplibre-gl.css')}">` : ''}${jsonld([
    orgNode(lang),
    { '@type': 'WebPage', '@id': SITE + self + '#page', url: SITE + self, name: o.title,
      description: o.description || '', inLanguage: HTML_LANG[lang], isPartOf: { '@id': ORG_ID } }
  ].concat(o.schema || []))}
</head>
<body class="${cls}">
<a class="skip" href="#main">${esc(S('skipToContent', lang))}</a>
${header(lang, o.current, o.alt, o.branch)}
<main id="main">
${o.body}
</main>
${footer(lang)}${o.leaflet ? `
<script id="maplibre-js" src="${asset('vendor/maplibre/maplibre-gl.js')}" defer></script>` : ''}
<script src="${asset('js/site.js')}" defer></script>
</body>
</html>`;
}

/* ---------------------------------------------------------------- pieces */
function btn(link, lang, cls) {
  if (!link || !link.label) return '';
  return `<a class="btn ${cls}" href="${url(lang, link.url)}">${esc(t(link.label, lang))}${ICON.arrow}</a>`;
}
function secHead(b, lang, extra) {
  return `<div class="sec-head">
    <div class="t">
      ${b.eyebrow ? `<span class="eyebrow" data-rv>${esc(t(b.eyebrow, lang))}</span>` : ''}
      ${b.title ? `<h2 data-rv style="--d:80ms">${esc(t(b.title, lang))}</h2>` : ''}
      ${b.lede ? `<p class="lede" data-rv style="--d:150ms">${esc(t(b.lede, lang))}</p>` : ''}
    </div>
    ${extra || ''}
  </div>`;
}
function phead(o, lang, branch) {
  return `<section class="phead pattern">
    <div class="wrap phead-in">
      ${o.crumb || (o.eyebrow ? `<span class="eyebrow" data-rv>${esc(t(o.eyebrow, lang))}</span>` : '')}
      <h1 data-rv="line" style="--d:100ms"><span class="ln">${esc(t(o.title, lang))}</span></h1>
      ${o.lede ? `<p class="lede" data-rv style="--d:260ms">${esc(t(o.lede, lang))}</p>` : ''}
    </div>
  </section>`;
}
function statusPill(status, lang) {
  const key = status === 'open' ? 'open' : (status === 'past' ? 'past' : 'closed');
  /* a live call gets the same slow pulse as a pin on the map */
  const live = status === 'open' ? ' tag-open' : '';
  return `<span class="status status-${esc(status)}${live}">${esc(S(key, lang))}</span>`;
}

/* ---------- cards ---------- */
function projectCard(p, lang, i) {
  const cat = t(indexes.projects.categories[p.category], lang);
  return `<a class="tile" href="${url(lang, 'architecture/projects/' + p.slug)}" data-cat="${esc(p.category)}" data-rv style="--d:${i * 110}ms">
    ${media(p.image, 'r-4-3', t(p.title, lang))}
    <span class="meta"><span>${esc(cat)}</span><span class="dot"></span><span>${esc(p.year)}</span></span>
    <h3>${esc(t(p.title, lang))}</h3>
    <span class="more">${esc(S('viewProject', lang))}${ICON.arrow}</span>
  </a>`;
}
function newsCard(n, lang, i) {
  return `<a class="tile" href="${url(lang, 'news/' + n.slug)}" data-rv style="--d:${i * 110}ms">
    ${media(n.image, 'r-16-10', t(n.title, lang))}
    <span class="meta"><span>${esc(t(n.category, lang))}</span><span class="dot"></span><span>${esc(fmtDate(n.date, lang))}</span></span>
    <h3>${esc(t(n.title, lang))}</h3>
    <p style="color:var(--muted);font-size:14.8px">${esc(t(n.summary, lang))}</p>
  </a>`;
}
function articleCard(a, lang, i) {
  return `<a class="art" href="${url(lang, 'magazine/articles/' + a.slug)}" data-rv style="--d:${i * 110}ms">
    ${media(a.image, 'r-4-3', t(a.title, lang))}
    <span class="kind">${esc(t(a.kind, lang))} · ${esc(S('issue', lang))} ${esc(a.issue)}</span>
    <h3>${esc(t(a.title, lang))}</h3>
    <p>${esc(t(a.summary, lang))}</p>
    <span class="by">${esc(S('by', lang))} ${esc(t(a.author, lang))} · ${esc(fmtDate(a.date, lang))}</span>
  </a>`;
}
function pubCard(p, lang, i) {
  return `<div class="card" data-rv style="--d:${i * 100}ms">
    <span class="ico">${ICON.doc}</span>
    <span class="num">${esc(t(p.type, lang))} · ${esc(p.year)}</span>
    <h3>${esc(t(p.title, lang))}</h3>
    <p>${esc(t(p.summary, lang))}</p>
    <a class="more" style="margin-top:auto;padding-top:8px;font-family:var(--display);font-weight:600;font-size:13.5px;color:var(--brand);text-decoration:none;display:inline-flex;gap:8px;align-items:center"
       href="${p.file ? esc(p.file) : '#'}"${p.file ? ' download' : ' aria-disabled="true"'}>${esc(S('download', lang))}${ICON.arrow}</a>
  </div>`;
}
function rowItem(o) {
  return `<a class="row-item" href="${o.href}" data-rv>
    <span class="when">${o.when}</span>
    <span class="mid"><h3>${o.title}</h3><p>${o.text}</p></span>
    <span class="end">${o.end || ''}${ICON.arrow}</span>
  </a>`;
}
function eventRow(e, lang) {
  return rowItem({
    href: url(lang, 'activities/events/' + e.slug),
    when: esc(dateRange(e.date, e.endDate, lang)) + '<br><span style="color:var(--muted);font-weight:400">' + esc(t(e.place, lang)) + '</span>',
    title: esc(t(e.title, lang)),
    text: esc(t(e.summary, lang)),
    end: statusPill(e.status === 'past' ? 'past' : 'open', lang)
  });
}
function compRow(c, lang) {
  return rowItem({
    href: url(lang, 'competitions/' + c.slug),
    when: esc(t(c.kind, lang)) + '<br><span style="color:var(--muted);font-weight:400">' + esc(c.year) + '</span>',
    title: esc(t(c.title, lang)),
    text: esc(t(c.summary, lang)),
    end: (c.status === 'open'
      ? `<span class="deadline">${esc(S('deadline', lang))}: ${esc(fmtDate(c.deadline, lang))}</span>`
      : '') + statusPill(c.status, lang)
  });
}
function recordRow(r, lang) {
  return rowItem({
    href: url(lang, 'documentation/buildings/' + r.slug),
    when: esc(t(r.kind, lang)) + '<br><span style="color:var(--muted);font-weight:400">' + esc(r.year) + '</span>',
    title: esc(t(r.title, lang)),
    text: esc(t(r.summary, lang)),
    end: `<span class="deadline">${esc(t(r.items, lang))}</span>`
  });
}

/* ---------- ecosystem pieces ---------- */
function branchGrid(lang) {
  return `<div class="branches">` + branches.map((b, i) => `
    <a class="branch" href="${url(lang, b.slug)}" data-rv style="--bc:${b.color.hero};--ba:${b.color.accent};--bi:${b.color.ink};--d:${i * 90}ms">
      <span class="code">${esc(b.code)}</span>
      <span class="motif">${MOTIF[b.slug]}</span>
      <h3>${esc(t(b.name, lang))}</h3>
      <p>${esc(t(b.tagline, lang))}</p>
      <span class="go">${esc(S('explore', lang))}${ICON.arrow}</span>
    </a>`).join('') + `</div>`;
}
function siblings(lang, currentSlug) {
  const others = branches.filter(b => b.slug !== currentSlug);
  return `<section class="sec-tight"><div class="wrap">
    <div class="sec-head" style="margin-bottom:22px"><div class="t">
      <span class="eyebrow" data-rv>${esc(S('elsewhere', lang))}</span></div></div>
    <div class="siblings">${others.map((b, i) => `
      <a class="sib" href="${url(lang, b.slug)}" style="--sc:${b.color.hero}" data-rv="" >
        <span class="m">${MOTIF[b.slug]}</span><strong>${esc(t(b.name, lang))}</strong>
      </a>`).join('')}</div>
  </div></section>`;
}
function sectionNav(lang, branch) {
  return `<div class="secnav">` + branch.nav.map((n, i) => `
    <a href="${url(lang, branch.slug + '/' + n.slug)}" data-rv style="--d:${i * 90}ms">
      <span class="n">${esc(branch.code)}.${i + 1}</span><strong>${esc(t(n.label, lang))}</strong>${ICON.arrow}
    </a>`).join('') + `</div>`;
}
function branchHero(b, lang, o) {
  o = o || {};
  return `<section class="bhero pattern">
    <div class="wrap bhero-in">
      <div style="display:flex;flex-direction:column;gap:20px">
        <span class="code" data-rv>${esc(o.eyebrow ? t(o.eyebrow, lang) : S('branches', lang) + ' · ' + b.code)}</span>
        <h1 data-rv="line" style="--d:100ms"><span class="ln">${esc(t(o.title || b.name, lang))}</span></h1>
        <p class="lede" data-rv style="--d:240ms">${esc(t(o.lede || b.summary, lang))}</p>
      </div>
      <span class="bhero-motif" data-rv style="--d:320ms">${MOTIF[b.slug]}</span>
    </div>
  </section>`;
}

/* ---------------------------------------------------------------- blocks */
const BLOCK = {
  hero(b, lang) {
    return `<section class="hero">
      <div class="hero-bg pattern">${b.image ? picture(b.image, sizeAttr(b.image) + ' fetchpriority="high"', '') : ''}</div>
      <div class="wrap hero-in">
        <div class="hero-copy">
          <span class="eyebrow" data-rv>${esc(t(b.eyebrow, lang))}</span>
          <h1 data-rv="line" style="--d:120ms"><span class="ln">${esc(t(b.title, lang))}</span></h1>
          <p class="lede" data-rv style="--d:300ms">${esc(t(b.lede, lang))}</p>
          <div class="hero-actions on-dark" data-rv style="--d:420ms">
            ${btn(b.primary, lang, 'btn-primary')}${btn(b.secondary, lang, 'btn-ghost')}
          </div>
        </div>
        <div class="hero-art checkers" data-rv="mask" style="--d:240ms">
          ${b.image ? picture(b.image, sizeAttr(b.image) + ' fetchpriority="high"', '') : '<span class="ph-in"></span>'}
          <span class="hero-arch">${MARK}</span>
        </div>
      </div>
      <div class="scroll-cue"><span>${esc(S('scroll', lang))}</span><span class="bar"></span></div>
    </section>`;
  },
  phead(b, lang) { return phead(b, lang); },
  branches(b, lang) {
    return `<section class="sec-tight"><div class="wrap">${secHead(b, lang)}</div>
      ${branchGrid(lang)}</section>`;
  },
  stats(b, lang) {
    const cells = b.items.map(s =>
      `<div class="stat"><b data-count="${s.value}" data-suffix="${esc(s.suffix || '')}">${fmtNum(0, lang)}</b><span>${esc(t(s.label, lang))}</span></div>`).join('');
    return `<section class="dark"><div class="wrap" style="padding-inline:0">
      <div class="stats" style="border:0">${cells}</div></div></section>`;
  },
  marquee(b, lang) {
    const words = (b.words[lang] || b.words.en).map(w => `${esc(w)}<em>/</em>`).join('');
    return `<div class="marquee"><span class="marquee-t">${words}</span></div>`;
  },
  pillars(b, lang) {
    const cards = b.items.map((it, i) => `<div class="card" data-rv style="--d:${i * 110}ms">
      <span class="num">${esc(it.num)}</span><h3>${esc(t(it.title, lang))}</h3><p>${esc(t(it.text, lang))}</p></div>`).join('');
    return `<section class="sec"><div class="wrap">${secHead(b, lang)}
      <div class="grid ${b.items.length === 4 ? 'g-4' : 'g-3'}">${cards}</div></div></section>`;
  },
  steps(b, lang) { return BLOCK.pillars(Object.assign({}, b, { items: b.items }), lang); },
  feature(b, lang) {
    const p = projects.find(x => x.slug === b.project) || projects[0];
    const cat = t(indexes.projects.categories[p.category], lang);
    return `<section class="sec"><div class="wrap"><div class="feature">
      <div data-rv="mask">${media(p.image, 'r-4-3', t(p.title, lang))}</div>
      <div class="fc">
        <span class="eyebrow" data-rv>${esc(t(b.eyebrow, lang))}</span>
        <h2 data-rv style="--d:90ms">${esc(t(p.title, lang))}</h2>
        <p class="lede" data-rv style="--d:170ms">${esc(t(p.summary, lang))}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap" data-rv>
          <span class="tag">${esc(cat)}</span><span class="tag tag-linseed">${esc(p.year)}</span>
          <span class="tag">${esc(t(p.location, lang))}</span>
        </div>
        <div data-rv style="--d:300ms">
          <a class="btn btn-primary" href="${url(lang, 'architecture/projects/' + p.slug)}">${esc(S('viewProject', lang))}${ICON.arrow}</a>
        </div>
      </div></div></div></section>`;
  },
  projects(b, lang) {
    const list = projects.slice(0, b.limit || projects.length);
    const more = `<a class="btn btn-ghost" href="${url(lang, 'architecture/projects')}">${esc(S('allProjects', lang))}${ICON.arrow}</a>`;
    return `<section class="sec"><div class="wrap">${secHead(b, lang, more)}
      <div class="grid g-3">${list.map((p, i) => projectCard(p, lang, i)).join('')}</div></div></section>`;
  },
  news(b, lang) {
    const list = news.slice(0, b.limit || news.length);
    const more = `<a class="btn btn-ghost" href="${url(lang, 'news')}">${esc(S('allNews', lang))}${ICON.arrow}</a>`;
    return `<section class="sec"><div class="wrap">${secHead(b, lang, more)}
      <div class="grid g-3">${list.map((n, i) => newsCard(n, lang, i)).join('')}</div></div></section>`;
  },
  publications(b, lang) {
    const list = publications.slice(0, b.limit || publications.length);
    return `<section class="sec"><div class="wrap">${secHead(b, lang)}
      <div class="grid g-3">${list.map((p, i) => pubCard(p, lang, i)).join('')}</div></div></section>`;
  },
  band(b, lang) {
    const pts = (b.points || []).map((p, i) => `<div class="card" data-rv style="--d:${i * 110}ms">
      <h3>${esc(t(p.title, lang))}</h3><p>${esc(t(p.text, lang))}</p></div>`).join('');
    return `<section class="sec ${b.theme === 'forest' ? 'forest' : 'dark'} pattern">
      <div class="wrap">${secHead(b, lang)}
      <div class="grid ${(b.points || []).length === 4 ? 'g-4' : 'g-3'}">${pts}</div></div></section>`;
  },
  text(b, lang) {
    const paras = (b.paragraphs[lang] || b.paragraphs.en).map((p, i) =>
      `<p data-rv style="--d:${i * 90}ms">${esc(p)}</p>`).join('');
    return `<section class="sec"><div class="wrap">${secHead(b, lang)}<div class="rt">${paras}</div></div></section>`;
  },
  team(b, lang) {
    const people = b.items.map((m, i) => `<div class="person" data-rv style="--d:${i * 100}ms">
      ${media(m.photo, 'r-1-1', m.name)}
      <div><h3 style="font-size:18px">${esc(m.name)}</h3><span class="role">${esc(t(m.role, lang))}</span></div>
    </div>`).join('');
    return `<section class="sec"><div class="wrap">${secHead(b, lang)}
      <div class="grid g-4">${people}</div></div></section>`;
  },
  faq(b, lang) {
    const items = b.items.map(it => `<details>
      <summary>${esc(t(it.q, lang))}<span class="pm"></span></summary>
      <div class="body">${esc(t(it.a, lang))}</div></details>`).join('');
    return `<section class="sec"><div class="wrap">${secHead(b, lang)}
      <div class="acc" data-rv>${items}</div></div></section>`;
  },
  levels(b, lang) {
    const items = b.items.map((it, i) => `<div class="card" data-rv style="--d:${i * 100}ms">
      <span class="num" style="font-size:26px;letter-spacing:-.02em;color:var(--brand)" dir="ltr">${esc(it.amount)}</span>
      <h3>${esc(t(it.title, lang))}</h3><p>${esc(t(it.text, lang))}</p></div>`).join('');
    return `<section class="sec"><div class="wrap">${secHead(b, lang)}
      <div class="grid g-4">${items}</div></div></section>`;
  },
  form(b, lang) {
    return `<section class="sec"><div class="wrap">${secHead(b, lang)}
      ${formEl(lang, b.variant || 'general')}</div></section>`;
  },
  contact(b, lang) {
    const c = settings.contact;
    const row = (icon, label, value, href) => `<div class="row">${icon}<div>
      <div style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)">${esc(label)}</div>
      ${href ? `<a href="${esc(href)}" dir="ltr" style="font-size:16px">${esc(value)}</a>` : `<div style="font-size:16px">${esc(value)}</div>`}
    </div></div>`;
    return `<section class="sec"><div class="wrap">
      <div class="grid g-2" style="gap:clamp(28px,4vw,64px);align-items:start">
        <div data-rv>
          <h2 style="margin-bottom:14px">${esc(t(b.title, lang))}</h2>
          <p class="lede" style="margin-bottom:28px">${esc(t(b.lede, lang))}</p>
          ${formEl(lang, 'general')}
        </div>
        <div class="cinfo" data-rv style="--d:140ms">
          ${row(ICON.mail, 'Email', c.email, 'mailto:' + c.email)}
          ${row(ICON.phone, 'Phone', c.phone, 'tel:' + c.phone.replace(/\s/g, ''))}
          ${row(ICON.pin, t(ui.strings.location, lang), t(c.address, lang))}
          ${row(ICON.clock, t(c.hours, lang) ? 'Hours' : '', t(c.hours, lang))}
        </div>
      </div></div></section>`;
  },
  timeline(b, lang) {
    const items = (b.items || []).map((it, i) => `
      <div class="tline-item" data-rv style="--d:${i * 90}ms">
        <span class="tline-dot"></span>
        <div class="tline-card">
          <span class="tline-era">${esc(t(it.era, lang))}</span>
          <h3>${esc(t(it.title, lang))}</h3>
          <p>${esc(t(it.text, lang))}</p>
          ${it.image ? media(it.image, 'r-16-10', t(it.title, lang)) : ''}
        </div>
      </div>`).join('');
    return `<section class="sec"><div class="wrap">${secHead(b, lang)}
      <div class="tline">${items}</div></div></section>`;
  },

  gallery(b, lang) {
    const g = 'g' + Math.abs((JSON.stringify(b.items || []).length * 7) % 9999);
    const items = (b.items || []).map((it, i) => {
      const cap = esc(t(it.caption, lang));
      const shape = it.shape && it.shape !== 'square' ? ' ' + it.shape : '';
      return `<button type="button" class="gal-item${shape}" data-lb="${g}" data-caption="${cap}"
          aria-label="${cap}" data-rv style="--d:${i * 70}ms">
        ${it.image ? picture(it.image, sizeAttr(it.image) + ' loading="lazy" decoding="async"', cap)
        : '<span class="fallback"></span>'}
        ${cap ? `<figcaption>${cap}</figcaption>` : ''}
      </button>`;
    }).join('');
    return `<section class="sec"><div class="wrap">${secHead(b, lang)}
      <div class="gal">${items}</div></div></section>`;
  },

  compare(b, lang) {
    const side = (img, alt) => img
      ? picture(img, sizeAttr(img) + ' loading="lazy" decoding="async"', alt)
      : '<span class="fallback"></span>';
    return `<section class="sec"><div class="wrap">${secHead(b, lang)}
      <div class="cmp" tabindex="0" role="slider" aria-label="${esc(t(b.title || ui.strings.contents, lang))}"
           aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" data-rv>
        <span class="side before">${side(b.before, t(b.beforeLabel, lang))}</span>
        <span class="side after">${side(b.after, t(b.afterLabel, lang))}</span>
        <span class="tag tag-b">${esc(t(b.beforeLabel, lang))}</span>
        <span class="tag tag-a">${esc(t(b.afterLabel, lang))}</span>
        <span class="bar"></span>
        <span class="knob">${ICON.compare}</span>
      </div>
      ${b.caption ? `<p class="lede" style="margin-top:16px">${esc(t(b.caption, lang))}</p>` : ''}
      </div></section>`;
  },

  cta(b, lang) {
    return `<section class="cta">
      <span class="cta-arch">${MARK}</span>
      <div class="wrap cta-in on-dark">
        <div style="display:flex;flex-direction:column;gap:16px;max-width:640px">
          <span class="eyebrow" data-rv>${esc(t(b.eyebrow, lang))}</span>
          <h2 data-rv style="--d:80ms">${esc(t(b.title, lang))}</h2>
          ${b.lede ? `<p class="lede" data-rv style="--d:150ms">${esc(t(b.lede, lang))}</p>` : ''}
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap" data-rv style="--d:220ms">
          ${btn(b.primary, lang, 'btn-primary')}${btn(b.secondary, lang, 'btn-ghost')}
        </div>
      </div></section>`;
  }
};

function formEl(lang, variant) {
  const L = {
    name: { en: 'Your name', ku: 'ناوت', ar: 'اسمك' },
    email: { en: 'Email', ku: 'ئیمەیڵ', ar: 'البريد الإلكتروني' },
    subject: { en: 'Subject', ku: 'بابەت', ar: 'الموضوع' },
    message: { en: 'Message', ku: 'نامە', ar: 'الرسالة' },
    amount: { en: 'Amount (optional)', ku: 'بڕ (ئارەزوومەندانە)', ar: 'المبلغ (اختياري)' },
    how: { en: 'How would you like to help?', ku: 'چۆن حەز دەکەیت یارمەتی بدەیت؟', ar: 'كيف تودّ المساعدة؟' },
    pitch: { en: 'What would you like to write about?', ku: 'حەز دەکەیت دەربارەی چی بنووسیت؟', ar: 'عمّاذا تودّ أن تكتب؟' },
    send: { en: 'Send message', ku: 'نامە بنێرە', ar: 'إرسال الرسالة' },
    sendD: { en: 'Send', ku: 'بنێرە', ar: 'إرسال' }
  };
  const involveOpts = [
    { en: 'Volunteer on a survey', ku: 'خۆبەخش لە پشکنینێکدا', ar: 'التطوع في مسح' },
    { en: 'Report a site at risk', ku: 'ڕاپۆرتی شوێنێکی مەترسیدار', ar: 'الإبلاغ عن موقع مهدَّد' },
    { en: 'Partner on a project', ku: 'هاوبەشی لە پڕۆژەیەکدا', ar: 'الشراكة في مشروع' },
    { en: 'Something else', ku: 'شتێکی تر', ar: 'شيء آخر' }
  ];
  let extra;
  if (variant === 'involve' || variant === 'volunteer') {
    extra = `<div class="field full"><label for="how-${variant}">${esc(t(L.how, lang))}</label>
      <select id="how-${variant}" name="how">${involveOpts.map(o => `<option>${esc(t(o, lang))}</option>`).join('')}</select></div>`;
  } else if (variant === 'donate') {
    extra = `<div class="field"><label for="amount">${esc(t(L.amount, lang))}</label><input id="amount" name="amount" type="text" dir="ltr"></div>`;
  } else if (variant === 'pitch') {
    extra = `<div class="field full"><label for="pitch">${esc(t(L.pitch, lang))}</label><input id="pitch" name="pitch" type="text"></div>`;
  } else {
    extra = `<div class="field full"><label for="subject">${esc(t(L.subject, lang))}</label><input id="subject" name="subject" type="text"></div>`;
  }
  return `<form class="form" name="${variant}" method="POST" data-netlify="true" netlify-honeypot="bot-field"
      data-ajax data-success="${esc(S('formSuccess', lang))}" data-error="${esc(S('formError', lang))}">
    <input type="hidden" name="form-name" value="${variant}">
    <p hidden><label>Don't fill this out: <input name="bot-field"></label></p>
    <div class="field"><label for="name-${variant}">${esc(t(L.name, lang))}</label><input id="name-${variant}" name="name" type="text" required></div>
    <div class="field"><label for="email-${variant}">${esc(t(L.email, lang))}</label><input id="email-${variant}" name="email" type="email" dir="ltr" required></div>
    ${extra}
    <div class="field full"><label for="msg-${variant}">${esc(t(L.message, lang))}</label><textarea id="msg-${variant}" name="message" required></textarea></div>
    <div class="full" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
      <button class="btn btn-primary" type="submit">${esc(t(variant === 'donate' ? L.sendD : L.send, lang))}${ICON.arrow}</button>
      <span data-note hidden style="font-size:14px;color:var(--forest)"></span>
    </div>
  </form>`;
}

const renderBlocks = (blocks, lang) => blocks.map(b => (BLOCK[b.type] ? BLOCK[b.type](b, lang) : '')).join('\n');

/* ---------------------------------------------------------------- writing */
const built = [];
const urls = [];
function write(rel, html) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  built.push(rel);
}
function emit(lang, slug, o) {
  const alt = {}; LANGS.forEach(l => { alt[l] = url(l, slug); });
  write(path.join(lang, slug, 'index.html'), layout(Object.assign({ lang: lang, alt: alt }, o)));
  urls.push(url(lang, slug));
}

/* ---------------------------------------------------------------- pages */
function buildContentPage(name) {
  const data = page(name);
  LANGS.forEach(lang => {
    emit(lang, data.slug, {
      title: t(data.title, lang) + (data.slug ? ' — KHAN' : ''),
      description: t(data.description, lang),
      current: data.slug,
      body: renderBlocks(data.blocks, lang)
    });
  });
}

/* ---- a branch landing page ---- */
function buildBranchLanding(b) {
  LANGS.forEach(lang => {
    let featured = '';
    if (b.slug === 'architecture') {
      featured = `<section class="sec" style="padding-top:0"><div class="wrap">
        ${secHead({ eyebrow: indexes.projects.eyebrow, title: indexes.projects.heading }, lang,
        `<a class="btn btn-ghost" href="${url(lang, 'architecture/projects')}">${esc(S('allProjects', lang))}${ICON.arrow}</a>`)}
        <div class="grid g-3">${projects.slice(0, 3).map((p, i) => projectCard(p, lang, i)).join('')}</div>
      </div></section>` + BLOCK.publications({ eyebrow: ui.strings.explore, title: ui.strings.contents, limit: 3 }, lang);
    } else if (b.slug === 'documentation') {
      featured = `<section class="sec" style="padding-top:0"><div class="wrap">
        ${secHead({ eyebrow: sec(b, 'buildings'), title: indexes.publications.heading }, lang,
        `<a class="btn btn-ghost" href="${url(lang, 'documentation/buildings')}">${esc(S('explore', lang))}${ICON.arrow}</a>`)}
        <div class="rows">${records.map(r => recordRow(r, lang)).join('')}</div>
      </div></section>`;
    } else if (b.slug === 'magazine') {
      const lead = articles[0], rest = articles.slice(1);
      featured = `<section class="sec" style="padding-top:0"><div class="wrap">
        <div class="lead">
          <div data-rv="mask">${media(lead.image, 'r-4-3', t(lead.title, lang))}</div>
          <div style="display:flex;flex-direction:column;gap:14px;align-items:flex-start">
            <span class="eyebrow" data-rv>${esc(t(lead.kind, lang))} · ${esc(S('issue', lang))} ${esc(lead.issue)}</span>
            <h2 data-rv style="--d:90ms">${esc(t(lead.title, lang))}</h2>
            <p class="lede" data-rv style="--d:160ms">${esc(t(lead.summary, lang))}</p>
            <div data-rv style="--d:230ms"><a class="btn btn-primary" href="${url(lang, 'magazine/articles/' + lead.slug)}">${esc(S('readArticle', lang))}${ICON.arrow}</a></div>
          </div>
        </div>
        <div class="artgrid">${rest.map((a, i) => articleCard(a, lang, i)).join('')}</div>
      </div></section>` + issuesShelf(lang);
    } else if (b.slug === 'bim') {
      const bs = read('bim-services.json').items.slice(0, 3);
      featured = `<section class="sec" style="padding-top:0"><div class="wrap">
        ${secHead({ eyebrow: sec(b, 'services'), title: { en: 'What a model carries that a drawing cannot', ku: 'مۆدێل چی هەڵدەگرێت کە نەخشە ناتوانێت', ar: 'ما يحمله النموذج ولا يستطيعه الرسم' } }, lang,
        `<a class="btn btn-ghost" href="${url(lang, 'bim/services')}">${esc(t(sec(b, 'services'), lang))}${ICON.arrow}</a>`)}
        <div class="grid g-3">${bs.map((s, i) => `<div class="card" data-rv style="--d:${i * 100}ms">
          <span class="ico">${ICON[s.icon] || ICON.cube}</span>
          <h3>${esc(t(s.title, lang))}</h3><p>${esc(t(s.text, lang))}</p></div>`).join('')}</div>
      </div></section>`
      + `<section class="sec forest pattern" style="--brand:${b.color.hero}"><div class="wrap">
        <div class="worked">
          <div class="worked-pic" data-rv="mask">${picture('/assets/img/uploads/haji-daood-model.jpg',
            sizeAttr('/assets/img/uploads/haji-daood-model.jpg') + ' loading="lazy" decoding="async"',
            t({ en: 'Cutaway model of Haji Daood Mosque', ku: 'مۆدێلی بڕاوی مزگەوتی حاجی داود', ar: 'نموذج مقطوع لجامع حاجي داود' }, lang),
            '(max-width: 900px) 100vw, 52vw')}</div>
          <div class="worked-txt">
            <span class="eyebrow" data-rv>${esc(t({ en: 'A worked example', ku: 'نموونەیەکی کارکراو', ar: 'مثال منجز' }, lang))}</span>
            <h2 data-rv style="--d:80ms">${esc(t({ en: 'Haji Daood Mosque, as data', ku: 'مزگەوتی حاجی داود، وەک داتا', ar: 'جامع حاجي داود، بوصفه بيانات' }, lang))}</h2>
            <p class="lede" data-rv style="--d:150ms">${esc(t({
              en: 'Six supports, seven bays, a row of domes. Documentation recorded them; the model holds them as objects that know their own thickness, material and age — so a repair can be costed from the building instead of from a guess.',
              ku: 'شەش ستوون، حەوت بڕگە، ڕیزێک قوبە. تۆمارکردن تۆماری کردن؛ مۆدێلەکە وەک شتێکیان هەڵدەگرێت کە ئەستووری و کەرەستە و تەمەنی خۆیان دەزانن — بۆیە چاککردنەوە لە بیناکەوە نرخ دەکرێت نەک لە مەزەندەیەکەوە.',
              ar: 'ستة أسناد وسبعة بحور وصف من القباب. وثّقها التوثيق؛ ويحملها النموذج كعناصر تعرف سماكتها ومادتها وعمرها — فتُسعَّر أعمال الإصلاح من المبنى لا من التخمين.' }, lang))}</p>
            <div data-rv style="--d:230ms" class="on-dark">
              <a class="btn btn-primary" href="${url(lang, 'documentation/buildings/haji-daood-mosque')}">${esc(S('viewRecord', lang))}${ICON.arrow}</a>
            </div>
          </div>
        </div>
      </div></section>`;
    } else if (b.slug === 'activities') {
      featured = `<section class="sec" style="padding-top:0"><div class="wrap">
        ${secHead({ eyebrow: ui.strings.upcoming, title: sec(b, 'events') }, lang,
        `<a class="btn btn-ghost" href="${url(lang, 'activities/events')}">${esc(t(sec(BR.activities, 'events'), lang))}${ICON.arrow}</a>`)}
        <div class="rows">${events.filter(e => e.status !== 'past').map(e => eventRow(e, lang)).join('')}</div>
      </div></section>`;
    } else if (b.slug === 'competitions') {
      featured = `<section class="sec" style="padding-top:0"><div class="wrap">
        ${secHead({ eyebrow: ui.strings.open, title: sec(b, 'open') }, lang,
        `<a class="btn btn-ghost" href="${url(lang, 'competitions/results')}">${esc(t(sec(BR.competitions, 'results'), lang))}${ICON.arrow}</a>`)}
        <div class="rows">${competitions.filter(c => c.status === 'open').map(c => compRow(c, lang)).join('')}</div>
      </div></section>`
      + BLOCK.steps({
        eyebrow: { en: 'How a KHAN competition runs', ku: 'پێشبڕکێیەکی خان چۆن بەڕێوە دەچێت', ar: 'كيف تُدار مسابقة خان' },
        title: { en: 'Free to enter, judged blind, reasoning published', ku: 'بەشداری بێبەرامبەر، دادوەری بێناو، ڕوونکردنەوە بڵاوکراوە', ar: 'مشاركة مجانية، وتحكيم مجهول، وتعليل منشور' },
        items: [
          { num: '01', title: { en: 'A real site, a real question', ku: 'شوێنێکی ڕاستەقینە، پرسیارێکی ڕاستەقینە', ar: 'موقع حقيقي وسؤال حقيقي' },
            text: { en: 'Every brief names a place that exists and a problem nobody has solved. The survey data comes with it, free to download from the Documentation branch.',
                    ku: 'هەموو بەرنامەیەک ناوی شوێنێک دەهێنێت کە بوونی هەیە و کێشەیەک کە کەس چارەسەری نەکردووە. داتای پشکنین لەگەڵیدایە، بێبەرامبەر لە لقی تۆمارکردنەوە دادەگیرێت.',
                    ar: 'يسمّي كل برنامج مكاناً قائماً ومشكلة لم يحلّها أحد. وتأتي معه بيانات المسح، مجاناً من فرع التوثيق.' } },
          { num: '02', title: { en: 'Anyone may enter', ku: 'هەرکەسێک دەتوانێت بەشداری بکات', ar: 'المشاركة متاحة للجميع' },
            text: { en: 'No fee, no professional qualification required. Teams may be international, but at least one member must be based in Iraq.',
                    ku: 'بێ کرێ، بێ پێویستی بە بڕوانامەی پیشەیی. تیمەکان دەتوانن نێودەوڵەتی بن، بەڵام دەبێت لانیکەم یەک ئەندام لە عێراق نیشتەجێ بێت.',
                    ar: 'بلا رسوم ولا شرط مؤهل مهني. يمكن أن تكون الفرق دولية، على أن يقيم عضو واحد على الأقل في العراق.' } },
          { num: '03', title: { en: 'Judged without names', ku: 'بەبێ ناو دادوەری دەکرێت', ar: 'يُحكَّم دون أسماء' },
            text: { en: 'Entries reach the jury anonymous. A student and a practice of forty people are read the same way.',
                    ku: 'ناردنەکان بێناو دەگەنە دەستەی دادوەران. خوێندکارێک و کۆمپانیایەکی چل کەسی بە هەمان شێوە دەخوێندرێنەوە.',
                    ar: 'تصل المشاركات إلى اللجنة مجهولة الهوية. يُقرأ عمل طالب وعمل مكتب من أربعين شخصاً بالطريقة ذاتها.' } },
          { num: '04', title: { en: 'The reasoning is published', ku: 'ڕوونکردنەوەکە بڵاو دەکرێتەوە', ar: 'يُنشر التعليل' },
            text: { en: 'The jury writes why, for every shortlisted entry and not only the winner. You keep the copyright; KHAN asks only to publish and exhibit the work with your name on it.',
                    ku: 'دەستەی دادوەران هۆکارەکە دەنووسێت، بۆ هەموو ناردنێکی هەڵبژێردراو و نەک تەنها بۆ براوەکە. مافی لەبەرگرتنەوە هی تۆ دەمێنێتەوە؛ خان تەنها داوای بڵاوکردنەوە و پێشانگاکردنی کارەکە بە ناوی تۆوە دەکات.',
                    ar: 'تكتب اللجنة أسبابها لكل مشاركة مرشّحة، لا للفائز وحده. تحتفظ بحقوقك؛ وتطلب خان فقط نشر العمل وعرضه باسمك.' } }
        ]
      }, lang);
    }

    const body = branchHero(b, lang)
      + subnav(lang, b, '')
      + `<section class="sec"><div class="wrap">
          <div class="sec-head"><div class="t">
            <span class="eyebrow" data-rv>${esc(S('inThisBranch', lang))}</span>
            <h2 data-rv style="--d:80ms">${esc(t(b.tagline, lang))}</h2>
          </div></div>
          ${sectionNav(lang, b)}
        </div></section>`
      + featured
      + siblings(lang, b.slug)
      + BLOCK.cta({
        eyebrow: ui.strings.getInTouch,
        title: (b.cta && b.cta.title) || b.name,
        lede: (b.cta && b.cta.lede) || b.summary,
        primary: { label: ui.strings.getInTouch, url: 'contact' },
        secondary: { label: ui.strings.donate, url: 'donate' }
      }, lang);

    emit(lang, b.slug, {
      title: t(b.name, lang) + ' — ' + t(b.tagline, lang) + ' — KHAN',
      description: t(b.summary, lang),
      current: b.slug, branch: b,
      body: body
    });
  });
}

/* ---- generic branch sub-page ---- */
function buildBranchPage(bSlug, section, opts) {
  const b = BR[bSlug];
  LANGS.forEach(lang => {
    const nav = b.nav.find(n => n.slug === section);
    const head = phead({
      crumb: `<div class="crumb"><a href="${url(lang, b.slug)}">${esc(t(b.name, lang))}</a><span>/</span><span>${esc(t(nav.label, lang))}</span></div>`,
      title: opts.title ? opts.title : nav.label,
      lede: opts.lede
    }, lang);
    emit(lang, b.slug + '/' + section, {
      title: t(nav.label, lang) + ' — ' + t(b.name, lang) + ' — KHAN',
      description: t(opts.lede || b.summary, lang),
      current: b.slug, branch: b, leaflet: opts.leaflet,
      schema: [crumbs(lang, [
        { name: 'KHAN', url: url(lang, '') },
        { name: t(b.name, lang), url: url(lang, b.slug) },
        { name: t(nav.label, lang), url: url(lang, b.slug + '/' + section) }
      ])],
      body: head + subnav(lang, b, section) + opts.body(lang) + siblings(lang, b.slug)
    });
  });
}

/* ---- a detail page inside a branch ---- */
function buildDetail(bSlug, section, slug, opts) {
  const b = BR[bSlug];
  LANGS.forEach(lang => {
    const nav = b.nav.find(n => n.slug === section);
    const backHref = url(lang, b.slug + (section ? '/' + section : ''));
    const head = phead({
      crumb: `<div class="crumb"><a href="${url(lang, b.slug)}">${esc(t(b.name, lang))}</a><span>/</span><a href="${backHref}">${esc(t(nav ? nav.label : b.name, lang))}</a></div>`,
      title: opts.title(lang), lede: opts.lede(lang)
    }, lang);
    emit(lang, slug, {
      title: t(opts.title(lang), lang) + ' — KHAN',
      description: t(opts.lede(lang), lang),
      current: b.slug, branch: b,
      schema: [crumbs(lang, [
        { name: 'KHAN', url: url(lang, '') },
        { name: t(b.name, lang), url: url(lang, b.slug) },
        { name: t(opts.title(lang), lang), url: url(lang, slug) }
      ])].concat(opts.schema ? opts.schema(lang) : []),
      body: head + subnav(lang, b, section) + opts.body(lang)
    });
  });
}

/* ---------------------------------------------------------------- build */
function buildArchitecture() {
  const b = BR.architecture;
  buildBranchLanding(b);

  buildBranchPage('architecture', 'projects', {
    lede: indexes.projects.lede,
    body: lang => {
      const cats = Object.keys(indexes.projects.categories);
      const filters = `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:34px" data-rv>
        <button class="btn btn-ghost" style="padding:9px 18px;font-size:13px" data-filter="all" aria-pressed="true">${esc(S('filterAll', lang))}</button>
        ${cats.map(c => `<button class="btn btn-ghost" style="padding:9px 18px;font-size:13px" data-filter="${c}" aria-pressed="false">${esc(t(indexes.projects.categories[c], lang))}</button>`).join('')}
      </div>`;
      return `<section class="sec"><div class="wrap">${filters}
        <div class="grid g-3">${projects.map((p, i) => projectCard(p, lang, i)).join('')}</div></div></section>`;
    }
  });

  buildBranchPage('architecture', 'services', {
    lede: { en: 'What the studio takes on, and what every commission includes as standard.', ku: 'ستۆدیۆکە چی وەردەگرێت، و هەموو ئەرکێکی سپێردراو بە شێوەی بنەڕەتی چی لەخۆ دەگرێت.', ar: 'ما يتولّاه الاستوديو، وما يتضمّنه كل تكليف بشكل قياسي.' },
    body: lang => `<section class="sec"><div class="wrap"><div class="grid g-3">
      ${services.map((s, i) => `<div class="card" data-rv style="--d:${i * 100}ms">
        <span class="ico">${ICON[s.icon] || ICON.doc}</span>
        <h3>${esc(t(s.title, lang))}</h3><p>${esc(t(s.text, lang))}</p></div>`).join('')}
      </div></div></section>`
      + BLOCK.cta({ eyebrow: ui.strings.getInTouch, title: { en: 'Bring us a building.', ku: 'بینایەکمان بۆ بهێنە.', ar: 'أحضر لنا مبنى.' }, lede: { en: 'Send the address and a few photographs — that is enough to start a conversation.', ku: 'ناونیشانەکە و چەند وێنەیەک بنێرە — ئەوە بەسە بۆ دەستپێکردنی گفتوگۆیەک.', ar: 'أرسل العنوان وبضع صور — هذا يكفي لبدء الحديث.' }, primary: { label: ui.strings.getInTouch, url: 'contact' } }, lang)
  });

  buildBranchPage('architecture', 'team', {
    lede: { en: 'A small studio that grows around each project with local craftspeople and specialists.', ku: 'ستۆدیۆیەکی بچووک کە لە دەوری هەر پڕۆژەیەکدا بە پیشەوەر و پسپۆڕی ناوخۆییەوە گەشە دەکات.', ar: 'استوديو صغير يتوسّع حول كل مشروع بحرفيين ومختصين محليين.' },
    body: lang => {
      const about = page('about');
      const teamBlock = about.blocks.find(x => x.type === 'team');
      return BLOCK.team(teamBlock, lang)
        + BLOCK.band(about.blocks.find(x => x.type === 'band'), lang);
    }
  });

  projects.forEach(p => {
    buildDetail('architecture', 'projects', 'architecture/projects/' + p.slug, {
      title: () => p.title, lede: () => p.summary,
      body: lang => {
        const facts = (p.facts || []).map(f => `<div><div class="k">${esc(t(f.label, lang))}</div><div class="v">${esc(t(f.value, lang))}</div></div>`).join('')
          + `<div><div class="k">${esc(S('location', lang))}</div><div class="v">${esc(t(p.location, lang))}</div></div>`;
        const paras = (p.body[lang] || p.body.en).map((x, i) => `<p data-rv style="--d:${i * 90}ms">${esc(x)}</p>`).join('');
        const others = projects.filter(x => x.slug !== p.slug).slice(0, 3);
        return `<section class="sec-tight"><div class="wrap"><div data-rv="mask">${media(p.image, 'r-16-10', t(p.title, lang))}</div></div></section>
        <section class="sec-tight" style="padding-top:0"><div class="wrap"><div class="kv" data-rv>${facts}</div></div></section>
        <section class="sec" style="padding-top:0"><div class="wrap"><div class="rt">${paras}</div></div></section>
        <section class="sec" style="padding-top:0"><div class="wrap">
          ${secHead({ eyebrow: indexes.projects.eyebrow, title: ui.strings.relatedWork }, lang,
          `<a class="btn btn-ghost" href="${url(lang, 'architecture/projects')}">${esc(S('allProjects', lang))}${ICON.arrow}</a>`)}
          <div class="grid g-3">${others.map((x, i) => projectCard(x, lang, i)).join('')}</div></div></section>`;
      }
    });
  });
}

/* The Documentation branch mirrors the structure of the client's existing
   documentation website; its wording is transcribed in content/pages/documentation.json. */
function buildDocumentation() {
  const b = BR.documentation;
  const D = page('documentation');
  const docServices = read('doc-services.json').items;

  const emptyNote = lang => `<p class="lede" style="padding-block:34px;border-top:1px solid var(--line)">${esc(S('noItems', lang))}</p>`;

  /* ---- landing ---- */
  LANGS.forEach(lang => {
    const body = branchHero(b, lang, D.hero)
      + subnav(lang, b, '')
      + `<section class="sec"><div class="wrap">
          <div class="sec-head"><div class="t">
            <span class="eyebrow" data-rv>${esc(S('inThisBranch', lang))}</span>
            <h2 data-rv style="--d:80ms">${esc(t(b.tagline, lang))}</h2>
          </div></div>${sectionNav(lang, b)}</div></section>`
      /* what the branch does, then where the buildings stand */
      + docIntro(lang)
      + mapBlock(lang, { full: true })
      /* the eight services, verbatim from the existing site */
      + `<section class="sec" style="padding-top:0"><div class="wrap">
          ${secHead({ eyebrow: D.services.eyebrow, title: D.services.title }, lang)}
          <div class="grid g-4">${docServices.map((s, i) => `<div class="card" data-rv style="--d:${i * 80}ms">
            <span class="ico">${ICON[s.icon] || ICON.doc}</span>
            <h3 style="font-size:17px">${esc(t(s.title, lang))}</h3><p>${esc(t(s.text, lang))}</p></div>`).join('')}</div>
        </div></section>`
      /* impact statement */
      + `<section class="sec forest pattern"><div class="wrap" style="text-align:center">
          <div style="max-width:70ch;margin-inline:auto;display:flex;flex-direction:column;gap:18px;align-items:center">
            <span class="eyebrow" data-rv>${esc(t(D.impact.eyebrow, lang))}</span>
            <h2 data-rv style="--d:80ms">${esc(t(D.impact.title, lang))}</h2>
            <p class="lede" data-rv style="--d:150ms">${esc(t(D.impact.lede, lang))}</p>
            <div data-rv style="--d:220ms" class="on-dark">
              <a class="btn btn-primary" href="${url(lang, 'documentation/buildings')}">${esc(S('explore', lang))}${ICON.arrow}</a></div>
          </div></div></section>`
      /* the counters */
      + `<section class="dark"><div class="wrap" style="padding-block:clamp(34px,4vw,54px) 0;text-align:center">
          <span class="eyebrow" data-rv style="justify-content:center">${esc(t(D.numbers.eyebrow, lang))}</span>
          <h2 data-rv style="--d:80ms;margin-top:14px">${esc(t(D.numbers.title, lang))}</h2></div>
        <div class="wrap" style="padding-inline:0;margin-top:clamp(28px,3vw,44px)"><div class="stats" style="border-bottom:0">
          ${D.numbers.items.map(s => `<div class="stat" style="text-align:center">
            <b data-count="${s.value}" data-suffix="${esc(s.suffix || '')}">${fmtNum(0, lang)}</b>
            <span>${esc(t(s.label, lang))}</span></div>`).join('')}
        </div></div></section>`
      + `<section class="sec"><div class="wrap">
          ${secHead({ eyebrow: sec(b, 'buildings'), title: indexes.publications.heading }, lang,
        `<a class="btn btn-ghost" href="${url(lang, 'documentation/buildings')}">${esc(S('explore', lang))}${ICON.arrow}</a>`)}
          <div class="rows">${records.map(r => recordRow(r, lang)).join('')}</div>
        </div></section>`
      + siblings(lang, b.slug)
      + BLOCK.cta({
        eyebrow: sec(b, 'conserve'), title: D.conserve.lede, lede: b.summary,
        primary: { label: sec(b, 'conserve'), url: 'documentation/conserve' },
        secondary: { label: ui.strings.getInTouch, url: 'contact' }
      }, lang);

    emit(lang, b.slug, {
      title: t(b.name, lang) + ' — ' + t(b.tagline, lang) + ' — KHAN', description: t(b.summary, lang),
      current: b.slug, branch: b, leaflet: true, body: body
    });
  });

  /* ---- City's historical background ---- */
  buildBranchPage('documentation', 'history', {
    lede: D.history.lede,
    body: lang => BLOCK.timeline({
      eyebrow: { en: 'Chronology', ku: 'کاتنامە', ar: 'التسلسل الزمني' },
      title: { en: 'From a pre-Sumerian name to a World Heritage Site.', ku: 'لە ناوێکی پێش سومەرییەوە بۆ شوێنێکی کەلەپووری جیهانی.', ar: 'من اسم يسبق السومريين إلى موقع تراث عالمي.' },
      items: timeline
    }, lang)
      + `<section class="sec" style="padding-top:0"><div class="wrap"><div class="rt">
          <blockquote data-rv>${esc(t(D.history.note, lang))}</blockquote></div></div></section>`
      + `<section class="sec" style="padding-top:0"><div class="wrap"><div class="rows">
        ${records.map(r => recordRow(r, lang)).join('')}</div></div></section>`
  });

  /* ---- Documented buildings ---- */
  buildBranchPage('documentation', 'buildings', {
    lede: { en: 'Every structure surveyed, drawn and archived by the documentation programme.', ku: 'هەموو پێکهاتەیەک کە لەلایەن پڕۆگرامی تۆمارکردنەوە پشکنراوە، نەخشەی بۆ کێشراوە و ئەرشیف کراوە.', ar: 'كل بناء مسحه وثوّقه وأرشفه برنامج التوثيق.' },
    leaflet: true,
    body: lang => mapBlock(lang, { full: true })
      + `<section class="sec" style="padding-top:0"><div class="wrap"><div class="rows">
      ${records.map(r => recordRow(r, lang)).join('')}</div>
      ${records.length < 3 ? emptyNote(lang) : ''}</div></section>`
  });

  /* ---- Learn: seminars and courses + studies and reports ---- */
  /* Learn is not a second events listing — it teaches people to read the
     archive, using KHAN's own drawings as the worked example. */
  buildBranchPage('documentation', 'learn', {
    lede: {
      en: 'A measured drawing is a way of thinking about a building. Here is how to read the four we made of Haji Daood Mosque — the same four we make of every building we record.',
      ku: 'نەخشەی پێوراو شێوازێکی بیرکردنەوەیە دەربارەی بینایەک. لێرەدا چۆنیەتی خوێندنەوەی ئەو چوارەی بۆ مزگەوتی حاجی داود دروستمان کردن — هەمان چوار کە بۆ هەموو بینایەک دروستیان دەکەین.',
      ar: 'الرسم المقيس طريقة في التفكير بالمبنى. إليك كيف تقرأ الأربعة التي أنجزناها لجامع حاجي داود — وهي نفسها التي ننجزها لكل مبنى نوثّقه.'
    },
    body: lang => {
      const DRAW = [
        { img: '/assets/img/uploads/haji-daood-plan.jpg', n: '01',
          t: { en: 'Plan', ku: 'پلان', ar: 'المخطط' },
          d: { en: 'A horizontal cut taken about a metre above the floor, looking down. It answers where things are: how thick the walls run, where the supports stand, where you can walk. On this mosque the plan is what tells you there are six supports along the centre of the hall.',
               ku: 'بڕینێکی ئاسۆیی نزیکەی مەترێک لەسەر زەوی، بە سەرەوەڕا سەیردەکات. وەڵامی ئەوە دەداتەوە کە شتەکان لە کوێن: دیوارەکان چەند ئەستوورن، ستوونەکان لە کوێ ڕاوەستاون، لە کوێدا دەتوانیت بڕۆیت. لەم مزگەوتەدا پلانەکە ئەوەت پێ دەڵێت کە شەش ستوون بە درێژایی ناوەڕاستی هۆڵەکە هەن.',
               ar: 'قطع أفقي على ارتفاع متر تقريباً من الأرض، بالنظر إلى الأسفل. يجيب عن أين تقع الأشياء: سماكة الجدران، ومواضع الأسناد، وأين يمكنك السير. في هذا الجامع، المخطط هو ما يخبرك بوجود ستة أسناد على محور القاعة.' } },
        { img: '/assets/img/uploads/haji-daood-section.jpg', n: '02',
          t: { en: 'Section', ku: 'بڕگە', ar: 'المقطع' },
          d: { en: 'A vertical cut, as if the building were sliced and one half removed. It answers how high and how it stands up: where the arches spring, how the domes sit on them. Seven bays span the length of this hall, and only the section shows it.',
               ku: 'بڕینێکی ستوونی، وەک ئەوەی بیناکە بڕدرابێت و نیوەیەکی لابرابێت. وەڵامی ئەوە دەداتەوە کە چەند بەرزە و چۆن ڕاوەستاوە: تاقەکان لە کوێوە دەستپێدەکەن، قوبەکان چۆن لەسەریان دادەنیشن. حەوت بڕگە درێژی ئەم هۆڵە دادەپۆشن، و تەنها بڕگەکە پیشانی دەدات.',
               ar: 'قطع رأسي، كأنّ المبنى شُطر وأُزيل نصفه. يجيب عن الارتفاع وكيفية الوقوف: من أين تنطلق الأقواس، وكيف تستقر القباب عليها. سبعة بحور تمتد على طول هذه القاعة، والمقطع وحده يُظهر ذلك.' } },
        { img: '/assets/img/uploads/haji-daood-axonometric.jpg', n: '03',
          t: { en: 'Axonometric', ku: 'ئەکسۆنۆمێتری', ar: 'الأكسنومتري' },
          d: { en: 'The building drawn at an angle, cut open, with every dimension still measurable — unlike a photograph, where perspective distorts everything it touches. This is the drawing that explains a structure to someone who has never been inside: the roof lifted off, the arches left standing.',
               ku: 'بیناکە بە گۆشەیەکەوە و بە کراوەیی دەکێشرێت، و هەموو ڕەهەندێک هێشتا دەپێورێت — بەپێچەوانەی وێنەیەک، کە پێشبینی هەموو شتێک شێواندوو دەکات. ئەمە ئەو نەخشەیەیە کە پێکهاتەیەک بۆ کەسێک ڕوون دەکاتەوە کە هەرگیز لە ناویدا نەبووە: سەقفەکە هەڵگیراوە، تاقەکان ڕاوەستاون.',
               ar: 'يُرسم المبنى بزاوية ومقطوعاً، مع بقاء كل بُعد قابلاً للقياس — بخلاف الصورة التي يشوّه المنظور فيها كل ما يلمسه. هذا هو الرسم الذي يشرح بنية لمن لم يدخلها قط: السقف مرفوع، والأقواس قائمة.' } },
        { img: '/assets/img/uploads/haji-daood-model.jpg', n: '04',
          t: { en: 'Three-dimensional model', ku: 'مۆدێلی سێ ڕەهەندی', ar: 'النموذج ثلاثي الأبعاد' },
          d: { en: 'All of the above held in one object, which can be cut anywhere and turned to any angle. A plan and a section are two decisions about where to cut; the model keeps every other decision available.',
               ku: 'هەموو ئەوانەی سەرەوە لە یەک شتدا کۆدەبنەوە، کە دەتوانرێت لە هەر شوێنێک ببڕدرێت و بۆ هەر گۆشەیەک بسووڕێندرێت. پلان و بڕگە دوو بڕیارن دەربارەی ئەوەی لە کوێ ببڕدرێت؛ مۆدێلەکە هەموو بڕیارەکانی تر بەردەست دەهێڵێتەوە.',
               ar: 'كل ما سبق مجتمعاً في جسم واحد يمكن قطعه من أي مكان وإدارته إلى أي زاوية. المخطط والمقطع قراران حول موضع القطع؛ أما النموذج فيُبقي كل القرارات الأخرى متاحة.' } }
      ];
      const items = DRAW.map((x, i) => `<div class="read-row" data-rv style="--d:${i * 90}ms">
        <div class="read-pic">${picture(x.img, sizeAttr(x.img) + ' loading="lazy" decoding="async"', t(x.t, lang), '(max-width: 860px) 100vw, 46vw')}</div>
        <div class="read-txt">
          <span class="num">${x.n}</span>
          <h3>${esc(t(x.t, lang))}</h3>
          <p>${esc(t(x.d, lang))}</p>
        </div>
      </div>`).join('');
      return `<section class="sec"><div class="wrap"><div class="read-list">${items}</div></div></section>`
        + `<section class="sec" style="padding-top:0"><div class="wrap">
            ${secHead({ eyebrow: ui.strings.contents, title: D.learn.studies }, lang)}
            <div class="grid g-3">${publications.map((p, i) => pubCard(p, lang, i)).join('')}</div>
          </div></section>`
        + BLOCK.cta({
            eyebrow: sec(b, 'buildings'),
            title: { en: 'Now read a real one.', ku: 'ئێستا یەکێکی ڕاستەقینە بخوێنەرەوە.', ar: 'والآن اقرأ واحداً حقيقياً.' },
            lede: { en: 'Every documented building carries its full set of drawings, free to study.',
                    ku: 'هەر بینایەکی تۆمارکراو کۆمەڵە نەخشەکەی تەواوی هەڵدەگرێت، بێبەرامبەر بۆ لێکۆڵینەوە.',
                    ar: 'كل مبنى موثّق يحمل مجموعة رسوماته الكاملة، متاحة للدراسة مجاناً.' },
            primary: { label: sec(b, 'buildings'), url: 'documentation/buildings' }
          }, lang);
    }
  });

  /* ---- Map ---- */
  /* The page a building owner actually lands on: what happens if they write,
     what it costs them, and what they should do before anything else. */
  buildBranchPage('documentation', 'conserve', {
    lede: D.conserve.lede,
    body: lang => BLOCK.steps({
        eyebrow: { en: 'What happens next', ku: 'دواتر چی ڕوودەدات', ar: 'ماذا يحدث بعد ذلك' },
        title: { en: 'From your message to a record', ku: 'لە پەیامەکەتەوە بۆ تۆمارێک', ar: 'من رسالتك إلى سجل' },
        items: [
          { num: '01',
            title: { en: 'You write to us', ku: 'بۆمان دەنووسیت', ar: 'تكتب إلينا' },
            text: { en: 'The name of the building, where it stands, and a photograph from your phone. That is enough. You do not need to know its date or its history.',
                    ku: 'ناوی بیناکە، لە کوێ ڕاوەستاوە، و وێنەیەک لە مۆبایلەکەتەوە. ئەوە بەسە. پێویست ناکات مێژوو یان ڕابردووی بزانیت.',
                    ar: 'اسم المبنى وموقعه وصورة من هاتفك. هذا يكفي. لا يلزمك معرفة تاريخه أو حكايته.' } },
          { num: '02',
            title: { en: 'We visit and look', ku: 'سەردان دەکەین و سەیری دەکەین', ar: 'نزور وننظر' },
            text: { en: 'A short visit to see the condition of the structure. We tell you honestly whether it is urgent, and whether we are the right people to help.',
                    ku: 'سەردانێکی کورت بۆ بینینی دۆخی پێکهاتەکە. بە ڕاستگۆییەوە پێت دەڵێین ئایا پەلەیە، و ئایا ئێمە ئەو کەسانەین کە دەتوانین یارمەتی بدەین.',
                    ar: 'زيارة قصيرة لمعاينة حالة البناء. نخبرك بصدق إن كان الأمر عاجلاً، وإن كنا الجهة المناسبة للمساعدة.' } },
          { num: '03',
            title: { en: 'We measure and draw', ku: 'دەیپێوین و دەیکێشین', ar: 'نقيس ونرسم' },
            text: { en: 'Survey on site, photographs of every elevation, and a set of drawings to conservation standard. The record exists from this point on, whatever happens next.',
                    ku: 'پشکنین لە شوێنەکەدا، وێنەی هەموو ڕوویەک، و کۆمەڵە نەخشەیەک بە ستانداردی پاراستن. تۆمارەکە لەم خاڵەوە بوونی هەیە، هەرچی دواتر ڕوو بدات.',
                    ar: 'مسح في الموقع، وصور لكل واجهة، ومجموعة رسومات وفق معايير الحفاظ. يوجد السجل من هذه النقطة فصاعداً، مهما جرى بعدها.' } },
          { num: '04',
            title: { en: 'You own the drawings', ku: 'نەخشەکان هی تۆن', ar: 'الرسومات ملكك' },
            text: { en: 'They are yours to use with any architect or contractor. KHAN asks only to keep a copy in the public archive, and even that can wait if you prefer.',
                    ku: 'هی تۆن بۆ بەکارهێنان لەگەڵ هەر تەلارساز یان کۆمپانیایەک. خان تەنها داوا دەکات کۆپییەک لە ئەرشیفی گشتیدا بهێڵێتەوە، و ئەوەش دەتوانێت چاوەڕێ بکات ئەگەر پێت باشە.',
                    ar: 'هي لك لتستخدمها مع أي معماري أو مقاول. تطلب خان فقط الاحتفاظ بنسخة في الأرشيف العام، ويمكن تأجيل ذلك إن فضّلت.' } }
        ]
      }, lang)
      + `<section class="sec" style="padding-top:0"><div class="wrap">
        <div class="grid g-2" style="gap:clamp(28px,4vw,64px);align-items:start">
          <div data-rv>${formEl(lang, 'conserve')}</div>
          <div class="grid" style="grid-template-columns:1fr;gap:14px" data-rv style="--d:140ms">
            ${docServices.slice(0, 4).map(s => `<div class="card">
              <span class="ico">${ICON[s.icon] || ICON.doc}</span>
              <h3 style="font-size:16px">${esc(t(s.title, lang))}</h3><p>${esc(t(s.text, lang))}</p></div>`).join('')}
          </div>
        </div></div></section>`
      + BLOCK.faq({
        eyebrow: { en: 'Before you write', ku: 'پێش ئەوەی بنووسیت', ar: 'قبل أن تكتب' },
        title: { en: 'The questions owners ask first', ku: 'ئەو پرسیارانەی خاوەنەکان یەکەم جار دەیکەن', ar: 'الأسئلة التي يطرحها الملّاك أولاً' },
        items: [
          { q: { en: 'What does this cost me?', ku: 'ئەمە چەندم تێدەچێت؟', ar: 'كم يكلّفني هذا؟' },
            a: { en: 'Documentation costs you nothing. KHAN is a non-governmental organization and the survey is funded by our programme, not by the owner. Repair work is a separate conversation with its own budget.',
                 ku: 'تۆمارکردن هیچی بۆت تێناچێت. خان ڕێکخراوێکی نەحکوومییە و پشکنینەکە لەلایەن پڕۆگرامەکەمانەوە خەرجی دەکرێت، نەک لەلایەن خاوەنەکەوە. کاری چاککردنەوە گفتوگۆیەکی جیاوازە بە بودجەی خۆیەوە.',
                 ar: 'التوثيق لا يكلّفك شيئاً. خان منظمة غير حكومية، والمسح يُموّل من برنامجنا لا من المالك. أما أعمال الإصلاح فحديث منفصل بميزانيته الخاصة.' } },
          { q: { en: 'Does documenting it mean I lose control of my building?', ku: 'ئایا تۆمارکردنی واتای ئەوەیە کە کۆنترۆڵی بیناکەم لەدەست دەدەم؟', ar: 'هل يعني التوثيق أن أفقد السيطرة على مبناي؟' },
            a: { en: 'No. A record is information, not a legal status. We do not register your building with anyone, and we do not publish anything about it without your permission.',
                 ku: 'نەخێر. تۆمارێک زانیارییە، نەک دۆخێکی یاسایی. ئێمە بیناکەت لەلای هیچ لایەنێک تۆمار ناکەین، و هیچ شتێکی دەربارەی بڵاو ناکەینەوە بەبێ مۆڵەتی تۆ.',
                 ar: 'لا. السجل معلومات لا صفة قانونية. لا نسجّل مبناك لدى أي جهة، ولا ننشر عنه شيئاً دون إذنك.' } },
          { q: { en: 'The building is in bad condition. Is it too late?', ku: 'بیناکە لە دۆخێکی خراپدایە. ئایا درەنگە؟', ar: 'المبنى في حالة سيئة. هل فات الأوان؟' },
            a: { en: 'Rarely. A building that is standing can be recorded, and a building that has been recorded can be rebuilt accurately if the worst happens. The drawings are worth making precisely when the fabric is at risk.',
                 ku: 'بە دەگمەن. بینایەک کە ڕاوەستاوە دەتوانرێت تۆمار بکرێت، و بینایەک کە تۆمار کراوە دەتوانرێت بە وردی دروست بکرێتەوە ئەگەر خراپترین شت ڕوو بدات. نەخشەکان بەتایبەت ئەو کاتە بەنرخن کە پێکهاتەکە لە مەترسیدایە.',
                 ar: 'نادراً. المبنى القائم يمكن توثيقه، والمبنى الموثّق يمكن إعادة بنائه بدقة إن وقع الأسوأ. الرسومات تستحق الإنجاز تحديداً حين يكون النسيج مهدداً.' } },
          { q: { en: 'How long does it take?', ku: 'چەند کاتی دەوێت؟', ar: 'كم يستغرق ذلك؟' },
            a: { en: 'A small house takes a few days on site and a few weeks to draw. A mosque or a khan takes longer. We tell you the timetable after the first visit, not before.',
                 ku: 'ماڵێکی بچووک چەند ڕۆژێک لە شوێنەکەدا و چەند هەفتەیەک بۆ کێشان دەخایەنێت. مزگەوتێک یان خانێک زیاتری دەوێت. خشتەی کات دوای یەکەم سەردان پێت دەڵێین، نەک پێشتر.',
                 ar: 'بيت صغير يستغرق أياماً في الموقع وأسابيع في الرسم. أما جامع أو خان فيحتاج وقتاً أطول. نخبرك بالجدول بعد الزيارة الأولى لا قبلها.' } }
        ]
      }, lang)
  });

  /* ---- one page per documented building ---- */
  records.forEach(r => {
    buildDetail('documentation', 'buildings', 'documentation/buildings/' + r.slug, {
      title: () => r.title, lede: () => r.summary,
      schema: lang => [Object.assign({
        '@type': ['LandmarksOrHistoricalBuildings', 'TouristAttraction'],
        '@id': SITE + url(lang, 'documentation/buildings/' + r.slug) + '#place',
        name: t(r.title, lang), description: t(r.summary, lang),
        url: SITE + url(lang, 'documentation/buildings/' + r.slug),
        address: { '@type': 'PostalAddress', addressLocality: t(r.place, lang), addressCountry: 'IQ' },
        subjectOf: { '@id': ORG_ID }
      }, r.coords && r.coords.lat ? {
        geo: { '@type': 'GeoCoordinates', latitude: r.coords.lat, longitude: r.coords.lng }
      } : {})],
      body: lang => `<section class="sec-tight"><div class="wrap"><div data-rv="mask">${media(r.image, 'r-16-10', t(r.title, lang))}</div></div></section>
      <section class="sec-tight" style="padding-top:0"><div class="wrap"><div class="kv" data-rv>
        <div><div class="k">${esc(S('location', lang))}</div><div class="v">${esc(t(r.place, lang))}</div></div>
        <div><div class="k">${esc(t(r.kind, lang))}</div><div class="v">${esc(r.year)}</div></div>
        <div><div class="k">${esc(S('contents', lang))}</div><div class="v">${esc(t(r.items, lang))}</div></div>
        <div><div class="k">${esc(S('download', lang))}</div><div class="v">${esc(S('open', lang))}</div></div>
      </div></div></section>
      <section class="sec" style="padding-top:0"><div class="wrap"><div class="rt"><p data-rv>${esc(t(r.summary, lang))}</p></div>
        </div></section>
      ${exploreBlock(r, lang)}
      ${r.gallery && r.gallery.length ? BLOCK.gallery({
        eyebrow: { en: 'Gallery', ku: 'گەلەری', ar: 'المعرض' },
        title: { en: 'Drawings and photographs', ku: 'نەخشە و وێنەکان', ar: 'الرسومات والصور' },
        items: r.gallery }, lang) : ''}
      ${(r.before !== undefined || r.after !== undefined) ? BLOCK.compare({
        eyebrow: { en: 'Restoration', ku: 'نۆژەنکردنەوە', ar: 'الترميم' },
        title: { en: 'Before and after', ku: 'پێش و پاش', ar: 'قبل وبعد' },
        before: r.before, after: r.after,
        beforeLabel: { en: 'Before', ku: 'پێش', ar: 'قبل' },
        afterLabel: { en: 'After', ku: 'پاش', ar: 'بعد' },
        caption: r.compareCaption }, lang) : ''}
      ${records.length > 1 ? `<section class="sec" style="padding-top:0"><div class="wrap"><div class="rows">
        ${records.filter(x => x.slug !== r.slug).map(x => recordRow(x, lang)).join('')}</div></div></section>` : ''}`
    });
  });
}

function buildMagazine() {
  const b = BR.magazine;
  buildBranchLanding(b);

  buildBranchPage('magazine', 'articles', {
    lede: { en: 'Essays, interviews and photo stories from Khan Magazine — architecture, cities and nature, written and published in Kurdish.', ku: 'وتار، چاوپێکەوتن و چیرۆکی وێنەیی لە گۆڤاری خانەوە — تەلارسازی، شار و سروشت، بە کوردی نووسراو و بڵاوکراوە.', ar: 'مقالات ومقابلات وقصص مصوّرة من مجلة خان — العمارة والمدن والطبيعة، مكتوبة ومنشورة بالكردية.' },
    body: lang => `<section class="sec"><div class="wrap"><div class="artgrid">${articles.map((a, i) => articleCard(a, lang, i)).join('')}</div></div></section>`
  });

  buildBranchPage('magazine', 'issues', {
    lede: { en: 'The magazine is published twice a year. Every issue stays online permanently.', ku: 'گۆڤارەکە ساڵی دوو جار بڵاو دەکرێتەوە. هەموو ژمارەیەک بە هەمیشەیی لەسەر هێڵ دەمێنێتەوە.', ar: 'تصدر المجلة مرتين سنوياً. ويبقى كل عدد على الإنترنت بشكل دائم.' },
    body: lang => {
      const byIssue = {};
      articles.forEach(a => { (byIssue[a.issue] = byIssue[a.issue] || []).push(a); });
      return Object.keys(byIssue).sort().reverse().map(iss => `
        <section class="sec" style="padding-bottom:0"><div class="wrap">
          ${secHead({ eyebrow: ui.strings.issue, title: { en: 'Issue ' + iss, ku: 'ژمارە ' + iss, ar: 'العدد ' + iss } }, lang)}
          <div class="artgrid">${byIssue[iss].map((a, i) => articleCard(a, lang, i)).join('')}</div>
        </div></section>`).join('') + '<div style="height:clamp(56px,7vw,104px)"></div>';
    }
  });

  buildBranchPage('magazine', 'submit', {
    lede: { en: 'We commission from practitioners, students and residents. You do not need to have written for a magazine before.', ku: 'لە کارکەران، قوتابیان و دانیشتووانەوە داوای نووسین دەکەین. پێویست نییە پێشتر بۆ گۆڤارێک نووسیبێت.', ar: 'نكلّف ممارسين وطلبة وسكاناً. لست بحاجة لأن تكون قد كتبت في مجلة من قبل.' },
    body: lang => `<section class="sec"><div class="wrap">${formEl(lang, 'pitch')}</div></section>`
  });

  articles.forEach(a => {
    buildDetail('magazine', 'articles', 'magazine/articles/' + a.slug, {
      title: () => a.title, lede: () => a.summary,
      schema: lang => [{
        '@type': 'Article', headline: t(a.title, lang), description: t(a.summary, lang),
        datePublished: a.date, inLanguage: HTML_LANG[lang],
        author: { '@type': 'Organization', name: t(a.author, lang) },
        publisher: { '@id': ORG_ID },
        mainEntityOfPage: SITE + url(lang, 'magazine/articles/' + a.slug)
      }],
      body: lang => {
        const paras = (a.body[lang] || a.body.en).map((x, i) => `<p data-rv style="--d:${i * 90}ms">${esc(x)}</p>`).join('');
        const others = articles.filter(x => x.slug !== a.slug).slice(0, 3);
        return `<section class="sec-tight"><div class="wrap"><div data-rv="mask">${media(a.image, 'r-16-10', t(a.title, lang))}</div></div></section>
        <section class="sec" style="padding-top:clamp(24px,3vw,44px)"><div class="wrap">
          <p class="eyebrow" data-rv>${esc(S('by', lang))} ${esc(t(a.author, lang))} · ${esc(fmtDate(a.date, lang))}</p>
          <div class="rt" style="margin-top:22px">${paras}</div></div></section>
        <section class="sec" style="padding-top:0"><div class="wrap">
          ${secHead({ eyebrow: ui.strings.readArticle, title: sec(b, 'articles') }, lang)}
          <div class="artgrid">${others.map((x, i) => articleCard(x, lang, i)).join('')}</div></div></section>`;
      }
    });
  });
}

function buildActivities() {
  const b = BR.activities;
  buildBranchLanding(b);

  buildBranchPage('activities', 'events', {
    lede: { en: 'Conferences, workshops, field schools and public programmes — everything open to the public, and everything you can apply to join.', ku: 'هەموو ئەوەی بۆ گشت کراوەیە، و هەموو ئەوەی دەتوانیت داوای بەشداری تێدا بکەیت.', ar: 'كل ما هو مفتوح للجمهور، وكل ما يمكنك التقدّم للمشاركة فيه.' },
    body: lang => `<section class="sec"><div class="wrap">
      ${secHead({ eyebrow: ui.strings.upcoming }, lang)}
      <div class="rows">${events.filter(e => e.status !== 'past').map(e => eventRow(e, lang)).join('')}</div>
      <div style="height:44px"></div>
      ${secHead({ eyebrow: ui.strings.past }, lang)}
      <div class="rows">${events.filter(e => e.status === 'past').map(e => eventRow(e, lang)).join('')}</div>
    </div></section>`
  });

  buildBranchPage('activities', 'training', {
    lede: { en: 'Paid apprenticeships and short courses in traditional building trades.', ku: 'فێرخوازیی بەکرێ و کۆرسی کورت لە پیشە نەریتییەکانی بیناسازیدا — گەچ، بەرد و دار، فێربوون لەلایەن پیشەوەرانی ئەم شارەوە.', ar: 'تدريب مهني مأجور ودورات قصيرة في حرف البناء التقليدية.' },
    body: lang => `<section class="sec"><div class="wrap">
      <div class="rows">${events.filter(e => /Workshop|وۆرکشۆپ|ورشة|Field school|قوتابخانە|مدرسة/.test(t(e.kind, lang))).map(e => eventRow(e, lang)).join('')}</div>
    </div></section>`
      + BLOCK.levels(page('donate').blocks.find(x => x.type === 'levels'), lang)
  });

  buildBranchPage('activities', 'volunteer', {
    lede: { en: 'Field seasons run in spring and autumn. Training is provided; travel and accommodation are covered.', ku: 'وەرزی مەیدانی لە بەهار و پاییزدا بەڕێوە دەچێت. ڕاهێنان پێشکەش دەکرێت؛ خەرجیی گەشت و نیشتەجێبوون دابین دەکرێت.', ar: 'تُقام المواسم الميدانية في الربيع والخريف. التدريب متوفر، والسفر والإقامة مغطّيان.' },
    body: lang => {
      const gi = page('get-involved');
      return BLOCK.pillars(gi.blocks.find(x => x.type === 'pillars'), lang)
        + `<section class="sec" style="padding-top:0"><div class="wrap">${formEl(lang, 'volunteer')}</div></section>`;
    }
  });

  events.forEach(e => {
    buildDetail('activities', 'events', 'activities/events/' + e.slug, {
      title: () => e.title, lede: () => e.summary,
      schema: lang => [{
        '@type': 'Event', name: t(e.title, lang), description: t(e.summary, lang),
        startDate: e.date, endDate: e.endDate || e.date,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: { '@type': 'Place', name: t(e.place, lang),
          address: { '@type': 'PostalAddress', addressLocality: t(e.place, lang), addressCountry: 'IQ' } },
        organizer: { '@id': ORG_ID },
        url: SITE + url(lang, 'activities/events/' + e.slug)
      }],
      body: lang => {
        const paras = (e.body[lang] || e.body.en).map((x, i) => `<p data-rv style="--d:${i * 90}ms">${esc(x)}</p>`).join('');
        return `<section class="sec-tight"><div class="wrap"><div class="kv" data-rv>
          <div><div class="k">${esc(t(e.kind, lang))}</div><div class="v">${esc(dateRange(e.date, e.endDate, lang))}</div></div>
          <div><div class="k">${esc(S('location', lang))}</div><div class="v">${esc(t(e.place, lang))}</div></div>
          <div><div class="k">${esc(S('open', lang))}</div><div class="v">${esc(S(e.status === 'past' ? 'past' : 'open', lang))}</div></div>
          <div><div class="k">${esc(S('register', lang))}</div><div class="v">${esc(settings.contact.email)}</div></div>
        </div></div></section>
        <section class="sec" style="padding-top:0"><div class="wrap"><div class="rt">${paras}</div>
          <div style="margin-top:26px">${e.status === 'past' ? '' : `<a class="btn btn-primary" href="${url(lang, 'activities/volunteer')}">${esc(S('register', lang))}${ICON.arrow}</a>`}</div>
        </div></section>
        <section class="sec" style="padding-top:0"><div class="wrap"><div class="rows">
          ${events.filter(x => x.slug !== e.slug).map(x => eventRow(x, lang)).join('')}</div></div></section>`;
      }
    });
  });
}

function buildBIM() {
  const b = BR.bim;
  const bimServices = read('bim-services.json').items;
  buildBranchLanding(b);

  buildBranchPage('bim', 'services', {
    lede: {
      en: 'What a model does that a drawing cannot: carry the building\u2019s data with its geometry.',
      ku: '\u0626\u06d5\u0648\u06d5\u06cc \u0645\u06c6\u062f\u06ceل \u062f\u06d5\u06cc\u06a9\u0627\u062a \u0648 \u0646\u06d5\u062e\u0634\u06d5 \u0646\u0627\u06cc\u0643\u0627\u062a: \u0647\u06d5\u06b5\u06af\u0631\u062a\u0646\u06cc \u062f\u0627\u062a\u0627\u06cc \u0628\u06cc\u0646\u0627\u06a9\u06d5 \u0644\u06d5\u06af\u06d5\u06b5 \u0634\u06ce\u0648\u06d5\u06cc \u0626\u06d5\u0646\u062f\u0627\u0632\u06d5\u06cc\u06cc\u06cc\u062f\u0627.',
      ar: '\u0645\u0627 \u064a\u0641\u0639\u0644\u0647 \u0627\u0644\u0646\u0645\u0648\u0630\u062c \u0648\u0644\u0627 \u064a\u0633\u062a\u0637\u064a\u0639\u0647 \u0627\u0644\u0631\u0633\u0645: \u0623\u0646 \u064a\u062d\u0645\u0644 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u0628\u0646\u0649 \u0645\u0639 \u0647\u0646\u062f\u0633\u062a\u0647.'
    },
    body: lang => `<section class="sec"><div class="wrap"><div class="grid g-3">
      ${bimServices.map((s, i) => `<div class="card" data-rv style="--d:${i * 100}ms">
        <span class="ico">${ICON[s.icon] || ICON.cube}</span>
        <h3>${esc(t(s.title, lang))}</h3><p>${esc(t(s.text, lang))}</p></div>`).join('')}
      </div></div></section>`
      + BLOCK.cta({
        eyebrow: ui.strings.getInTouch,
        title: { en: 'Have a building that needs modelling?', ku: '\u0628\u06cc\u0646\u0627\u06cc\u06d5\u06a9\u062a \u0647\u06d5\u06cc\u06d5 \u067e\u06ceو\u06cc\u0633\u062a\u06cc \u0628\u06d5 \u0645\u06c6\u062f\u06ceل\u06a9\u0631\u062f\u0646 \u0628\u06ce\u062a\u061f', ar: '\u0647\u0644 \u0644\u062f\u064a\u0643 \u0645\u0628\u0646\u0649 \u064a\u062d\u062a\u0627\u062c \u0625\u0644\u0649 \u0646\u0645\u0630\u062c\u0629\u061f' },
        lede: b.summary,
        primary: { label: ui.strings.getInTouch, url: 'contact' }
      }, lang)
  });

  buildBranchPage('bim', 'workflow', {
    lede: {
      en: 'Five steps from a building standing in Erbil to a model a conservation team can work from.',
      ku: '\u067e\u06ce\u0646\u062c \u0647\u06d5\u0646\u06af\u0627\u0648 \u0644\u06d5 \u0628\u06cc\u0646\u0627\u06cc\u06d5\u06a9\u06cc \u0695\u0627\u0648\u06d5\u0633\u062a\u0627\u0648\u06cc \u0647\u06d5\u0648\u0644\u06ce\u0631\u06d5\u0648\u06d5 \u0628\u06c6 \u0645\u06c6\u062f\u06ceل\u06ce\u06a9 \u06a9\u06d5 \u062a\u06cc\u0645\u06cc \u067e\u0627\u0631\u0627\u0633\u062a\u0646 \u0628\u062a\u0648\u0627\u0646\u06ceت \u0644\u06d5\u0633\u06d5\u0631\u06cc \u06a9\u0627\u0631 \u0628\u06a9\u0627\u062a.',
      ar: '\u062e\u0645\u0633 \u062e\u0637\u0648\u0627\u062a \u0645\u0646 \u0645\u0628\u0646\u0649 \u0642\u0627\u0626\u0645 \u0641\u064a \u0623\u0631\u0628\u064a\u0644 \u0625\u0644\u0649 \u0646\u0645\u0648\u0630\u062c \u064a\u0639\u0645\u0644 \u0639\u0644\u064a\u0647 \u0641\u0631\u064a\u0642 \u0627\u0644\u062d\u0641\u0627\u0638.'
    },
    body: lang => BLOCK.steps({
      eyebrow: ui.strings.contents,
      items: [
        { num: '01',
          title: { en: 'Survey on site', ku: '\u067e\u0634\u06a9\u0646\u06cc\u0646 \u0644\u06d5 \u0634\u0648\u06ce\u0646', ar: '\u0627\u0644\u0645\u0633\u062d \u0641\u064a \u0627\u0644\u0645\u0648\u0642\u0639' },
          text: { en: 'Laser scanning and photogrammetry, with hand measurement where the scanner cannot reach.', ku: '\u0633\u06a9\u0627\u0646\u06cc \u0644\u06d5\u06cc\u0632\u06d5\u0631\u06cc \u0648 \u0641\u06c6\u062a\u06c6\u06af\u0631\u0627\u0645\u06ceت\u0631\u06cc\u060c \u0644\u06d5\u06af\u06d5\u06b5 \u067e\u06ceو\u0627\u0646\u06d5\u06cc \u062f\u06d5\u0633\u062a\u06cc \u0644\u06d5\u0648 \u0634\u0648\u06ce\u0646\u0627\u0646\u06d5\u06cc \u0633\u06a9\u0627\u0646\u06d5\u0631 \u0646\u0627\u06af\u0627\u062a\u06ce.', ar: '\u0645\u0633\u062d \u0628\u0627\u0644\u0644\u064a\u0632\u0631 \u0648\u0645\u0633\u062d \u062a\u0635\u0648\u064a\u0631\u064a\u060c \u0645\u0639 \u0642\u064a\u0627\u0633 \u064a\u062f\u0648\u064a \u062d\u064a\u062b \u0644\u0627 \u064a\u0635\u0644 \u0627\u0644\u0645\u0627\u0633\u062d.' } },
        { num: '02',
          title: { en: 'Register the point cloud', ku: '\u062a\u06c6\u0645\u0627\u0631\u06a9\u0631\u062f\u0646\u06cc \u0647\u06d5\u0648\u0631\u06cc \u062e\u0627\u06b5', ar: '\u062a\u0633\u062c\u064a\u0644 \u0633\u062d\u0627\u0628\u0629 \u0627\u0644\u0646\u0642\u0627\u0637' },
          text: { en: 'Scans are aligned into one cloud and checked against control points, so every later measurement is trustworthy.', ku: '\u0633\u06a9\u0627\u0646\u06d5\u06a9\u0627\u0646 \u062f\u06d5\u0628\u0646\u06d5 \u06cc\u06d5\u06a9 \u0647\u06d5\u0648\u0631 \u0648 \u0628\u06d5\u0631\u0627\u0645\u0628\u06d5\u0631 \u0628\u06d5 \u062e\u0627\u06b5\u06cc \u06a9\u06c6\u0646\u062a\u0695\u06c6\u06b5 \u062a\u0627\u0642\u06cc \u062f\u06d5\u06a9\u0631\u06ceن\u06d5\u0648\u06d5\u060c \u062a\u0627\u06a9\u0648 \u0647\u06d5\u0645\u0648\u0648 \u067e\u06ceو\u0627\u0646\u06d5\u06cc\u06d5\u06a9\u06cc \u062f\u0648\u0627\u062a\u0631 \u0645\u062a\u0645\u0627\u0646\u06d5\u067e\u06ceك\u0631\u0627\u0648 \u0628\u06ceت.', ar: '\u062a\u064f\u062d\u0627\u0630\u0649 \u0627\u0644\u0645\u0633\u0648\u062d\u0627\u062a \u0641\u064a \u0633\u062d\u0627\u0628\u0629 \u0648\u0627\u062d\u062f\u0629 \u0648\u062a\u064f\u062f\u0642\u0642 \u0645\u0642\u0627\u0628\u0644 \u0646\u0642\u0627\u0637 \u0636\u0628\u0637\u060c \u0644\u064a\u0643\u0648\u0646 \u0643\u0644 \u0642\u064a\u0627\u0633 \u0644\u0627\u062d\u0642 \u0645\u0648\u062b\u0648\u0642\u0627\u064b.' } },
        { num: '03',
          title: { en: 'Model what is there', ku: '\u0645\u06c6\u062f\u06ceل\u06a9\u0631\u062f\u0646\u06cc \u0626\u06d5\u0648\u06d5\u06cc \u0647\u06d5\u06cc\u06d5', ar: '\u0646\u0645\u0630\u062c\u0629 \u0627\u0644\u0642\u0627\u0626\u0645' },
          text: { en: 'Walls, arches, vaults and openings built as real objects with real thicknesses — including the parts that lean.', ku: '\u062f\u06cc\u0648\u0627\u0631\u060c \u062a\u0627\u0642\u060c \u0642\u0648\u0628\u06d5 \u0648 \u06a9\u0631\u0627\u0648\u06d5\u06a9\u0627\u0646 \u0648\u06d5\u06a9 \u0634\u062a\u06cc \u0695\u0627\u0633\u062a\u06d5\u0642\u06cc\u0646\u06d5 \u0628\u06d5 \u0626\u06d5\u0633\u062a\u0648\u0648\u0631\u06cc \u0695\u0627\u0633\u062a\u06d5\u0642\u06cc\u0646\u06d5\u0648\u06d5 \u062f\u0631\u0648\u0633\u062a \u062f\u06d5\u06a9\u0631\u06ceن \u2014 \u0626\u06d5\u0648 \u0628\u06d5\u0634\u0627\u0646\u06d5\u0634 \u06a9\u06d5 \u0644\u0627\u0631\u0646.', ar: '\u062a\u064f\u0628\u0646\u0649 \u0627\u0644\u062c\u062f\u0631\u0627\u0646 \u0648\u0627\u0644\u0623\u0642\u0648\u0627\u0633 \u0648\u0627\u0644\u0642\u0628\u0627\u0628 \u0648\u0627\u0644\u0641\u062a\u062d\u0627\u062a \u0643\u0639\u0646\u0627\u0635\u0631 \u062d\u0642\u064a\u0642\u064a\u0629 \u0628\u0633\u0645\u0627\u0643\u0627\u062a \u062d\u0642\u064a\u0642\u064a\u0629 \u2014 \u0628\u0645\u0627 \u0641\u064a \u0630\u0644\u0643 \u0627\u0644\u0623\u062c\u0632\u0627\u0621 \u0627\u0644\u0645\u0627\u0626\u0644\u0629.' } },
        { num: '04',
          title: { en: 'Attach the data', ku: '\u0628\u06d5\u0633\u062a\u0646\u06cc \u062f\u0627\u062a\u0627\u06a9\u0627\u0646', ar: '\u0625\u0631\u0641\u0627\u0642 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a' },
          text: { en: 'Material, construction phase, condition and repair history are written onto the elements themselves.', ku: '\u06a9\u06d5\u0631\u06d5\u0633\u062a\u06d5\u060c \u0642\u06c6\u0646\u0627\u063a\u06cc \u0628\u06cc\u0646\u0627\u0633\u0627\u0632\u06cc\u060c \u062f\u06c6\u062e \u0648 \u0645\u06ceژ\u0648\u0648\u06cc \u0686\u0627\u06a9\u06a9\u0631\u062f\u0646\u06d5\u0648\u06d5 \u0644\u06d5\u0633\u06d5\u0631 \u062e\u0648\u062f\u06cc \u062a\u0648\u062e\u0645\u06d5\u06a9\u0627\u0646 \u062f\u06d5\u0646\u0648\u0648\u0633\u0631\u06ceن.', ar: '\u062a\u064f\u0643\u062a\u0628 \u0627\u0644\u0645\u0627\u062f\u0629 \u0648\u0645\u0631\u062d\u0644\u0629 \u0627\u0644\u0628\u0646\u0627\u0621 \u0648\u0627\u0644\u062d\u0627\u0644\u0629 \u0648\u062a\u0627\u0631\u064a\u062e \u0627\u0644\u0625\u0635\u0644\u0627\u062d \u0639\u0644\u0649 \u0627\u0644\u0639\u0646\u0627\u0635\u0631 \u0646\u0641\u0633\u0647\u0627.' } },
        { num: '05',
          title: { en: 'Deliver and archive', ku: '\u067e\u06ceش\u06a9\u06d5\u0634\u06a9\u0631\u062f\u0646 \u0648 \u0626\u06d5\u0631\u0634\u06cc\u0641\u06a9\u0631\u062f\u0646', ar: '\u0627\u0644\u062a\u0633\u0644\u064a\u0645 \u0648\u0627\u0644\u0623\u0631\u0634\u0641\u0629' },
          text: { en: 'Native files, IFC, drawings and quantities, with the point cloud kept so the work can always be verified.', ku: '\u0641\u0627\u06cc\u0644\u06cc \u0695\u06d5\u0633\u06d5\u0646\u060c IFC\u060c \u0646\u06d5\u062e\u0634\u06d5 \u0648 \u0628\u0695\u06d5\u06a9\u0627\u0646\u060c \u0644\u06d5\u06af\u06d5\u06b5 \u067e\u0627\u0631\u0627\u0633\u062a\u0646\u06cc \u0647\u06d5\u0648\u0631\u06cc \u062e\u0627\u06b5 \u062a\u0627\u06a9\u0648 \u0647\u06d5\u0645\u06cc\u0634\u06d5 \u0628\u062a\u0648\u0627\u0646\u0631\u06ceت \u06a9\u0627\u0631\u06d5\u06a9\u06d5 \u067e\u0634\u06a9\u0646\u06cc\u0646 \u0628\u06a9\u0631\u06ceت.', ar: '\u0645\u0644\u0641\u0627\u062a \u0623\u0635\u0644\u064a\u0629 \u0648IFC \u0648\u0631\u0633\u0648\u0645\u0627\u062a \u0648\u0643\u0645\u064a\u0627\u062a\u060c \u0645\u0639 \u062d\u0641\u0638 \u0633\u062d\u0627\u0628\u0629 \u0627\u0644\u0646\u0642\u0627\u0637 \u0644\u064a\u0638\u0644 \u0627\u0644\u062a\u062d\u0642\u0642 \u0645\u0645\u0643\u0646\u0627\u064b \u062f\u0627\u0626\u0645\u0627\u064b.' } }
      ]
    }, lang)
  });

  buildBranchPage('bim', 'standards', {
    lede: {
      en: 'How we define accuracy, naming and hand-over, so a model is still usable in ten years.',
      ku: '\u0686\u06c6\u0646 \u0648\u0631\u062f\u06cc\u060c \u0646\u0627\u0648\u0646\u0627\u0646 \u0648 \u0695\u0627\u062f\u06d5\u0633\u062a\u06a9\u0631\u062f\u0646 \u067e\u06ceن\u0627\u0633\u06d5 \u062f\u06d5\u06a9\u06d5\u06cc\u0646\u060c \u062a\u0627\u06a9\u0648 \u0645\u06c6\u062f\u06ceل\u06ce\u06a9 \u062f\u0648\u0627\u06cc \u062f\u06d5 \u0633\u0627\u06b5\u06cc\u0634 \u0628\u06d5\u06a9\u0627\u0631\u0647\u06ceن\u0631\u0627\u0648 \u0628\u06ceت.',
      ar: '\u0643\u064a\u0641 \u0646\u062d\u062f\u062f \u0627\u0644\u062f\u0642\u0629 \u0648\u0627\u0644\u062a\u0633\u0645\u064a\u0629 \u0648\u0627\u0644\u062a\u0633\u0644\u064a\u0645\u060c \u0644\u064a\u0628\u0642\u0649 \u0627\u0644\u0646\u0645\u0648\u0630\u062c \u0635\u0627\u0644\u062d\u0627\u064b \u0628\u0639\u062f \u0639\u0634\u0631 \u0633\u0646\u0648\u0627\u062a.'
    },
    body: lang => BLOCK.faq({
      eyebrow: ui.strings.contents,
      items: [
        { q: { en: 'What level of detail do you model to?', ku: '\u0628\u06d5 \u0686 \u0626\u0627\u0633\u062a\u06ce\u06a9\u06cc \u0648\u0631\u062f\u06cc \u0645\u06c6\u062f\u06ceل \u062f\u06d5\u06a9\u06d5\u0646\u061f', ar: '\u0625\u0644\u0649 \u0623\u064a \u0645\u0633\u062a\u0648\u0649 \u062a\u0641\u0635\u064a\u0644 \u062a\u064f\u0646\u0645\u0630\u062c\u0648\u0646\u061f' },
          a: { en: 'The level is agreed before work starts and written into the brief, because detail that nobody will use is detail nobody should pay for. For conservation we normally model to a tolerance of 1\u20132 cm on the historic fabric, and tighter where a structural decision depends on it.', ku: '\u0626\u0627\u0633\u062a\u06d5\u06a9\u06d5 \u067e\u06ceش \u062f\u06d5\u0633\u062a\u067e\u06ceك\u0631\u062f\u0646\u06cc \u06a9\u0627\u0631 \u0695\u06ceك\u062f\u06d5\u06a9\u06d5\u0648\u062a\u0646 \u0648 \u0644\u06d5 \u0628\u06d5\u0631\u0646\u0627\u0645\u06d5\u06a9\u06d5\u062f\u0627 \u062f\u06d5\u0646\u0648\u0648\u0633\u0631\u06ceت\u060c \u0686\u0648\u0646\u06a9\u06d5 \u0626\u06d5\u0648 \u0648\u0631\u062f\u06cc\u06cc\u06d5\u06cc \u06a9\u06d5\u0633 \u0628\u06d5\u06a9\u0627\u0631\u06cc \u0646\u0627\u0647\u06ceن\u06ce\u062a \u0646\u0627\u0628\u06ce \u06a9\u06d5\u0633 \u067e\u0627\u0631\u06d5\u06cc \u0628\u06c6 \u0628\u062f\u0627\u062a. \u0628\u06c6 \u067e\u0627\u0631\u0627\u0633\u062a\u0646 \u0628\u06d5 \u0632\u06c6\u0631\u06cc \u0628\u06d5 \u0644\u06ceد\u0627\u0646\u06cc \u0661\u2013\u0662 \u0633\u0645 \u0644\u06d5\u0633\u06d5\u0631 \u067e\u06ceك\u0647\u0627\u062a\u06d5\u06cc \u0645\u06ceژ\u0648\u0648\u06cc\u06cc \u0645\u06c6\u062f\u06ceل \u062f\u06d5\u06a9\u06d5\u06cc\u0646.', ar: '\u064a\u064f\u062a\u0641\u0642 \u0639\u0644\u0649 \u0627\u0644\u0645\u0633\u062a\u0648\u0649 \u0642\u0628\u0644 \u0628\u062f\u0621 \u0627\u0644\u0639\u0645\u0644 \u0648\u064a\u064f\u0643\u062a\u0628 \u0641\u064a \u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062c\u060c \u0644\u0623\u0646 \u0627\u0644\u062a\u0641\u0635\u064a\u0644 \u0627\u0644\u0630\u064a \u0644\u0646 \u064a\u0633\u062a\u062e\u062f\u0645\u0647 \u0623\u062d\u062f \u0644\u0627 \u064a\u0646\u0628\u063a\u064a \u0623\u0646 \u064a\u062f\u0641\u0639 \u062b\u0645\u0646\u0647 \u0623\u062d\u062f. \u0644\u0644\u062d\u0641\u0627\u0638 \u0646\u0646\u0645\u0630\u062c \u0639\u0627\u062f\u0629 \u0628\u062a\u0633\u0627\u0645\u062d 1\u20132 \u0633\u0645 \u0639\u0644\u0649 \u0627\u0644\u0646\u0633\u064a\u062c \u0627\u0644\u062a\u0627\u0631\u064a\u062e\u064a.' } },
        { q: { en: 'Which software do you work in?', ku: '\u0628\u06d5 \u0686 \u0646\u0631\u0645\u06d5\u0643\u0627\u0644\u0627\u064a\u06d5\u06a9 \u06a9\u0627\u0631 \u062f\u06d5\u06a9\u06d5\u0646\u061f', ar: '\u0628\u0623\u064a \u0628\u0631\u0646\u0627\u0645\u062c \u062a\u0639\u0645\u0644\u0648\u0646\u061f' },
          a: { en: 'Whatever the project needs, but every job is also handed over as IFC. Software changes; an open exchange format is what keeps a model readable long after the licence has expired.', ku: '\u0647\u06d5\u0631 \u0634\u062a\u06ce\u06a9 \u067e\u0695\u06c6\u0698\u06d5\u06a9\u06d5 \u067e\u06ceو\u06cc\u0633\u062a\u06cc \u067e\u06ce\u0628\u06ceت\u060c \u0628\u06d5\u06b5\u0627\u0645 \u0647\u06d5\u0645\u0648\u0648 \u06a9\u0627\u0631\u06ce\u06a9 \u0628\u06d5 IFC \u0634 \u0695\u0627\u062f\u06d5\u0633\u062a \u062f\u06d5\u06a9\u0631\u06ceت. \u0646\u0631\u0645\u06d5\u06a9\u0627\u0644\u0627 \u062f\u06d5\u06af\u06c6\u0695\u06ceت\u061b \u0641\u06c6\u0695\u0645\u0627\u062a\u06ce\u06a9\u06cc \u06a9\u0631\u0627\u0648\u06d5\u06cc \u0626\u0627\u06b5\u0648\u06af\u06c6\u0695 \u0626\u06d5\u0648\u06d5\u06cc\u06d5 \u0645\u06c6\u062f\u06ceل\u06d5\u06a9\u06d5 \u062f\u0648\u0627\u06cc \u0628\u06d5\u0633\u06d5\u0631\u0686\u0648\u0648\u0646\u06cc \u0645\u06c6\u06b5\u06d5\u062a\u06d5\u06a9\u06d5 \u062e\u0648\u06ceن\u062f\u0646\u06d5\u0648\u06d5 \u062f\u06d5\u06a9\u0627\u062a.', ar: '\u062d\u0633\u0628 \u0645\u0627 \u064a\u062d\u062a\u0627\u062c\u0647 \u0627\u0644\u0645\u0634\u0631\u0648\u0639\u060c \u0644\u0643\u0646 \u064a\u064f\u0633\u0644\u0651\u0645 \u0643\u0644 \u0639\u0645\u0644 \u0628\u0635\u064a\u063a\u0629 IFC \u0623\u064a\u0636\u0627\u064b. \u0627\u0644\u0628\u0631\u0627\u0645\u062c \u062a\u062a\u063a\u064a\u0631\u061b \u0648\u0635\u064a\u063a\u0629 \u0627\u0644\u062a\u0628\u0627\u062f\u0644 \u0627\u0644\u0645\u0641\u062a\u0648\u062d\u0629 \u0647\u064a \u0645\u0627 \u064a\u0628\u0642\u064a \u0627\u0644\u0646\u0645\u0648\u0630\u062c \u0645\u0642\u0631\u0648\u0621\u0627\u064b.' } },
        { q: { en: 'Who owns the model and the survey data?', ku: '\u06a9\u06ce \u062e\u0627\u0648\u06d5\u0646\u06cc \u0645\u06c6\u062f\u06ceل \u0648 \u062f\u0627\u062a\u0627\u06cc \u067e\u0634\u06a9\u0646\u06cc\u0646\u06d5\u061f', ar: '\u0644\u0645\u0646 \u064a\u0639\u0648\u062f \u0627\u0644\u0646\u0645\u0648\u0630\u062c \u0648\u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u0633\u062d\u061f' },
          a: { en: 'You do. KHAN keeps a copy in the archive for research and asks only for permission to publish, and even that can be withheld or delayed if the owner prefers.', ku: '\u062e\u06c6\u062a. \u062e\u0627\u0646 \u06a9\u06c6\u067e\u06cc\u06d5\u06a9 \u0644\u06d5 \u0626\u06d5\u0631\u0634\u06cc\u0641\u062f\u0627 \u0628\u06c6 \u062a\u0648\u06ceژ\u06cc\u0646\u06d5\u0648\u06d5 \u062f\u06d5\u0647\u06ceل\u06ceت\u06d5\u0648\u06d5 \u0648 \u062a\u06d5\u0646\u0647\u0627 \u062f\u0627\u0648\u0627\u06cc \u0645\u06c6\u06b5\u06d5\u062a\u06cc \u0628\u06b5\u0627\u0648\u06a9\u0631\u062f\u0646\u06d5\u0648\u06d5 \u062f\u06d5\u06a9\u0627\u062a\u060c \u0626\u06d5\u0648\u06d5\u0634 \u062f\u06d5\u062a\u0648\u0627\u0646\u0631\u06ceت \u0695\u06d5\u062a \u0628\u06a9\u0631\u06ceت\u06d5\u0648\u06d5 \u06cc\u0627\u0646 \u062f\u0648\u0627 \u0628\u062e\u0631\u06ceت.', ar: '\u0644\u0643 \u0623\u0646\u062a. \u062a\u062d\u062a\u0641\u0638 \u062e\u0627\u0646 \u0628\u0646\u0633\u062e\u0629 \u0641\u064a \u0627\u0644\u0623\u0631\u0634\u064a\u0641 \u0644\u0644\u0628\u062d\u062b \u0648\u062a\u0637\u0644\u0628 \u0641\u0642\u0637 \u0625\u0630\u0646 \u0627\u0644\u0646\u0634\u0631\u060c \u0648\u064a\u0645\u0643\u0646 \u0631\u0641\u0636\u0647 \u0623\u0648 \u062a\u0623\u062c\u064a\u0644\u0647.' } },
        { q: { en: 'Can a model be used for a conservation budget?', ku: '\u0626\u0627\u06cc\u0627 \u0645\u06c6\u062f\u06ceل \u062f\u06d5\u062a\u0648\u0627\u0646\u0631\u06ceت \u0628\u06c6 \u0628\u0648\u062f\u062c\u06d5\u06cc \u067e\u0627\u0631\u0627\u0633\u062a\u0646 \u0628\u06d5\u06a9\u0627\u0631\u0628\u0647\u06ceن\u0631\u06ceت\u061f', ar: '\u0647\u0644 \u064a\u0645\u0643\u0646 \u0627\u0633\u062a\u062e\u062f\u0627\u0645 \u0627\u0644\u0646\u0645\u0648\u0630\u062c \u0644\u0645\u0648\u0627\u0632\u0646\u0629 \u0627\u0644\u062d\u0641\u0627\u0638\u061f' },
          a: { en: 'That is the point of it. Quantities come straight out of the model, so repair costs are built from measured reality rather than an estimate made from photographs.', ku: '\u0647\u06d5\u0631 \u0626\u06d5\u0648\u06d5\u06cc\u06d5 \u0645\u06d5\u0628\u06d5\u0633\u062a. \u0628\u0695\u06d5\u06a9\u0627\u0646 \u0695\u0627\u0633\u062a\u06d5\u0648\u062e\u06c6 \u0644\u06d5 \u0645\u06c6\u062f\u06ceل\u06d5\u06a9\u06d5\u0648\u06d5 \u062f\u06ceن\u060c \u0628\u06c6\u06cc\u06d5 \u062a\u06ceچ\u0648\u0648\u06cc \u0686\u0627\u06a9\u06a9\u0631\u062f\u0646\u06d5\u0648\u06d5 \u0644\u06d5\u0633\u06d5\u0631 \u0695\u06d5\u0627\u06b5\u06cc\u06d5\u062a\u06cc \u067e\u06ceو\u0631\u0627\u0648 \u062f\u0627\u062f\u06d5\u0645\u06d5\u0632\u0631\u06ceت \u0646\u06d5\u06a9 \u0645\u06d5\u0632\u06d5\u0646\u062f\u06d5\u06cc\u06d5\u06a9 \u0644\u06d5 \u0648\u06ceن\u06d5\u0648\u06d5.', ar: '\u0647\u0630\u0627 \u0647\u0648 \u0627\u0644\u0645\u0642\u0635\u062f. \u062a\u064f\u0633\u062a\u062e\u0631\u062c \u0627\u0644\u0643\u0645\u064a\u0627\u062a \u0645\u0628\u0627\u0634\u0631\u0629 \u0645\u0646 \u0627\u0644\u0646\u0645\u0648\u0630\u062c\u060c \u0641\u062a\u064f\u0628\u0646\u0649 \u062a\u0643\u0627\u0644\u064a\u0641 \u0627\u0644\u0625\u0635\u0644\u0627\u062d \u0639\u0644\u0649 \u0648\u0627\u0642\u0639 \u0645\u0642\u064a\u0633 \u0644\u0627 \u0639\u0644\u0649 \u062a\u0642\u062f\u064a\u0631 \u0645\u0646 \u0627\u0644\u0635\u0648\u0631.' } }
      ]
    }, lang)
  });
}

function buildCompetitions() {
  const b = BR.competitions;
  buildBranchLanding(b);

  buildBranchPage('competitions', 'open', {
    lede: { en: 'Live competition calls with their briefs, site survey data and submission details — everything you need to enter, free to download.', ku: 'بانگەوازی چالاکی پێشبڕکێ لەگەڵ بەرنامە، داتای پشکنینی شوێن و وردەکاریی ناردن — هەرچی پێویستە بۆ بەشداری، بێبەرامبەر بۆ داگرتن.', ar: 'دعوات مسابقات فعّالة مع برامجها وبيانات مسح المواقع وتفاصيل التقديم — كل ما يلزم للمشاركة، مجاناً للتحميل.' },
    body: lang => `<section class="sec"><div class="wrap"><div class="rows">
      ${competitions.filter(c => c.status === 'open').map(c => compRow(c, lang)).join('') || `<p class="lede" style="padding-block:30px">${esc(S('noItems', lang))}</p>`}
    </div></div></section>`
  });

  buildBranchPage('competitions', 'results', {
    lede: { en: 'Closed competitions, winning entries and the jury\'s written reasoning.', ku: 'پێشبڕکێی داخراو، ناردنە براوەکان و ڕوونکردنەوەی نووسراوی دەستەی دادوەران.', ar: 'مسابقات مغلقة، والمشاركات الفائزة، والتعليل المكتوب للجنة التحكيم.' },
    body: lang => `<section class="sec"><div class="wrap"><div class="rows">
      ${competitions.filter(c => c.status !== 'open').map(c => compRow(c, lang)).join('')}
    </div></div></section>`
  });

  buildBranchPage('competitions', 'rules', {
    lede: { en: 'The terms that apply to every KHAN competition unless a brief says otherwise.', ku: 'ئەو مەرجانەی بۆ هەموو پێشبڕکێیەکی خان جێبەجێ دەبن مەگەر بەرنامەکە شتێکی تر بڵێت.', ar: 'الشروط التي تنطبق على كل مسابقات خان ما لم ينص البرنامج على خلاف ذلك.' },
    body: lang => BLOCK.faq({
      eyebrow: ui.strings.contents,
      items: [
        { q: { en: 'Who can enter?', ku: 'کێ دەتوانێت بەشداری بکات؟', ar: 'من يمكنه المشاركة؟' }, a: { en: 'Anyone, unless a brief restricts entry. Teams may be interdisciplinary and international, but at least one member must be based in Iraq.', ku: 'هەرکەسێک، مەگەر بەرنامەکە سنووردارکردنی هەبێت. تیمەکان دەتوانن فرەپسپۆڕ و نێودەوڵەتی بن، بەڵام دەبێت لانیکەم یەک ئەندام لە عێراق نیشتەجێ بێت.', ar: 'أي شخص، ما لم يقيّد البرنامج ذلك. يمكن أن تكون الفرق متعددة التخصصات ودولية، على أن يكون عضو واحد على الأقل مقيماً في العراق.' } },
        { q: { en: 'Is there an entry fee?', ku: 'کرێی بەشداری هەیە؟', ar: 'هل هناك رسوم مشاركة؟' }, a: { en: 'No. KHAN competitions are free to enter. Briefs, site drawings and survey data are downloadable at no cost from the Documentation branch.', ku: 'نەخێر. بەشداریکردن لە پێشبڕکێکانی خان بێبەرامبەرە. بەرنامە، نەخشەی شوێن و داتای پشکنین بێبەرامبەر لە لقی تۆمارکردنەوە دەتوانرێن دابگیرێن.', ar: 'لا. المشاركة في مسابقات خان مجانية. البرامج ورسومات المواقع وبيانات المسح متاحة للتحميل مجاناً من فرع التوثيق.' } },
        { q: { en: 'Who owns the winning work?', ku: 'کێ خاوەنی کارە براوەکەیە؟', ar: 'لمن يعود العمل الفائز؟' }, a: { en: 'You do. KHAN asks only for a non-exclusive licence to publish and exhibit the work with your name attached.', ku: 'خۆت. خان تەنها داوای مۆڵەتێکی نا-تایبەت دەکات بۆ بڵاوکردنەوە و پێشانگاکردنی کارەکە بە ناوی خۆتەوە.', ar: 'لك أنت. تطلب خان فقط رخصة غير حصرية لنشر العمل وعرضه مع ذكر اسمك.' } },
        { q: { en: 'How is judging done?', ku: 'دادوەری چۆن ئەنجام دەدرێت؟', ar: 'كيف يتم التحكيم؟' }, a: { en: 'Submissions are anonymous. The jury publishes written reasoning for every shortlisted entry, not just the winner.', ku: 'ناردنەکان بێناون. دەستەی دادوەران بۆ هەموو ناردنێکی هەڵبژێردراو ڕوونکردنەوەی نووسراو بڵاو دەکاتەوە، نەک تەنها بۆ براوەکە.', ar: 'التقديم مجهول الهوية. تنشر لجنة التحكيم تعليلاً مكتوباً لكل مشاركة مرشّحة، لا للفائز وحده.' } }
      ]
    }, lang)
  });

  competitions.forEach(c => {
    buildDetail('competitions', 'open', 'competitions/' + c.slug, {
      title: () => c.title, lede: () => c.summary,
      body: lang => {
        const paras = (c.body[lang] || c.body.en).map((x, i) => `<p data-rv style="--d:${i * 90}ms">${esc(x)}</p>`).join('');
        const dates = (c.dates || []).map(d => `<div><div class="k">${esc(t(d.label, lang))}</div><div class="v">${esc(t(d.value, lang))}</div></div>`).join('');
        return `<section class="sec-tight"><div class="wrap">
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:24px" data-rv>
            ${statusPill(c.status, lang)}<span class="tag tag-linseed">${esc(t(c.kind, lang))}</span><span class="tag">${esc(t(c.prize, lang))}</span>
          </div>
          <div data-rv="mask">${media(c.image, 'r-16-10', t(c.title, lang))}</div></div></section>
        <section class="sec-tight" style="padding-top:0"><div class="wrap">
          <h2 class="eyebrow" style="margin-bottom:16px">${esc(S('keyDates', lang))}</h2>
          <div class="kv" data-rv>${dates}</div></div></section>
        <section class="sec" style="padding-top:0"><div class="wrap"><div class="rt">${paras}</div>
          <div style="margin-top:26px">${c.status === 'open'
            ? `<a class="btn btn-primary" href="${url(lang, 'contact')}">${esc(S('apply', lang))}${ICON.arrow}</a>`
            : `<a class="btn btn-ghost" href="${url(lang, 'competitions/results')}">${esc(S('closed', lang))}${ICON.arrow}</a>`}</div>
        </div></section>
        <section class="sec" style="padding-top:0"><div class="wrap"><div class="rows">
          ${competitions.filter(x => x.slug !== c.slug).map(x => compRow(x, lang)).join('')}</div></div></section>`;
      }
    });
  });
}

function buildNews() {
  const ix = indexes.news;
  LANGS.forEach(lang => {
    const body = phead({ eyebrow: ix.eyebrow, title: ix.heading, lede: ix.lede }, lang)
      + `<section class="sec"><div class="wrap"><div class="grid g-3">${news.map((n, i) => newsCard(n, lang, i)).join('')}</div></div></section>`;
    emit(lang, 'news', { title: t(ix.title, lang) + ' — KHAN', description: t(ix.lede, lang), current: 'news', body: body });
  });
  news.forEach(n => {
    LANGS.forEach(lang => {
      const paras = (n.body[lang] || n.body.en).map((x, i) => `<p data-rv style="--d:${i * 90}ms">${esc(x)}</p>`).join('');
      const others = news.filter(x => x.slug !== n.slug).slice(0, 3);
      const body = phead({
        crumb: `<div class="crumb"><a href="${url(lang, 'news')}">${esc(t(indexes.news.title, lang))}</a><span>/</span><span>${esc(fmtDate(n.date, lang))}</span></div>`,
        title: n.title, lede: n.summary
      }, lang)
        + `<section class="sec-tight"><div class="wrap"><div data-rv="mask">${media(n.image, 'r-16-10', t(n.title, lang))}</div></div></section>
        <section class="sec" style="padding-top:0"><div class="wrap"><div class="rt">${paras}</div></div></section>
        <section class="sec" style="padding-top:0"><div class="wrap">
          ${secHead({ eyebrow: indexes.news.eyebrow, title: ui.strings.moreNews }, lang,
          `<a class="btn btn-ghost" href="${url(lang, 'news')}">${esc(S('allNews', lang))}${ICON.arrow}</a>`)}
          <div class="grid g-3">${others.map((x, i) => newsCard(x, lang, i)).join('')}</div></div></section>`;
      emit(lang, 'news/' + n.slug, { title: t(n.title, lang) + ' — KHAN', description: t(n.summary, lang), current: 'news', body: body });
    });
  });
}

function build404() {
  const lang = 'en';
  const body = `<section class="phead pattern"><div class="wrap phead-in">
    <h1><span class="ln">404</span></h1>
    <p class="lede">${esc(S('notFoundText', lang))}</p>
    <div style="margin-top:12px" class="on-dark"><a class="btn btn-primary" href="${url(lang, '')}">${esc(S('home', lang))}${ICON.arrow}</a></div>
  </div></section>` + `<section class="sec-tight">${branchGrid(lang)}</section>`;
  write('404.html', layout({ lang: lang, title: S('notFound', lang) + ' — KHAN', description: '', current: '', body: body }));
}

/* ---------------------------------------------------------------- assets */
function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.name === 'prev.html') continue;
    const s = path.join(src, entry.name), d = path.join(dest, entry.name);
    entry.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}

/* ---------------------------------------------------------------- run */
function run() {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  buildContentPage('home');
  buildContentPage('about');
  buildContentPage('approach');
  buildContentPage('impact');
  buildContentPage('get-involved');
  buildContentPage('donate');
  buildContentPage('contact');

  buildArchitecture();
  buildDocumentation();
  buildMagazine();
  buildBIM();
  buildActivities();
  buildCompetitions();
  buildNews();
  build404();

  copyDir(path.join(ROOT, 'src/css'), path.join(OUT, 'assets/css'));
  copyDir(path.join(ROOT, 'src/js'), path.join(OUT, 'assets/js'));
  copyDir(path.join(ROOT, 'src/img'), path.join(OUT, 'assets/img'));
  copyDir(path.join(ROOT, 'src/vendor'), path.join(OUT, 'assets/vendor'));
  copyDir(path.join(ROOT, 'src/fonts'), path.join(OUT, 'assets/fonts'));

  /* one small search index per language — the whole archive, searched in the
     browser with nothing to run on a server */
  LANGS.forEach(lang => {
    const rows = [];
    const add = (kind, title, summary, href, meta) => {
      if (!title) return;
      rows.push({ k: t(kind, lang), t: t(title, lang), s: t(summary, lang) || '', u: href, m: meta || '' });
    };
    branches.forEach(b => add(S('branches', lang), b.name, b.summary, url(lang, b.slug)));
    branches.forEach(b => (b.nav || []).forEach(n =>
      add(t(b.name, lang), n.label, b.tagline, url(lang, b.slug + '/' + n.slug))));
    records.forEach(r => add(r.kind, r.title, r.summary, url(lang, 'documentation/buildings/' + r.slug), t(r.place, lang)));
    projects.forEach(p => add(indexes.projects.title, p.title, p.summary, url(lang, 'architecture/projects/' + p.slug), p.year));
    articles.forEach(a => add(a.kind, a.title, a.summary, url(lang, 'magazine/articles/' + a.slug)));
    news.forEach(n => add(indexes.news.title, n.title, n.summary, url(lang, 'news/' + n.slug), n.date || ''));
    competitions.forEach(c => add(S('competitions', lang) || 'Competitions', c.title, c.summary, url(lang, 'competitions/' + c.slug)));
    events.forEach(e => add(ui.strings.upcoming, e.title, e.summary, url(lang, 'activities/events'), e.date || ''));
    publications.forEach(p => add(indexes.publications.title, p.title, p.summary, url(lang, 'documentation/learn')));
    ['about', 'approach', 'impact', 'get-involved', 'donate', 'contact'].forEach(slug => {
      const d = page(slug);
      if (d) add(ui.strings.contents, d.title, d.description, url(lang, slug));
    });
    const file = path.join(OUT, 'assets/search-' + lang + '.json');
    fs.writeFileSync(file, JSON.stringify(rows));
  });
  fs.mkdirSync(path.join(OUT, 'assets/uploads'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'assets/fonts'), { recursive: true });
  fs.writeFileSync(path.join(OUT, 'assets/img/favicon.svg'), MARK.replace('fill="currentColor"', 'fill="#510400"'));

  if (fs.existsSync(path.join(ROOT, 'admin'))) copyDir(path.join(ROOT, 'admin'), path.join(OUT, 'admin'));
  const buildConfig = require('./admin-config.js');
  fs.writeFileSync(path.join(OUT, 'admin/config.yml'), JSON.stringify(buildConfig({
    branch: process.env.CMS_BRANCH || 'main',
    siteUrl: process.env.URL || SITE,
    strings: ui.strings,
    branches: branches
  }), null, 2));

  write('index.html', `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>KHAN</title><link rel="canonical" href="/en/"><meta name="robots" content="noindex">
<script>(function(){var m={en:'/en/',ku:'/ku/',ar:'/ar/'};var l=(navigator.language||'en').toLowerCase();
var k=l.indexOf('ku')===0||l.indexOf('ckb')===0?'ku':(l.indexOf('ar')===0?'ar':'en');location.replace(m[k]);})();</script>
<meta http-equiv="refresh" content="0;url=/en/"></head>
<body><p>Redirecting to <a href="/en/">KHAN</a>…</p></body></html>`);

  fs.writeFileSync(path.join(OUT, '_redirects'), '/  /en/  302\n');
  const today = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map(u => `  <url><loc>${SITE + u}</loc><lastmod>${today}</lastmod></url>`).join('\n') + `\n</urlset>\n`);
  fs.writeFileSync(path.join(OUT, 'robots.txt'),
    'User-agent: *\nAllow: /\nSitemap: ' + SITE + '/sitemap.xml\n');

  console.log('Built ' + built.length + ' pages · ' + branches.length + ' branches · ' + LANGS.length + ' languages → dist/');
}

run();

/* ---------------------------------------------------------------- serve */
if (process.argv.includes('--serve')) {
  const http = require('http');
  const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain' };
  http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    let f = path.join(OUT, p);
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) f = path.join(OUT, '404.html');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  }).listen(8080, () => console.log('http://localhost:8080'));
}
