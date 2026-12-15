# Project 9: Personal Expense Tracker and Budget Dashboard

A crisp light-mode financial ledger and budget analytics web application paired with a complete banking-and-finance data analyst deliverables suite (Python categorisation, Oracle SQL/PL-SQL budget checks, Star Schema, Power BI DAX guide, and documentation), configured for zero-secret static deployment on Netlify.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> All Phase 1 preferences have been locked into the design below. Review the confirmed defaults and let us know if you want any adjustments before we begin building.

- **Confirmed Decision 1 — Currency & Formatting**: All sample transactions, category budgets, reconciliation tables, charts, Python scripts, and Oracle SQL/PL-SQL thresholds use **Indian Rupees (`INR ₹`)** formatted with tabular numerals and Indian/standard precision.
- **Confirmed Decision 2 — Visual Aesthetic**: **Crisp Light Financial Ledger** — clean white and cool-neutral surfaces, hairline 1px borders, high-contrast typography (`Plus Jakarta Sans` + `Public Sans` + `JetBrains Mono`), and semantic status indicators (Nominal green, Approaching amber, Breach crimson paired with explicit text labels).
- **Confirmed Decision 3 — Persistence & Hosting**: **Browser `localStorage` with CSV Import & Export** on a pure client-side Vite + React SPA, bundled with a Netlify configuration for instant static hosting without backend secrets or database setup.

> [!NOTE]
> Alongside the live web dashboard, all companion analyst deliverables (Python scripts, sample CSV fixtures, Oracle DDL/PL-SQL, Star Schema SVG, Power BI DAX guide, Data-Quality Report, Insights Summary, Demo Script, and `README.md`) will be generated directly in the repository and surfaced inside the app's Deliverables Hub for instant browsing, copying, and downloading.

---

### 1. Overview & Core Concept

- **What It Does**: Provides an end-to-end Personal Expense Tracker and Budget Dashboard that ingests raw bank/card transaction CSVs, automatically categorises uncategorised merchants using deterministic Python-equivalent keyword rules, separates gross spend from refunds/credits, resolves month-end boundary timestamps (`23:55` vs. `00:05`), reconciles monthly totals against source figures, and flags category budget breaches using logic identical to an Oracle PL/SQL check procedure.
- **Target Audience / Persona**: Banking & Finance data analysts, evaluators reviewing the II Year Data Analyst Project List (Project 9), and everyday users tracking monthly INR household and personal expenses.
- **Key Value**: Bridges academic/enterprise BI deliverables (Python + Oracle PL/SQL + Power BI) with an immediately deployable, interactive Netlify web dashboard where every test case—uncategorised entries, refunds, and month-end boundary rollovers—can be inspected and verified live.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Executive Overview & Filtering**: Upon opening the dashboard, the user sees a 5-card KPI strip (Gross Spend, Refunds/Credits, Net Spend, Monthly Budget Remaining, Active Breaches), an interactive Category Breakdown Donut Chart, and a Monthly Spend Trend Line. Users slice data live by Month, Category, Entry Type (`All` / `Expense` / `Refund` / `Uncategorised`), or keyword search.
  2. **CSV Upload, Rule Categorisation & Ledger Editing**: Users can upload a custom CSV, log a new expense or refund, manually override any category, or trigger **Auto-Categorise Uncategorised** to apply keyword matching rules with an immediate before/after reconciliation banner.
  3. **Month-End Reconciliation & PL/SQL Breach Audit**: A dedicated Reconciliation & Audit view highlights boundary transactions (`23:55` on month-end vs. `00:05` on the 1st), proves `Gross Spend - Refunds = Net Spend` per month against source CSV totals, and lists category budget utilisation with PL/SQL-style `BREACH`, `WARNING`, and `OK` status indicators. Users can adjust monthly category budgets inline and watch breach alerts update instantaneously.
  4. **Project Deliverables & Companion Repo Hub**: A structured workspace tab presents the complete Project 9 package—Problem Statement & KPIs, Interactive SVG Star Schema, Python Cleaning Script, Oracle SQL & PL/SQL Budget Check, Power BI `.pbix` / DAX Guide, Data-Quality Report, Insights Summary, and Demo Walkthrough Script—with one-click Copy and Download buttons.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Crisp light financial ledger inspired by institutional banking statements and modern BI workbenches—utilitarian clarity without visual clutter.
  - *Color Palette & Mood* (60-30-10 discipline):
    - `--background`: `#F8FAFC` (60% crisp neutral off-white canvas)
    - `--surface`: `#FFFFFF` with `1px solid #E2E8F0` hairline borders (30% structural surfaces, single-elevation depth, zero nested card boxes)
    - `--primary` / `--accent`: `#0F172A` deep ink primary typography and `#1D4ED8` cobalt financial accent strictly for active tabs, focus rings, and primary actions (10% accent budget)
    - Semantic data states (always paired with explicit text labels): Nominal `#16A34A`, Warning `#D97706`, Breach `#DC2626`, Refund Credit `#0284C7`.
  - *Typography & Hierarchy*:
    - Display & Headings: `Plus Jakarta Sans` (SemiBold 600 / Bold 700, `text-wrap: balance`)
    - Body & Controls: `Public Sans` (Regular 400 / Medium 500, 13px–15px)
    - Data & Financial Figures: `JetBrains Mono` with `font-variant-numeric: tabular-nums` on every rupee amount, timestamp, percentage, and variance column so decimals align cleanly.
  - *Component Styling & Layout*:
    - Left sidebar navigation (`248px` desktop width, collapsible drawer on mobile) paired with a clean 3-zone top bar (Breadcrumb/Section title + Month/Reset control + Primary `+ Log Transaction` / `Upload CSV` action).
    - Compact high-density ledger rows (`40px` height), zero pill-badge clutter on static metadata (clean `·` typographic separators), and single-line controls (`whitespace-nowrap`).

