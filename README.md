# KHAN — website ecosystem

Trilingual (English / Kurdish Sorani / Arabic) static site network for **KHAN — Knowledge of Heritage, Architecture and Nature**, with a visual admin panel for editing content.

KHAN is the parent platform. Five branches sit beneath it, each a full destination
with its own landing page, sub-navigation, colour, motif and content collections:

| # | Branch | Colour | Lives at | Its own content |
|---|---|---|---|---|
| 01 | Architecture | Brick `#510400` | `/architecture/` | Projects, services, studio |
| 02 | Documentation | Forest `#3d4033` | `/documentation/` | Archive, datasets, methods |
| 03 | Magazine | Linseed `#7a5324` | `/magazine/` | Articles, issues, submissions |
| 04 | Activities | Onyx `#16171a` | `/activities/` | Events, training, volunteering |
| 05 | Competitions | Grey `#5d5a4d` | `/competitions/` | Open calls, results, rules |

Every branch shares the same typography, layout system, header, footer and motion.
What changes is four CSS variables and one motif — enough to feel like a distinct
destination, not enough to feel like a different organization.

Built with zero dependencies. If Node.js runs, the site builds.

---

## Quick start

```bash
node build.js            # build into dist/
node build.js --serve    # build and preview at http://localhost:8080
```

That's the whole toolchain. No `npm install` required.

---

## How it fits together

```
content/          ← everything you edit (JSON). This is the website's text.
  branches.json     the five branches: colour, motif, name, sections
  settings.json     organization name, contact details, social links
  ui.json           menu labels and reusable button text
  projects.json     Architecture — projects
  services.json     Architecture — services
  records.json      Documentation — archive entries
  publications.json Documentation — datasets and reports
  articles.json     Magazine — articles
  events.json       Activities — events, workshops, field schools
  competitions.json Competitions — open calls and results
  news.json         hub-level newsroom
  pages/            one file per hub page, each a list of "sections"
scaffold.js       ← regenerates the branch/collection files from compact tables
src/
  css/site.css      the design system — brand colours and type live at the top
  js/site.js        header, mobile menu, language switcher, animations
  img/              logo mark, and uploads/ for images added via the admin panel
build.js          ← turns content/ + src/ into dist/
admin/            ← the visual editor (Decap CMS)
dist/             ← generated output. Never edit by hand; it is rebuilt every time.
```

### Languages

Three languages are generated from the same content files. Every piece of text is stored as:

```json
{ "en": "Heritage", "ku": "کەلەپوور", "ar": "التراث" }
```

Kurdish and Arabic pages are served right-to-left automatically. If a translation is
missing, the English text is used as a fallback rather than showing an empty space.

URLs look like `/en/projects/`, `/ku/projects/`, `/ar/projects/`. Visiting the bare
domain sends people to the language their browser prefers.

### Pages are made of sections

Each page file has a `blocks` array. Every block has a `type`, and the builder knows
how to draw 18 of them — hero, stats, card rows, coloured bands, project grids,
forms, calls to action and so on. Reordering a page means reordering that array,
which the admin panel does with drag and drop.

---

## How the ecosystem is wired

**Branch identity is four CSS variables.** `src/css/site.css` defines `--brand`,
`--brand-accent`, `--brand-ink` and `--brand-soft`. Every themed rule in the
stylesheet — hero, buttons, eyebrows, card borders, nav underlines, focus rings —
reads those variables rather than a fixed colour. A `body` class like
`br-magazine` re-points all four, and the whole page re-themes. Adding a sixth
branch is one entry in `content/branches.json` plus one five-line CSS block.

**The KHAN mark never changes colour.** It stays Brick everywhere, so the parent
brand is always the constant element on the page while the branch colour moves
around it. The branch is identified instead by a chip beside the mark in the header.

**Navigation is two layers.** The main header nav lists the five branches plus
About and Contact — it is identical on every page in the network. Inside a branch,
a second bar appears below the hero with that branch's own sections and a link
back to the hub. Visitors always know which of the five they are inside and how to
get back out.

**Adding a page to a branch** means adding an entry to that branch's `nav` array
in `content/branches.json` and a matching `buildBranchPage(...)` call in
`build.js`. The header, sub-navigation, breadcrumb, theming and sibling strip are
all produced automatically.

## Importing the existing Documentation website

The Documentation branch is built to receive content wholesale. Its structure is:

- `/documentation/` — branch landing
- `/documentation/archive/` — a list of records, each with its own page
- `/documentation/datasets/` — downloadable reports and data
- `/documentation/methods/` — how the work is done

Archive entries live in `content/records.json`, one object per record with
`slug`, `year`, `kind`, `place`, `title`, `summary` and `items`. To import an
existing site, map each of its pages onto one of those objects — the styling,
typography, colour and layout are supplied entirely by this codebase, so nothing
from the old site's CSS needs to come across. Anything that does not fit the
record shape (long-form pages, methodology write-ups) can become a section on
`/documentation/methods/` using the standard block types.

## Editing content

### Through the admin panel (for everyone)

Go to `https://yourdomain.com/admin/`, log in, and edit. Changes are saved back to
the repository and the site rebuilds automatically — usually live within a minute.

The panel is set to **editorial workflow**, so edits go to a draft state first and
have to be published deliberately. You can turn that off in `admin-config.js` by
removing the `publish_mode` line if you'd rather changes go straight live.

### Directly in the files (for developers)

Edit anything in `content/` and re-run `node build.js`.

---

## Brand

