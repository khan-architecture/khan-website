#!/usr/bin/env node
/* ============================================================================
   KHAN — AI content organizer
   ----------------------------------------------------------------------------
   Reads every item waiting in content/inbox/, asks Claude to turn it into a
   proper site entry (three languages, correct collection, correct fields),
   appends it to the right content file and deletes the inbox item.

   It never publishes. The GitHub Action that runs this opens a pull request,
   Netlify builds a preview of it, and a human merges it.

   Run by .github/workflows/organize.yml. Needs ANTHROPIC_API_KEY.
   Node 20+, no npm dependencies.
   ========================================================================== */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const INBOX = path.join(ROOT, 'content/inbox');
const UPLOADS = path.join(ROOT, 'src/img/uploads');
const SUMMARY = path.join(ROOT, '.organizer-summary.md');

const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL_ENV = process.env.CLAUDE_MODEL || '';
const MAX_PHOTOS = 8;
const MAX_PHOTO_BYTES = 4_500_000;       // the API rejects images larger than ~5 MB
const TODAY = new Date().toISOString().slice(0, 10);

/* ---------------------------------------------------------------- utilities */

const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const write = (f, d) => fs.writeFileSync(path.join(ROOT, f), JSON.stringify(d, null, 2) + '\n');
const exists = f => fs.existsSync(path.join(ROOT, f));
const die = msg => { console.error('✖ ' + msg); process.exit(1); };

/* kebab-case slug, Latin only — Kurdish/Arabic titles get transliterated by
   Claude, and anything left over is stripped here as a safety net. */
