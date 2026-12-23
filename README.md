# PrimeAMZ Ads Intelligence

A password-protected dashboard for Amazon Sponsored Products and Sponsored Brands
optimisation. Whenever you want to optimise (daily, weekly, monthly) you upload the **bulk file**, the **SP search term report** and,
optionally, the **Sponsored Brands keyword report**. The dashboard analyses them and gives you a
prioritised action plan. It also produces a **bulk file you can upload to Amazon Ads directly**.

Past reports can be uploaded on their own (no bulk file) into a per-client **report history**.
A **7 / 14 / 30 / 60 / 90-day window**, or **custom dates** (type a range or click a report in the history to use its dates), in the top bar sets the dates of the charts,
tables and AI summaries. The Action Plan picks its own dates from the same history and never changes with that menu.

## What it does

| Area | What you get |
|---|---|
| **Overview** | KPI tiles with change vs. the prior period (or the prior 7/14/30… days), for all ads together or per ad type, Sponsored Products and Sponsored Brands side by side, daily sales/spend, account health score (0–100), campaign spend vs sales, key insights, executive summary |
| **Action Plan** | Every recommended change with its reason, priority and estimated impact. Tick/untick, edit any bid/%/budget inline, preview the bulk rows, download the `.xlsx`. **Create** adds a campaign, ad group, products or keywords of your own to the same file |
| **Campaigns** | Sponsored Products and Sponsored Brands campaigns in one list (filter by ad type): budget use (incl. days capped), ACOS vs target, drill-down into keywords and placements. *Keywords & targets* lists every keyword of the account with its planned change; for Sponsored Brands also new-to-brand and top-of-search share |
| **Search Terms** | Both ad types; converting / wasted / watch-list filters, per-term status, planned action, CSV export |
| **N-Gram Analysis** | 1/2/3-word phrase roll-ups to find negative phrases and winning themes |
| **Placements** | Top of Search / Rest of Search / Product Page performance and suggested adjustments |
| **Products** | Per-SKU economics, including **max CPC at target ACOS** (AOV × target ACOS × CVR) |
| **Trends & History** | Weekly SP and SB timeline from the whole report history, plus spend, sales, ACOS, orders and health across every uploaded period |
| **Report** | Branded, print-ready report (Print → Save as PDF) |
| **Upload Data** | *Full review* (bulk + SP report + SB report) or *Past reports only* (any number of SP/SB reports, any date range). Report history with day-by-day coverage |
| **Settings** | Per-client target ACOS and every rule threshold, brand terms that are never negated |

### The plan
- **One plan per bulk file.** It says what to change today, starting from the bids in that file. It is the same whichever dates the charts show, and the same in the client login.
- **Dates per decision.** Negatives and new keywords use search terms of the last 60 days. A bid uses the results since its last change when those have 100 clicks, else the last 30 days, else 60. With daily reports the newest 3 days (setting) are left out, because Amazon keeps adding sales to them.
- **No repeated push.** Clicks are compared with the bid that was in force when they came in, so the same clicks never move a bid twice. A changed bid waits until it has 5 days and 10 clicks, at most 14 days (setting); budgets and placements wait 7 days. These are in the *Waiting* tab.
- **Results.** Each change marked as done is measured, up to 28 days before against up to 28 days after: *Worked*, *No clear change*, *Did worse*, *Too early*, *Not in Amazon* (the next bulk file still shows the old value) or *Needs daily reports* (a summary report runs over the change). A raise worked when sales per day went up within the target; a cut worked when ACOS was above target and it saved more than the lost sales were worth (80% confidence).
- **Learning.** After 5 measured raises, the largest raise per round moves between 0.6x and 1.4x of the setting, depending on how many worked. Cuts can only get smaller (down to 0.6x). A cut is judged against the step it aimed for, and one that ends the traffic of something that sold counts as *Did worse*. A change in the direction that did worse last time is listed but not ticked.
- **Slowly to the target.** A campaign above its target gets there in steps: each round aims 10% (setting) below the ACOS of its last 30 days, never straight for the target. Bid cuts are at most 15%, and at most 15% of a campaign's spend is cut within 7 days, worst first; the rest is listed as *kept for the next round*. Negatives, pauses, placements and new keywords' starting bids use the same step. Raises always need the real target. When a campaign that was fine turns over 50% worse in the last two weeks, the steps start from where it was before.
- **Cuts on hold.** When spend and sales of a campaign fell but its ACOS did not, bids of what still sells are left alone.
- **Clicks gone.** A bid whose clicks fell by over 75% in the last 14 days is not cut further: it would save nothing.
- **Restore.** A keyword that sold before (2+ orders), lost over 75% of its clicks and now bids less than its clicks used to cost gets part of its bid back, at most +50% at a time. A campaign that almost stopped restarts about 10% under the ACOS it had. This is the only raise that does not need an ACOS within target.
- **Priority** is money: *High* are the few changes that make up about half of the plan's effect over 14 days, *Medium* the next 40%, *Low* the rest, plus everything unsure or kept for later. A new keyword counts as a quarter of its sales so far, like a +25% bid. The tick says whether the data is sure enough.
- **Checks.** A bulk file or report whose campaigns belong to another client asks before it is saved. The plan warns when its bulk file is 8+ days old, is not the latest one, or is much newer than the reports.