Colours and typefaces come from the official KHAN stylesheet and are defined once,
at the top of `src/css/site.css`:

| Token | Hex | Role |
|---|---|---|
| Brick | `#510400` | primary — hero, buttons, headings on light |
| Alabaster | `#f6f2e9` | primary — page background |
| Onyx | `#111213` | primary — body text, footer |
| Forest | `#494c3b` | secondary — nature and sustainability sections |
| Linseed | `#c58848` | secondary — accents, numbers, small labels |
| French Grey | `#9f9b8a` | secondary — muted text and rules |

### Fonts

The brand fonts are **NURA Semi Bold** (English headlines), **Poppins Medium**
(English body) and **UniSirwan Ping Bold** (Kurdish and Arabic). Poppins is loaded
from Google Fonts. NURA and UniSirwan Ping are not freely distributable, so the site
currently falls back to **Outfit** and **Cairo**, which are close in feel.

To use the real fonts, drop these two files into `src/img/../fonts`:

```
src/fonts/NURA-SemiBold.woff2
src/fonts/UniSirwanPing-Bold.woff2
```

then copy that folder in `build.js` alongside the other assets. The `@font-face`
rules are already written at the top of `site.css` and will take over automatically.

### Logo

`src/img/mark.svg` is a **reconstruction** of the KHAN arch mark, drawn to match the
stylesheet. Replace it with the official SVG when you have it — everything (header,
footer, favicon, watermarks) reads from that one file.

---

## Images

The site works without any photographs: each image slot falls back to a generated
architectural placeholder. Add real images through the admin panel — they land in
`src/img/uploads/` and are served from `/assets/img/uploads/`.

Recommended sizes: **2000px wide** for hero and project images, **1200px** for cards.
Save as JPEG at around 80% quality, or WebP.

---

## Deploying

The site is a folder of static files, so almost any host works. Netlify is
pre-configured because it also provides the admin login and form handling for free.

### Netlify

1. Push this folder to a GitHub repository.
2. On Netlify: **Add new site → Import an existing project**, pick the repo.
   Build command `node build.js`, publish directory `dist`. (`netlify.toml`
   already sets both.)
3. **Site settings → Identity → Enable Identity.**
   - Registration: **Invite only**.
   - **Services → Git Gateway → Enable.**
4. Invite yourself and anyone else who should edit, under **Identity → Invite users**.
5. Add `khan-architecture.org` under **Domain management**. HTTPS is issued
   automatically once DNS resolves (see below).

### Pointing the GoDaddy domain at Netlify

The domain is `khan-architecture.org`, registered with GoDaddy. Two options:

**Option A — let Netlify run the DNS (simplest).**
In Netlify, add the domain and choose **Set up Netlify DNS**. It gives you four
nameservers like `dns1.p03.nsone.net`. In GoDaddy go to *My Products → Domain →
DNS → Nameservers → Change → I'll use my own nameservers*, and paste all four.
Netlify then handles every record, including the automatic HTTPS certificate.
Note that this moves **all** DNS for the domain, so if you already have email on
it, recreate those MX records in Netlify first.

**Option B — keep DNS at GoDaddy.**
In GoDaddy's DNS records panel, add:

| Type | Name | Value |
|---|---|---|
| A | `@` | `75.2.60.5` |
| CNAME | `www` | `your-site-name.netlify.app` |

If GoDaddy offers **ALIAS**, **ANAME** or **flattened CNAME** for the root, use
`apex-loadbalancer.netlify.com` instead of the A record — it survives IP changes.
Delete any parked-page A record GoDaddy added when you bought the domain, or it
will fight the new one. Netlify shows the exact CNAME target for `www` in the
*Pending DNS verification* dialog. Propagation takes anywhere from a few minutes
to 24 hours.

Set `www.khan-architecture.org` as the primary domain in Netlify so the bare
domain redirects to it — that matches the canonical URLs this site generates.

### Email on the domain

`info@khan-architecture.org` needs an email host; a domain registration alone does
not provide mailboxes. Google Workspace, Zoho Mail (has a free tier) and Microsoft
365 all work — whichever you choose, add its MX records wherever the DNS lives
(GoDaddy under Option B, Netlify under Option A). Contact-form submissions are
separate: those arrive in Netlify's **Forms** tab, and you can forward them to
this address with a notification.

Contact forms work with no extra setup — submissions appear under **Forms** in the
Netlify dashboard. Add a notification email there so you're alerted to new messages.

### Anywhere else

Run `node build.js` and upload `dist/` to any static host (Cloudflare Pages, GitHub
Pages, Vercel, or ordinary shared hosting). The admin panel needs a Git backend to
save changes, so on other hosts either configure Decap for GitHub directly in
`admin-config.js`, or edit the JSON files and redeploy.

---

## Accessibility and performance

- Every page is a static HTML document — no framework, no hydration.
- Total JavaScript is roughly 4 KB, and the site is fully readable with JS disabled.
- Animation is disabled automatically for visitors who set *reduce motion*.
- Colour combinations were chosen to meet WCAG AA contrast.
- Language and direction are set per page, so screen readers announce Kurdish and
  Arabic correctly.

---

## Things worth knowing

- `dist/` is disposable. Delete it any time; `node build.js` regenerates it.
- Changing a project's `slug` changes its web address. Old links will 404, so if a
  page has been shared publicly, add a redirect in `netlify.toml` rather than
  renaming it silently.
- `admin/config.yml` is **generated** by `admin-config.js` during the build. Edit the
  JavaScript, not the YAML — the YAML is overwritten on every build.
