# Data-Quality & Reconciliation Audit Report

## 1. Dataset Overview
- **Source Fixture:** `python/sample_expenses_raw.csv`
- **Coverage Period:** `2026-09` through `2026-12` (45 total transactions across UPI, Credit Card, Debit Card, and NetBanking)
- **Currency:** Indian Rupees (`INR ₹`)

---

## 2. Key Test Case Verification

### Test Case A — Uncategorised Expense Handling
- **Input Condition:** 6 December transactions (`TXN-202612-003`, `004`, `006`, `007`, `008`, `009`) arrive with blank/missing categories.
- **Automated Rule Resolution:**
  - 5 of 6 rows (`ZEPTO NOW` -> Groceries, `SWIGGY INSTAMART & FOOD` -> Dining, `BESCOM BILLDESK` -> Utilities, `APOLLO PHARMACY` -> Healthcare, `UBER RIDES INDIA` -> Transport) are deterministically classified by keyword matching (`categorisation_source = auto-rule`).
  - 1 genuinely ambiguous POS row (`LOCAL KIRANA POS 4812`, ₹950.00) remains flagged as `Uncategorised` (`WARNING: REVIEW REQUIRED`) for manual analyst override rather than silent guessing.

### Test Case B — Refund & Credit Entries
- **Input Condition:** 5 explicit refund rows with negative `amount_inr` and `entry_type = refund`:
  - `2026-09-15`: `AMAZON INDIA REFUND` (`-₹990.00`)
  - `2026-10-14`: `MYNTRA RETURN CREDIT` (`-₹1,420.00`)
  - `2026-10-18`: `AIRTEL DOUBLE DEBIT REVERSAL` (`-₹500.00`)
  - `2026-11-11`: `IRCTC TICKET CANCELLATION` (`-₹1,480.00`)
  - `2026-12-07`: `SWIGGY ORDER REFUND` (`-₹340.00`)
- **Verification:** Refunds are excluded from `Gross Spend INR` and subtracted to compute `Net Spend INR`, preventing false budget breaches (e.g., October `Utilities` drops from ₹1,799 to ₹1,299 net after the ₹500 reversal).

### Test Case C — Month-End Boundary Dates (`23:55` vs `00:05`)
- **Input Condition:** 6 boundary transactions occurring within 15 minutes of midnight across 3 month transitions:
  - `2026-09-30T23:55:00` (`BIGBASKET EXPRESS`, ₹1,840) -> strictly attributed to **`2026-09`**.
  - `2026-10-01T00:05:00` (`UBER AIRPORT DROP`, ₹720) -> strictly attributed to **`2026-10`**.
  - `2026-10-31T23:55:00` (`ZOMATO DIWALI FEAST`, ₹2,450) -> strictly attributed to **`2026-10`** (correctly triggers the October Dining budget breach!).
  - `2026-11-01T00:05:00` (`BLINKIT MIDNIGHT`, ₹680) -> strictly attributed to **`2026-11`**.
  - `2026-11-30T23:58:00` (`JIOFIBER AUTOPAY`, ₹1,178) -> strictly attributed to **`2026-11`**.
  - `2026-12-01T00:04:00` (`SHELL FUEL STATION`, ₹2,100) -> strictly attributed to **`2026-12`**.
- **Verification:** Local ISO timestamp parsing avoids UTC offset bugs (such as IST `+05:30` shifting `00:05` back to `18:35` of the previous month).

---

## 3. Monthly Reconciliation Summary Table

| Month | Transactions | Gross Spend (₹) | Refunds (₹) | Net Spend (₹) | Source Net (₹) | Variance (₹) | Status |
| :--- | :---: | ---: | ---: | ---: | ---: | ---: | :---: |
| `2026-09` | 10 | 36,970.00 | 990.00 | 35,980.00 | 35,980.00 | 0.00 | Reconciled |
| `2026-10` | 13 | 49,537.00 | 1,920.00 | 47,617.00 | 47,617.00 | 0.00 | Reconciled |
| `2026-11` | 10 | 41,418.00 | 1,480.00 | 39,938.00 | 39,938.00 | 0.00 | Reconciled |
| `2026-12` | 12 | 44,940.00 | 340.00 | 44,600.00 | 44,600.00 | 0.00 | Reconciled |
| **Total** | **45** | **1,72,865.00** | **4,730.00** | **1,68,135.00** | **1,68,135.00** | **0.00** | **100% Match** |
