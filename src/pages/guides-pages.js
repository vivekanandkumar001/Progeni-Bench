/*
 * guides-pages.js - long-form guides that target informational queries and
 * funnel readers into the matching tools.
 *
 * Each export returns { pageId, title, desc, h1, body, faq }. `pageId` may
 * contain a folder ("guides/<slug>"); build.js creates the nested directory
 * and generateStaticPageHtml() derives the canonical URL from it.
 *
 * Integration (scripts/build.js):
 *   1. require after hubsPages
 *   2. add ...guidesPages.allGuides() to the hub generation loop
 *   3. add the three URLs to generateSitemapXml()
 *   4. bump the README "crawlable URLs" count
 *   5. add the links to public/llms.txt and FOOTER_LINKS (site-chrome.js)
 *
 * The body reuses the hub-* classes from src/styles/hubs.css plus the global
 * quick-answer / key-facts styles, so /hubs.css is linked on these pages too.
 */

const esc = value => String(value == null ? '' : value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

function quickAnswer(text) {
  return `<aside class="quick-answer"><h2>Quick answer</h2><p class="answer-text">${text}</p></aside>`;
}

function faqBlock(faq) {
  return `<section class="hub-faq" aria-labelledby="guide-faq">
    <h2 id="guide-faq">Frequently asked questions</h2>
    ${faq.map(item => `<h3>${esc(item.q)}</h3><p>${esc(item.a)}</p>`).join('\n    ')}
  </section>`;
}

function linkList(links, label = 'Tools mentioned in this guide') {
  return `<nav class="hub-links" aria-label="${esc(label)}">
    ${links.map(([text, href]) => `<a href="${esc(href)}">${esc(text)}</a>`).join('\n    ')}
  </nav>`;
}

/* ------------------------------------------------------------------ guide 1 */
function translatePdfGuide() {
  const faq = [
    {
      q: 'Is my PDF uploaded to Bench?',
      a: 'No. The PDF is parsed in your browser. Only extracted text blocks are sent to the translation provider (DeepL, or Google Translate as a fallback) when on-device translation is not available.'
    },
    {
      q: 'Can I translate a scanned PDF?',
      a: 'Yes, when OCR is enabled. Bench runs Tesseract locally on the page images, so low-quality scans, handwriting and image-heavy pages can still produce incomplete text.'
    },
    {
      q: 'What is Hinglish in this tool?',
      a: 'Hinglish means the text is translated to Hindi and then romanized. It is best-effort Roman Hindi, not a native Hindi-English mixed-language model.'
    }
  ];
  return {
    pageId: 'guides/translate-pdf-privately',
    title: 'Translate a PDF Without Uploading It | Bench',
    desc: 'How to translate a PDF in your browser: OCR scanned pages, choose languages and keep the layout. Only extracted text - never the PDF - leaves your device.',
    h1: 'How to Translate a PDF Without Uploading It',
    faq,
    body: `
      ${quickAnswer('Open the <a href="/tools/pdf-translator/">PDF Translator</a>, add your PDF, choose the source and target language, enable OCR for scanned pages, then download the translated PDF. The PDF itself never leaves your browser: only extracted text is sent to DeepL (or Google Translate as a fallback) when on-device translation is unavailable.')}
      <p class="hub-lede">Most "free PDF translator" sites upload your document to their server. This workflow keeps the pages on your device and sends the minimum needed for translation.</p>

      <h2>What actually leaves your device</h2>
      <ul class="key-facts">
        <li><strong>PDF file:</strong> stays local - pages are parsed, OCR'd and rebuilt in your browser.</li>
        <li><strong>Extracted text:</strong> sent to DeepL for translation, or to Google Translate if DeepL fails.</li>
        <li><strong>On-device option:</strong> Chrome 138+ can translate entirely on your device with the built-in Translator.</li>
        <li><strong>Analytics:</strong> Microsoft Clarity loads only if you accept the consent prompt.</li>
      </ul>

      <h2>Step by step</h2>
      <ol>
        <li>Open the <a href="/tools/pdf-translator/">PDF Translator</a>.</li>
        <li>Add a PDF (up to 15 MB). For very large documents, use a page range.</li>
        <li>Pick the source language (or auto-detect) and the target language. Choose <strong>Hinglish</strong> if you want Roman Hindi.</li>
        <li>Enable <strong>OCR</strong> if the PDF is a scan or contains images of text.</li>
        <li>Choose a layout option, run the translation, review the result and download the PDF.</li>
      </ol>

      <h2>Scanned PDFs: OCR first</h2>
      <p>OCR runs locally with Tesseract. For photographed documents, clean the scan first with <a href="/image/scan-cleanup/">Scan Cleanup &amp; Deskew</a>, then translate: cleaner pages produce noticeably better text.</p>

      <h2>Hinglish and language tips</h2>
      <p>Hinglish is produced by translating to Hindi and romanizing the output. Natural code-mixed sentences may still read formally. For bilingual documents, translate in page ranges and compare each range before moving on.</p>

      <h2>Limits to expect</h2>
      <ul>
        <li>Complex layouts, tables and links may not be preserved perfectly - always review the downloaded PDF.</li>
        <li>Handwriting and low-resolution scans often produce incomplete OCR.</li>
        <li>Encrypted PDFs must be unlocked first.</li>
      </ul>
      ${faqBlock(faq)}
      ${linkList([
        ['PDF Translator', '/tools/pdf-translator/'],
        ['PDF Page Manager', '/tools/pdf-page-manager/'],
        ['Image to PDF', '/image/image-to-pdf/'],
        ['Scan Cleanup & Deskew', '/image/scan-cleanup/'],
        ['Privacy Policy', '/privacy/']
      ])}
    `
  };
}

/* ------------------------------------------------------------------ guide 2 */
function placeholderSizesGuide() {
  const faq = [
    {
      q: 'What size should a placeholder image be?',
      a: 'Match the final asset: 1200x630 for Open Graph cards, 1280x720 for YouTube thumbnails, 1080x1080 for Instagram, 512x512 for app icons and 300x250 for a medium ad slot.'
    },
    {
      q: 'SVG or PNG for placeholders?',
      a: 'Use SVG for wireframes and any size that must stay sharp; use PNG when the target tool, email client or CMS expects a raster image.'
    },
    {
      q: 'Are placeholder images uploaded anywhere?',
      a: 'No. The placeholder generator draws the image in your browser from your settings, with no upload.'
    }
  ];
  return {
    pageId: 'guides/placeholder-image-sizes',
    title: 'Placeholder Image Sizes Cheat Sheet | Bench',
    desc: 'Common placeholder sizes for OG cards, YouTube, Instagram, favicons and ad slots, plus when to use SVG vs PNG - free and generated in your browser.',
    h1: 'Placeholder Image Sizes Cheat Sheet',
    faq,
    body: `
      ${quickAnswer('The safe default is the exact size of the final asset: 1200x630 for Open Graph, 1280x720 for YouTube, 1080x1080 for Instagram, 512x512 for favicons and 300x250 for medium ad slots. Generate them with the <a href="/image/placeholder/">Placeholder Image Generator</a> - SVG for sharpness or PNG for compatibility.')}
      <p class="hub-lede">Use this table when you need a dummy image that fits the slot exactly, so a layout never jumps when the real asset arrives.</p>

      <h2>Common placeholder sizes</h2>
      <ul class="key-facts">
        <li><strong>Open Graph / social card:</strong> 1200 x 630 (1.91:1)</li>
        <li><strong>YouTube thumbnail:</strong> 1280 x 720 (16:9)</li>
        <li><strong>Instagram feed:</strong> 1080 x 1080 (1:1)</li>
        <li><strong>Instagram / TikTok story:</strong> 1080 x 1920 (9:16)</li>
        <li><strong>X / Twitter post:</strong> 1600 x 900 (16:9)</li>
        <li><strong>LinkedIn post:</strong> 1200 x 627</li>
        <li><strong>Favicon / app icon:</strong> 512 x 512</li>
        <li><strong>Medium ad slot:</strong> 300 x 250</li>
        <li><strong>Leaderboard ad:</strong> 728 x 90</li>
        <li><strong>Hero / banner:</strong> 1920 x 1080</li>
      </ul>

      <h2>SVG vs PNG</h2>
      <p><strong>SVG</strong> is a few hundred bytes, scales without blur and is ideal for wireframes and design mockups. <strong>PNG</strong> is universally accepted and better for emails, older editors and platforms that reject SVG. When in doubt, generate both.</p>

      <h2>How to generate a placeholder</h2>
      <ol>
        <li>Open the <a href="/image/placeholder/">Image Placeholder Generator</a>.</li>
        <li>Enter the exact width and height from the table.</li>
        <li>Set background and text colour, and a label such as &quot;Hero 1920x1080&quot;.</li>
        <li>Download SVG for layouts or PNG for compatibility.</li>
      </ol>

      <h2>Related image tools</h2>
      <p>Once the real image arrives, use <a href="/image/og-image/">Open Graph Image</a> for social cards, <a href="/image/favicon/">Favicon &amp; App Icons</a> for icons, <a href="/image/social-resize/">Social &amp; YouTube Image Sizes</a> for platform crops and <a href="/image/srcset/">Responsive srcset Generator</a> for multiple widths.</p>
      ${faqBlock(faq)}
      ${linkList([
        ['Placeholder Image Generator', '/image/placeholder/'],
        ['Open Graph Image', '/image/og-image/'],
        ['Favicon & App Icons', '/image/favicon/'],
        ['Social & YouTube Image Sizes', '/image/social-resize/'],
        ['Responsive srcset Generator', '/image/srcset/']
      ])}
    `
  };
}

/* ------------------------------------------------------------------ guide 3 */
function cleanBookmarksGuide() {
  const faq = [
    {
      q: 'Does the cleaner check broken or dead links?',
      a: 'No. It removes duplicate URLs only; it does not fetch remote pages or test link health.'
    },
    {
      q: 'Are folders and order preserved?',
      a: 'Yes. Folder names, hierarchy and the original bookmark order are kept while duplicate URL entries are removed.'
    },
    {
      q: 'Are my bookmarks uploaded anywhere?',
      a: 'No. The exported bookmarks.html is parsed locally in your browser and the cleaned file is generated on your device.'
    }
  ];
  return {
    pageId: 'guides/clean-duplicate-bookmarks',
    title: 'Clean Duplicate Bookmarks in Chrome, Firefox, Edge | Bench',
    desc: 'Export bookmarks.html, remove duplicate URLs while keeping folders and order, then re-import. A local, no-upload workflow for Chrome, Firefox and Edge.',
    h1: 'How to Clean Duplicate Bookmarks in Chrome, Firefox and Edge',
    faq,
    body: `
      ${quickAnswer('Export your bookmarks as an HTML file, open the <a href="/tools/bookmark-cleaner/">Bookmark Cleaner</a>, drop the file in and download the cleaned one, then re-import it into your browser. Duplicate URLs are removed while folders and order stay intact, and the file never leaves your device.')}
      <p class="hub-lede">Bookmarks multiply across synced computers, browser profiles and phone imports. A quick export-clean-import cycle removes the duplicates without touching your folders.</p>

      <h2>Why duplicates appear</h2>
      <ul>
        <li>Several devices sync into one account and re-add the same pages.</li>
        <li>Importing a backup twice creates a second copy of every entry.</li>
        <li>URL variants (<code>www.</code>, tracking parameters, <code>#fragments</code>) create near-duplicates.</li>
      </ul>

      <h2>Export your bookmarks</h2>
      <ul>
        <li><strong>Chrome / Edge:</strong> Bookmark manager (Ctrl+Shift+O) - three-dot menu - Export bookmarks.</li>
        <li><strong>Firefox:</strong> Manage bookmarks (Ctrl+Shift+O) - Import and Backup - Export Bookmarks to HTML.</li>
        <li><strong>Safari:</strong> File - Export - Bookmarks.</li>
      </ul>

      <h2>Clean the file</h2>
      <ol>
        <li>Open the <a href="/tools/bookmark-cleaner/">Bookmark Cleaner</a>.</li>
        <li>Drop the exported <code>bookmarks.html</code>.</li>
        <li>Review the duplicate report and download the cleaned file.</li>
      </ol>

      <h2>Re-import</h2>
      <p>Open the bookmark manager again and choose <strong>Import bookmarks</strong>. Browsers usually place imported items in an &quot;Imported&quot; folder, so you can review them before merging into your bar.</p>

      <h2>What is preserved - and what is not</h2>
      <ul class="key-facts">
        <li><strong>Preserved:</strong> folder names, hierarchy, titles, dates and bookmark order.</li>
        <li><strong>Removed:</strong> duplicate URL entries (normalized: query strings, fragments and leading <code>www.</code> ignored for comparison).</li>
        <li><strong>Not checked:</strong> dead links, redirects or page availability.</li>
      </ul>

      <h2>Turn the export into a reading list</h2>
      <p>If you want to actually read what you saved, feed the cleaned file to the <a href="/tools/bookmark-reading/">Reading List Manager</a> and get a distraction-free offline page.</p>
      ${faqBlock(faq)}
      ${linkList([
        ['Bookmark Cleaner', '/tools/bookmark-cleaner/'],
        ['Reading List Manager', '/tools/bookmark-reading/'],
        ['Contact & CSV Deduplicator', '/tools/contact-dedupe/'],
        ['Bookmark tools hub', '/bookmarks/']
      ])}
    `
  };
}

/* ------------------------------------------------------------------ guide 4 */
function compressImageGuide() {
  const faq = [
    {
      q: 'Does compressing an image reduce quality?',
      a: 'Lossy formats such as JPEG and WebP trade some detail for size; PNG stays lossless but shrinks less. Preview the result and compare the before/after sizes before you download.'
    },
    {
      q: 'Can I compress to an exact size like 20 KB or 100 KB?',
      a: 'Yes. Use Compress to Size when a form has a maximum limit - it searches for settings that stay under your target while keeping quality as high as the limit allows.'
    },
    {
      q: 'Are my images uploaded to a server?',
      a: 'No. Decoding, resizing and re-encoding all happen in your browser, so the files never leave your device.'
    }
  ];
  return {
    pageId: 'guides/compress-image-without-uploading',
    title: 'Compress Images Without Uploading Them | Bench',
    desc: 'Reduce image size in KB for free without uploading: compress JPEG, PNG, WebP and AVIF locally, hit a target size, and resize when a limit is strict.',
    h1: 'How to Compress an Image Without Uploading It',
    faq,
    body: `
      ${quickAnswer('Open <a href="/image/compress/">Compress &amp; Optimize</a>, drop your images and pick a quality level or output format. If a form gives you a maximum size, use <a href="/image/compress-to-size/">Compress to Size</a>; if the dimensions are too large, resize first with <a href="/image/resize/">Resize &amp; Prepare</a>. Everything runs in your browser, so nothing is uploaded.')}
      <p class="hub-lede">Most &quot;compress image online&quot; sites upload your file to a server first. This workflow re-encodes the image locally and shows the real before and after size.</p>

      <h2>What compression actually changes</h2>
      <p>Compression is a trade between three things: quality, format and pixel dimensions. Re-encoding a JPEG or WebP at a lower quality usually saves the most space; PNG stays lossless but shrinks less; and cutting the width and height often beats every quality slider.</p>
      <ul class="key-facts">
        <li><strong>Upload:</strong> none - files are decoded and re-encoded inside your browser tab.</li>
        <li><strong>Input formats:</strong> JPEG, PNG, WebP and AVIF.</li>
        <li><strong>Batch:</strong> several files at once, processed one at a time.</li>
        <li><strong>Target size:</strong> supported by Compress to Size for limits like 20 KB, 50 KB, 100 KB or 1 MB.</li>
        <li><strong>Reversible?</strong> No - lossy output cannot recover the discarded detail, so keep the originals.</li>
      </ul>

      <h2>Compress a batch in your browser</h2>
      <ol>
        <li>Open <a href="/image/compress/">Compress &amp; Optimize</a>.</li>
        <li>Drop one or more images into the tool.</li>
        <li>Choose an output format and quality level.</li>
        <li>Check the before/after size and the percentage saved for each file.</li>
        <li>Download the results individually or as a batch.</li>
      </ol>

      <h2>Hit a strict size limit</h2>
      <p>Upload forms often cap photos at 20 KB, 50 KB, 100 KB or 1 MB. <a href="/image/compress-to-size/">Compress to Size</a> searches for settings that stay under your target instead of you guessing at the quality slider. If the target is very small, resize first - fewer pixels leaves more room for quality.</p>

      <h2>Resize before you compress</h2>
      <p>A 4000 px photo displayed at 800 px is wasting bytes. Use <a href="/image/resize/">Resize &amp; Prepare</a> to set exact dimensions or a percentage, then compress the smaller image. For responsive sites, <a href="/image/srcset/">Responsive srcset Generator</a> exports several widths in one pass.</p>

      <h2>Check what you got</h2>
      <p>If a file refuses to shrink or looks wrong afterwards, <a href="/image/inspection/">Image Inspector</a> reports its real format, dimensions, transparency and a compression recommendation before you try again.</p>
      ${faqBlock(faq)}
      ${linkList([
        ['Compress & Optimize', '/image/compress/'],
        ['Compress to Size', '/image/compress-to-size/'],
        ['Resize & Prepare', '/image/resize/'],
        ['Responsive srcset Generator', '/image/srcset/'],
        ['Image Inspector', '/image/inspection/']
      ])}
    `
  };
}

/* ------------------------------------------------------------------ guide 5 */
function audioFormatsGuide() {
  const faq = [
    {
      q: 'Does converting MP3 to WAV restore quality?',
      a: 'No. WAV is uncompressed, but it cannot bring back detail an MP3 already discarded. Convert from the best source you still have.'
    },
    {
      q: 'Which format should I use for editing?',
      a: 'WAV or FLAC - both are lossless. MP3 is fine for listening and sharing, but it adds artefacts every time you re-encode.'
    },
    {
      q: 'Is my audio uploaded anywhere?',
      a: 'No. Decoding and encoding run in your browser; the converter engine is downloaded once and cached, and your audio stays on your device.'
    }
  ];
  return {
    pageId: 'guides/convert-audio-formats-guide',
    title: 'MP3 to WAV and WAV to MP3: Converter Guide | Bench',
    desc: 'Convert MP3 to WAV and WAV to MP3 in your browser, choose the right format for editing or sharing, and compress audio when the file is too large.',
    h1: 'How to Convert Audio Formats: MP3, WAV, FLAC and More',
    faq,
    body: `
      ${quickAnswer('Open the <a href="/audio/convert/">Audio Converter</a>, add your file and pick an output format. Use <a href="/audio/to-wav/">Audio to WAV</a> when an editor needs uncompressed audio, <a href="/audio/to-mp3/">Audio to MP3</a> for a small shareable file, or <a href="/audio/compress/">Compress Audio</a> when you only need a smaller size. Everything is processed in your browser.')}
      <p class="hub-lede">&quot;Audio converter&quot; covers two different jobs: changing the format and shrinking the file. Knowing which one you need avoids quality loss you cannot undo.</p>

      <h2>Which format when</h2>
      <ul class="key-facts">
        <li><strong>WAV / FLAC / AIFF:</strong> lossless - best for editing, mixing and archiving.</li>
        <li><strong>MP3 / AAC / OGG / Opus:</strong> lossy - best for sharing, podcasts and small files.</li>
        <li><strong>MP3 to WAV:</strong> the file gets much larger, but no detail comes back.</li>
        <li><strong>WAV to MP3:</strong> the file gets much smaller, with some quality loss.</li>
        <li><strong>Privacy:</strong> decoding and encoding run locally; audio is never uploaded.</li>
      </ul>

      <h2>Convert MP3 to WAV</h2>
      <ol>
        <li>Open <a href="/audio/to-wav/">Audio to WAV</a>.</li>
        <li>Add the MP3 (or any supported format).</li>
        <li>Export the uncompressed PCM WAV.</li>
        <li>Use it in your editor, then keep the original MP3 for listening.</li>
      </ol>
      <p>Convert only when a tool demands WAV. It plays everywhere and edits cleanly, but it is roughly 10 MB per minute of stereo 44.1 kHz audio.</p>

      <h2>Convert WAV to MP3</h2>
      <ol>
        <li>Open <a href="/audio/to-mp3/">Audio to MP3</a>.</li>
        <li>Add the WAV file.</li>
        <li>Pick a bitrate - 128 kbps is fine for speech, 192-320 kbps for music.</li>
        <li>Export and listen to the result before deleting the WAV.</li>
      </ol>

      <h2>Shrink an audio file further</h2>
      <p><a href="/audio/compress/">Compress Audio</a> lowers the bitrate without changing the container format, which is the simplest way to get an email or upload under a limit. For general format changes, <a href="/audio/convert/">Audio Converter</a> handles MP3, WAV, FLAC, AAC/M4A, OGG, Opus and AIFF in one place.</p>

      <h2>Quality rules that actually matter</h2>
      <ul>
        <li>Never convert lossy to lossy twice - each pass adds artefacts.</li>
        <li>Start from the best source you have, not from an already-compressed copy.</li>
        <li>If size matters but quality cannot change, use a lossless codec such as FLAC instead of WAV.</li>
      </ul>
      ${faqBlock(faq)}
      ${linkList([
        ['Audio Converter', '/audio/convert/'],
        ['Audio to MP3', '/audio/to-mp3/'],
        ['Audio to WAV', '/audio/to-wav/'],
        ['Compress Audio', '/audio/compress/'],
        ['Audio to FLAC', '/audio/to-flac/']
      ])}
    `
  };
}

/* ------------------------------------------------------------------ guide 6 */
function pdfPageManagerGuide() {
  const faq = [
    {
      q: 'Does merging PDFs upload my files?',
      a: 'No. Pages are read, rearranged and written in your browser; the PDFs never leave your device.'
    },
    {
      q: 'Can I reorder pages across different PDFs?',
      a: 'Yes. Merge the files first, then reorder the combined pages before exporting.'
    },
    {
      q: 'Can I translate a PDF after editing it?',
      a: 'Yes. Export the edited PDF, then open the PDF Translator - enable OCR first if the document is a scan.'
    }
  ];
  return {
    pageId: 'guides/pdf-page-manager-guide',
    title: 'Merge, Split and Reorder PDF Pages | Bench',
    desc: 'Manage PDF pages in one place: merge several documents, split one file, reorder, rotate or delete pages, then translate the PDF or add images.',
    h1: 'How to Merge, Split and Reorder PDF Pages',
    faq,
    body: `
      ${quickAnswer('Open the <a href="/tools/pdf-page-manager/">PDF Page Manager</a>, add one or more PDFs, then merge, split, reorder, rotate or delete pages and export a new file. To translate the result, send it through the <a href="/tools/pdf-translator/">PDF Translator</a>; to add scanned images, use <a href="/image/image-to-pdf/">Image to PDF</a>. All processing happens in your browser.')}
      <p class="hub-lede">Page management is usually a chain of small edits: combine two files, drop a blank page, move a chapter, export. Doing it in one place avoids re-uploading the same document to five sites.</p>

      <h2>Merge several PDFs</h2>
      <ol>
        <li>Open the <a href="/tools/pdf-page-manager/">PDF Page Manager</a>.</li>
        <li>Add each PDF you want to combine.</li>
        <li>Arrange the files in the order you want.</li>
        <li>Export one merged PDF.</li>
      </ol>

      <h2>Split one PDF</h2>
      <p>Load the document, select the page range you want to keep or extract, and export it as a separate file. Splitting is the fastest way to remove a confidential section before sharing the rest.</p>

      <h2>Reorder, rotate and delete pages</h2>
      <ol>
        <li>Drag pages into the right order.</li>
        <li>Rotate scans that came in sideways.</li>
        <li>Delete blank pages or duplicates.</li>
        <li>Review the thumbnails, then export.</li>
      </ol>

      <h2>Translate or rebuild the result</h2>
      <p>After editing, the <a href="/tools/pdf-translator/">PDF Translator</a> can translate the document while keeping its layout - enable OCR for scanned pages. If you only have page images, turn them into a PDF first with <a href="/image/image-to-pdf/">Image to PDF</a> and then manage the pages normally.</p>

      <h2>What stays on your device</h2>
      <ul class="key-facts">
        <li><strong>PDF files:</strong> parsed and rewritten locally - never uploaded.</li>
        <li><strong>Translation:</strong> only extracted text leaves the browser, and only when on-device translation is unavailable.</li>
        <li><strong>Export:</strong> the final PDF is generated on your device.</li>
      </ul>
      ${faqBlock(faq)}
      ${linkList([
        ['PDF Page Manager', '/tools/pdf-page-manager/'],
        ['PDF Translator', '/tools/pdf-translator/'],
        ['Image to PDF', '/image/image-to-pdf/'],
        ['PDF tools hub', '/pdf/']
      ])}
    `
  };
}

function allGuides() {
  return [
    translatePdfGuide(),
    placeholderSizesGuide(),
    cleanBookmarksGuide(),
    compressImageGuide(),
    audioFormatsGuide(),
    pdfPageManagerGuide()
  ];
}

module.exports = {
  allGuides,
  translatePdfGuide,
  placeholderSizesGuide,
  cleanBookmarksGuide,
  compressImageGuide,
  audioFormatsGuide,
  pdfPageManagerGuide
};
