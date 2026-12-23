/* ============================================================================
   Generates admin/config.yml for Decap CMS from a single field factory,
   so the CMS forms and the site's content shape can never drift apart.
   Required by build.js — not run directly.
   ========================================================================== */
'use strict';

const L = { en: 'English', ku: 'کوردی (Kurdish)', ar: 'العربية (Arabic)' };

/* a translatable field -> { en, ku, ar } */
function i18n(name, label, widget, opts) {
  opts = opts || {};
  const mk = code => Object.assign(
    { name: code, label: L[code], widget: widget || 'string', required: code === 'en' },
    opts.field || {}
  );
  return {
    name: name, label: label, widget: 'object',
    collapsed: opts.collapsed !== false,
    hint: opts.hint,
    fields: [mk('en'), mk('ku'), mk('ar')]
  };
}
/* a translatable list of plain strings */
function i18nList(name, label) {
  return {
    name: name, label: label, widget: 'object', collapsed: true,
    fields: ['en', 'ku', 'ar'].map(code => ({
      name: code, label: L[code], widget: 'list', field: { name: 'item', label: 'Item', widget: 'string' }
    }))
  };
}
const img = (name, label, req) => ({ name: name, label: label || 'Image', widget: 'image', required: req === true, allow_multiple: false });
const link = (name, label) => ({
  name: name, label: label, widget: 'object', collapsed: true, required: false,
  fields: [i18n('label', 'Button text'), { name: 'url', label: 'Links to (page slug, e.g. projects)', widget: 'string', required: false }]
});

