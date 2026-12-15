# Executive Insights Summary — Personal Expense & Budget Analytics (INR)

## 1. Key Spending & Budget Findings (Sep 2026 – Dec 2026)
- **Total 4-Month Net Spend:** **₹1,68,135.00** across 45 transactions (Gross Spend ₹1,72,865.00 less ₹4,730.00 in verified refunds/credits).
- **Fixed Housing Dominance:** Rent (`Housing`) accounts for **51.7%** of overall net outflow (₹87,000.00), rising slightly from ₹21,500 to ₹22,500 in December (`102.3%` against the ₹22,000 baseline—flagging a rent-escalation breach).
- **Festive Season Spike (October 2026):** Net spend peaked at **₹47,617.00** in October (+32.3% vs. September), driven by discretionary festive purchases:
  - **Shopping** hit **₹7,590.00 net** (151.8% of ₹5,000 budget -> **BREACH**), even after netting out a ₹1,420 Myntra footwear refund.
  - **Dining** hit **₹5,310.00 net** (118.0% of ₹4,500 budget -> **BREACH**), specifically triggered by the `2026-10-31T23:55:00` Diwali feast boundary entry.
- **Hidden Breach Uncovered by Auto-Categorisation (December 2026):** Before running Python/app keyword rules, ₹9,030.00 sat in `Uncategorised`. Once `SWIGGY INSTAMART & FOOD` (₹1,420) and `UBER RIDES INDIA` (₹1,640) were auto-classified, December **Dining** crossed from 80.9% into a **112.4% BREACH** (`₹5,060` vs. `₹4,500`) and **Transport** moved into **93.5% WARNING**.

---

## 2. Actionable Recommendations
1. **Update Housing Budget Baseline:** Adjust the `Housing` monthly limit from ₹22,000 to ₹22,500 (or ₹23,000) to match the revised December lease rent without generating recurring false-positive alerts.
2. **Enable Weekly Auto-Categorisation:** Schedule the Python categoriser (or run in-app Auto-Categorise weekly) so `Swiggy`/`Zomato` and `Uber` transactions do not mask mid-month Dining and Transport budget overruns.
3. **Cap Discretionary Festive Carryover:** Introduce a dedicated seasonal Shopping sinking fund (+₹3,000 in October) while keeping the ₹5,000 baseline for non-festive months.
