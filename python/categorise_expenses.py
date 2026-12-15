"""
Project 9: Personal Expense Tracker & Budget Dashboard (Banking & Finance)
Python Cleaning, Keyword Categorisation & Monthly Reconciliation Script

Features:
1. Parses raw INR bank/card CSV exports (preserving exact HH:MM timestamps).
2. Handles uncategorised transactions via deterministic keyword rules.
3. Separates gross expenses from refund/credit entries (negative amounts).
4. Enforces strict local YYYY-MM month-end boundary attribution (23:55 vs 00:05).
5. Reconciles computed monthly net spend against raw source totals (variance = 0.00).
6. Exports cleaned CSV ready for Oracle SQL*Loader / External Table ingestion.
"""

from __future__ import annotations

import calendar
import csv
from collections import defaultdict
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Tuple

CATEGORY_KEYWORDS: List[Tuple[str, List[str]]] = [
    ("Housing", ["RENT", "NOBROKER", "MAINTENANCE", "SOCIETY", "APARTMENT", "LEASE"]),
    ("Groceries", ["BIGBASKET", "ZEPTO", "BLINKIT", "DMART", "INSTAMART", "RELIANCE FRESH", "SUPERMARKET", "DAIRY"]),
    ("Dining", ["SWIGGY", "ZOMATO", "CAFE", "STARBUCKS", "CHAI", "RESTAURANT", "BAKERY", "BIRYANI", "DOMINOS"]),
    ("Transport", ["UBER", "OLA", "METRO", "IRCTC", "FASTAG", "SHELL", "HPCL", "IOCL", "PETROL", "CAB", "RAPIDO"]),
    ("Utilities", ["BESCOM", "TATA POWER", "AIRTEL", "JIOFIBER", "JIO", "ACT FIBER", "GAS", "WATER", "RECHARGE", "BROADBAND"]),
    ("Shopping", ["AMAZON", "FLIPKART", "MYNTRA", "AJIO", "DECATHLON", "CROMA", "RELIANCE DIGITAL"]),
    ("Healthcare", ["APOLLO", "PHARMACY", "1MG", "PHARMEASY", "CLINIC", "DIAGNOSTIC", "HOSPITAL", "MEDPLUS"]),
    ("Entertainment", ["BOOKMYSHOW", "PVR", "NETFLIX", "SPOTIFY", "HOTSTAR", "PRIME VIDEO", "CINEMA"]),
]


def categorise_merchant(merchant: str, description: str, existing_category: str) -> Tuple[str, str]:
    cleaned = existing_category.strip()
    if cleaned and cleaned.lower() != "uncategorised":
        return cleaned, "manual"

    haystack = f"{merchant} {description}".upper()
    for category, keywords in CATEGORY_KEYWORDS:
        if any(keyword in haystack for keyword in keywords):
            return category, "auto-rule"

    return "Uncategorised", "unresolved"


def parse_timestamp(raw_ts: str) -> datetime:
    normalized = raw_ts.strip().replace(" ", "T")
    return datetime.fromisoformat(normalized)


def is_month_end_boundary(dt: datetime) -> bool:
    if dt.day == 1 and dt.hour == 0 and dt.minute <= 15:
        return True
    last_day = calendar.monthrange(dt.year, dt.month)[1]
    return dt.day == last_day and dt.hour == 23 and dt.minute >= 45