function slugify(s) {
  return String(s || '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'item';
}

/* --------------------------------------------------------- the content model

   Every collection is a JSON file holding { "items": [ ... ] }.
   `shape` is shown to Claude as the template to fill. `enums` are validated
   here, in code, because a wrong value breaks the built pages silently.      */

const T = { en: '', ku: '', ar: '' };                       // a translatable string
const TB = { en: [''], ku: [''], ar: [''] };                // translatable paragraphs

const COLLECTIONS = {
  records: {
    file: 'content/records.json',
    label: 'Documented building',
    when: 'A specific building, house, mosque, citadel or structure that KHAN has surveyed or documented. This is the most common kind.',
    shape: {
      slug: '', year: '', format: 'survey', image: '',
      kind: T, place: T, title: T, summary: T, items: T,
      era: '', status: 'documented',
      coords: { lat: null, lng: null },
      gallery: [{ image: '', shape: 'square', caption: T }]
    },
    enums: { format: ['survey', 'archive', 'dataset'], status: ['documented', 'proposed', 'at-risk', 'restored'] },
    notes: '"items" is a one-line contents list, e.g. "12 photographs · floor plan · section". "era" is lowercase-with-dashes, e.g. ottoman, 19th-century, multi-period. Only fill "coords" if the notes give real coordinates — never guess a location.'
  },
  news: {
    file: 'content/news.json',
    label: 'News item',
    when: 'Something that happened: an announcement, a milestone, a conference KHAN attended, a new partnership.',
    shape: { slug: '', date: TODAY, image: '', category: T, title: T, summary: T, body: TB },
    enums: {},
    notes: '"body" is an array of paragraphs per language — usually 2 to 4. "category" is a short label such as "Announcement", "Fieldwork", "Partnership".'
  },
  events: {
    file: 'content/events.json',
    label: 'Event or activity',
    when: 'A workshop, training course, field school, exhibition, walk or conference — something people attend, with a date.',
    shape: { slug: '', date: TODAY, endDate: '', image: '', status: 'upcoming', kind: T, place: T, title: T, summary: T, body: TB },
    enums: { status: ['upcoming', 'open', 'past', 'full'] },
    notes: 'Leave "endDate" empty for a single-day event. "kind" is e.g. "Workshop", "Field school", "Public walk".'
  },
  projects: {
    file: 'content/projects.json',
    label: 'Architecture project',
    when: 'A design or conservation project KHAN is delivering — a building being designed, restored or adapted.',
    shape: {
      slug: '', featured: false, category: 'conservation', year: '', image: '',
      location: T, title: T, summary: T, body: TB,
      facts: [{ label: T, value: T }]
    },
    enums: { category: ['conservation', 'adaptive-reuse', 'new-build', 'public-space', 'research'] },
    notes: '"facts" are 3 to 5 short pairs such as Role / Status / Area / Partner. Set "featured" to false unless the notes say it is a flagship project.'
  },
  articles: {
    file: 'content/articles.json',
    label: 'Magazine article',
    when: 'A piece of writing for KHAN Magazine — an essay, interview, photo essay or opinion piece, with an author.',
    shape: { slug: '', issue: '', date: TODAY, image: '', kind: T, author: T, title: T, summary: T, body: TB },
    enums: {},
    notes: 'Leave "issue" empty unless the notes name one. "kind" is e.g. "Essay", "Interview", "Photo essay".'
  },
  competitions: {
    file: 'content/competitions.json',
    label: 'Competition',
    when: 'An open call, design competition or photography competition that KHAN is running.',
    shape: {
      slug: '', year: '', image: '', status: 'open', deadline: '',
      kind: T, prize: T, title: T, summary: T, body: TB,
      dates: [{ label: T, value: T }]
    },
    enums: { status: ['open', 'upcoming', 'judging', 'closed'] },
    notes: '"deadline" is YYYY-MM-DD. "dates" is the timeline — registration opens, submission deadline, results.'
  },
  publications: {
    file: 'content/publications.json',
    label: 'Publication',
    when: 'A downloadable document — a report, guide, survey dataset or PDF.',
    shape: { slug: '', year: '', file: '', type: T, title: T, summary: T },
    enums: {},
    notes: 'Leave "file" empty — the file is attached by hand afterwards.'
  }
};

/* ------------------------------------------------------------ gather photos */

/* The CMS writes image paths as /assets/img/uploads/x.jpg; on disk they live
   in src/img/uploads/x.jpg. */
const MEDIA = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.gif': 'image/gif' };

function loadPhoto(publicPath) {
  const name = path.basename(String(publicPath || ''));
  const file = path.join(UPLOADS, name);
  if (!name || !fs.existsSync(file)) return { publicPath, skipped: 'not found on disk' };
  const type = MEDIA[path.extname(name).toLowerCase()];
  if (!type) return { publicPath, skipped: 'unsupported file type' };
  const buf = fs.readFileSync(file);
  if (buf.length > MAX_PHOTO_BYTES) return { publicPath, skipped: 'larger than 4.5 MB' };
  return { publicPath, name, type, b64: buf.toString('base64') };
}

/* ------------------------------------------------------------- the API call */

async function api(pathname, init) {
  const res = await fetch('https://api.anthropic.com' + pathname, {
    ...init,
    headers: {
      'x-api-key': API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      ...(init && init.headers)
    }
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Anthropic API ${res.status}: ${text.slice(0, 600)}`);
  return JSON.parse(text);
}

/* Model IDs change over time and this has to keep working without anyone
   maintaining it. Use CLAUDE_MODEL if set, otherwise ask the API which models
   exist and take the newest Sonnet. */
let MODEL = null;
async function pickModel() {
  if (MODEL) return MODEL;
  if (MODEL_ENV) { MODEL = MODEL_ENV; return MODEL; }
  const list = await api('/v1/models?limit=100', { method: 'GET' });
  const ids = (list.data || []).map(m => m.id);
  MODEL = ids.find(id => /sonnet/i.test(id)) || ids[0];
  if (!MODEL) throw new Error('No models available on this API key.');
  console.log('· model: ' + MODEL);
  return MODEL;
}

const TOOL = {
  name: 'file_entry',
  description: 'File this material as one entry in the KHAN website.',
  input_schema: {
    type: 'object',
    properties: {
      collection: { type: 'string', enum: Object.keys(COLLECTIONS), description: 'Which collection this belongs in.' },
      why: { type: 'string', description: 'One sentence: why this collection, and anything you were unsure about.' },
      entry: { type: 'object', description: 'The entry, matching that collection\'s template exactly.' }
    },
    required: ['collection', 'why', 'entry']
  }
};

function systemPrompt(existingSlugs) {
  const model = Object.entries(COLLECTIONS).map(([key, c]) =>
    `### ${key} — ${c.label}\nUse when: ${c.when}\nTemplate:\n${JSON.stringify(c.shape, null, 1)}\n` +
    (Object.keys(c.enums).length ? `Allowed values: ${JSON.stringify(c.enums)}\n` : '') +
    `Notes: ${c.notes}`
  ).join('\n\n');

  return `You prepare content for the website of KHAN — Knowledge of Heritage, Architecture and Nature, a non-governmental organization in Erbil, Kurdistan Region of Iraq. KHAN documents, protects and reimagines the built and natural heritage of Kurdistan and Iraq.

Someone has dropped rough notes and photographs into an inbox. Turn them into one finished entry.

## Languages

Every entry carries three languages and all three are required:
- en — English
- ku — Kurdish Sorani, in Arabic script. Use the full Kurdish alphabet including ڕ ێ ۆ ڵ ە. Write real Kurdish, not transliterated English.
- ar — Modern Standard Arabic.

The notes may arrive in any of the three, or in a mix. Whichever language they are in, that language's text should stay close to what was written; the other two are your translation. Translate meaning, not words — a sentence that reads naturally to a Kurdish speaker, not an English sentence in Kurdish clothing.

## Voice

Plain, factual, warm. Short sentences. KHAN describes what it did and what a place is, without marketing language — no "stunning", "iconic", "rich tapestry", "nestled". Write as a careful architect would write a field note, not as a brochure.

## Rules you must not break

1. Invent nothing. If the notes do not give a year, a measurement, a date, an address or a coordinate, leave that field empty. An empty field is correct; a plausible guess is a lie on a public website.
2. Never invent map coordinates. Only fill "coords" if real numbers are in the notes.
3. "slug" must be lowercase Latin letters, digits and hyphens only — derived from the English title. These slugs are already taken, so pick something different: ${existingSlugs.join(', ')}
4. "image" and every gallery "image" must be one of the photo paths given to you, copied exactly, or an empty string. Never make up a filename.
5. Use the exact field names and nesting of the template. Do not add fields. Do not drop fields — use "" or [] for what you do not know.
6. Captions describe what is actually visible in that photograph.

## The collections

${model}

Call the file_entry tool exactly once.`;
}

async function organize(item, existingSlugs) {
  const photos = (item.photos || []).slice(0, MAX_PHOTOS).map(loadPhoto);
  const usable = photos.filter(p => p.b64);
  const skipped = photos.filter(p => p.skipped);

  const content = [];
  usable.forEach(p => {
    content.push({ type: 'text', text: `Photograph: ${p.publicPath}` });
    content.push({ type: 'image', source: { type: 'base64', media_type: p.type, data: p.b64 } });
  });
  content.push({
    type: 'text',
    text:
      `Notes from the KHAN team:\n\n${item.notes}\n\n` +
      (item.hint && item.hint !== 'auto' ? `They say this should be filed as: ${item.hint}\n` : 'They have not said which collection this belongs in — decide from the material.\n') +
      (item.date ? `Date given: ${item.date}\n` : `Today is ${TODAY}.\n`) +
      (usable.length
        ? `\nThe photo paths you may use, exactly as written:\n${usable.map(p => p.publicPath).join('\n')}`
        : '\nNo usable photographs were supplied. Leave every image field empty.')
  });

  const res = await api('/v1/messages', {
    method: 'POST',
    body: JSON.stringify({
      model: await pickModel(),
      max_tokens: 8000,
      system: systemPrompt(existingSlugs),
      tools: [TOOL],
      tool_choice: { type: 'tool', name: 'file_entry' },
      messages: [{ role: 'user', content }]
    })
  });

  const call = (res.content || []).find(b => b.type === 'tool_use');
  if (!call) throw new Error('Claude did not return an entry.');
  return { ...call.input, skipped, usable: usable.map(p => p.publicPath) };
}

/* ----------------------------------------------------------- validation

   Claude is good but not infallible, and a malformed entry would break the
   build for the whole site. Everything is checked before it is written.     */

function validate(collection, entry, allowedImages, takenSlugs) {
  const c = COLLECTIONS[collection];
  const problems = [];
  const out = JSON.parse(JSON.stringify(c.shape));          // start from the template

  const walk = (tpl, got, at) => {
    if (Array.isArray(tpl)) return Array.isArray(got) ? got : [];
    if (tpl && typeof tpl === 'object') {
      const o = {};
      for (const k of Object.keys(tpl)) o[k] = walk(tpl[k], got && got[k], at ? at + '.' + k : k);
      return o;
    }
    return got === undefined || got === null ? tpl : got;
  };
  Object.assign(out, walk(c.shape, entry, ''));

  /* arrays keep whatever Claude produced, cleaned */
  for (const k of Object.keys(c.shape)) {
    if (Array.isArray(c.shape[k])) out[k] = Array.isArray(entry[k]) ? entry[k] : [];
  }

  /* slug */
  out.slug = slugify(out.slug || (out.title && out.title.en));
  let n = 1, base = out.slug;
  while (takenSlugs.has(out.slug)) out.slug = `${base}-${++n}`;

  /* enums */
  for (const [field, allowed] of Object.entries(c.enums)) {
    if (!allowed.includes(out[field])) {
      problems.push(`"${field}" was "${out[field]}" — reset to "${allowed[0]}"`);
      out[field] = allowed[0];
    }
  }

  /* three languages present everywhere */
  const checkLang = (obj, at) => {
    if (!obj || typeof obj !== 'object') return;
    const keys = Object.keys(obj);
    if (keys.includes('en') && keys.includes('ku') && keys.includes('ar')) {
      for (const l of ['en', 'ku', 'ar']) {
        const v = obj[l];
        const empty = v === undefined || v === null || v === '' || (Array.isArray(v) && !v.filter(Boolean).length);
        if (empty) problems.push(`${at}.${l} is empty`);
      }
      return;
    }
    for (const k of keys) if (obj[k] && typeof obj[k] === 'object') checkLang(obj[k], at ? at + '.' + k : k);
  };
  checkLang(out, '');
  (out.gallery || []).forEach((g, i) => checkLang(g.caption, `gallery[${i}].caption`));

  /* images must be ones we actually have */
  const ok = p => !p || allowedImages.includes(p);
  if (!ok(out.image)) { problems.push(`image "${out.image}" is not one of the uploaded photos — cleared`); out.image = ''; }
  if (Array.isArray(out.gallery)) {
    out.gallery = out.gallery.filter(g => {
      if (ok(g && g.image)) return true;
      problems.push(`gallery image "${g && g.image}" is not one of the uploaded photos — dropped`);
      return false;
    });
  }

  /* coordinates must be real numbers inside Iraq's bounding box, or absent */
  if (out.coords) {
    const { lat, lng } = out.coords;
    const sane = typeof lat === 'number' && typeof lng === 'number' &&
                 lat > 28 && lat < 38 && lng > 38 && lng < 49;
    if (!sane && (lat || lng)) { problems.push('coordinates looked wrong — cleared'); out.coords = { lat: null, lng: null }; }
  }

  return { entry: out, problems };
}

/* ---------------------------------------------------------------- main loop */

async function main() {
  if (!API_KEY) die('ANTHROPIC_API_KEY is not set. Add it under Settings → Secrets and variables → Actions in the repository.');
  if (!fs.existsSync(INBOX)) { console.log('No inbox folder — nothing to do.'); return; }

  const queue = fs.readdirSync(INBOX).filter(f => f.endsWith('.json')).sort();
  if (!queue.length) { console.log('Inbox is empty — nothing to do.'); return; }

  /* every slug already in use anywhere, so nothing collides */
  const taken = new Set();
  for (const c of Object.values(COLLECTIONS)) {
    if (!exists(c.file)) continue;
    for (const it of (read(c.file).items || [])) if (it.slug) taken.add(it.slug);
  }

  const done = [];
  const failed = [];

  for (const name of queue) {
    const rel = 'content/inbox/' + name;
    console.log(`\n→ ${name}`);
    let item;
    try {
      item = read(rel);
    } catch (e) {
      failed.push({ name, error: 'could not be read as JSON: ' + e.message });
      continue;
    }
    if (!item.notes || !String(item.notes).trim()) {
      failed.push({ name, error: 'has no notes — nothing to work from' });
      continue;
    }

    try {
      const result = await organize(item, [...taken].slice(0, 80));
      const c = COLLECTIONS[result.collection];
      if (!c) throw new Error('unknown collection "' + result.collection + '"');

      const { entry, problems } = validate(result.collection, result.entry, result.usable, taken);
      taken.add(entry.slug);

      const data = exists(c.file) ? read(c.file) : { items: [] };
      data.items = Array.isArray(data.items) ? data.items : [];
      data.items.unshift(entry);                              // newest first
      write(c.file, data);

      fs.unlinkSync(path.join(ROOT, rel));                    // the inbox item is consumed

      done.push({
        name, collection: result.collection, label: c.label, file: c.file,
        slug: entry.slug, title: (entry.title && entry.title.en) || entry.slug,
        why: result.why, problems, skipped: result.skipped
      });
      console.log(`  ✓ ${c.label}: ${entry.slug}`);
      problems.forEach(p => console.log('    ! ' + p));
    } catch (e) {
      console.error('  ✖ ' + e.message);
      failed.push({ name, error: e.message });
    }
  }

  /* ---- a summary the pull request can use as its body ---- */
  const lines = [];
  if (done.length) {
    lines.push(`Claude organized ${done.length} inbox item${done.length > 1 ? 's' : ''}. **Nothing is live yet** — check the deploy preview below, then merge.\n`);
    for (const d of done) {
      lines.push(`### ${d.title}`);
      lines.push(`Filed as **${d.label}** → \`${d.file}\`, slug \`${d.slug}\`.`);
      lines.push(`> ${d.why}`);
      if (d.problems.length) {
        lines.push('\n**Please check:**');
        d.problems.forEach(p => lines.push(`- ${p}`));
      }
      if (d.skipped.length) {
        lines.push('\n**Photos not used:**');
        d.skipped.forEach(s => lines.push(`- \`${s.publicPath}\` — ${s.skipped}`));
      }
      lines.push('');
    }
  }
  if (failed.length) {
    lines.push(`### Could not be organized\n`);
    failed.forEach(f => lines.push(`- \`${f.name}\` — ${f.error}`));
    lines.push('\nThese are still in the inbox and will be tried again on the next run.');
  }
  fs.writeFileSync(SUMMARY, lines.join('\n') || 'Nothing to report.');

  console.log(`\n${done.length} organized, ${failed.length} failed.`);
  if (!done.length && failed.length) process.exitCode = 1;
}

/* exported so the self-test can exercise the validator without the API */
export { validate, slugify, COLLECTIONS };

const runDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (runDirectly) main().catch(e => die(e.stack || e.message));
