# Demo Walkthrough Script (3–4 Minutes)

## Scene 1: Problem Framing & Executive Overview (0:00 – 0:55)
- **Visual:** Open the **Overview** tab on the RupeeLedger dashboard (`All Months` or `2026-12` selected).
- **Narration:** *"Welcome to Project 9: Personal Expense Tracker and Budget Dashboard in Indian Rupees. Individuals transacting across UPI, cards, and NetBanking struggle with uncategorised merchants, refunds inflating gross totals, and month-end midnight rollovers. Here on the Overview tab, we immediately track Gross Spend, Refunds, Net Spend, Budget Remaining, and Active PL/SQL-parity Breaches—alongside an interactive Category Donut Chart and Monthly Spend Trend Line."*
- **Action:** Click the **Shopping** slice on the Donut Chart to cross-filter, then switch Month slicer to **2026-10 (Oct)** to spotlight the festive `BREACH` alerts on Shopping (151.8%) and Dining (118.0%).

## Scene 2: Uncategorised Auto-Categorisation & Ledger (0:55 – 1:55)
- **Visual:** Switch to **Ledger & CSV**, filter Month to `2026-12` and Entry Type to `Uncategorised`.
- **Narration:** *"Our December raw feed arrives with 6 uncategorised transactions totalling ₹9,030, masking true category utilisation. Clicking 'Auto-Categorise Uncategorised' runs the exact same keyword rule dictionary as our Python pipeline."*
- **Action:** Click **Auto-Categorise Uncategorised**. Point out the toast notification showing 5 transactions classified (`Zepto`, `Swiggy`, `BESCOM`, `Apollo`, `Uber`) while `LOCAL KIRANA POS 4812` stays flagged for manual review—and note how `Dining` immediately surfaces as a newly detected December breach!

## Scene 3: Month-End Reconciliation & PL/SQL Breach Audit (1:55 – 2:55)
- **Visual:** Switch to **Reconciliation & Audit**.
- **Narration:** *"Next, we verify our two remaining test cases: refunds and month-end boundaries. Every month reconciles Gross Spend minus Refunds equals Net Spend with ₹0.00 variance against the source CSV. Below, our Month-End Boundary Audit explicitly isolates `23:55` and `00:05` transactions—proving `2026-10-31T23:55` stays in October and `2026-11-01T00:05` lands in November. Finally, our PL/SQL Budget Check table mirrors `FN_CHECK_BUDGET_STATUS`, and editing any category limit updates breach alerts live."*

## Scene 4: Companion Repository Deliverables & Netlify Deploy (2:55 – 3:45)
- **Visual:** Switch to **Project Deliverables** tab.
- **Narration:** *"All II Year Data Analyst Project 9 deliverables are embedded here and stored in the GitHub repo: Star Schema SVG, Python cleaning script, Oracle DDL & PL/SQL breach trigger, Power BI DAX guide, Data-Quality Report, Insights Summary, and `netlify.toml` for zero-secret static deployment on Netlify."*
