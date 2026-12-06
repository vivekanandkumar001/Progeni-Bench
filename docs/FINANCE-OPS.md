# Finance Ops

How Progeni Bench spends money, how the spend is capped, and when (if ever) to
turn on revenue.

**Status today:** Cloudflare and Upstash are on free tiers ($0). DeepL is the
only variable cost. There is no revenue. The default global cap allows a
worst case of about **$375/month**, which is far above what the current
traffic needs - so the cap must be set deliberately, not left at the default.

Three principles:

1. **The global cap is the budget.** DeepL has no spend cap of its own; the
   worker's `GLOBAL_DAILY_CHAR_CAP` is the only hard stop.
2. **No revenue feature until the cost is real.** At $0-5/month, a donation
   page costs more attention than it earns.
3. **Every number has one source of truth.** DeepL dashboard for characters,
   Cloudflare for infrastructure, Upstash for the daily counter.

## 1. Cost inventory

| Item | Type | Current | Source of truth | Notes |
|------|------|---------|-----------------|-------|
| Cloudflare Pages + Functions | Infrastructure | $0 | Cloudflare billing | Free tier; confirm current limits in the dashboard |
| Upstash Redis (rate-limit counters) | Infrastructure | $0 | Upstash console | Free tier; required for the global cap to work across instances |
| DeepL API | **Variable** | $0 when idle | DeepL dashboard | Only real cost; assumed $25 per 1M characters |
| Domain `bench.progeni.live` | Fixed | $0 marginal | Registrar | Subdomain of `progeni.live`; the parent domain renewal is shared, not a new cost |
| Donation platform | Variable | $0 | Ko-fi / GitHub Sponsors | Only if enabled; fees apply |
| Payment processing | Variable | $0 | Stripe | Only if a paid tier exists |

Annual domain cost is not zero in reality - it is just not attributable to
this subdomain. If a separate domain is ever bought, add `annual price / 12`
to the monthly P&L.

## 2. DeepL unit economics

### 2.1 Limits that drive cost

From `scripts/pages-worker.js`:

| Constant | Value | Where |
|----------|-------|-------|
| Requests per minute per IP | 30 | `MAX_REQUESTS_PER_MINUTE` |
| Characters per request (total) | 15,000 | `MAX_TOTAL_CHARS` |
| Characters per block | 5,000 | `MAX_BLOCK_CHARS` |
| Characters per day per IP | 150,000 | `MAX_DAILY_CHARS_PER_IP` |
| Characters per day, site-wide | 500,000 (default) | `GLOBAL_DAILY_CHAR_CAP` / `DEFAULT_DAILY_CHARS_GLOBAL` |
| 80% warning | 400,000 chars | Logged by the worker when the global cap is crossed at 80% |

### 2.2 Assumptions (verify before trusting any total)

| # | Assumption | Value used | Verify against |
|---|------------|------------|----------------|
| A1 | DeepL price | **$25 per 1M characters** | DeepL invoice / plan page |
| A2 | DeepL monthly plan base fee | $0 | DeepL invoice (a base fee may exist) |
| A3 | DeepL plan | Unknown - Free or Pro | DeepL account; Free is assumed to include 500k chars/month |
| A4 | Average request size | 2,000 chars (range 1-15,000) | Cloudflare logs |
| A5 | Tool-use rate | 5% of visits | Clarity once instrumented |
| A6 | Days per month | 30 | - |
| A7 | All submitted characters are billed | Yes (upper bound) | DeepL usage report; the 5-minute response cache can only reduce it |
| A8 | Currency, no FX | USD | - |

At $25/M, cost per character is **$0.000025**. Everything below is derived
from that and the table above.

### 2.3 Cap math

| Calculation | Formula | Result |
|-------------|---------|--------|
| Cost per 1,000 chars | 1,000 x $0.000025 | $0.025 |
| Cost of one max-size request | 15,000 x $0.000025 | $0.375 |
| Worst case per IP per day | 150,000 x $0.000025 | $3.75 |
| Worst case site-wide per day | 500,000 x $0.000025 | $12.50 |
| Worst case site-wide per 30 days | 500,000 x 30 x $0.000025 | **$375** |
| Max-size requests to exhaust the global cap | 500,000 / 15,000 | 33.3 (34th crosses) |
| Max-size requests to exhaust one IP | 150,000 / 15,000 | 10 |

The per-minute limit does not bind first: 30 requests/minute x 15,000 chars is
450,000 chars/minute, but the daily caps stop a single IP after 150,000 chars
(10 max requests). The daily caps are the real controls.

### 2.4 Cost by usage

Using A4 (2,000 chars per run) and A5 (5% of visits use the tool):

