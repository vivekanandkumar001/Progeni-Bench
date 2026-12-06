/*
 * hubs-pages.js - content for the PDF and bookmarks topic hubs.
 *
 * Each export returns { pageId, title, desc, h1, body } (+ the raw `faq` list
 * so the build can emit FAQPage JSON-LD later if it wants to). The body is
 * passed straight into generateStaticPageHtml() in scripts/build.js and uses
 * only classes that already exist in styles.css plus the hub-* classes defined
 * in src/styles/hubs.css.
 *
 * ---------------------------------------------------------------------------
 * INTEGRATION NOTES - scripts/build.js (line numbers as of this revision)
 * ---------------------------------------------------------------------------
 * 1. Require the module: after line 10
 *      const audioPages = require('../src/pages/audio-pages.js');
 *    add:
 *      const hubsPages = require('../src/pages/hubs-pages.js');
 *
 * 2. Generate the pages: insert after line 1199 (the contact page write) and
 *    before line 1201 (`// 4. Build 404 page`):
 *      [hubsPages.pdfHub(), hubsPages.bookmarksHub()].forEach(page => {
 *        const html = generateStaticPageHtml(page.pageId, page.title, page.desc, page.h1, page.body)
 *          .replace('</head>', '  <link rel="stylesheet" href="/hubs.css">\n</head>');
 *        const pageDir = path.join(distDir, page.pageId);
 *        if (!fs.existsSync(pageDir)) fs.mkdirSync(pageDir, { recursive: true });
 *        fs.writeFileSync(path.join(pageDir, 'index.html'), html, 'utf8');
 *      });
 *    (Canonicals become /pdf/ and /bookmarks/ automatically because
 *    generateStaticPageHtml builds them from pageId at line 912.)
 *
 * 3. CSS: no copy step is needed. Lines 1293-1301 already copy every file in
 *    src/styles/ to dist/ (minified by esbuild), so hubs.css ships as
 *    /hubs.css. Only the <link> above is required. Optional cache-busting:
 *    add `const hubsStylesHref = '/hubs.css' + assetVersion('src/styles/hubs.css');`
 *    next to line 26 in scripts/brand.js, export it at line 39, and link that
 *    instead.
 *
 * 4. Sitemap (required): in generateSitemapXml, after line 1013
 *      { loc: `${SITE_URL}/contact/`, lastmod: LAST_UPDATED },
 *    add:
 *      { loc: `${SITE_URL}/pdf/`, lastmod: LAST_UPDATED },
 *      { loc: `${SITE_URL}/bookmarks/`, lastmod: LAST_UPDATED },
 *    verify.js C38 requires the sitemap URL set to equal the canonical set.
 *
 * 5. README (required by verify.js C23): bump the "N crawlable URLs" count by
 *    the two new sitemap entries.
 *
 * 6. Optional: add the two hub links to the "Site pages" list in
 *    scripts/llms-full.js (lines 167-172).
 *
 * 7. FAQ schema: the FAQ markup already carries schema.org FAQPage microdata,
 *    so no build change is needed. If JSON-LD is preferred instead, extend the
 *    `if (pageId === "privacy")` block at lines 928-934 of build.js to also
 *    accept these pageIds and pass the exported `faq` arrays - do not emit
 *    both microdata and JSON-LD for the same questions.
 * ---------------------------------------------------------------------------
 */
const site = require('../config/site.config.js');
const imageConfig = require('../config/image-tools.config.js');
const seo = require('../../scripts/seo.js');

