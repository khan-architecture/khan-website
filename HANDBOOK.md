# KHAN website — the complete handbook

Everything you need to run the site yourself: editing content, adding buildings,
3D models, photographs and map pins, then putting it online at
**khan-architecture.org**.

Written so you can follow it without help. Read Part 3 first if you just want
the site live; Parts 1–2 are the day-to-day.

---

# Part 1 — How the site is put together

## The shape of it

KHAN is one website with a hub and five branches:

```
khan-architecture.org
├── Architecture      projects · services · studio
├── Documentation     history · buildings · 3D models · tours · learn · map · conserve
├── Magazine          articles · issues · submissions
├── Activities        events · training · volunteering
└── Competitions      open calls · results · rules
```

Every page exists three times — English, Kurdish, Arabic — at
`/en/…`, `/ku/…`, `/ar/…`. Kurdish and Arabic pages flip to right-to-left
automatically. That is 158 pages in total, all generated from the text files in
`content/`.

## Two ways to change things

| You want to… | Use |
|---|---|
| Change words, photos, add a building, post news | **The admin panel** — no technical knowledge needed |
| Change colours, layout, add a new kind of page | The code — a developer, or ask me |

You will almost always want the admin panel.

---

# Part 2 — Editing the site

## Getting in

Go to **khan-architecture.org/admin** and log in with the email you were invited
with. (Setting that up is Part 3, step 5.)

You will see a list down the left: Pages, Projects, News, Documented buildings,
3D models & virtual tours, Magazine articles, Events, Competitions, History
timeline, Site settings, and a few more.

## The one rule to understand

Every piece of text on this site exists in three languages. So instead of a
single box, you get three:

```
Title
  English   [ Erbil Citadel                    ]
  کوردی      [ قەڵای هەولێر                     ]
  العربية    [ قلعة أربيل                       ]
```

Fill in English at minimum. If you leave Kurdish or Arabic empty, that page
shows the English text rather than an empty space — nothing breaks, but it's
obviously better to translate.

## Changing text on a page

1. Click **Pages** → pick the page (Home, About, Documentation branch text…).
2. Each page is a stack of **Sections**. Click one to open it.
3. Edit the text. Click **Save**.
4. Click **Publish** when you're ready for it to go live.

Sections can be dragged up and down to reorder them, deleted with the bin icon,
or added with **Add Section** — which offers 22 kinds: hero, card row, timeline,
gallery, before/after slider, statistics band, call to action, and so on.

## Adding a documented building

**Documented buildings → Add Record.**

| Field | What to put |
|---|---|
| URL slug | `erbil-citadel` — lowercase, dashes, no spaces. This becomes the web address. |
| Year | The survey year |
| Format | survey / archive / dataset |
| Main image | The lead photograph |
| Type, Place, Title, Summary | In three languages |
| Contents line | e.g. "Survey · Elevations · 3D model" |
| Historical era | `19th-century`, `ottoman`, `multi-period` — lowercase with dashes. Becomes a map filter. |
| Status | documented / proposed / at-risk / restored. Also a map filter. |
| Map location | Latitude and longitude — see below |
| Photo gallery | Any number of images with captions |
| Before / After images | For the restoration slider |

Save, publish, and the building appears in three places automatically: the
buildings list, its own page, and the map.

### Getting latitude and longitude

1. Open **Google Maps** and find the building.
2. **Right-click** exactly on it.
3. The top line of the menu shows two numbers, e.g. `36.191100, 44.009200`.
4. Click them — they copy to your clipboard.
5. First number → **Latitude**. Second → **Longitude**.

If you leave these empty the building simply won't appear on the map. Everything
else still works.

## Adding a 3D model or a virtual tour

**3D models & virtual tours → Add Entry.**

- **Type** — `model` or `tour`. This decides which page it appears on.
- **Link** — paste the address of the model or tour. This site doesn't host the
  3D file itself; it links to wherever the model lives. Sketchfab, Matterport
  and Kuula all work, and all give you a link when you publish a model.
- **Preview image** — a screenshot of the model. Take one from the viewer.
- **Building, Title, Summary** — in three languages.

**Why link instead of host?** 3D models are enormous — often hundreds of
megabytes. Serving them from the website would make every page slow and cost
money. Sketchfab and Matterport are built for exactly this, handle the viewer
and the streaming, and have free tiers. If you later want the model embedded
*inside* the page rather than linked, tell me — it's a small change, and I'll
add an embed field.

## Adding photographs

Anywhere you see an image field, click it and either upload or pick from the
media library.