### Optimisation rules (all thresholds editable per client)
- **Harvest**: search terms with at least 2 orders (setting; searches with one order are left out, most of them don't sell again) at ≤ 1.5× target ACOS go into a manual **Exact** campaign per source campaign (one ad group per source ad group, ASINs in their own ad group), with the same SKUs. A live "… | Exact | PAMZ" campaign from an earlier harvest is used again, because Amazon needs unique campaign names; if that one is paused or archived, the new campaign gets a number. A search gets one new keyword however many campaigns it sold in, and orders of campaigns that advertise the same SKU are added up. Searches over 10 words or 80 characters are skipped (Amazon's limit). One-order terms are listed as unticked candidates. Starting bid = order value × expected conversion × target ACOS, where expected conversion blends the term's own clicks with its campaign's rate (15 pseudo-clicks), capped at 1.3× the current CPC. The isolation negative in the source campaign is paired with its harvest: it is ticked, unticked and written to the bulk file only together with it.
- **Negatives**: a statistical test instead of a flat click count. Break-even conversion = CPC ÷ (order value × target ACOS); a term is negated when, with its clicks and orders, it is at least 80% likely (setting) to convert below that rate (Poisson), with at least 8 clicks. 90%+ is high priority. One-order terms need 95% and stay unticked. Amazon's negative exact also blocks the singular / plural form, so a term is not negated when that form sells or when the ad group bids on it. Brand terms (including joined/split spellings and one-letter typos) and the account's own advertised ASINs are never negated; with no brand terms set the Action Plan suggests likely ones from campaign names.
- **Only where ads run**: harvests, negatives and bids are suggested only for enabled campaigns and ad groups. Searches from paused or archived ones still count in the totals.
- **Days and currency**: budget use and 14-day estimates divide by the days that have reports, not by the length of the window. Amounts are shown in the currency of the client's reports.
- **Bids**: value-based. A click is worth order value × expected conversion × target ACOS (expected conversion as above), divided by the usual CPC/bid ratio; the bid moves toward that, at most +25% / −15% per round (brand keywords at most −10%), and only when the change is 8% or more and larger than chance. **A bid is never raised while the keyword's own ACOS is above target**, also in Sponsored Brands and also with few clicks; it can still be cut. Targets with 0 orders are paused only at 95% confidence and ≥ 3× the allowed cost per sale.
- **Targets**: one target ACOS per client, with an optional own target per campaign and margin per product (Settings). When a product's margin is below the target, its campaigns aim for the margin. Products then also show profit after ads.
- **Brand terms** should be your own brand names (e.g. pickleballflow, flowshot), not category words: a term matching 30%+ of all searches gets a warning, because it blocks nearly every negative. Brand searches are never negated, including the isolation negative of a harvest (the source campaign keeps serving them).
- **Page out of date**: when the dashboard is updated while a page is open, a bar asks to refresh it, and the bulk file can't be downloaded before that. Ticks and edits are kept.
- **Automatic check on download**: every bulk file is checked before it is saved (first columns Product / Entity / Operation, valid operations, no missing IDs, bids of at least $0.02, placement percentages 0-900). If something is wrong, the download stops with the reason.
- **Marketplace spellings**: some marketplaces (e.g. CA) export bulk files with sentence-case columns and entity names ("Campaign name", "Ad group", "Product targeting"). Both spellings are read, and a downloaded bulk file keeps the column names of the file it came from.
- **Amazon's new "Search term" report** (2026 reporting, SP + SB in one file): detected automatically in the search term box or as a past report. Its Sponsored Products rows act as the SP report and its Sponsored Brands rows (the ones with new-to-brand / detail-page-view values) as the SB report. Rows are matched to the bulk file by Campaign / Ad group ID, so renamed campaigns still line up, and the advertiser account name is checked against earlier reports. Rows without a search term count in totals only. The report has no Targeting / Match type column by default: keyword bids in a rolling window then use the bulk file's own numbers (the reason says so); add Targeting and Match type (and Date for daily rows) when creating the report and the full history is used. Old and new reports can share the history: overlapping days are counted once, matched per search term across the two formats.
- **Amazon's new "Targeting" report** (SP + SB keywords and targets, with Target ID, match type, bid and impressions): its own upload box and report type. In a rolling window every keyword / target is judged on its own Targeting history, matched by Target ID (the bulk file's Keyword / Product Targeting ID) so renamed campaigns still line up, whenever it covers at least as many days as the search term reports. It also supplies Sponsored Brands keyword stats when there is no SB keyword report. Recommended routine: the new Search term report plus the new Targeting report for the same days; with both, the Action Plan is the same as with the old reports.
- **Empty Action Plan**: when a period has no recommendations, the Action Plan explains why: no enabled campaigns, no clicks, or report campaigns that are not in the bulk file (e.g. reports from another marketplace).
- **N-gram negatives**: low priority and unticked by default. Review them before applying.
- **Newest two weeks**: a good average doesn't raise a bid when the last 14 days alone are above target. When a click costs over 30% more or less than before, the new price counts. Needs 10 clicks and a report that shows those days apart from older ones (*Daily*, or a separate recent report).
- **Minimum bid**: stops cuts, never lifts a lower bid. In campaigns with placement boosts a bid may go lower, because the boost multiplies it. A bid that went up by over 60% at once and has been above target since goes back to its old value (*Undo raise*).
- **One raise at a time**: where a campaign's budget runs out, the budget goes first and most bid raises wait; when its bids go up, a placement boost waits.
- **Placements**: raise boosts on placements converting below target (only from a bulk file of 7 days or more; download 30 days), cut boosts on ones overpaying. A boost already over the maximum (150%, setting) is never "raised" to it. Boosts for audiences are left alone.
- **Budgets**: raise budgets on profitable, budget-capped campaigns, but not when the last 14 days alone are above target. When searches move into an Exact campaign, its budget grows by what they cost (a new one starts with it). A campaign that started recently is judged on its own days. Hold budgets where efficiency must be fixed first. Reduce budgets on campaigns with no orders.
- **Product ads**: pause SKUs losing money inside shared ad groups. A product spread over several campaigns is judged on all of them together: 95% likely below target without a sale anywhere, and it is paused in each shared ad group. One product always stays on, and a paused one is not copied into new campaigns.
- **New campaigns**: a budget belongs to a campaign, so one keyword or product can take nearly all of it. What goes short gets a campaign of its own; what sells stays where it is and keeps its history.
  - *Keywords* (`… | Test | PAMZ`): the campaign's budget runs out, its top keywords take 60%+ of the spend, and others have under 5 clicks. Up to 5 of them move (paused in the old campaign). When the budget does not run out, their bid is the reason, and the bid rules decide.
  - *Products* (`… | Products | PAMZ`, Auto, one ad group per product): products in a shared ad group that hardly show, because Amazon picks one product per search. If the product already has its own campaign under a SKU that gets no impressions, the plan suggests adding the working SKU there instead.
  - *Best sellers* (`… | Top | PAMZ`): they sell within target in a used-up campaign that is above target. Same bid, budget of 1.5x their spend; the old ones stay on.
  - Test budgets are about 2-3 clicks a day per item, from $5 up to the setting. At most 3 new campaigns per round, adding at most 25% of the account's daily spend (10% when its ACOS is over 1.5x target, at least $20). Each product gets one new ad group, not one per campaign it is in. A test campaign gets more items only after 10 clicks per target; if it did badly, the next one is listed but not ticked.
  - Testing costs money when nothing in the account sells well yet: in simulated accounts it raised sales by about 40% when some of the starved keywords were good, and cost a little ACOS when none were.