- **Interactive Feedback & Motion**:
  - Subtle 150ms cubic-bezier transitions on tab switches, chart slice hovers (highlighting corresponding table categories), inline budget saves, and toast confirmations when CSV rows are imported, auto-categorised, or exported.
  - Complete empty, search-no-match, and invalid-CSV error states with one-click recovery (`Reset Sample Dataset`).

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Client-Side Categorisation & PL/SQL Logic Parity**:
  - *Chosen Approach*: Implement the exact Python keyword-categorisation dictionary and Oracle PL/SQL budget-breach threshold rules (`< 85% OK`, `85–100% WARNING`, `> 100% BREACH`) inside deterministic TypeScript domain utilities alongside the companion Python and Oracle `.sql` source files.
  - *Why*: Ensures a 100% static Netlify deployment with zero backend servers while giving evaluators verifiable, identical math between the live web dashboard and the submitted Python/Oracle scripts.
  - *Alternatives Considered*: Running a Python/Oracle backend API—rejected because Netlify static hosting requires zero server secrets and instant client-side responsiveness.

- **Decision 2 — Pre-Loaded INR Test-Case Dataset**:
  - *Chosen Approach*: Seed the application (and companion sample CSV) with 4 months of realistic Indian personal banking transactions (UPI, IMPS, Debit Card, NEFT refunds) deliberately embedding 5+ uncategorised merchants, 4 refund/credit entries, and 4 month-end boundary timestamps (`23:55` and `00:05`).
  - *Why*: Satisfies every Project 9 test case out of the box without requiring users to hand-craft edge cases before testing.
  - *Alternatives Considered*: Minimal generic placeholder rows—rejected because edge-case verification would be invisible on initial load.

- **Decision 3 — Custom Responsive SVG Charts vs. Heavy Chart Libraries**:
  - *Chosen Approach*: Build crisp, accessible interactive SVG Donut/Pie and Monthly Trend Line charts with hover tooltips, click-to-filter category slices, and budget reference lines.
  - *Why*: Zero extra bundle bloat, instant rendering, full control over crisp INR formatting and tabular tooltips, and guaranteed compatibility with Tailwind v4 and Vite builds.
  - *Alternatives Considered*: Importing heavy charting frameworks—unnecessary for two focused core charts and risks bundle/React 19 peer friction.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:
```text
┌───────────────────────────────────────────────────────────────────────────┐
│                      Browser LocalStorage Persistence                     │
│  (Transactions Ledger · Monthly Budgets · Custom Rule Overrides · Reset)  │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      │ hydrate / sync / CSV import-export
┌─────────────────────────────────────▼─────────────────────────────────────┐
│                  Domain Analytics & Reconciliation Engine                   │
│  • Keyword Categoriser (Python-parity rules + manual category override)   │
│  • Month-End Boundary Classifier (strict YYYY-MM local timestamp bucket)  │
│  • Monthly Reconciliation Aggregator (Gross - Refunds = Net vs. Source)   │
│  • Budget Breach Evaluator (PL/SQL parity: OK / WARNING / BREACH)         │
└─────────────────────────────────────┬─────────────────────────────────────┘
                                      │ derived view models
┌─────────────────────────────────────▼─────────────────────────────────────┐
│                        Application Shell & Views                          │
│  ┌─────────────────┐   ┌───────────────────────────────────────────────┐  │
│  │ Sidebar Nav     │   │ Top Header Bar (Context · Export · + Entry)   │  │
│  │ • Overview      │   ├───────────────────────────────────────────────┤  │
│  │ • Ledger & CSV  │   │ 1. Overview: KPIs + Donut + Trend + Breaches  │  │
│  │ • Reconciliation│   │ 2. Ledger: Filters, Search, Add/Edit, Auto-Cat│  │
│  │ • Deliverables  │   │ 3. Reconcile: Boundary Audit & Budget Limits  │  │
│  └─────────────────┘   │ 4. Deliverables: Schema SVG, Python, SQL, Docs│  │
│                        └───────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────────────┘
```

- **Data Model & State**:
  - `Transaction`: `id`, `timestamp` (ISO string preserving `HH:MM` for month-end boundary checks), `monthKey` (`YYYY-MM`), `merchant`, `description`, `paymentMode` (`UPI` | `Card` | `NetBanking` | `Cash`), `amount` (positive for expenses, negative or flagged for refunds), `entryType` (`expense` | `refund`), `category` (`Groceries` | `Dining` | `Transport` | `Utilities` | `Housing` | `Healthcare` | `Shopping` | `Entertainment` | `Uncategorised`), `isAutoCategorised`, `sourceFile`.
  - `CategoryBudget`: `category`, `monthlyLimitInr`, `warningThresholdPct` (default `85`).
  - `SourceReconciliationBatch`: tracks baseline CSV expected totals so imported or pre-loaded batches visibly reconcile (`Expected Source Net` vs. `Computed Ledger Net`, variance `₹0.00`).

- **Interactive Component & State Mapping**:
  - **Filter & Slicer State**: Selecting a month, clicking a Donut chart slice, or toggling Entry Type (`Expense` / `Refund` / `Uncategorised`) filters KPI totals, trend highlights, and ledger rows in sync.
  - **Auto-Categorise Handler**: Scans all `Uncategorised` rows, matches merchant/description keywords (e.g., `BIGBASKET`, `ZEPTO`, `SWIGGY`, `BESCOM`, `APOLLO`, `UBER`), updates rows in `localStorage`, and surfaces a summary count of categorised vs. remaining rows.
  - **CSV Import / Export Handler**: Parses uploaded CSVs (handling signed amounts, `refund` flags, ISO/DD-MM-YYYY timestamps, and blank categories), validates malformed rows with inline error feedback, and exports current filtered or full ledgers back to clean CSV.
  - **Inline Budget Editor**: Updates monthly INR limits per category, immediately recalculating utilization percentages and PL/SQL-parity breach flags across the Overview and Reconciliation views.
  - **Deliverables Companion Suite**: Embeds downloadable/copyable repository artifacts (`python/`, `sql/`, `docs/`, `netlify.toml`, `README.md`) directly in the workspace and provides them as standalone files in the project repo.