| Tool runs/month | Characters | DeepL cost | Roughly equivalent visits |
|-----------------|------------|------------|---------------------------|
| 100 | 200,000 | $5.00 | 2,000 |
| 250 | 500,000 | $12.50 | 5,000 |
| 500 | 1,000,000 | $25.00 | 10,000 |
| 1,000 | 2,000,000 | $50.00 | 20,000 |
| 5,000 | 10,000,000 | $250.00 | 100,000 |
| 7,500 | 15,000,000 | $375.00 | 150,000 (cap-bound) |

Sensitivity: cost = visits x tool-use rate x average chars x $0.000025.
At 10,000 visits:

| Tool-use rate | Avg chars | Chars | Cost |
|---------------|-----------|-------|------|
| 2% | 2,000 | 400,000 | $10 |
| 5% | 2,000 | 1,000,000 | $25 |
| 10% | 5,000 | 5,000,000 | $125 |

At 100,000 visits and 10% x 5,000 chars the demand is 50M chars/month, far
above the cap. Cost stays at $375 but users hit "limit reached" - that is a
product decision, not a saving.

### 2.5 Free vs paid DeepL plan

- **If `DEEPL_API_URL` points to `api-free.deepl.com`** (Free plan): the
  monthly allowance (assumed 500k chars, A3) can be consumed by a single day
  at the default 500k daily cap. Set `GLOBAL_DAILY_CHAR_CAP` to about
  **16,000/day** to spread 500k over a month, or accept a hard stop.
- **If it points to `api.deepl.com`** (Pro): per-character billing applies.
  Confirm whether a monthly base fee is on the invoice (A2).

## 3. Spend guardrails

### G1 - Confirm Upstash is configured (the most important control)

The global daily cap only works across instances when
`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set in the
Cloudflare Pages environment. Without them the worker falls back to a
per-instance in-memory limiter, which is best-effort on serverless. The
project docs say production should not run without Upstash.

Owner action: Cloudflare Pages -> `progeni-bench` -> Settings -> Environment
variables. Confirm both values exist in Production. Do not paste the token
into this doc.

### G2 - Set `GLOBAL_DAILY_CHAR_CAP` deliberately

| Cap per day | Worst case per 30 days | Worst case $/month | When to use |
|-------------|------------------------|--------------------|-------------|
| 16,000 | 480,000 | $12.00 | DeepL Free plan (stay within 500k/month) |
| 25,000 | 750,000 | $18.75 | Pre-revenue, tight budget |
| **50,000** | **1,500,000** | **$37.50** | **Recommended starting point** |
| 100,000 | 3,000,000 | $75.00 | After 5k visits/month or first revenue |
| 250,000 | 7,500,000 | $187.50 | Only when revenue >= $200/month |
| 500,000 (default) | 15,000,000 | $375.00 | Only when revenue >= $400/month |

The cap is a ceiling, not a target. Actual spend is much lower when traffic is
low.

### G3 - 80% alert

The worker already logs a warning when the global counter crosses 80% of the
cap. A log line is not an alert until someone reads it. Pick one:

- **Daily 1-minute check (works today):** open the Upstash console -> Redis
  data browser -> key `bench:pdf-translate:global:YYYY-MM-DD`. If the value is
  above 80% of the cap, decide today: lower the cap or accept the spend.
- **Cloudflare logs:** Workers & Pages -> `progeni-bench` -> Logs, search for
  `site-wide daily cap crossed 80%`. Retention is limited, so do not rely on
  old logs.
- **Later:** a scheduled job that reads the Upstash counter and emails the
  owner. This needs code, so it is out of scope for now.

### G4 - DeepL billing alert (owner login)

In the DeepL account, open the plan/billing/usage page and set a usage
notification if the plan offers one; otherwise put a calendar reminder at
$10, $25 and $50 of monthly spend. The DeepL dashboard is the ground truth for
billed characters.

### G5 - Monthly review

First Monday of each month, 20 minutes. Use the checklist in section 5.

### G6 - Emergency stop

If spend runs away:

1. Lower `GLOBAL_DAILY_CHAR_CAP` to a small number (for example 1,000) in the
   Cloudflare environment and redeploy if required.
2. Rotate or remove the DeepL key in the Pages environment. `docs/PDF-TRANSLATOR.md`
   documents removing `DEEPL_AUTH_KEY` as the immediate disable switch; verify
   what the tool does without the key (the code can fall back to another
   provider) before relying on it.
3. Check the Upstash counter for the day and the DeepL usage page.
4. Write down what happened before restoring service.

## 4. Revenue options

Keep the tools free. Revenue is additive, never a gate on a local tool.

| Option | Effort | Fee assumption | Break-even formula | When |
|--------|--------|----------------|--------------------|------|
| Free (owner-funded) | None | - | No break-even; owner covers cost | Now |
| Donation (Ko-fi / GitHub Sponsors) | Low | ~10% platform + payment (assumed) | Donations = monthly cost / net per donation | First revenue option |
| Affiliate links | Medium | Commission varies (assume $10/conversion) | Conversions = monthly cost / commission | After 10k visits/month |
| Paid tier | High (accounts, billing, support) | ~2.9% + $0.30 (Stripe, assumed) | Subscriptions = monthly cost / net per subscription | After 100k visits/month |

### Break-even at 10k and 100k visits

Using the cost model (5% tool use x 2,000 chars), $25/M, a $5 donation with
$4.50 net, a $10 affiliate commission, and a $5 subscription with $4.55 net:

| Visits/month | DeepL cost | Donations needed | Affiliate conversions needed | Paid subscriptions needed |
|--------------|------------|------------------|------------------------------|---------------------------|
| 10,000 | $25 | 6 | 3 | 6 |
| 100,000 | $250 | 56 | 25 | 56 |

Implied conversion rates are tiny: 0.06%, 0.03% and 0.06% at 10k visits;
0.056%, 0.025% and 0.056% at 100k. The hard part is traffic, not conversion.

If the average request is 5,000 chars instead of 2,000, multiply the cost and
the break-even counts by 2.5.

## 5. Monthly close

### Checklist

- [ ] Export DeepL character usage for the month (dashboard).
- [ ] Cloudflare: confirm Pages/Functions billing is still $0; note requests
      and errors for `progeni-bench`.
- [ ] Upstash: find the peak daily value of `bench:pdf-translate:global:*`;
      count days above 80% of the cap.
- [ ] Compute DeepL cost: `characters / 1,000,000 x $25` plus any plan base.
- [ ] Confirm `GLOBAL_DAILY_CHAR_CAP` and `UPSTASH_REDIS_REST_*` are still set
      as intended.
- [ ] Donations: payout received, fees, net.
- [ ] Affiliate: unpaid balance.
- [ ] Domain: add the annual renewal accrual if it is tracked here.
- [ ] Fill the P&L below and save the month's snapshot.
- [ ] Decide next month's cap and whether any revenue option moves forward.

### P&L template

```text
Progeni Bench - Monthly P&L
Month: __________