def run_pipeline(input_path: Path, output_clean_path: Path, output_recon_path: Path) -> None:
    cleaned_rows: List[Dict[str, str]] = []
    source_monthly_net: Dict[str, float] = defaultdict(float)
    recon_stats: Dict[str, Dict[str, float]] = defaultdict(
        lambda: {"txn_count": 0, "gross_inr": 0.0, "refund_inr": 0.0, "net_inr": 0.0, "uncategorised": 0}
    )

    auto_categorised_count = 0
    unresolved_count = 0

    with input_path.open("r", encoding="utf-8", newline="") as infile:
        reader = csv.DictReader(infile)
        for row in reader:
            dt = parse_timestamp(row["timestamp"])
            month_key = dt.strftime("%Y-%m")
            signed_amount = float(row["amount_inr"])
            entry_type = row["entry_type"].strip().lower()
            if signed_amount < 0:
                entry_type = "refund"

            # Track raw source monthly net before transformation
            source_monthly_net[month_key] += signed_amount

            category, source_flag = categorise_merchant(
                row["merchant"], row["description"], row.get("category", "")
            )
            if source_flag == "auto-rule":
                auto_categorised_count += 1
            elif category == "Uncategorised":
                unresolved_count += 1

            abs_amount = abs(signed_amount)
            recon_stats[month_key]["txn_count"] += 1
            if entry_type == "refund":
                recon_stats[month_key]["refund_inr"] += abs_amount
                recon_stats[month_key]["net_inr"] -= abs_amount
            else:
                recon_stats[month_key]["gross_inr"] += abs_amount
                recon_stats[month_key]["net_inr"] += abs_amount

            if category == "Uncategorised":
                recon_stats[month_key]["uncategorised"] += 1

            cleaned_rows.append(
                {
                    "txn_id": row["id"],
                    "txn_timestamp": dt.strftime("%Y-%m-%d %H:%M:%S"),
                    "month_key": month_key,
                    "merchant": row["merchant"].strip(),
                    "description": row["description"].strip(),
                    "payment_mode": row["payment_mode"].strip(),
                    "entry_type": entry_type.upper(),
                    "amount_inr": f"{abs_amount:.2f}",
                    "signed_amount_inr": f"{signed_amount:.2f}",
                    "category": category,
                    "categorisation_source": source_flag,
                }
            )

    fieldnames = list(cleaned_rows[0].keys())
    with output_clean_path.open("w", encoding="utf-8", newline="") as outfile:
        writer = csv.DictWriter(outfile, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(cleaned_rows)

    with output_recon_path.open("w", encoding="utf-8", newline="") as rfile:
        rwriter = csv.DictWriter(
            rfile,
            fieldnames=[
                "month_key",
                "txn_count",
                "gross_spend_inr",
                "refunds_inr",
                "net_spend_inr",
                "source_net_inr",
                "variance_inr",
                "reconciled",
                "uncategorised_count",
            ],
        )
        rwriter.writeheader()
        print("\n=== MONTHLY RECONCILIATION SUMMARY (INR) ===")
        for month_key in sorted(recon_stats.keys()):
            stats = recon_stats[month_key]
            src_net = round(source_monthly_net[month_key], 2)
            net_val = round(stats["net_inr"], 2)
            variance = round(net_val - src_net, 2)
            reconciled = abs(variance) < 0.01
            rwriter.writerow(
                {
                    "month_key": month_key,
                    "txn_count": int(stats["txn_count"]),
                    "gross_spend_inr": f"{stats['gross_inr']:.2f}",
                    "refunds_inr": f"{stats['refund_inr']:.2f}",
                    "net_spend_inr": f"{net_val:.2f}",
                    "source_net_inr": f"{src_net:.2f}",
                    "variance_inr": f"{variance:.2f}",
                    "reconciled": str(reconciled),
                    "uncategorised_count": int(stats["uncategorised"]),
                }
            )
            print(
                f"{month_key} | Txns: {int(stats['txn_count']):2d} | "
                f"Gross: Rs {stats['gross_inr']:9.2f} | Refunds: Rs {stats['refund_inr']:7.2f} | "
                f"Net: Rs {net_val:9.2f} | Variance: Rs {variance:.2f} | Reconciled={reconciled}"
            )

    print(f"\nAuto-categorised transactions : {auto_categorised_count}")
    print(f"Remaining Uncategorised       : {unresolved_count}")
    print(f"Cleaned CSV written to        : {output_clean_path}")
    print(f"Reconciliation written to     : {output_recon_path}")


if __name__ == "__main__":
    base_dir = Path(__file__).resolve().parent
    run_pipeline(
        input_path=base_dir / "sample_expenses_raw.csv",
        output_clean_path=base_dir / "cleaned_expenses_ready_for_oracle.csv",
        output_recon_path=base_dir / "monthly_reconciliation_report.csv",
    )
