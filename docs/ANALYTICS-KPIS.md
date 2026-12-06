# Analytics and KPIs

This document defines how Progeni Bench (`https://bench.progeni.live`) measures
whether the site is useful, and the exact weekly routine for pulling each
number.

Two rules before anything else:

1. **One metric, one source.** GSC owns search impressions and clicks.
   Cloudflare Web Analytics owns site traffic. Clarity owns behaviour. Never
   mix them in one total.
2. **Clarity is consent-gated.** It only sees visitors who accepted analytics
   consent, so its numbers are a sample, not a census. Compare Clarity to
   itself week over week; never compare it to GSC or Cloudflare totals.

## 1. North star and funnel

**North star: weekly successful outputs.** Not visits, not impressions. A
successful output is a completed translation response or a finished file
download. The site exists to finish a task, so that is the number we try to
move.

| # | Stage | Question it answers | Metric | Source | Notes |
|---|-------|--------------------|--------|--------|-------|
| 1 | Impression | Is a page showing up in search? | Impressions | GSC | Search only, no social or direct |
| 2 | Click | Is the snippet compelling? | Clicks and CTR | GSC | CTR = clicks / impressions |
| 3 | Tool use | Did the visitor start a task? | Tool-start sessions | Clarity custom event; **proxy until instrumented:** views of tool pages | Needs event instrumentation |
| 4 | Successful output | Did the task finish? | Success rate = successes / tool starts | Clarity success event or Function 2xx logs | A page view is not a success |
| 5 | Repeat visit | Did it earn a second visit? | Returning visitor rate | Clarity (consented) or Cloudflare | Watch monthly, not weekly |

Definitions used in this doc:

- **Tool start** - a visitor opens a tool and interacts with its primary
  control (upload, translate, process). Until a custom event exists, use
  "views of tool pages" as a clearly labelled proxy.
- **Success** - the tool produced an output the user could keep: a translated
  response with HTTP 200, or a download click. Errors and cap/limit messages
  are not successes.
- **Repeat visit** - a visitor who returns in a later week. Clarity reports
  returning users; Cloudflare Web Analytics is aggregate and does not identify
  people, so treat the Clarity number as the primary one.

## 2. Baseline

GSC, last 3 months (aggregate, not a 28-day figure):

| Metric | 3-month total | Derived per month |
|--------|---------------|-------------------|
| Impressions | 950 | ~317 |
| Clicks | 20 | ~7 |
| CTR | 2.1% | 2.1% |
| Average position | 42.8 | 42.8 |

The average position is an average across all queries, including long-tail
queries that will never convert. Treat it as a trend line, not a promise.

Clarity (behaviour) and Cloudflare Web Analytics (traffic) baselines are not
recorded yet: Clarity needs owner login and consent volume, and Cloudflare Web
Analytics must be enabled first. Their baseline cells below are `TBD` on
purpose. Do not invent them.

## 3. KPI table

Targets are deliberately modest and must be recalibrated after four weeks of
real 28-day data. `TBD` means "no honest baseline yet".

| Metric | Source | Baseline | 30-day target | 90-day target |
|--------|--------|----------|---------------|---------------|
| Impressions (28d) | GSC | ~320 | 450 | 1,200 |
| Clicks (28d) | GSC | ~7 | 10 | 36 |
| CTR | GSC | 2.1% | 2.2% | 3.0% |
| Average position | GSC | 42.8 | 40 | 30 |
| Queries ranking in top 10 | GSC | TBD | 1 | 5 |
| Tool-start sessions | Clarity event (proxy: tool-page views) | TBD | Event live + baseline | 2x baseline |
| Successful output rate | Clarity event / Function logs | TBD | >= 95% | >= 98% |
| Repeat visitor rate | Clarity | TBD | Baseline | >= 8% |
| Function error rate | Cloudflare logs | TBD | < 2% | < 1% |
| LCP (p75, mobile) | PSI | TBD | <= 2.5 s | <= 2.0 s |
| INP (p75, mobile) | PSI | TBD | <= 200 ms | <= 200 ms |
| CLS (p75, mobile) | PSI | TBD | <= 0.1 | <= 0.1 |

Notes:

- The 30-day targets are "establish the baseline without breaking anything".
  The 90-day targets assume the SEO work in `docs/SEO-GEO-AEO.md` is shipped.
- The click target is consistent with the CTR target: 450 x 2.2% ~ 10;
  1,200 x 3.0% = 36.
- Position is inverted: lower is better.

## 4. Weekly review ritual (Monday, 30 minutes)

Keep one note per week. Do not open a dashboard without a place to write the
numbers down.

**0:00-0:02 - Set up.** Create this week's row in the log table at the end of
this document. Write last week's action next to it so you can judge it.

**0:02-0:10 - GSC (search acquisition).**

1. Open Search Console -> property `bench.progeni.live` -> **Performance** ->
   **Search results**.
2. Set the date filter to **Last 7 days** and toggle **Compare** to the previous
   period. Record impressions, clicks, CTR and average position.
3. Open the **Queries** tab, sort by impressions, and write down the top 10.
   Flag any query sitting at position 11-30: that is the cheapest place to
   improve.
