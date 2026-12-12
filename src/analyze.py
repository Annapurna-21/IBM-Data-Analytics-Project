import csv
import json
import os
from collections import defaultdict

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSV_PATH = os.path.join(BASE_DIR, "data", "placement_data.csv")
REPORT_PATH = os.path.join(BASE_DIR, "reports", "placement_summary.json")


def main():
    print("College Placement Analytics -- Analysis Script")
    print(f"  Loading data from: {CSV_PATH}")

    with open(CSV_PATH, mode="r", encoding="utf-8") as f:
        students = list(csv.DictReader(f))

    total = len(students)
    placed = [s for s in students if s["placed"] == "Yes"]
    packages = [float(s["package_lpa"]) for s in placed if float(s["package_lpa"]) > 0]

    avg_pkg = round(sum(packages) / len(packages), 2) if packages else 0.0
    max_pkg = round(max(packages), 2) if packages else 0.0
    rate = round((len(placed) / total) * 100, 1) if total else 0.0

    branch_groups = defaultdict(list)
    for s in students:
        branch_groups[s["branch"]].append(s)

    branch_stats = {}
    for branch, group in branch_groups.items():
        b_placed = [s for s in group if s["placed"] == "Yes"]
        b_pkgs = [float(s["package_lpa"]) for s in b_placed]
        branch_stats[branch] = {
            "total": len(group),
            "placed": len(b_placed),
            "placement_rate": round((len(b_placed) / len(group)) * 100, 1),
            "avg_package": round(sum(b_pkgs) / len(b_pkgs), 2) if b_pkgs else 0.0,
        }

    summary = {
        "overall": {
            "total_students": total,
            "placed_students": len(placed),
            "placement_rate": rate,
            "average_package_lpa": avg_pkg,
            "highest_package_lpa": max_pkg,
        },
        "branches": branch_stats,
        "students": students,
    }

    os.makedirs(os.path.dirname(REPORT_PATH), exist_ok=True)
    with open(REPORT_PATH, mode="w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    print(f"  Loaded {total} student records.")
    print(f"  Summary saved to: {REPORT_PATH}")
    print(f"  Placed: {len(placed)} ({rate}%) | Avg: {avg_pkg} LPA | Highest: {max_pkg} LPA")


if __name__ == "__main__":
    main()