/* ---- block definitions used by the page "Sections" list ---- */
const BLOCKS = [
  { name: 'hero', label: 'Hero (top of home page)', widget: 'object', fields: [
    img('image', 'Background image', false),
    i18n('eyebrow', 'Small label above the title'),
    i18n('title', 'Headline', 'text'),
    i18n('lede', 'Intro paragraph', 'text'),
    link('primary', 'Main button'), link('secondary', 'Second button')
  ]},
  { name: 'branches', label: 'The six branches (hub grid)', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'), i18n('lede', 'Intro paragraph', 'text')
  ]},
  { name: 'phead', label: 'Page header', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Page title', 'text'), i18n('lede', 'Intro paragraph', 'text')
  ]},
  { name: 'stats', label: 'Statistics band', widget: 'object', fields: [
    { name: 'theme', label: 'Theme', widget: 'select', options: ['dark'], required: false },
    { name: 'items', label: 'Numbers', widget: 'list', fields: [
      { name: 'value', label: 'Number', widget: 'number', value_type: 'int' },
      { name: 'suffix', label: 'Suffix (e.g. +)', widget: 'string', required: false },
      i18n('label', 'Caption')
    ]}
  ]},
  { name: 'marquee', label: 'Scrolling word band', widget: 'object', fields: [i18nList('words', 'Words')] },
  { name: 'pillars', label: 'Card row (numbered)', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'), i18n('lede', 'Intro paragraph', 'text'),
    { name: 'items', label: 'Cards', widget: 'list', fields: [
      { name: 'num', label: 'Number (01, 02…)', widget: 'string' },
      i18n('title', 'Card title'), i18n('text', 'Card text', 'text')
    ]}
  ]},
  { name: 'steps', label: 'Numbered steps', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'),
    { name: 'items', label: 'Steps', widget: 'list', fields: [
      { name: 'num', label: 'Number', widget: 'string' }, i18n('title', 'Step title'), i18n('text', 'Step text', 'text')
    ]}
  ]},
  { name: 'text', label: 'Text section', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'),
    { name: 'paragraphs', label: 'Paragraphs', widget: 'object', collapsed: true, fields: ['en', 'ku', 'ar'].map(code => ({
      name: code, label: L[code], widget: 'list', field: { name: 'p', label: 'Paragraph', widget: 'text' }
    }))}
  ]},
  { name: 'band', label: 'Coloured band with points', widget: 'object', fields: [
    { name: 'theme', label: 'Colour', widget: 'select', options: ['dark', 'forest'], default: 'forest' },
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'), i18n('lede', 'Intro paragraph', 'text'),
    { name: 'points', label: 'Points', widget: 'list', fields: [i18n('title', 'Title'), i18n('text', 'Text', 'text')] }
  ]},
  { name: 'feature', label: 'Featured project', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'),
    { name: 'project', label: 'Project (slug)', widget: 'string', hint: 'e.g. erbil-citadel-workshops' }
  ]},
  { name: 'projects', label: 'Project grid', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'),
    { name: 'limit', label: 'How many to show', widget: 'number', value_type: 'int', default: 3 }
  ]},
  { name: 'news', label: 'News grid', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'),
    { name: 'limit', label: 'How many to show', widget: 'number', value_type: 'int', default: 3 }
  ]},
  { name: 'publications', label: 'Publications grid', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'),
    { name: 'limit', label: 'How many to show', widget: 'number', value_type: 'int', default: 3 }
  ]},
  { name: 'team', label: 'Team grid', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'), i18n('lede', 'Intro paragraph', 'text'),
    { name: 'items', label: 'People', widget: 'list', fields: [
      { name: 'name', label: 'Name', widget: 'string' }, img('photo', 'Photo', false), i18n('role', 'Role')
    ]}
  ]},
  { name: 'faq', label: 'Questions & answers', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'),
    { name: 'items', label: 'Questions', widget: 'list', fields: [i18n('q', 'Question', 'text'), i18n('a', 'Answer', 'text')] }
  ]},
  { name: 'levels', label: 'Giving levels', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'), i18n('lede', 'Intro paragraph', 'text'),
    { name: 'items', label: 'Levels', widget: 'list', fields: [
      { name: 'amount', label: 'Amount', widget: 'string' }, i18n('title', 'Title'), i18n('text', 'Text', 'text')
    ]}
  ]},
  { name: 'form', label: 'Contact form section', widget: 'object', fields: [
    { name: 'variant', label: 'Form type', widget: 'select', options: ['general', 'involve', 'donate'], default: 'general' },
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'), i18n('lede', 'Intro paragraph', 'text')
  ]},
  { name: 'contact', label: 'Contact form + details', widget: 'object', fields: [
    i18n('title', 'Heading', 'text'), i18n('lede', 'Intro paragraph', 'text')
  ]},
  { name: 'timeline', label: 'Chronological timeline', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'), i18n('lede', 'Intro paragraph', 'text'),
    { name: 'items', label: 'Eras', widget: 'list', summary: '{{fields.title.en}}', fields: [
      i18n('era', 'Era or date'), i18n('title', 'Title'), i18n('text', 'Text', 'text'), img('image', 'Image', false)
    ]}
  ]},
  { name: 'gallery', label: 'Photo gallery (with lightbox)', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'),
    { name: 'items', label: 'Images', widget: 'list', fields: [
      img('image', 'Image', false),
      { name: 'shape', label: 'Tile shape', widget: 'select', options: ['square', 'tall', 'wide'], default: 'square' },
      i18n('caption', 'Caption')
    ]}
  ]},
  { name: 'compare', label: 'Before / after slider', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'),
    img('before', 'Before image', false), img('after', 'After image', false),
    i18n('beforeLabel', 'Label on the before side'), i18n('afterLabel', 'Label on the after side'),
    i18n('caption', 'Caption below', 'text')
  ]},
  { name: 'cta', label: 'Call to action band', widget: 'object', fields: [
    i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'), i18n('lede', 'Intro paragraph', 'text'),
    link('primary', 'Main button'), link('secondary', 'Second button')
  ]}
];

const pageFile = (name, label, file) => ({
  name: name, label: label, file: file,
  fields: [
    { name: 'slug', label: 'URL slug (leave blank for the home page)', widget: 'string', required: false },
    i18n('title', 'Browser tab title'),
    i18n('description', 'Search-engine description', 'text'),
    { name: 'blocks', label: 'Sections', label_singular: 'Section', widget: 'list', types: BLOCKS }
  ]
});