Traffic: visits ______ | tool runs ______ | characters ______

Revenue
  Donations (gross)                 $0.00
  Affiliate                         $0.00
  Paid subscriptions                $0.00
  Less platform/payment fees       -$0.00
  Net revenue                       $0.00

Costs
  DeepL: ______ M chars x $25      -$0.00
  DeepL plan base                  -$0.00
  Domain (annual / 12)             -$1.00
  Cloudflare Pages/Functions       -$0.00
  Upstash Redis                    -$0.00
  Other                            -$0.00
  Total costs                      -$1.00

Net profit                          -$1.00

Unit economics
  Cost per tool run                 $0.00
  Cost per visit                    $0.0000
  Revenue per 1,000 visits          $0.00

Decisions
  Cap next month: __________
  Revenue action: __________
```

### Worked example (assumptions, not actuals)

10,000 visits, 500 tool runs, 1M chars, 10 donations of $5:

```text
Revenue: $50.00 gross - $2.50 fees            = $47.50
Costs:   DeepL $25.00 + domain $1.00          = $26.00
Net:     $21.50
```

This is why donations are the first option: at 10k visits, a handful of
donations covers the whole bill.

## 6. Decision rules

| # | Decision | Rule |
|---|----------|------|
| R1 | Starting cap | 50,000 chars/day pre-revenue ($37.50/month worst case); 16,000/day on DeepL Free |
| R2 | Raise the cap | Only when revenue >= 1.5x the new worst-case monthly cost, or the owner explicitly approves the budget |
| R3 | Lower the cap | Two consecutive months of cost > $25 with $0 revenue, or any day above 80% |
| R4 | Add donations | 3-month average >= 5,000 visits/month, or DeepL cost >= $20/month. Put the link after a successful output and in the footer; never gate a tool |
| R5 | Add affiliate links | >= 10,000 visits/month and at least one page with >= 1,000 visits/month. Only products you would recommend; disclose the link |
| R6 | Add a paid tier | >= 100,000 visits/month, repeat visitors >= 10%, evidence that users hit the cap, and capacity to support billing. Keep a free tier |
| R7 | Kill a revenue experiment | If it does not cover its own fees within two quarters, remove it |
| R8 | Emergency | Lower the cap and rotate the DeepL key (G6) |

At today's traffic the correct action is R1 plus the monthly review. Nothing
else.