**Before you upload, resize.** A photo straight from a camera is 6–10 MB and
will make the page slow. Use these sizes:

| Where | Width | Format |
|---|---|---|
| Hero and full-width images | 2000 px | JPEG ~80%, or WebP |
| Gallery, cards, project images | 1400 px | JPEG ~80%, or WebP |
| Team photographs | 800 px square | JPEG |

Aim for **under 400 KB per image**. Squoosh.app is free, works in the browser,
and shows you the file size as you adjust.

**Always write a caption.** It appears under the photograph in the lightbox and
is read aloud to blind visitors.

### A warning about the archive

Images uploaded through the admin panel are stored in the site's repository.
That is fine for hundreds of photographs. If your archive grows into thousands
of high-resolution scans, the repository becomes slow and unwieldy, and we
should move media to Cloudflare R2 or Cloudinary instead — you already use R2 on
the Lovable site. Tell me when you approach that point and I'll migrate it.

## The history timeline

**History timeline → Add Era.** Each entry has an era label ("19th century",
"2014"), a title, a paragraph and an optional image. They display in the order
listed, alternating left and right down the page. Drag to reorder.

The six entries currently in there are drawn from the UNESCO listing. **Please
check them against your own research and expand them** — this is your field, not
mine.

## Posting news, articles, events and competitions

All the same pattern: open the collection, **Add**, fill the fields, Save,
Publish. Each becomes its own page with its own web address, and appears
automatically in its listing page and anywhere that content type is featured.

For competitions, **Status** (open / closed) controls whether it shows under
Open calls or Results. For events, **Status** (open / past) does the same.

## Menus, contact details, colours

**Site settings** holds:

- **Organization details** — name, tagline, email, phone, address, social links
- **Menu & button labels** — the main navigation and reusable words
- **Branches** — each branch's name, colours and its list of sections

Changing a branch's colour here re-themes that entire branch — every hero,
button, heading accent and card border inside it.

## Publishing

The panel is set to **draft first**. Saving does not publish. Your work sits in
**Workflow** until you drag it to Ready and click **Publish**. The site rebuilds
itself and the change is live in about a minute.

If you'd rather changes go live the moment you save, tell me and I'll switch it
off — one line.

---

# Part 3 — Putting the site online

You need two free accounts: **GitHub** (stores the site) and **Netlify** (serves
it). The domain you already own at GoDaddy.

Set aside about an hour. Nothing here is dangerous — nothing is public until you
point the domain at it.

## Step 1 — GitHub account and repository

1. Go to **github.com** and sign up.
2. Click **+** (top right) → **New repository**.
3. Name it `khan-website`. Set it to **Private**. Don't tick any of the
   "initialise with…" boxes.
4. Click **Create repository**.

## Step 2 — Upload the site

On the empty repository page, click **uploading an existing file**.

Unzip `KHAN-ecosystem.zip` on your computer first. Inside is a folder called
`khan-site`. **Open it, and drag the contents** — `content`, `src`, `admin`,
`brand`, `build.js`, `package.json`, `netlify.toml`, and the rest — into the
browser window. Not the folder itself; what's inside it.

Wait for the upload bar to finish, then click **Commit changes**.

> If drag-and-drop struggles with the number of files, install **GitHub Desktop**
> instead: it's free, you clone the empty repository, copy the files in with your
> normal file manager, and press one button.

## Step 3 — Netlify

1. Go to **netlify.com** → **Sign up** → **Sign up with GitHub**.
2. **Add new site** → **Import an existing project** → **GitHub**.
3. Authorise Netlify, then choose `khan-website`.
4. It will read `netlify.toml` and fill in the settings for you. Confirm they say:
   - Build command: `node build.js`
   - Publish directory: `dist`
5. Click **Deploy**.

Two minutes later you have a live site at something like
`elegant-cliff-a1b2c3.netlify.app`. Open it. That is your whole website.

## Step 4 — Connect khan-architecture.org

In Netlify: **Domain management** → **Add a domain** → type
`khan-architecture.org`.

Then pick one of these two routes.

### Route A — let Netlify handle DNS (recommended)

1. Netlify offers **Set up Netlify DNS**. Accept it.
2. It shows four nameservers, like `dns1.p03.nsone.net`. Copy all four.
3. In GoDaddy: **My Products → Domain → DNS → Nameservers → Change → I'll use
   my own nameservers**. Paste all four. Save.
4. Wait. Usually under an hour, occasionally up to 24.

Netlify then manages every record and issues the HTTPS certificate on its own.