4. Open the **Pages** tab and note the top 5 pages.
5. Open **Indexing -> Pages**. Note any new "Not indexed" reason. Submit
   nothing new unless a valid page is missing.
6. Open **Experience -> Core Web Vitals** if it has data; otherwise PSI below.

**0:10-0:16 - Cloudflare Web Analytics (traffic).**

1. Cloudflare dashboard -> **Analytics & Logs** -> **Web Analytics** (or the
   zone's Web Analytics view). Select the `bench.progeni.live` site.
2. Set **Last 7 days**. Record visits, page views, top pages and top
   referrers.
3. Record views of the tool pages. Label them "proxy" until Clarity custom
   events exist.
4. Check the Function's request and error counts under **Workers & Pages ->
   progeni-bench -> Metrics** while you are here.

**0:16-0:22 - Clarity (behaviour; owner login, consent-gated).**

1. Open `clarity.microsoft.com` -> project `bench.progeni.live` ->
   **Dashboard**. Record sessions, pages per session and engagement time.
2. Open **Recordings** and watch two sessions: one that used a tool, one that
   left immediately. Write one sentence each.
3. Open **Heatmaps** for the main tool page. Note the top clicked element.
4. Check **Dead clicks**, **Rage clicks** and JavaScript errors. A dead click on
   a primary button is a bug report, not a KPI.
5. If consent volume is too low to show anything, write "sample too small"
   and move on. Do not lower the consent bar to get data.

**0:22-0:26 - PSI (page quality).**

1. Open `https://pagespeed.web.dev/`.
2. Run `https://bench.progeni.live/` and one tool page on **Mobile**.
3. Record LCP, INP and CLS for both. Ignore the green/orange score; record the
   three numbers.

**0:26-0:30 - Decide.**

1. Pick exactly one metric to move next week.
2. Write one action, with an owner and a check date.
3. Update the log table. Close the laptop.

Monthly (first Monday): compare the four weekly rows to the 30-day targets,
then decide whether to keep, raise or lower each target.

## 5. Dashboard setup checklist

| Tool | Task | Owner login? | Done when |
|------|------|--------------|-----------|
| GSC | Property exists for `https://bench.progeni.live/` (URL-prefix is simplest; a Domain property needs DNS access) | Yes, owner or delegated Full user | You can open Performance and see data |
| GSC | Sitemap `https://bench.progeni.live/sitemap.xml` submitted | Yes | Sitemap shows "Success" |
| GSC | Email alerts enabled; team member added as restricted user if needed | Yes | Alert email arrives for a test |
| Clarity | Project created for `bench.progeni.live` | Yes, owner | Dashboard loads |
| Clarity | Consent integration verified: Clarity runs only after analytics consent | Yes | A declined visit produces no Clarity session |
| Clarity | Custom events `tool_start` and `tool_success` added later (code change, out of scope here) | Yes | Events appear in the Clarity dashboard |
| Cloudflare Web Analytics | Web Analytics enabled for the zone/site on the free tier | Yes | Visits appear within 24 h |
| Cloudflare Web Analytics | Beacon confirmed on the home page and one tool page | Yes | Page views match a manual visit |
| Cloudflare | Function metrics/logs reachable for `progeni-bench` | Yes | You can see today's requests |
| PSI | No setup; bookmark `https://pagespeed.web.dev/` | No | First run recorded |

Owner-login items, in one line: **GSC property, Clarity project, Cloudflare
zone analytics, and Cloudflare Function logs.** PSI needs no login. Clarity
cannot be replaced by GSC or Cloudflare data because only Clarity records
behaviour.

## 6. What to ignore (and why)

| Ignore | Why |
|--------|-----|
| Bounce rate | A one-page tool visit that ends in a download is a success, not a bounce. At this sample size it is also noise. |
| Average engagement time | Consent-gated and dominated by a handful of sessions; it does not tell you whether a task finished. |
| Total pageviews | Vanity. It rises with bots, reloads and unrelated pages. The north star is successful outputs. |
| Social followers, newsletter size | Only useful if they drive repeat visits; measure repeat visits instead. |
| Domain authority / backlink scores | Third-party estimates; not actionable at this stage. |
| Impressions alone | Impressions can grow from queries you cannot serve. Always pair with clicks and CTR. |
| Average position across all queries | Dominated by long-tail queries. Watch the top-10 query list instead. |
| Comparing Clarity sessions to Cloudflare visits | Different measurement: consent sample vs aggregate. The gap is expected, not a bug. |
| "Time on page" for PDF translation | A long session can mean a large document or a stuck user. Success rate separates them. |

## 7. Weekly log template

Copy one row per week. Keep this table in the repo (or a private sheet) so the
history survives dashboard retention limits.

| Week | Impressions | Clicks | CTR | Avg pos | Visits (CF) | Tool starts | Success % | Repeat % | LCP | One action |
|------|-------------|--------|-----|---------|-------------|-------------|-----------|----------|-----|------------|
| 2026-12-07 | | | | | | | | | | |
| 2026-12-14 | | | | | | | | | | |

Rules for the log: fill it from the dashboards in the order above, never from
memory; leave a cell blank rather than guessing; write the action in the same
row as the numbers that motivated it.
