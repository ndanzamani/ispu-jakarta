import os
import sys
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPTS_DIR))

RAW_XLSX = SCRIPTS_DIR.parent.parent / "data-mentah-indeks-standar-pencemar-udara-(ispu)-di-provinsi-dki-jakarta-komponen-data.xlsx"


class TestPrepareData(unittest.TestCase):
    def test_clean_raw_dataframe_handles_invalid_date_and_max_zero(self):
        from prepare_data import clean_raw_dataframe

        df_valid, stats = clean_raw_dataframe(str(RAW_XLSX))
        self.assertEqual(stats["raw_rows"], 3501)
        self.assertEqual(stats["invalid_date_rows"], 1)
        self.assertEqual(len(df_valid), 3500)
        # Ensure max == 0 rows are converted to NaN in max_clean without dropping the rows
        self.assertEqual((df_valid["max"] == 0).sum(), 13)
        self.assertEqual((df_valid["max_clean"] == 0).sum(), 0)
        self.assertEqual(df_valid["kode"].nunique(), 5)

    def test_build_dashboard_payload_and_assertions(self):
        from prepare_data import build_dashboard_payload, run_assertions

        payload = build_dashboard_payload(str(RAW_XLSX))
        run_assertions(payload)

        # Beranda KPIs & 23-month trend
        self.assertEqual(payload["summary"]["valid_rows"], 3500)
        self.assertEqual(payload["summary"]["complete_rows"], 3132)
        self.assertAlmostEqual(payload["summary"]["pm25_mean"], 71.40, places=2)
        self.assertEqual(len(payload["monthly_trend"]), 23)

        # Wawasan 1 clusters
        w1_map = {s["kode"]: s["cluster"] for s in payload["wawasan1"]["stations"]}
        self.assertEqual(w1_map, {"DKI1": "C1", "DKI2": "C2", "DKI3": "C2", "DKI4": "C1", "DKI5": "C3"})

        # Wawasan 2 clusters
        w2_map = {m["bulan"]: m["cluster"] for m in payload["wawasan2"]["months"]}
        for b in [5, 6, 7, 8, 9, 10]:
            self.assertEqual(w2_map[b], "C1")
        for b in [4, 11]:
            self.assertEqual(w2_map[b], "C2")
        for b in [1, 2, 3, 12]:
            self.assertEqual(w2_map[b], "C3")

        # Wawasan 3 exact cluster counts
        w3_counts = {c["cluster"]: c["count"] for c in payload["wawasan3"]["clusters"]}
        self.assertEqual(w3_counts, {"C2": 1224, "C1": 1061, "C3": 847})

        # Wawasan 3 weekday breakdown (Senin..Minggu) matches W3 Hasil rows 38..3169
        by_wd = {d["hari"]: d for d in payload["wawasan3"]["by_weekday"]}
        self.assertEqual(
            list(by_wd.keys()),
            ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"],
        )
        self.assertEqual(sum(d["total"] for d in by_wd.values()), 3132)
        self.assertEqual(by_wd["Rabu"]["C2"], 183)
        self.assertEqual(by_wd["Senin"]["C3"], 128)
        self.assertEqual(by_wd["Sabtu"]["categories"]["tidak_sehat"] + by_wd["Sabtu"]["categories"]["sangat_tidak_sehat"], 61)
        self.assertEqual(payload["wawasan3"]["weekday_stats"]["worst_c2_day"], "Rabu")
        self.assertEqual(payload["wawasan3"]["weekday_stats"]["worst_ispu_day"], "Sabtu")
        self.assertEqual(payload["wawasan3"]["weekday_stats"]["cleanest_day"], "Senin")

        # Dominant pollutant distribution & 3,132 daily records
        dom_map = {item["pollutant"]: item["count"] for item in payload["wawasan3"]["dominant_pollutants"]}
        self.assertEqual(
            dom_map,
            {"PM2.5": 2691, "SO2": 183, "PM10": 152, "NO2": 65, "O3": 41, "CO": 0},
        )
        self.assertEqual(len(payload["wawasan3"]["daily_records"]), 3132)
        self.assertGreaterEqual(len(payload["wawasan3"]["extremes"]["worst_days"]), 5)
        self.assertGreaterEqual(len(payload["wawasan3"]["extremes"]["cleanest_days"]), 5)

        # Validation curves match Penentuan k
        w1_k3 = next(r for r in payload["validation"]["w1"] if r["k"] == 3)
        w2_k3 = next(r for r in payload["validation"]["w2"] if r["k"] == 3)
        w3_k3 = next(r for r in payload["validation"]["w3"] if r["k"] == 3)
        self.assertAlmostEqual(w1_k3["sse"], 1.136, places=2)
        self.assertAlmostEqual(w2_k3["sse"], 2.127, places=2)
        self.assertAlmostEqual(w2_k3["silhouette"], 0.351, places=2)
        self.assertAlmostEqual(w3_k3["sse"], 183.130, places=2)
        self.assertAlmostEqual(w3_k3["silhouette"], 0.318, places=2)


if __name__ == "__main__":
    unittest.main()
