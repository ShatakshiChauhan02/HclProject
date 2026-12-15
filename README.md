# Project 9: Personal Expense Tracker & Budget Dashboard (Banking & Finance)

A complete, Netlify-ready **Personal Expense Tracker and Budget Dashboard** in **INR (₹)** built with React, TypeScript, and Tailwind CSS, paired with the full **II Year Data Analyst Project 9** companion suite (**Python** categorisation & reconciliation, **Oracle SQL & PL/SQL** star schema + budget-breach checks, **Power BI** DAX guide, and technical documentation).

---

## Repository Structure

```text
├── netlify.toml                         # Static Vite SPA build & redirect config for Netlify
├── index.html                           # App entry point & Google Fonts
├── package.json                         # Dependencies & Vite scripts
├── src/
│   ├── types/finance.ts                 # Domain models (Transactions, Budgets, Reconciliation)
│   ├── data/sampleTransactions.ts       # Pre-loaded INR dataset (uncategorised, refunds, boundaries)
│   ├── utils/analyticsEngine.ts         # Auto-categoriser, PL/SQL parity engine, CSV parser/exporter
│   ├── utils/formatters.ts              # INR ₹ & tabular timestamp formatting
│   ├── components/                      # Charts, Ledger, Reconciliation, Modals, Deliverables Hub
│   └── App.tsx                          # Workspace shell & localStorage persistence
├── python/
│   ├── sample_expenses_raw.csv          # Raw INR bank/card export fixture (45 transactions)
│   └── categorise_expenses.py           # Python cleaning, keyword categorisation & reconciliation
├── sql/
│   ├── 01_oracle_ddl_star_schema.sql    # Oracle Star Schema DDL (DIM_*, FACT_*, LOG_BUDGET_ALERTS)
│   ├── 02_oracle_load_and_views.sql     # Sample data load & reconciliation/budget BI views
│   └── 03_plsql_budget_breach_check.sql # FN_CHECK_BUDGET_STATUS, PRC_AUDIT_MONTHLY_BUDGETS, Trigger
└── docs/
    ├── star_schema.svg                  # Star Schema architecture diagram
    ├── problem_statement_and_kpis.md    # Problem statement, KPI formulas & acceptance criteria
    ├── powerbi_dax_guide.md             # Power BI .pbix setup & DAX measures
    ├── data_quality_report.md           # Audit report for all 3 key test cases
    ├── insights_summary.md              # Executive financial insights summary
    └── demo_walkthrough_script.md       # 3–4 minute demo walkthrough guide
```

---

## Key Features & Test-Case Coverage

1. **Uncategorised Expenses:** Pre-loaded December transactions include uncategorised merchants (`ZEPTO NOW`, `SWIGGY INSTAMART & FOOD`, `BESCOM BILLDESK`, `APOLLO PHARMACY`, `UBER RIDES INDIA`, and ambiguous `LOCAL KIRANA POS 4812`). Run **Auto-Categorise** in one click or override manually.
2. **Refund / Credit Entries:** Negative refund rows (`AMAZON INDIA REFUND`, `MYNTRA RETURN CREDIT`, `AIRTEL DOUBLE DEBIT REVERSAL`, `IRCTC TICKET CANCELLATION`, `SWIGGY ORDER REFUND`) are isolated from Gross Spend and subtracted to derive Net Spend.
3. **Month-End Boundary Timestamps:** Explicit `23:55` / `23:58` vs. `00:04` / `00:05` transactions across month transitions are strictly bucketed by local `YYYY-MM` without UTC drift.
4. **PL/SQL Budget Breach Parity:** Monthly category spending is evaluated against editable INR limits using identical logic to `FN_CHECK_BUDGET_STATUS` (`< 85% OK`, `85–100% WARNING`, `> 100% BREACH`).
5. **Browser `localStorage` + CSV Import/Export:** Upload custom CSVs, log/edit transactions, adjust category limits, export cleaned CSVs, or reset to the sample dataset anytime.

---

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

The production static bundle is emitted to `dist/`.

---

## Deploying to Netlify (Zero Secrets Required)

1. Push this repository to GitHub (or drag-and-drop the `dist/` folder in Netlify Drop).
2. In Netlify, click **Add new site -> Import an existing project** and select your repository.
3. Netlify automatically reads `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **SPA Redirect:** `/* -> /index.html (200)`
4. Click **Deploy site** — no environment variables or server secrets are required.

---

## Running Companion Python & Oracle Scripts

### Python Pipeline
```bash
python3 python/categorise_expenses.py
```
Outputs `python/cleaned_expenses_ready_for_oracle.csv` and `python/monthly_reconciliation_report.csv` with `₹0.00` variance across all months.

### Oracle SQL & PL/SQL
Execute in Oracle SQL Developer / SQL*Plus in order:
1. `@sql/01_oracle_ddl_star_schema.sql`
2. `@sql/02_oracle_load_and_views.sql`
3. `@sql/03_plsql_budget_breach_check.sql`
