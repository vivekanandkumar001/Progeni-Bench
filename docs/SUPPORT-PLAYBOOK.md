# Support Playbook

> **Owner:** Support (Progeni)
> **Version:** 1.0
> **Last updated:** 2026-12-06
> **Applies to:** support@progeni.live
> **Product:** Progeni Bench (bench.progeni.live) - 122 tools across the core,
> image, audio and PDF workbenches
> **Public promise:** first response within 24-48 business hours

Related public pages: `/contact/` (troubleshooting FAQ and bug-report
checklist), `/privacy/`, `/terms/`.

## Contents

1. [Channels and tooling](#1-channels-and-tooling)
2. [Service levels and business hours](#2-service-levels-and-business-hours)
3. [Triage](#3-triage)
4. [Escalation](#4-escalation)
5. [Canned responses](#5-canned-responses)
6. [On-site FAQ gaps](#6-on-site-faq-gaps-top-5)
7. [Weekly support review](#7-weekly-support-review)
8. [What we never promise](#8-what-we-never-promise)

---

## 1. Channels and tooling

### 1.1 The only channel

- **support@progeni.live** is the only official support channel. No phone,
  chat, contact form, WhatsApp, or social DMs.
- The site deliberately has no contact form: email avoids an extra
  server-side place where messages would be collected and retained.
- If someone reaches out elsewhere, reply once: "Please email
  support@progeni.live so we can track it properly."
- Never move a conversation to a personal inbox.
- CEO and Owner addresses are internal. Never publish them, and never forward
  a user thread to them without an escalation summary (section 4).

### 1.2 Shared inbox rules

- Every thread stays in the shared mailbox; no side conversations.
- Assign an owner before replying, and reply from `support@progeni.live`,
  never from a personal address.
- Internal context goes in an internal note, not in the email body.
- One thread per issue. If a user mixes two issues, split the thread.
- **Attachments:** we do not need user files. If a file arrives, do not open
  or forward it; delete it from the thread if possible and tell the user
  (section 4.4).

### 1.3 Labels

Severity and category are separate. Every non-spam thread gets one severity
label, plus a category label when it applies.

| Label | Type | Meaning | Use when | SLA |
| --- | --- | --- | --- | --- |
| **P0** | Severity | Critical incident | Site or whole toolkit down, suspected data exposure, security/legal report, domain abuse | 2 business hours |
| **P1** | Severity | Major breakage | A tool/toolkit broken for many users, or one user fully blocked with no workaround | 4 business hours |
| **P2** | Severity | Normal | Single-user issue, how-to, browser-specific bug, known limitation | 24 business hours |
| **Privacy** | Category | Privacy question or data request | "Do you store my files?", access/deletion request, analytics question | 24 business hours, then the legal deadline |
| **Feature** | Category | Product suggestion | New tool idea, UX improvement, "please add X" | 48 business hours |
| **Spam** | Category | Abuse | Marketing, phishing, automated mail, fake invoices | None, no reply |

Examples: a data-exposure allegation is **P0 + Privacy**. A "please add an
audio-to-midi tool" email is **P2 + Feature**. A phishing mail impersonating
Progeni is **Spam**, flagged to the CEO.

### 1.4 Tooling checklist

- Shared inbox for support@progeni.live.
- This playbook and the template list in section 5.
- An internal issue tracker for anything that needs a fix. Each entry has:
  ticket ID, thread link, tool URL, summary, severity, status, owner, next
  update date.
- No storage for user files. We never receive or keep them.

---

## 2. Service levels and business hours

### 2.1 Business hours (IST)

- **Monday to Friday, 10:00-18:00 IST** (Asia/Kolkata, UTC+5:30).
- Closed on weekends and Indian public holidays.
- The SLA clock runs only inside business hours. An email received Friday
  17:30 IST starts at Monday 10:00 IST.
- A reply sent outside business hours still counts, but nobody is expected to
  send one.

### 2.2 The public promise

- **First human response within 24-48 business hours.**
- An auto-acknowledgement does not count as a first response.
- Do not quietly extend the promise ("we'll reply next week") or undercut it
  with a guarantee ("this will be fixed today"). If we are late, say so and
  give an honest new range.

### 2.3 Internal SLA table

| Priority | First response | Update cadence | Resolution target |
| --- | --- | --- | --- |
| **P0** | 2 business hours | Every 4 business hours until mitigated | Mitigation same business day; root-cause fix tracked daily |
| **P1** | 4 business hours | Every business day | 3 business days (fix or workaround) |
| **P2** | 24 business hours | Every 2 business days | 5 business days, or answered with a documented limitation |
| **Privacy** | 24 business hours | Every 2 business days | 30 calendar days or the deadline required by law, whichever is sooner |
| **Feature** | 48 business hours | On status change only | No resolution target; reviewed monthly |
| **Spam** | None | None | Close without replying |

Notes:

- "Resolution" for a P0 means users can use the site again or a workaround is
  communicated - not necessarily a root-cause fix.
- The clock pauses while we wait on the user and resumes when they reply.
- Escalate **before** a deadline is breached, never after (section 4).
- If a user asks for an ETA, give the priority and the next update date, not a
  fix date.

---

## 3. Triage

### 3.1 Triage in five steps

1. Read the whole thread and check for attachments.
2. Reproduce with the details given; note the tool URL and browser.
3. Choose the severity label and any category label.
4. Reply with the right template, or escalate if a rule in section 4.2 is hit.
5. Set the next action (owner + due date) before leaving the thread.

### 3.2 Severity table

| Level | Definition | Examples | Who acts |
| --- | --- | --- | --- |
| **P0** | The site or a whole toolkit is unusable, or there is a privacy, security or legal risk | bench.progeni.live down; every tool fails; a user reports their file was uploaded or visible to someone else; domain phishing; legal notice; PDF Translator sending content it should not | Support acknowledges in 2 bh; CEO informed within 1 hour; Owner engaged for infra/security |
| **P1** | A tool or toolkit is broken for many users, or one user is fully blocked with no workaround | Image toolkit will not load for everyone; PDF Translator endpoint down; every file of one type fails; output corrupt | Support + CEO; a fix owner is assigned |
| **P2** | One user, one browser, or a question; a workaround exists | One PDF fails; "how do I..."; mobile-only failure; slow large file; expected limitation | Support handles and closes |

### 3.3 Category rules

**Privacy**

- Any question about files, analytics, retention, or a data request.
- Default P2, but an allegation of data exposure becomes **P0**.
- The CEO owns the reply. Do not speculate about legal obligations.
- Never confirm deletion of something we never received.

**Feature**

- Suggestions, "add tool X", UX complaints without a bug.
- P2 by default; never P0 or P1.
- Log it, reply with template 4, close after logging.

**Spam**

- Marketing, phishing, abuse, automated mail, fake invoices.
- Do not click links, open attachments, or reply.
- If it impersonates Progeni, flag it to the CEO even though it stays Spam.

### 3.4 When in doubt

- Choose the higher severity.
- Privacy beats speed: escalate rather than guess.
- Two users reporting the same issue means P1 minimum.
- "Experimental" does not excuse a crash; triage it normally.
- A known limitation gets a P2 reply with the documented workaround.

---

## 4. Escalation

### 4.1 Path

**Support -> CEO -> Owner**

| Level | Role | Decides | When to escalate here |
| --- | --- | --- | --- |
| 1 | **Support** | Reply, triage, reproduction, known limitations | Owns the thread |
| 2 | **CEO** | Priority, product decision, privacy/legal wording, public communication | P0/P1, privacy allegation, legal, press, or an SLA breach |
| 3 | **Owner** | Infra, security, legal/financial, domain, final call | P0 not mitigated, data exposure, or the CEO asks |

### 4.2 Escalate when

- Any P0 (always).
- A user says file contents left the device, were stored, or were shown to
  someone else.
- Legal notice, law-enforcement request, press, or a security researcher
  report.
- A P1 is not mitigated within 1 business day.
- A P2 thread is about to breach 48 business hours.
- A user asks for a manager/CEO, or repeats the same issue 3+ times.
- We cannot reproduce the issue and the user is blocked.
- A public post or thread mentions the issue, even if support was not emailed.

### 4.3 Required information (escalation packet)

Copy this into the internal escalation message:

```text
Thread:
Received:
Label:
Tool URL:
Browser + version:
OS / device:
File type and size:      (NEVER attach the file)
Exact error text:
Steps to reproduce:
Expected vs actual:
Affected:                one user / many users / all tools
User impact:
What support already tried:
Documents checked:       tool page, known limitations, privacy policy
```

### 4.4 Escalation rules

- **Never ask for the file.** If one arrives: do not open it, do not forward
  it, delete it from the thread if possible, and tell the user we did not
  need it.
- Never ask for passwords, OTPs, or payment details.
- One thread per issue; no duplicate escalations.
- Summary at the top, details below.
- Escalate before the SLA breach, not after.
- Do not promise an outcome while escalating.

---

## 5. Canned responses

Replace `[brackets]`, keep it short, and always end with the next step. Do not
paste more than one template into a reply. Never ask for the file.

### 5.1 File won't process

```text
Hi [Name],

Thanks for writing in. Sorry [tool name] didn't process your file.

Could you reply with:
- The tool URL (for example https://bench.progeni.live/tools/[slug]/)
- Browser and version, plus your device/OS
- File type and size (for example PDF, 12 MB) - please don't send the file
- The exact error text, or what happened vs what you expected
- The steps you took, in order

Quick checks that fix most cases: confirm the format is supported by that tool,
keep the file under the size limit shown on the tool page, and try the latest
Chrome or Edge on desktop.

Once we have the details above, we can reproduce it on our side.

Support, Progeni
```

### 5.2 Tool broken

```text
Hi [Name],

Thanks for flagging this. [Tool name] shouldn't behave that way.

Please share:
- The tool URL
- Browser and version
- The exact error text (a screenshot of the error is fine)
- What you clicked, in order, before it broke

In the meantime, try a hard reload (Ctrl+F5 / Cmd+Shift+R) and a different
browser. We'll check the tool as soon as we have your details.

Support, Progeni
```

### 5.3 Privacy question

```text
Hi [Name],

Good question. Most Progeni Bench tools process your file locally in your
browser - the file itself is not uploaded to us. Two exceptions: PDF Translator
keeps the PDF on your device but sends extracted text to DeepL for translation
(Google Translate may be used if DeepL fails), and Microsoft Clarity analytics
loads only after you accept the consent prompt; rejecting it keeps every tool
working. We don't require an account and we don't store your files.

Full details: https://bench.progeni.live/privacy/

If this is about a specific tool or a data request, tell us which one and we'll
point you to the exact behaviour.

Support, Progeni
```

### 5.4 Feature request

```text
Hi [Name],

Thanks for the suggestion - [idea] sounds useful. I've logged it for the team.
We review requests monthly and can't promise if or when it will ship, but we'll
email you if it does.

If you can, tell us what you'd use it for and which tool you'd pair it with -
that context makes it easier to prioritise.

Support, Progeni
```

### 5.5 Translation quality

```text
Hi [Name],

Thanks for the report. PDF Translator keeps your PDF on your device and sends
only the extracted text to DeepL for translation (Google Translate may be used
if DeepL fails). Quality can drop with complex tables, handwriting, unusual
fonts, or Hinglish - Hinglish output is Hindi romanized into Latin script, not a
native Hinglish model, so the Hindi-English mix isn't guaranteed.

If you share the tool URL, page numbers, language pair, and what looked wrong
(without the document itself), we'll check whether it's a known limitation.

Support, Progeni
```

### 5.6 Experimental limits

```text
Hi [Name],

Thanks for trying [tool name]. It's marked Experimental: it works, but it's
still being validated on edge cases - the known limitations are listed on the
tool page.

Could you share the tool URL, file type/size, browser, exact error, and steps?
We'll log it against the known limitations and tell you if a fix is planned.
Please review experimental output before relying on it.

Support, Progeni
```

### 5.7 File too large

```text
Hi [Name],

That file is over the size limit for [tool name], so the browser can't process
it reliably. The limit and supported formats are listed on the tool page.

Options: compress or split the file first (for PDFs, try our PDF page manager or
splitter), or use a desktop browser such as Chrome or Edge instead of mobile. If
you tell us the file type and size, we'll point you to the closest tool that can
handle it.

Support, Progeni
```

### 5.8 Wrong output

```text
Hi [Name],

Thanks for the details. Sorry the output from [tool name] wasn't what you
expected.

To check it we need: the tool URL, file type and size, browser, the settings you
used, what you expected vs what you got, and steps to reproduce. Please don't
send the file itself - a short description or a screenshot of the output (not
the original document) is enough.

Support, Progeni
```

### 5.9 Need more info

```text
Hi [Name],

Thanks for reaching out. To reproduce this we still need:

- Tool URL:
- Browser and version:
- File type and size (not the file itself):
- Exact error text:
- Steps to reproduce:

Reply with these and we'll pick it up from there.

Support, Progeni
```

### 5.10 Closing

```text
Hi [Name],

Glad that's sorted. I'm closing this thread now - if the issue comes back, just
reply to this email and it reopens with the history attached.

Thanks,
Support, Progeni
```

Variant when it cannot be reproduced:

```text
Hi [Name],

I couldn't reproduce this with the details provided, so I'm closing the thread
for now. If it happens again, reply with the exact error text, browser version
and the time it happened - that reopens it with a fresh lead.

Support, Progeni
```

---

## 6. On-site FAQ gaps (top 5)

The `/contact/` page already covers: file won't process, blank tool page,
translation quality, experimental limits, privacy basics, and the bug-report
checklist. These are the gaps worth publishing next, in priority order.

| # | Gap | Where to add it | Suggested short answer |
| --- | --- | --- | --- |
| 1 | Do you keep my files? Can you recover a file I lost? | `/contact/` and `/privacy/` | Files are processed in your browser and are not uploaded to us by default (PDF Translator sends text, not the PDF). We keep no copy, so we can't recover a lost or overwritten file - keep your original. |
| 2 | Which browsers and devices are supported? | `/contact/` | Latest Chrome or Edge on desktop handles large files best. Firefox and Safari work for most tools. Mobile browsers can hit memory limits with big files. |
| 3 | Why is there a file size limit? | Tool page FAQ | Processing happens in your browser's memory, so very large files can crash the tab. Each tool page lists its formats and size limit. |
| 4 | What happens after I email support? | `/contact/` | A human replies within 24-48 business hours (Mon-Fri, 10:00-18:00 IST). Include the tool URL, browser, file type/size, exact error, and steps - never the file. |
| 5 | Why does the output look different from the original? | Image, audio and PDF tool pages | Conversions can change formatting, quality or metadata. Preview the output and keep the original. If it's wrong, email us the details, not the file. |

Publish an answer only after checking it against the actual tool limits and the
current privacy policy.

---

## 7. Weekly support review

Every Monday (or the first business day), 30 minutes, for the previous week.

- [ ] **Volume:** new, closed and open threads; breakdown by label.
- [ ] **Top issues:** cluster by tool/symptom, count, compare with last week.
- [ ] **P0 count:** list each one; confirm CEO/Owner review; postmortem if it
      repeats.
- [ ] **Response time:** median and worst first response; count SLA breaches
      and list them.
- [ ] **Aging:** any thread past its resolution target?
- [ ] **Repeat contacts:** same issue from 2+ users means P1 plus a product
      ticket.
- [ ] **FAQ:** any answer given 3+ times? Update `/contact/` or the tool page.
- [ ] **Feature requests:** dedupe, pick the top 3 for the monthly review.
- [ ] **Privacy:** open requests, legal deadlines, any incident.
- [ ] **Spam:** false positives? phishing impersonating us?
- [ ] **Templates/playbook:** any reply that had to be rewritten?
- [ ] **Tracker:** update statuses and next-update dates.

Weekly note (5 lines): volume, top issue, P0 status, worst response time,
actions for next week.

---

## 8. What we never promise

| Never promise | Why | Say instead |
| --- | --- | --- |
| Refund, credit or compensation | The tools are free; there is no payment relationship | "The tools are free, so there's nothing to refund. I can help you get the tool working." |
| Data recovery | Files are processed locally and we never receive them; there is no copy to restore | "I can't recover the file - please check your downloads folder or backup. I can help you re-run it if you still have the original." |
| Exact ETA or fix date | Severity and testing decide the timeline | "It's a [P1]. I can't promise a date, but I'll update you by [next update date]." |
| That a feature will ship | The backlog is reviewed monthly | "I've logged it; I can't promise if or when it will ship." |
| 100% accurate output | Conversion, translation and OCR are lossy | "Please review the output before relying on it." |
| That we deleted data we never had | It is misleading and creates a false record | "The file stayed in your browser; we don't have a copy to delete." |
| Legal or security certification | Not a support decision | "I'll route this to the team that can answer it." |

Also:

- Never share another user's data, the internal roadmap, or unannounced fixes.
- Never ask for files, passwords, OTPs, or payment details.
- If pushed: "I can't promise that, but here's what I can do: [action]."
