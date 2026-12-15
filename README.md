# PrimeAMZ Ads Intelligence

A password-protected dashboard for bi-weekly Amazon Sponsored Products optimisation.
Every 14 days you upload the **bulk file** and the **SP search term report**. The
dashboard analyses them and gives you a prioritised action plan. It also produces a
**bulk file you can upload to Amazon Ads directly**.

## What it does

| Area | What you get |
|---|---|
| **Overview** | KPI tiles with change vs. the prior period, daily sales/spend, account health score (0–100), campaign spend vs sales, key insights, executive summary |
| **Action Plan** | Every recommended change with its reason, priority and estimated impact. Tick/untick, edit any bid/%/budget inline, preview the bulk rows, download the `.xlsx` |
| **Campaigns** | Budget use (incl. days capped), ACOS vs target, drill-down into targets and placements |
| **Search Terms** | Converting / wasted / watch-list filters, per-term status, planned action, CSV export |
| **N-Gram Analysis** | 1/2/3-word phrase roll-ups to find negative phrases and winning themes |
| **Placements** | Top of Search / Rest of Search / Product Page performance and suggested adjustments |
| **Products** | Per-SKU economics, including **max CPC at target ACOS** (AOV × target ACOS × CVR) |
| **Trends** | Spend, sales, ACOS, orders and health across every uploaded period |
| **Client Report** | Branded, print-ready report (Print → Save as PDF) |
| **Settings** | Per-client target ACOS and every rule threshold, brand terms that are never negated |

### Optimisation rules (all thresholds editable per client)
- **Bids**: lower bids above target ACOS (proportional, capped at −35%/cycle); raise bids on profitable targets (up to +25%/cycle); cut or pause targets that spend without converting; small raises for targets with low visibility.
- **Harvest**: converting search terms go into a new manual **Exact** campaign per source ad group, with the same SKUs. A paired negative exact goes into the source auto campaign. Bids are capped by the source campaign's economics.
- **Negatives**: zero-order terms that pass both a click threshold and a spend threshold (× target cost-per-order), plus ASIN negatives.
- **N-gram negatives**: low priority and unticked by default. Review them before applying.
- **Placements**: raise boosts on placements converting below target, cut boosts on ones overpaying.
- **Budgets**: raise budgets on profitable, budget-capped campaigns. Hold budgets where efficiency must be fixed first. Reduce budgets on campaigns with no orders.
- **Product ads**: pause SKUs losing money inside shared ad groups.

The generated bulk file uses the sheet name, all columns, and the enum values
(`Create`/`Update`, `exact`, `negativeExact`, `placementTop`, …) from your own template's
`Config` sheet. IDs are kept as text. Only changed rows are included.

## Deploy to Railway

1. Push this folder to a GitHub repository (private).
2. In Railway: **New Project → Deploy from GitHub repo** → pick the repo.
3. **Variables**: set at least `APP_PASSWORD`, and ideally `SESSION_SECRET` (any long random string). See `.env.example` for the rest.
4. **Volume**: on the service, *Add Volume* mounted at `/data`, and set `DATA_DIR=/data`. Without a volume, uploaded periods disappear on every redeploy.
5. **Settings → Networking → Generate Domain**. Open it and sign in with username `primeamz` and your password.

Optional:
- `CLIENT_USERNAME` / `CLIENT_PASSWORD`: a read-only login for clients. They can view dashboards and reports. They cannot upload, change settings or download bulk files.
- `OPENAI_API_KEY` (and `OPENAI_MODEL`, default `gpt-4o-mini`): enables the AI "Client summary" and "Strategist review" buttons. Without a key, a rule-based summary is shown instead.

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
node test/run.js path/to/bulk.xlsx path/to/search_terms.xlsx out_bulk.xlsx
```

## Bi-weekly routine
1. Amazon Ads → Bulk operations → last 14 days, Sponsored Products + search term data → download.
2. Download the SP Search term report for the same 14 days.
3. Dashboard → Upload Data → drop both → **Analyze & save period**.
4. Review the **Action Plan**, adjust values, **Download bulk file**.
5. Amazon Ads → Bulk operations → Upload. Check the processing report.
6. Share the **Client Report** (PDF) or the client login.

## Notes
- Files are parsed in the browser. The server stores the parsed data per client, gzipped, in `DATA_DIR`.
- Only Sponsored Products is optimised. Sponsored Brands and Display campaigns in the bulk file are shown for reference.
- Recommendations are decision support. Always review before uploading.