- **Create** (Action Plan, admins): a new Sponsored Products campaign (Auto or manual) or ad groups, products, keywords, ASINs and negatives in an existing one. The form refuses what Amazon would reject. Suggestions of the plan open in the same form. What is not marked done moves along to the next bulk file. New Sponsored Brands campaigns need a logo, headline and landing page, so those are made in Amazon Ads.
- **Sponsored Brands**: the same value-based bids and confidence tests (noting top-of-search share and new-to-brand), pauses for keywords spending with no orders, negatives from an SB search term report, and searches that sold as Exact keywords in the same ad group. If the bulk file includes its Sponsored Brands sheets, these changes are written to that sheet of the download; otherwise they are listed as manual changes.

### Analysis window and report history
- Every SP search term and SB report is stored by date per client (`DATA_DIR/reports/<client>/`), whether uploaded with a period or on its own.
- With *Last N days* selected, the window ends on the current period's end date. With *Custom dates*, it is exactly the range you pick (up to 366 days); the dialog shows how many of those days your SP and SB reports cover. Search terms, harvests, negatives, n-grams, target bids, campaign metrics and budget use come from the merged reports in the window. Placements, product ads and CTR/impressions stay on the bulk file (search term reports only list searches that got a click).
- Overlapping reports never count twice, also when a campaign or ad group was renamed between them (matched by ID; two reports in the old format have no IDs, so a rename between those can't be recognised). Each day is taken from one report: reports with daily rows first, then the shorter report, then the newest upload. A longer summary report (e.g. a month) that contains a shorter one has the shorter report's numbers subtracted search term by search term and keeps only the rest; partial overlaps between summaries are split by day. The report history shows how many days of each report are used and the combined totals.
- When a summary report covers more days than the dates on screen, its totals are split evenly by day and the page says *Estimated*. Daily reports give exact numbers.
- The *Bulk file* menu names each upload by the day it was uploaded, newest first and marked *latest*. The newest upload opens by default, whatever dates it covers.
- Numbers from the bulk file count for the dates in its file name, numbers from a report for the report's dates. When the two differ, the *Upload period* pages show the report's dates, and the plan says when a bulk file covers less than 14 days.
- The overview shows how many days of the window are covered, and compares with the prior N days when at least 80% of them are covered.
The generated bulk file uses the sheet name, all columns, and the enum values
(`Create`/`Update`, `exact`, `negativeExact`, `placementTop`, …) from your own template's
`Config` sheet. IDs are kept as text. Only changed rows are included.

## Deploy to Railway

1. Push this folder to a GitHub repository (private).
2. In Railway: **New Project → Deploy from GitHub repo** → pick the repo.
3. **Variables**: set at least `APP_PASSWORD`. `SESSION_SECRET` is optional: without it a random key is created once and kept in the data folder. See `.env.example` for the rest.
4. **Volume**: on the service, *Add Volume* mounted at `/data`, and set `DATA_DIR=/data`. Without a volume, uploaded periods disappear on every redeploy.
5. **Settings → Networking → Generate Domain**. Open it and sign in with username `primeamz` and your password.

Optional:
- Client logins: created per client in **Settings → View-only login**. Read-only, and each opens only its own account (no other clients, no internal AI review, no uploads, settings or bulk downloads). The old shared `CLIENT_USERNAME` / `CLIENT_PASSWORD` login opened every client and no longer works.
- `OPENAI_API_KEY` (and `OPENAI_MODEL`, default `gpt-4o-mini`): enables the AI "Summary" and "Strategist review" buttons. Any OpenAI chat model works, including ones that refuse a fixed temperature. Without a key, a rule-based summary is shown instead.

## Run locally

```bash
npm install
```

```bash
APP_PASSWORD=yourpassword npm start
```

Open http://localhost:3000.

Test the engine on files without the UI:

```bash
node test/run.js path/to/bulk.xlsx path/to/search_terms.xlsx [path/to/sb_keyword_report.xlsx] [--days 30] [--out out_bulk.xlsx]
```

## Routine
As often as you like: the plan only changes what has enough new data, so uploading daily does no harm and uploading monthly still works. In simulated accounts the bids ended up about equally close to the right value at every rhythm from daily to monthly. Weekly is a good default, because wasted searches are stopped sooner.

1. Amazon Ads → Bulk operations → last 14 days, Sponsored Products + Sponsored Brands + search term data → download.
2. Amazon Ads → Reporting → Search term report and Targeting report for the last 30 days (60 for a new client, or when the last report is more than three weeks old), Time unit **Daily**. The repeated days are counted once, with the newest numbers.
3. Dashboard → Upload Data → drop the files → **Analyze & save period**.
4. Review the **Action Plan**, adjust values, **Download bulk file**.
5. Amazon Ads → Bulk operations → Upload. Check the processing report.
6. Once Amazon shows the upload as processed, press **Mark as done** in the Action Plan. Those changes move to the *Done* tab, are greyed out and never go into a bulk file again; the rest stay *Open*, so you can come back for lower-priority items and download again. If Amazon reported errors, press *Not uploaded* (or *undo* on an applied upload) to reopen them. **View full history** lists every upload marked done, over all bulk files, with the old and new value of each change.
7. Share the **Report** (PDF) or the view-only login.

## Backup
Settings → **Backup** downloads one file with every client's uploads, reports, plans, history and logins (passwords only as hashes). **Restore** replaces everything with such a file; incomplete or changed files are refused, and the data from before is kept in `DATA_DIR/before-restore`. Keep the file private.

## Notes
- Files are parsed in the browser. The server stores the parsed data per client, gzipped, in `DATA_DIR`.
- Sponsored Products and Sponsored Brands are optimised. Sponsored Display campaigns in the bulk file are shown for reference.
- Recommendations are decision support. Always review before uploading.