> **Before you do this:** if you already receive email at
> khan-architecture.org, note the MX records in GoDaddy first and recreate them
> in Netlify afterwards, or email will stop.

### Route B — keep DNS at GoDaddy

In GoDaddy's **DNS records** panel:

| Type | Name | Value |
|---|---|---|
| A | `@` | `75.2.60.5` |
| CNAME | `www` | `your-site-name.netlify.app` |

Delete the parked-page A record GoDaddy created when you bought the domain, or
the two will conflict. If GoDaddy offers **ALIAS**, **ANAME** or **flattened
CNAME** for the root, use `apex-loadbalancer.netlify.com` instead of the A
record — it survives IP changes.

### Either route

Set **www.khan-architecture.org** as the primary domain in Netlify, so the bare
domain redirects to it. That matches the addresses the site generates.

HTTPS switches on by itself once DNS resolves. If it hasn't after an hour, click
**Verify DNS configuration** in Netlify.

## Step 5 — Turn on the admin panel

1. Netlify → **Site configuration** → **Identity** → **Enable Identity**.
2. **Registration preferences** → **Invite only**. (Do not skip this, or
   strangers can register.)
3. Scroll to **Services → Git Gateway** → **Enable Git Gateway**.
4. Go to the **Identity** tab → **Invite users** → enter your email address, and
   the address of anyone else who should edit.
5. Check your inbox, click the link, set a password.

Now go to **khan-architecture.org/admin**. You're in.

## Step 6 — Make the contact forms reach you

Netlify picks the forms up automatically on the first deploy.

1. Netlify → **Forms**. You should see: general, involve, donate, pitch,
   volunteer, conserve.
2. Open **Form notifications** → **Add notification** → **Email notification**.
3. Send to `info@khan-architecture.org`.

Submissions are stored in Netlify as well, so nothing is lost if an email fails.

## Step 7 — Email on the domain

Buying a domain does **not** give you mailboxes. `info@khan-architecture.org`
will not receive anything until you set up an email host:

- **Zoho Mail** — has a free tier for one domain. Good starting point.
- **Google Workspace** — about $6 per user per month.
- **Microsoft 365** — similar.

Whichever you choose, it gives you MX records to add wherever your DNS lives —
Netlify under Route A, GoDaddy under Route B.

## Step 8 — Tell Google the site exists

1. **search.google.com/search-console** → Add property → URL prefix →
   `https://www.khan-architecture.org`.
2. Verify (Netlify DNS makes this a click if you took Route A).
3. **Sitemaps** → submit `sitemap.xml`.

The site already outputs structured data, so buildings can appear as places
with coordinates, articles with their dates and authors, and events with their
dates. Check any page with the **Rich Results Test** at
search.google.com/test/rich-results.

---

# Part 4 — Running it

## Everyday

Edit in `/admin`. Save. Publish. The site rebuilds and goes live in about a
minute. You never touch code, servers or FTP.

## What it costs

| | |
|---|---|
| Netlify free tier | **$0** — 100 GB traffic and 300 build minutes a month, far more than this site will use |
| GitHub private repo | **$0** |
| Domain renewal | whatever GoDaddy charges, once a year |
| Email hosting | $0 (Zoho free tier) to ~$6/user/month |

If traffic ever outgrows the free tier, Netlify's next tier is $19/month. You'd
need tens of thousands of visitors a month to get there.

## Backups

Every save is a permanent, restorable entry in GitHub's history. You can see who
changed what and when, and roll back any change. There is no database to lose,
and no backup routine to remember.

## When something looks wrong

**A change won't appear.** Check Netlify → **Deploys**. A red entry means the
build failed; click it to see why. The most common cause is a broken image path.

**The admin panel won't load.** Confirm Identity *and* Git Gateway are both
enabled, and that you accepted the invitation email.

**A page 404s after renaming.** Changing a slug changes the address. Add a
redirect in `netlify.toml`, or change the slug back.

**Kurdish or Arabic shows English.** That translation field is empty. Fill it in.

## Still outstanding

Things waiting on you, not on the code:

1. **The historical background text** from your existing site
2. **Your own Kurdish wording** — mine are drafts
3. **The brand fonts** — NURA and UniSirwan Ping. Drop the `.woff2` files into
   `src/fonts/` and they take over from the stand-ins
4. **Photographs** — every image slot currently draws a placeholder
5. **Map pins** — one building is on the map; add coordinates to the rest
6. **The "0+ Training" counter** — looks like a placeholder from your old site
7. **Sign-in** — your old site had user accounts. Tell me what they were for and
   I'll suggest the lightest way to add it