module.exports = function buildConfig(opts) {
  return {
    backend: {
      name: 'github',
      repo: process.env.CMS_REPO || 'khan-architecture/khan-website',
      branch: opts.branch || 'main'
    },
    local_backend: true,
    media_folder: 'src/img/uploads',
    public_folder: '/assets/img/uploads',
    publish_mode: 'editorial_workflow',
    site_url: opts.siteUrl || '/',
    logo_url: (opts.siteUrl || '') + '/assets/img/favicon.svg',
    locale: 'en',
    collections: [
      {
        name: 'inbox', label: 'Inbox', label_singular: 'Inbox item',
        description: 'Drop photos and rough notes here and Claude turns them into a finished entry — three languages, right branch, right fields. ' +
          'Nothing goes live: it comes back as a draft for you to check. Write in Kurdish, English or Arabic, whichever is quickest.',
        folder: 'content/inbox', create: true, delete: true,
        extension: 'json', format: 'json',
        slug: '{{year}}-{{month}}-{{day}}-{{hour}}{{minute}}{{second}}',
        summary: '{{notes}}',
        fields: [
          { name: 'notes', label: 'Your notes', widget: 'text',
            hint: 'Anything you know: what it is, where, when, who, why it matters. Rough is fine — full sentences are not needed. Leave out what you are unsure of rather than guessing; it will not be invented for you.' },
          { name: 'photos', label: 'Photos', widget: 'list', required: false,
            hint: 'Up to 8. Claude looks at them and writes the captions.',
            field: { name: 'image', label: 'Photo', widget: 'image', allow_multiple: false } },
          { name: 'hint', label: 'What is this?', widget: 'select', default: 'auto', required: false,
            hint: 'Leave on "Work it out" unless it files it in the wrong place.',
            options: [
              { label: 'Work it out from my notes', value: 'auto' },
              { label: 'A documented building', value: 'records' },
              { label: 'A news item', value: 'news' },
              { label: 'An event or activity', value: 'events' },
              { label: 'An architecture project', value: 'projects' },
              { label: 'A magazine article', value: 'articles' },
              { label: 'A competition', value: 'competitions' },
              { label: 'A publication', value: 'publications' }
            ]},
          { name: 'date', label: 'Date it happened', widget: 'datetime', required: false,
            format: 'YYYY-MM-DD', date_format: 'YYYY-MM-DD', time_format: false,
            hint: 'Leave empty for today.' }
        ]
      },
      {
        name: 'pages', label: 'Pages', label_singular: 'Page',
        description: 'Every page on the site. Each page is a stack of sections you can reorder, add to or remove.',
        files: [
          pageFile('home', 'Home', 'content/pages/home.json'),
          pageFile('about', 'About', 'content/pages/about.json'),
          pageFile('approach', 'Approach', 'content/pages/approach.json'),
          pageFile('impact', 'Impact', 'content/pages/impact.json'),
          pageFile('getinvolved', 'Get involved', 'content/pages/get-involved.json'),
          pageFile('donate', 'Support KHAN', 'content/pages/donate.json'),
          pageFile('contact', 'Contact', 'content/pages/contact.json'),
          {
            name: 'documentationbranch', label: 'Documentation branch text',
            file: 'content/pages/documentation.json',
            fields: [
              { name: 'hero', label: 'Branch hero', widget: 'object', collapsed: true,
                fields: [i18n('eyebrow', 'Small label'), i18n('title', 'Headline', 'text'), i18n('lede', 'Sub-line', 'text')] },
              { name: 'services', label: 'Services heading', widget: 'object', collapsed: true,
                fields: [i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text')] },
              { name: 'impact', label: 'Impact statement', widget: 'object', collapsed: true,
                fields: [i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'), i18n('lede', 'Paragraph', 'text')] },
              { name: 'numbers', label: 'In numbers', widget: 'object', collapsed: true,
                fields: [i18n('eyebrow', 'Small label'), i18n('title', 'Heading', 'text'),
                  { name: 'items', label: 'Counters', widget: 'list', fields: [
                    { name: 'value', label: 'Number', widget: 'number', value_type: 'int' },
                    { name: 'suffix', label: 'Suffix', widget: 'string', required: false },
                    i18n('label', 'Caption')] }] },
              { name: 'history', label: "City's historical background", widget: 'object', collapsed: true,
                fields: [i18n('lede', 'Intro', 'text'), i18n('note', 'Highlighted note', 'text')] },
              { name: 'map', label: 'Map page', widget: 'object', collapsed: true,
                fields: [i18n('lede', 'Intro', 'text'), i18n('note', 'Highlighted note', 'text')] },
              { name: 'conserve', label: 'Conserve your building', widget: 'object', collapsed: true,
                fields: [i18n('lede', 'Intro', 'text')] },
              { name: 'learn', label: 'Learn page headings', widget: 'object', collapsed: true,
                fields: [i18n('seminars', 'Seminars heading'), i18n('studies', 'Studies heading')] }
            ]
          }
        ]
      },
      {
        name: 'projects', label: 'Projects',
        files: [{
          name: 'list', label: 'All projects', file: 'content/projects.json',
          fields: [{
            name: 'items', label: 'Projects', label_singular: 'Project', widget: 'list',
            summary: '{{fields.title.en}}',
            fields: [
              { name: 'slug', label: 'URL slug', widget: 'string', hint: 'lowercase-with-dashes; changing this changes the web address' },
              { name: 'featured', label: 'Featured', widget: 'boolean', default: false, required: false },
              { name: 'category', label: 'Category', widget: 'select', options: ['heritage', 'architecture', 'nature'] },
              { name: 'year', label: 'Year', widget: 'string' },
              img('image', 'Main image', false),
              i18n('location', 'Location'),
              i18n('title', 'Title', 'text'),
              i18n('summary', 'Short summary', 'text'),
              { name: 'body', label: 'Full text', widget: 'object', collapsed: true, fields: ['en', 'ku', 'ar'].map(code => ({
                name: code, label: L[code], widget: 'list', field: { name: 'p', label: 'Paragraph', widget: 'text' }
              }))},
              { name: 'facts', label: 'Key facts', widget: 'list', required: false,
                fields: [i18n('label', 'Label'), i18n('value', 'Value')] }
            ]
          }]
        }]
      },
      {
        name: 'news', label: 'News',
        files: [{
          name: 'list', label: 'All news', file: 'content/news.json',
          fields: [{
            name: 'items', label: 'News items', label_singular: 'News item', widget: 'list',
            summary: '{{fields.title.en}}',
            fields: [
              { name: 'slug', label: 'URL slug', widget: 'string' },
              { name: 'date', label: 'Date', widget: 'datetime', date_format: 'YYYY-MM-DD', time_format: false, picker_utc: true },
              img('image', 'Image', false),
              i18n('category', 'Category label'),
              i18n('title', 'Title', 'text'),
              i18n('summary', 'Short summary', 'text'),
              { name: 'body', label: 'Full text', widget: 'object', collapsed: true, fields: ['en', 'ku', 'ar'].map(code => ({
                name: code, label: L[code], widget: 'list', field: { name: 'p', label: 'Paragraph', widget: 'text' }
              }))}
            ]
          }]
        }]
      },
      {
        name: 'publications', label: 'Publications',
        files: [{
          name: 'list', label: 'All publications', file: 'content/publications.json',
          fields: [{
            name: 'items', label: 'Publications', label_singular: 'Publication', widget: 'list',
            summary: '{{fields.title.en}}',
            fields: [
              { name: 'slug', label: 'Reference', widget: 'string' },
              { name: 'year', label: 'Year', widget: 'string' },
              { name: 'file', label: 'PDF file', widget: 'file', required: false },
              i18n('type', 'Type (Report, Manual…)'),
              i18n('title', 'Title', 'text'),
              i18n('summary', 'Summary', 'text')
            ]
          }]
        }]
      },
      {
        name: 'branches', label: 'Branches',
        description: 'The five destinations in the KHAN network. Colours and motifs here drive the whole look of each branch.',
        files: [{
          name: 'list', label: 'All branches', file: 'content/branches.json',
          fields: [{
            name: 'items', label: 'Branches', label_singular: 'Branch', widget: 'list',
            summary: '{{fields.name.en}}',
            fields: [
              { name: 'slug', label: 'URL slug', widget: 'string', hint: 'changing this changes every address inside the branch' },
              { name: 'code', label: 'Number (01–05)', widget: 'string' },
              { name: 'motif', label: 'Motif file name', widget: 'select', options: ['architecture', 'documentation', 'magazine', 'activities', 'competitions'] },
              { name: 'color', label: 'Colours', widget: 'object', collapsed: true, fields: [
                { name: 'hero', label: 'Hero background', widget: 'color' },
                { name: 'accent', label: 'Accent (on dark)', widget: 'color' },
                { name: 'ink', label: 'Accent (on light)', widget: 'color' },
                { name: 'soft', label: 'Soft tint', widget: 'color' }
              ]},
              i18n('name', 'Branch name'),
              i18n('tagline', 'Tagline', 'text'),
              i18n('summary', 'Summary', 'text'),
              { name: 'nav', label: 'Sections in this branch', widget: 'list', summary: '{{fields.label.en}}',
                fields: [{ name: 'slug', label: 'Section slug', widget: 'string' }, i18n('label', 'Section label')] }
            ]
          }]
        }]
      },
      {
        name: 'magazine', label: 'Magazine articles',
        files: [{
          name: 'list', label: 'All articles', file: 'content/articles.json',
          fields: [{
            name: 'items', label: 'Articles', label_singular: 'Article', widget: 'list', summary: '{{fields.title.en}}',
            fields: [
              { name: 'slug', label: 'URL slug', widget: 'string' },
              { name: 'issue', label: 'Issue number', widget: 'string' },
              { name: 'date', label: 'Date', widget: 'datetime', date_format: 'YYYY-MM-DD', time_format: false, picker_utc: true },
              img('image', 'Image', false),
              i18n('kind', 'Type (Essay, Interview…)'), i18n('author', 'Author'),
              i18n('title', 'Title', 'text'), i18n('summary', 'Standfirst', 'text'),
              { name: 'body', label: 'Article text', widget: 'object', collapsed: true, fields: ['en', 'ku', 'ar'].map(code => ({
                name: code, label: L[code], widget: 'list', field: { name: 'p', label: 'Paragraph', widget: 'text' } }))}
            ]
          }]
        }]
      },
      {
        name: 'activities', label: 'Events & activities',
        files: [{
          name: 'list', label: 'All events', file: 'content/events.json',
          fields: [{
            name: 'items', label: 'Events', label_singular: 'Event', widget: 'list', summary: '{{fields.title.en}}',
            fields: [
              { name: 'slug', label: 'URL slug', widget: 'string' },
              { name: 'date', label: 'Start date', widget: 'datetime', date_format: 'YYYY-MM-DD', time_format: false, picker_utc: true },
              { name: 'endDate', label: 'End date (optional)', widget: 'datetime', date_format: 'YYYY-MM-DD', time_format: false, picker_utc: true, required: false },
              { name: 'status', label: 'Status', widget: 'select', options: ['open', 'past'], default: 'open' },
              img('image', 'Image', false),
              i18n('kind', 'Type (Workshop, Field school…)'), i18n('place', 'Place'),
              i18n('title', 'Title', 'text'), i18n('summary', 'Summary', 'text'),
              { name: 'body', label: 'Details', widget: 'object', collapsed: true, fields: ['en', 'ku', 'ar'].map(code => ({
                name: code, label: L[code], widget: 'list', field: { name: 'p', label: 'Paragraph', widget: 'text' } }))}
            ]
          }]
        }]
      },
      {
        name: 'competitions', label: 'Competitions',
        files: [{
          name: 'list', label: 'All competitions', file: 'content/competitions.json',
          fields: [{
            name: 'items', label: 'Competitions', label_singular: 'Competition', widget: 'list', summary: '{{fields.title.en}}',
            fields: [
              { name: 'slug', label: 'URL slug', widget: 'string' },
              { name: 'year', label: 'Year', widget: 'string' },
              { name: 'status', label: 'Status', widget: 'select', options: ['open', 'closed'], default: 'open' },
              { name: 'deadline', label: 'Deadline', widget: 'datetime', date_format: 'YYYY-MM-DD', time_format: false, picker_utc: true, required: false },
              img('image', 'Image', false),
              i18n('kind', 'Type'), i18n('prize', 'Prize'),
              i18n('title', 'Title', 'text'), i18n('summary', 'Summary', 'text'),
              { name: 'body', label: 'Brief', widget: 'object', collapsed: true, fields: ['en', 'ku', 'ar'].map(code => ({
                name: code, label: L[code], widget: 'list', field: { name: 'p', label: 'Paragraph', widget: 'text' } }))},
              { name: 'dates', label: 'Key dates', widget: 'list', required: false,
                fields: [i18n('label', 'Label'), i18n('value', 'Value')] }
            ]
          }]
        }]
      },
      {
        name: 'docservices', label: 'Documentation services',
        files: [{
          name: 'list', label: 'All services', file: 'content/doc-services.json',
          fields: [{
            name: 'items', label: 'Services', label_singular: 'Service', widget: 'list', summary: '{{fields.title.en}}',
            fields: [
              { name: 'icon', label: 'Icon', widget: 'select', options: ['survey', 'cube', 'layers', 'shield', 'camera', 'map', 'archive', 'book'] },
              i18n('title', 'Title'), i18n('text', 'Description', 'text')
            ]
          }]
        }]
      },
      {
        name: 'bimservices', label: 'BIM services',
        files: [{
          name: 'list', label: 'All BIM services', file: 'content/bim-services.json',
          fields: [{
            name: 'items', label: 'Services', label_singular: 'Service', widget: 'list', summary: '{{fields.title.en}}',
            fields: [
              { name: 'icon', label: 'Icon', widget: 'select', options: ['cube', 'survey', 'layers', 'shield', 'reuse', 'archive', 'doc', 'arch'] },
              i18n('title', 'Title'), i18n('text', 'Description', 'text')
            ]
          }]
        }]
      },
      {
        name: 'records', label: 'Documented buildings',
        description: 'Buildings surveyed by the Documentation programme. One entry becomes one page.',
        files: [{
          name: 'list', label: 'All buildings', file: 'content/records.json',
          fields: [{
            name: 'items', label: 'Records', label_singular: 'Record', widget: 'list', summary: '{{fields.title.en}}',
            fields: [
              { name: 'slug', label: 'URL slug', widget: 'string' },
              { name: 'year', label: 'Year', widget: 'string' },
              { name: 'format', label: 'Format', widget: 'select', options: ['survey', 'archive', 'dataset'], default: 'survey' },
              img('image', 'Image', false),
              i18n('kind', 'Type'), i18n('place', 'Place'),
              i18n('title', 'Title', 'text'), i18n('summary', 'Summary', 'text'), i18n('items', 'Contents line'),
              { name: 'era', label: 'Historical era (map filter)', widget: 'string', required: false,
                hint: 'lowercase-with-dashes, e.g. 19th-century, ottoman, multi-period' },
              { name: 'status', label: 'Status (map filter)', widget: 'select', required: false,
                options: ['documented', 'proposed', 'at-risk', 'restored'], default: 'documented' },
              { name: 'coords', label: 'Map location', widget: 'object', collapsed: true, required: false,
                hint: 'In Google Maps, right-click the building and click the numbers to copy them',
                fields: [
                  { name: 'lat', label: 'Latitude', widget: 'number', value_type: 'float', required: false },
                  { name: 'lng', label: 'Longitude', widget: 'number', value_type: 'float', required: false }
                ]},
              { name: 'gallery', label: 'Photo gallery', widget: 'list', required: false, fields: [
                img('image', 'Image', false),
                { name: 'shape', label: 'Tile shape', widget: 'select', options: ['square', 'tall', 'wide'], default: 'square' },
                i18n('caption', 'Caption')
              ]},
              img('before', 'Before image (restoration slider)', false),
              img('after', 'After image (restoration slider)', false),
              i18n('compareCaption', 'Caption under the slider', 'text')
            ]
          }]
        }]
      },
      {
        name: 'timeline', label: 'History timeline',
        description: "The chronology shown on Documentation → City's historical background.",
        files: [{
          name: 'list', label: 'All eras', file: 'content/timeline.json',
          fields: [{
            name: 'items', label: 'Eras', label_singular: 'Era', widget: 'list', summary: '{{fields.title.en}}',
            fields: [i18n('era', 'Era or date'), i18n('title', 'Title'), i18n('text', 'Text', 'text'), img('image', 'Image', false)]
          }]
        }]
      },
      {
        name: 'services', label: 'Architecture services',
        files: [{
          name: 'list', label: 'All services', file: 'content/services.json',
          fields: [{
            name: 'items', label: 'Services', label_singular: 'Service', widget: 'list', summary: '{{fields.title.en}}',
            fields: [
              { name: 'icon', label: 'Icon', widget: 'select', options: ['doc', 'arch', 'reuse', 'leaf', 'people', 'open'] },
              i18n('title', 'Title'), i18n('text', 'Description', 'text')
            ]
          }]
        }]
      },
      {
        name: 'settings', label: 'Site settings',
        files: [
          {
            name: 'general', label: 'Organization details', file: 'content/settings.json',
            fields: [
              { name: 'brand', label: 'Brand', widget: 'object', fields: [
                { name: 'name', label: 'Name', widget: 'string' },
                i18n('tagline', 'Tagline'),
                i18n('shortDescription', 'Short description (footer)', 'text')
              ]},
              { name: 'contact', label: 'Contact', widget: 'object', fields: [
                { name: 'email', label: 'Email', widget: 'string' },
                { name: 'phone', label: 'Phone', widget: 'string' },
                i18n('address', 'Address'), i18n('hours', 'Opening hours')
              ]},
              { name: 'social', label: 'Social links', widget: 'list', fields: [
                { name: 'name', label: 'Name', widget: 'string' },
                { name: 'url', label: 'URL', widget: 'string' },
                { name: 'icon', label: 'Icon', widget: 'select', options: ['instagram', 'facebook', 'linkedin', 'youtube'] }
              ]},
              { name: 'legal', label: 'Legal', widget: 'object', fields: [i18n('registration', 'Registration line')] }
            ]
          },
          {
            name: 'ui', label: 'Menu & button labels', file: 'content/ui.json',
            fields: [
              { name: 'nav', label: 'Main menu', widget: 'list', summary: '{{fields.label.en}}', fields: [
                { name: 'slug', label: 'Page slug', widget: 'string' }, i18n('label', 'Menu label')
              ]},
              { name: 'strings', label: 'Reusable labels', widget: 'object', collapsed: true,
                fields: Object.keys(opts.strings).map(k => i18n(k, k)) }
            ]
          },
          {
            name: 'indexes', label: 'Listing page headings', file: 'content/pages/indexes.json',
            fields: ['projects', 'news', 'publications'].map(k => ({
              name: k, label: k, widget: 'object', collapsed: true,
              fields: [i18n('title', 'Title'), i18n('eyebrow', 'Small label'), i18n('heading', 'Heading', 'text'), i18n('lede', 'Intro', 'text')]
                .concat(k === 'projects' ? [{
                  name: 'categories', label: 'Category names', widget: 'object', collapsed: true,
                  fields: [i18n('heritage', 'Heritage'), i18n('architecture', 'Architecture'), i18n('nature', 'Nature')]
                }] : [])
            }))
          }
        ]
      }
    ]
  };
};
