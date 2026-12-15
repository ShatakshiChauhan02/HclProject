# Problem Statement & KPI Definitions — Project 9

## 1. Business Problem Statement
**Domain:** Banking and Finance  
**Project Title:** Personal Expense Tracker and Budget Dashboard  

Individuals and retail banking customers frequently transact across fragmented rails—UPI, credit cards, debit cards, and NetBanking—making it difficult to track true monthly net expenditure against planned budgets. Raw bank CSV exports suffer from three recurring operational gaps:
1. **Uncategorised merchant strings** (e.g., `ZEPTO NOW`, `BESCOM BILLDESK`, `LOCAL KIRANA POS 4812`) that obscure category-level spending.
2. **Refunds and duplicate-debit reversals** mixed with positive spend, inflating gross totals if not netted cleanly.
3. **Month-end boundary timestamps** (e.g., `23:55` on the 30th/31st vs. `00:05` on the 1st), where timezone shifts or naive date parsing misassign transactions across accounting months.

This project builds an automated **Python -> Oracle SQL / PL/SQL -> Power BI & Interactive Netlify Dashboard** pipeline in **Indian Rupees (INR ₹)** that categorises raw transactions, reconciles monthly gross/refund/net totals to zero variance against source statements, and flags budget breaches in real time.

---

## 2. Core KPI Definitions

| KPI Name | Formula / Logic | Purpose & Acceptance Target |
| :--- | :--- | :--- |
| **Gross Spend (INR)** | `SUM(AMOUNT_INR)` where `ENTRY_TYPE = 'EXPENSE'` | Measures total outward cashflow before credits/returns. |
| **Refunds & Credits (INR)** | `SUM(AMOUNT_INR)` where `ENTRY_TYPE = 'REFUND'` | Isolates merchant returns, ticket cancellations, and bank reversals. |
| **Net Spend (INR)** | `SUM(SIGNED_AMOUNT_INR)` (`Gross Spend - Refunds`) | Primary metric reconciled against source bank CSV and category budgets. |
| **Budget Utilisation (%)** | `(Net Spend INR / Monthly Limit INR) * 100` | Drives PL/SQL thresholds: `< 85% OK`, `85%–100% WARNING`, `> 100% BREACH`. |
| **Remaining Budget (INR)** | `Monthly Limit INR - Net Spend INR` | Positive = headroom; Negative = exact rupee overrun. |
| **Monthly Reconciliation Variance** | `Computed Ledger Net INR - Expected Source Net INR` | Must equal **₹0.00** (`Reconciled = TRUE`) for every month. |
| **Uncategorised Exposure (INR)** | `SUM(SIGNED_AMOUNT_INR)` where `Category = 'Uncategorised'` | Flags unclassified spend requiring rule matching or manual override. |
| **Boundary Transaction Count** | Count of rows within `23:45–23:59` on month-end or `00:00–00:15` on the 1st | Verifies strict `YYYY-MM` bucket attribution without UTC drift. |

---

## 3. Measurable Acceptance Criteria
- **Reconciliation Accuracy:** Every month (`2026-09` through `2026-12`) reconciles with **₹0.00 variance** against `sample_expenses_raw.csv`.
- **PL/SQL Breach Detection:** `FN_CHECK_BUDGET_STATUS` and `PRC_AUDIT_MONTHLY_BUDGETS` accurately flag breached categories (`BREACH`) and approaching limits (`WARNING >= 85%`) and log alerts into `LOG_BUDGET_ALERTS`.
- **Dashboard Visualisation:** Interactive Category Pie/Donut Chart, Monthly Spend Trend Line, live slicers (Month, Category, Entry Type), and searchable ledger table.
