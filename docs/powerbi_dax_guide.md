# Power BI `.pbix` Build Guide & DAX Measure Reference

## 1. Data Model & Star Schema Setup
1. **Source Connection:** Import `cleaned_expenses_ready_for_oracle.csv` (from `python/categorise_expenses.py`) or connect directly to Oracle views `VW_MONTHLY_SPEND_RECONCILIATION` and `VW_CATEGORY_BUDGET_STATUS`.
2. **Tables in Model:**
   - `FACT_EXPENSES` (Grain: 1 transaction row)
   - `FACT_MONTHLY_BUDGET` (Grain: 1 category monthly limit)
   - `DIM_DATE` (Mark as Date Table on `FULL_DATE`; sort `MONTH_NAME` by `MONTH_KEY`)
   - `DIM_CATEGORY`
   - `DIM_PAYMENT_MODE`
3. **Relationships (Single-Direction `1:*`):**
   - `DIM_DATE[DATE_KEY]` (1) -> `FACT_EXPENSES[DATE_KEY]` (*)
   - `DIM_CATEGORY[CATEGORY_ID]` (1) -> `FACT_EXPENSES[CATEGORY_ID]` (*)
   - `DIM_PAYMENT_MODE[PAYMENT_MODE_ID]` (1) -> `FACT_EXPENSES[PAYMENT_MODE_ID]` (*)
   - `DIM_CATEGORY[CATEGORY_ID]` (1) -> `FACT_MONTHLY_BUDGET[CATEGORY_ID]` (*)

---

## 2. Core DAX Measures (INR ₹)

```dax
Gross Spend INR =
CALCULATE(
    SUM(FACT_EXPENSES[AMOUNT_INR]),
    FACT_EXPENSES[ENTRY_TYPE] = "EXPENSE"
)

Refunds & Credits INR =
CALCULATE(
    SUM(FACT_EXPENSES[AMOUNT_INR]),
    FACT_EXPENSES[ENTRY_TYPE] = "REFUND"
)

Net Spend INR =
SUM(FACT_EXPENSES[SIGNED_AMOUNT_INR])

Monthly Budget INR =
VAR SelectedMonths = DISTINCTCOUNT(DIM_DATE[MONTH_KEY])
RETURN
SUM(FACT_MONTHLY_BUDGET[MONTHLY_LIMIT_INR]) * MAX(1, SelectedMonths)

Budget Variance INR =
[Monthly Budget INR] - [Net Spend INR]

Budget Utilization % =
DIVIDE([Net Spend INR], [Monthly Budget INR], 0)

Budget Breach Flag =
VAR Util = [Budget Utilization %]
VAR SelectedCat = SELECTEDVALUE(DIM_CATEGORY[CATEGORY_NAME])
RETURN
SWITCH(
    TRUE(),
    SelectedCat = "Uncategorised" && [Net Spend INR] > 0, "WARNING",
    [Monthly Budget INR] > 0 && [Net Spend INR] > [Monthly Budget INR], "BREACH",
    [Monthly Budget INR] > 0 && Util >= 0.85, "WARNING",
    "OK"
)
```

---

## 3. Recommended Report Pages (Parity with Web Dashboard)
- **Page 1 — Executive Spend & Budget Overview:**
  - Top KPI Card Strip: `Gross Spend INR`, `Refunds & Credits INR`, `Net Spend INR`, `Budget Variance INR`, `Budget Utilization %`.
  - Left Visual: **Category Donut Chart** (`DIM_CATEGORY[CATEGORY_NAME]` by `[Net Spend INR]`, excluding negative net refunds if any).
  - Right Visual: **Monthly Spend Trend Line** (`DIM_DATE[MONTH_KEY]` on X-axis, `[Net Spend INR]` vs `[Monthly Budget INR]` constant/target line).
  - Slicers: `MONTH_KEY`, `CATEGORY_NAME`, `ENTRY_TYPE`, `PAYMENT_MODE`.
- **Page 2 — Month-End Reconciliation & PL/SQL Breach Matrix:**
  - Matrix Table grouped by `MONTH_KEY` and `CATEGORY_NAME` showing `Gross Spend`, `Refunds`, `Net Spend`, `Monthly Budget`, `Utilization %`, and conditional formatting on `[Budget Breach Flag]` (`BREACH` Crimson, `WARNING` Amber, `OK` Green).