const esc = value => String(value == null ? '' : value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

/* Look tools up in the real registries so a renamed or removed slug fails the
   build loudly instead of shipping a dead link. */
function coreTool(id) {
  const tool = site.TOOLS.find(t => t.id === id);
  if (!tool) throw new Error(`hubs-pages: unknown core tool "${id}"`);
  return tool;
}

function imageTool(slug) {
  const tool = imageConfig.TOOLS.find(t => t.slug === slug || t.id === slug);
  if (!tool) throw new Error(`hubs-pages: unknown image tool "${slug}"`);
  if (tool.status !== 'implemented' && tool.status !== 'experimental') {
    throw new Error(`hubs-pages: image tool "${slug}" is ${tool.status} and has no public page`);
  }
  return tool;
}

function toolCard(tool, href, blurb) {
  return `<a class="hub-tool" href="${href}">
          <strong>${esc(tool.name)}</strong>
          <span>${esc(blurb)}</span>
        </a>`;
}

function quickAnswer(answerHtml, facts) {
  return seo.quickAnswerHtml({
    title: 'Quick answer',
    answerHtml,
    facts: seo.keyFacts(facts)
  });
}

function faqBlock(id, title, items) {
  return `<section class="hub-faq" aria-labelledby="${id}">
      <h2 id="${id}">${esc(title)}</h2>
      <div class="faq-list" itemscope itemtype="https://schema.org/FAQPage">
        ${items.map(item => `<div class="faq-item" itemscope itemprop="mainEntity" itemtype="https://schema.org/Question">
          <h3 itemprop="name">${esc(item.q)}</h3>
          <div itemprop="acceptedAnswer" itemscope itemtype="https://schema.org/Answer">
            <p itemprop="text">${esc(item.a)}</p>
          </div>
        </div>`).join('\n        ')}
      </div>
    </section>`;
}

function hubLinks(links) {
  return `<nav class="hub-links" aria-label="Related pages">
      ${links.map(([label, href]) => `<a href="${href}">${esc(label)}</a>`).join('\n      ')}
    </nav>`;
}

function pdfHub() {
  const translator = coreTool('pdf-translator');
  const pageManager = coreTool('pdf-page-manager');
  const imageToPdf = imageTool('image-to-pdf');

  const tools = [
    [translator, `/tools/${translator.id}/`, 'Translate a text PDF into another language, with local OCR for scanned pages and page-range selection.'],
    [pageManager, `/tools/${pageManager.id}/`, 'Reorder, delete, duplicate, insert and merge PDF pages, then export a rebuilt PDF.'],
    [imageToPdf, `/image/${imageToPdf.slug}/`, 'Combine JPEG, PNG, WebP or SVG images into one PDF, image-sized or fitted to A4 or Letter.']
  ];

  const faq = [
    {
      q: 'Are my PDF files uploaded to Bench?',
      a: 'PDF Page Manager and Image to PDF process everything in your browser. PDF Translator also keeps the PDF local, but on browsers without the on-device translator it sends only the extracted text to a translation provider.'
    },
    {
      q: 'Can I merge, split or reorder PDF pages?',
      a: 'Yes. PDF Page Manager reorders, deletes, duplicates and merges pages, and can insert blank or image pages. The edited PDF is rebuilt locally in browser memory.'
    },
    {
      q: 'How do I create a PDF from images?',
      a: 'Use Image to PDF in the image toolkit: add JPEG, PNG, WebP or SVG files in order, choose image-sized pages or A4/Letter, and export the finished PDF.'
    }
  ];

  const body = `${quickAnswer(
    `<strong>PDF tools on ${esc(site.SITE_NAME)}</strong> cover the whole document job in your browser: translate text PDFs, reorder or merge pages, and build a new PDF from images. PDF pages stay on your device; only extracted text can leave it, and only when the PDF Translator falls back to a server-side translation.`,
    [
      ['Tools', `${tools.length} PDF tools`],
      ['Runs', 'In your browser'],
      ['Uploads', 'PDF pages stay local'],
      ['Account', 'Not required'],
      ['Price', 'Free']
    ]
  )}
    <section class="hub-section" aria-labelledby="pdf-tools-title">
      <h2 id="pdf-tools-title">PDF tools in this hub</h2>
      <p class="hub-lede">${tools.length} tools cover translating, editing and creating PDFs. Every link opens a working page.</p>
      <div class="hub-tools">
        ${tools.map(([tool, href, blurb]) => toolCard(tool, href, blurb)).join('\n        ')}
      </div>
    </section>
    ${faqBlock('pdf-faq-title', 'Frequently asked questions', faq)}
    ${hubLinks([['All Bench tools', '/'], ['Bench Image Toolkit', '/image/']])}`;

  return {
    pageId: 'pdf',
    title: 'PDF Tools: Translate, Manage, Create | Bench',
    desc: 'Free PDF tools in your browser: translate documents, reorder or merge pages, and turn images into a PDF. PDF pages stay on your device.',
    h1: 'PDF Tools: Translate, Manage &amp; Create PDFs',
    body,
    faq
  };
}

function bookmarksHub() {
  const cleaner = coreTool('bookmark-cleaner');
  const reading = coreTool('bookmark-reading');

  const tools = [
    [cleaner, `/tools/${cleaner.id}/`, 'Remove duplicate bookmark URLs while folders, hierarchy and the original order stay intact.'],
    [reading, `/tools/${reading.id}/`, 'Turn a messy bookmark export into a distraction-free offline reading list, with dangerous links filtered out.']
  ];

  const faq = [
    {
      q: 'Which bookmark file can I use?',
      a: 'Any standard bookmarks.html export (Netscape Bookmark format) from Chrome, Firefox, Safari or Edge.'
    },
    {
      q: 'Does cleaning remove my folders?',
      a: 'No. The cleaner removes duplicate URLs while folder names, folder hierarchy and the original bookmark order stay intact.'
    },
    {
      q: 'Are my bookmarks uploaded?',
      a: 'No. Both tools read and parse the file in browser memory. The reading-list tool also filters javascript: and data: links before writing the offline list.'
    }
  ];

  const body = `${quickAnswer(
    `<strong>Bookmark tools on ${esc(site.SITE_NAME)}</strong> turn an exported bookmarks.html file into something you can actually use: strip duplicate URLs without losing folders, or convert the whole export into a clean offline reading list. Both tools parse the file in browser memory, so your saved links are never uploaded.`,
    [
      ['Tools', `${tools.length} bookmark tools`],
      ['Input', 'bookmarks.html export'],
      ['Uploads', 'None'],
      ['Output', 'Cleaned HTML or reading list'],
      ['Account', 'Not required']
    ]
  )}
    <section class="hub-section" aria-labelledby="bookmark-tools-title">
      <h2 id="bookmark-tools-title">Bookmark tools in this hub</h2>
      <p class="hub-lede">${tools.length} tools cover cleaning and re-reading a browser bookmark export. Every link opens a working page.</p>
      <div class="hub-tools">
        ${tools.map(([tool, href, blurb]) => toolCard(tool, href, blurb)).join('\n        ')}
      </div>
    </section>
    ${faqBlock('bookmark-faq-title', 'Frequently asked questions', faq)}
    ${hubLinks([['All Bench tools', '/'], ['Browse the core toolkit', '/#tools']])}`;

  return {
    pageId: 'bookmarks',
    title: 'Bookmark Tools: Clean, Convert, Read | Bench',
    desc: 'Clean duplicate bookmarks and turn a bookmarks.html export into a distraction-free reading list. Both bookmark tools run locally in your browser.',
    h1: 'Bookmark Tools: Clean, Convert &amp; Read',
    body,
    faq
  };
}

module.exports = { pdfHub, bookmarksHub };
