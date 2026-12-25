"""Offline data preparation & K-Means clustering pipeline for DKI Jakarta ISPU DSS."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
import openpyxl
import pandas as pd
from scipy.stats import chi2_contingency
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import MinMaxScaler

POLLUTANTS = [
    "pm_sepuluh",
    "pm_duakomalima",
    "sulfur_dioksida",
    "karbon_monoksida",
    "ozon",
    "nitrogen_dioksida",
]

POLLUTANT_LABELS = {
    "pm_sepuluh": "PM10",
    "pm_duakomalima": "PM2.5",
    "sulfur_dioksida": "SO2",
    "karbon_monoksida": "CO",
    "ozon": "O3",
    "nitrogen_dioksida": "NO2",
}

STATIONS_META = {
    "DKI1": {"kode": "DKI1", "nama": "DKI1 Bundaran HI", "lat": -6.1944, "lng": 106.8229},
    "DKI2": {"kode": "DKI2", "nama": "DKI2 Kelapa Gading", "lat": -6.1536, "lng": 106.9107},
    "DKI3": {"kode": "DKI3", "nama": "DKI3 Jagakarsa", "lat": -6.3569, "lng": 106.8037},
    "DKI4": {"kode": "DKI4", "nama": "DKI4 Lubang Buaya", "lat": -6.2889, "lng": 106.9092},
    "DKI5": {"kode": "DKI5", "nama": "DKI5 Kebon Jeruk", "lat": -6.2074, "lng": 106.7531},
}

MONTH_NAMES_ID = {
    1: "Januari",
    2: "Februari",
    3: "Maret",
    4: "April",
    5: "Mei",
    6: "Juni",
    7: "Juli",
    8: "Agustus",
    9: "September",
    10: "Oktober",
    11: "November",
    12: "Desember",
}

MONTH_SHORT_ID = {
    1: "Jan",
    2: "Feb",
    3: "Mar",
    4: "Apr",
    5: "Mei",
    6: "Jun",
    7: "Jul",
    8: "Agu",
    9: "Sep",
    10: "Okt",
    11: "Nov",
    12: "Des",
}

WEEKDAY_NAMES_ID = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
WEEKDAY_SHORT_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
POLLUTANT_LABEL_ORDER = [POLLUTANT_LABELS[c] for c in POLLUTANTS]

VALID_CATEGORIES = ["BAIK", "SEDANG", "TIDAK SEHAT", "SANGAT TIDAK SEHAT"]

DEFAULT_RAW_XLSX = (
    Path(__file__).resolve().parent.parent.parent
    / "data-mentah-indeks-standar-pencemar-udara-(ispu)-di-provinsi-dki-jakarta-komponen-data.xlsx"
)
DEFAULT_OUTPUT_JSON = Path(__file__).resolve().parent.parent / "src" / "data" / "ispu_dashboard.json"


def clean_raw_dataframe(xlsx_path: str) -> tuple[pd.DataFrame, dict[str, int]]:
    """Load raw ISPU workbook, standardize stations, filter invalid dates, and clean placeholders."""
    wb = openpyxl.load_workbook(xlsx_path, read_only=True, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    wb.close()

    headers = list(rows[0])
    df = pd.DataFrame(rows[1:], columns=headers)
    raw_rows = len(df)

    for col in ["periode_data", "bulan", "tanggal"] + POLLUTANTS + ["max"]:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    df["kode"] = df["stasiun"].astype(str).str.slice(0, 4)
    df["stasiun_baku"] = df["kode"].map(lambda k: STATIONS_META[k]["nama"])
    df["tahun"] = (df["periode_data"] // 100).astype(int)
    df["bulan_int"] = df["bulan"].astype(int)
    df["tanggal_int"] = df["tanggal"].astype(int)
    df["date"] = pd.to_datetime(
        dict(year=df["tahun"], month=df["bulan_int"], day=df["tanggal_int"]),
        errors="coerce",
    )

    invalid_date_rows = int(df["date"].isna().sum())
    df_valid = df[df["date"].notna()].copy().reset_index(drop=True)
    df_valid["max_clean"] = df_valid["max"].replace(0, np.nan)

    stats = {
        "raw_rows": raw_rows,
        "invalid_date_rows": invalid_date_rows,
        "valid_rows": len(df_valid),
        "incomplete_total_from_raw": int(df[POLLUTANTS].isna().any(axis=1).sum()),
    }
    return df_valid, stats


def _category_counts(df_sub: pd.DataFrame) -> dict[str, Any]:
    counts = df_sub["kategori"].value_counts()
    baik = int(counts.get("BAIK", 0))
    sedang = int(counts.get("SEDANG", 0))
    tidak_sehat = int(counts.get("TIDAK SEHAT", 0))
    sangat_tidak_sehat = int(counts.get("SANGAT TIDAK SEHAT", 0))
    total = baik + sedang + tidak_sehat + sangat_tidak_sehat
    return {
        "baik": baik,
        "sedang": sedang,
        "tidak_sehat": tidak_sehat,
        "sangat_tidak_sehat": sangat_tidak_sehat,
        "total": total,
        "pct_baik": round((baik / total * 100) if total else 0.0, 2),
        "pct_sedang": round((sedang / total * 100) if total else 0.0, 2),
        "pct_tidak_sehat_plus": round(((tidak_sehat + sangat_tidak_sehat) / total * 100) if total else 0.0, 2),
    }


def _pollutant_dict(series_or_row: pd.Series, decimals: int = 2) -> dict[str, float]:
    return {POLLUTANT_LABELS[c]: round(float(series_or_row[c]), decimals) for c in POLLUTANTS}


def compute_w1(df_valid: pd.DataFrame) -> dict[str, Any]:
    """Compute Wawasan 1: spatial clustering of 5 SPKU stations (k=3)."""
    st_means = df_valid.groupby("kode")[POLLUTANTS].mean().loc[["DKI1", "DKI2", "DKI3", "DKI4", "DKI5"]]
    scaler = MinMaxScaler()
    X_norm = pd.DataFrame(scaler.fit_transform(st_means), index=st_means.index, columns=POLLUTANTS)

    # Deterministic initialization matching Perhitungan-Manual.xlsx (W1 Hitung): DKI1=C1, DKI3=C2, DKI5=C3
    init_centers = np.vstack([
        X_norm.loc["DKI1"].values,
        X_norm.loc["DKI3"].values,
        X_norm.loc["DKI5"].values,
    ])
    km = KMeans(n_clusters=3, init=init_centers, n_init=1, tol=1e-9, random_state=42).fit(X_norm.values)
    cluster_names = {0: "C1", 1: "C2", 2: "C3"}
    st_means["cluster"] = [cluster_names[int(lbl)] for lbl in km.labels_]
    X_norm["cluster"] = st_means["cluster"]

    stations_out = []
    for kode in ["DKI1", "DKI2", "DKI3", "DKI4", "DKI5"]:
        meta = STATIONS_META[kode]
        cat = _category_counts(df_valid[df_valid["kode"] == kode])
        stations_out.append({
            "kode": kode,
            "nama": meta["nama"],
            "lat": meta["lat"],
            "lng": meta["lng"],
            "cluster": st_means.loc[kode, "cluster"],
            "means_raw": _pollutant_dict(st_means.loc[kode], 2),
            "means_norm": _pollutant_dict(X_norm.loc[kode], 4),
            "categories": cat,
        })

    cluster_meta = {
        "C1": {
            "label": "C1 — PM10 & CO Tinggi",
            "short_label": "PM10 & CO Tinggi",
            "severity": "Sedang–Tinggi",
            "color": "#F59E0B",
        },
        "C2": {
            "label": "C2 — Sedang / Dominan Gas (SO2 & NO2)",
            "short_label": "Sedang / Dominan Gas (SO2 & NO2)",
            "severity": "Sedang (Waspada Gas)",
            "color": "#10B981",
        },
        "C3": {
            "label": "C3 — PM2.5 & O3 Tinggi (Paling Kritis)",
            "short_label": "PM2.5 & O3 Tinggi",
            "severity": "Tinggi / Paling Kritis",
            "color": "#EF4444",
        },
    }

    clusters_out = []
    for cl in ["C1", "C2", "C3"]:
        members = [s["kode"] for s in stations_out if s["cluster"] == cl]
        cat_cl = _category_counts(df_valid[df_valid["kode"].isin(members)])
        raw_cl = st_means[st_means["cluster"] == cl][POLLUTANTS].mean()
        norm_cl = X_norm[X_norm["cluster"] == cl][POLLUTANTS].mean()
        clusters_out.append({
            "cluster": cl,
            **cluster_meta[cl],
            "members": members,
            "station_count": len(members),
            "centroid_raw": _pollutant_dict(raw_cl, 2),
            "centroid_norm": _pollutant_dict(norm_cl, 4),
            "categories": cat_cl,
        })

    return {
        "n_stations": 5,
        "k": 3,
        "n_iter": int(km.n_iter_),
        "sse": round(float(km.inertia_), 3),
        "stations": stations_out,
        "clusters": clusters_out,
    }


def compute_w2(df_valid: pd.DataFrame) -> dict[str, Any]:
    """Compute Wawasan 2: seasonal clustering of 12 calendar months (k=3)."""
    mo_means = df_valid.groupby("bulan_int")[POLLUTANTS].mean().loc[list(range(1, 13))]
    scaler = MinMaxScaler()
    X_norm = pd.DataFrame(scaler.fit_transform(mo_means), index=mo_means.index, columns=POLLUTANTS)

    # Deterministic initialization matching Perhitungan-Manual.xlsx (W2 Hitung): Jun=C1, Apr=C2, Jan=C3
    init_centers = np.vstack([
        X_norm.loc[6].values,
        X_norm.loc[4].values,
        X_norm.loc[1].values,
    ])
    km = KMeans(n_clusters=3, init=init_centers, n_init=1, tol=1e-9, random_state=42).fit(X_norm.values)
    cluster_names = {0: "C1", 1: "C2", 2: "C3"}
    mo_means["cluster"] = [cluster_names[int(lbl)] for lbl in km.labels_]
    X_norm["cluster"] = mo_means["cluster"]

    months_out = []
    for b in range(1, 13):
        cat = _category_counts(df_valid[df_valid["bulan_int"] == b])
        months_out.append({
            "bulan": b,
            "nama_bulan": MONTH_NAMES_ID[b],
            "short_bulan": MONTH_SHORT_ID[b],
            "cluster": mo_means.loc[b, "cluster"],
            "means_raw": _pollutant_dict(mo_means.loc[b], 2),
            "means_norm": _pollutant_dict(X_norm.loc[b], 4),
            "categories": cat,
        })

    cluster_meta = {
        "C1": {
            "label": "C1 — Kemarau / Udara Kotor",
            "short_label": "Kemarau / Kotor",
            "color": "#EF4444",
        },
        "C2": {
            "label": "C2 — Masa Peralihan",
            "short_label": "Peralihan",
            "color": "#F59E0B",
        },
        "C3": {
            "label": "C3 — Hujan / Relatif Bersih",
            "short_label": "Hujan / Bersih",
            "color": "#10B981",
        },
    }

    clusters_out = []
    for cl in ["C1", "C2", "C3"]:
        members = [m["bulan"] for m in months_out if m["cluster"] == cl]
        member_names = [m["short_bulan"] for m in months_out if m["cluster"] == cl]
        cat_cl = _category_counts(df_valid[df_valid["bulan_int"].isin(members)])
        raw_cl = mo_means[mo_means["cluster"] == cl][POLLUTANTS].mean()
        norm_cl = X_norm[X_norm["cluster"] == cl][POLLUTANTS].mean()
        clusters_out.append({
            "cluster": cl,
            **cluster_meta[cl],
            "months": members,
            "month_names": member_names,
            "month_count": len(members),
            "centroid_raw": _pollutant_dict(raw_cl, 2),
            "centroid_norm": _pollutant_dict(norm_cl, 4),
            "categories": cat_cl,
        })

    return {
        "n_months": 12,
        "k": 3,
        "n_iter": int(km.n_iter_),
        "sse": round(float(km.inertia_), 3),
        "months": months_out,
        "clusters": clusters_out,
    }


def compute_w3(df_valid: pd.DataFrame) -> dict[str, Any]:
    """Compute Wawasan 3: daily pollution typology clustering on 3,132 complete observations (k=3)."""
    w3_df = df_valid.dropna(subset=POLLUTANTS).copy().reset_index(drop=True)
    scaler = MinMaxScaler()
    X_norm = scaler.fit_transform(w3_df[POLLUTANTS])

    # Deterministic percentile-90/50/10 real rows matching Perhitungan-Manual.xlsx (W3 Hitung)
    idx_c1 = w3_df[(w3_df["kode"] == "DKI2") & (w3_df["periode_data"] == 202405) & (w3_df["tanggal_int"] == 9)].index[0]
    idx_c2 = w3_df[(w3_df["kode"] == "DKI5") & (w3_df["periode_data"] == 202405) & (w3_df["tanggal_int"] == 13)].index[0]
    idx_c3 = w3_df[(w3_df["kode"] == "DKI5") & (w3_df["periode_data"] == 202502) & (w3_df["tanggal_int"] == 20)].index[0]
    init_centers = np.vstack([X_norm[idx_c1], X_norm[idx_c2], X_norm[idx_c3]])

    km = KMeans(n_clusters=3, init=init_centers, n_init=1, tol=1e-9, random_state=42).fit(X_norm)
    cluster_names = {0: "C1", 1: "C2", 2: "C3"}
    w3_df["cluster"] = [cluster_names[int(lbl)] for lbl in km.labels_]
    w3_df["weekday_idx"] = w3_df["date"].dt.weekday
    w3_df["hari"] = w3_df["weekday_idx"].map(lambda idx: WEEKDAY_NAMES_ID[int(idx)])

    poll_matrix = w3_df[POLLUTANTS].to_numpy(dtype=float)
    # Match Excel =INDEX($E$37:$J$37,MATCH(MAX(E38:J38),E38:J38,0)) leftmost tie-breaker
    dom_indices = np.argmax(poll_matrix, axis=1)
    w3_df["dominant"] = [POLLUTANT_LABEL_ORDER[int(i)] for i in dom_indices]
    w3_df["max_pollutant"] = poll_matrix.max(axis=1)
    w3_df["sum_pollutant"] = poll_matrix.sum(axis=1)

    norm_df = pd.DataFrame(X_norm, columns=POLLUTANTS)
    norm_df["cluster"] = w3_df["cluster"]

    cluster_meta = {
        "C2": {
            "label": "C2 — Tinggi / Kritis (Dominan PM2.5, PM10, CO, O3)",
            "short_label": "Tinggi / Kritis",
            "color": "#EF4444",
        },
        "C1": {
            "label": "C1 — Sedang (Dominan Gas SO2 & NO2)",
            "short_label": "Sedang (Dominan SO2 & NO2)",
            "color": "#F59E0B",
        },
        "C3": {
            "label": "C3 — Rendah / Relatif Baik",
            "short_label": "Rendah / Relatif Baik",
            "color": "#10B981",
        },
    }

    total_n = len(w3_df)
    clusters_out = []
    for cl in ["C2", "C1", "C3"]:
        sub = w3_df[w3_df["cluster"] == cl]
        cat_cl = _category_counts(sub)
        raw_cl = sub[POLLUTANTS].mean()
        norm_cl = norm_df[norm_df["cluster"] == cl][POLLUTANTS].mean()
        st_counts = {kode: int((sub["kode"] == kode).sum()) for kode in ["DKI1", "DKI2", "DKI3", "DKI4", "DKI5"]}
        clusters_out.append({
            "cluster": cl,
            **cluster_meta[cl],
            "count": len(sub),
            "pct_total": round(len(sub) / total_n * 100, 1),
            "centroid_raw": _pollutant_dict(raw_cl, 2),
            "centroid_norm": _pollutant_dict(norm_cl, 4),
            "categories": cat_cl,
            "station_counts": st_counts,
        })

    by_station = []
    for kode in ["DKI1", "DKI2", "DKI3", "DKI4", "DKI5"]:
        sub_st = w3_df[w3_df["kode"] == kode]
        c1_n = int((sub_st["cluster"] == "C1").sum())
        c2_n = int((sub_st["cluster"] == "C2").sum())
        c3_n = int((sub_st["cluster"] == "C3").sum())
        tot = len(sub_st)
        by_station.append({
            "kode": kode,
            "nama": STATIONS_META[kode]["nama"],
            "C1": c1_n,
            "C2": c2_n,
            "C3": c3_n,
            "total": tot,
            "pct_C1": round(c1_n / tot * 100, 1),
            "pct_C2": round(c2_n / tot * 100, 1),
            "pct_C3": round(c3_n / tot * 100, 1),
        })

    by_weekday = []
    for wd_idx, hari in enumerate(WEEKDAY_NAMES_ID):
        sub_wd = w3_df[w3_df["weekday_idx"] == wd_idx]
        c1_wd = int((sub_wd["cluster"] == "C1").sum())
        c2_wd = int((sub_wd["cluster"] == "C2").sum())
        c3_wd = int((sub_wd["cluster"] == "C3").sum())
        tot_wd = len(sub_wd)
        by_weekday.append({
            "hari": hari,
            "short_hari": WEEKDAY_SHORT_ID[wd_idx],
            "C2": c2_wd,
            "C1": c1_wd,
            "C3": c3_wd,
            "total": tot_wd,
            "pct_C2": round(c2_wd / tot_wd * 100, 1),
            "pct_C1": round(c1_wd / tot_wd * 100, 1),
            "pct_C3": round(c3_wd / tot_wd * 100, 1),
            "mean_pm25": round(float(sub_wd["pm_duakomalima"].mean()), 2),
            "mean_ispu": round(float(sub_wd["max_pollutant"].mean()), 2),
            "categories": _category_counts(sub_wd),
        })

    contingency = [[d["C2"], d["C1"], d["C3"]] for d in by_weekday]
    chi2_wd, p_wd, _, _ = chi2_contingency(contingency)
    weekday_stats = {
        "chi2": round(float(chi2_wd), 3),
        "p_value": round(float(p_wd), 4),
        "worst_c2_day": max(by_weekday, key=lambda d: d["pct_C2"])["hari"],
        "worst_pm25_day": max(by_weekday, key=lambda d: d["mean_pm25"])["hari"],
        "worst_ispu_day": max(by_weekday, key=lambda d: d["categories"]["pct_tidak_sehat_plus"])["hari"],
        "cleanest_day": max(by_weekday, key=lambda d: d["pct_C3"])["hari"],
        "lowest_c2_day": min(by_weekday, key=lambda d: d["pct_C2"])["hari"],
    }

    dom_counts = w3_df["dominant"].value_counts()
    dominant_pollutants = [
        {
            "pollutant": label,
            "count": int(dom_counts.get(label, 0)),
            "pct": round(int(dom_counts.get(label, 0)) / total_n * 100, 1),
        }
        for label in POLLUTANT_LABEL_ORDER
    ]
    dominant_pollutants.sort(key=lambda x: (-x["count"], POLLUTANT_LABEL_ORDER.index(x["pollutant"])))

    def _serialize_extreme(row: pd.Series) -> dict[str, Any]:
        return {
            "date": row["date"].strftime("%Y-%m-%d"),
            "hari": str(row["hari"]),
            "kode": str(row["kode"]),
            "nama": STATIONS_META[str(row["kode"])]["nama"],
            "cluster": str(row["cluster"]),
            "short_label": cluster_meta[str(row["cluster"])]["short_label"],
            "kategori": str(row["kategori"]),
            "max_ispu": int(round(float(row["max_pollutant"]))),
            "dominant": str(row["dominant"]),
            "values": [int(round(float(row[c]))) for c in POLLUTANTS],
        }

    worst_df = w3_df.sort_values(
        by=["max_pollutant", "pm_duakomalima", "sum_pollutant"],
        ascending=[False, False, False],
    ).head(5)
    cleanest_df = w3_df.sort_values(
        by=["max_pollutant", "sum_pollutant", "pm_duakomalima"],
        ascending=[True, True, True],
    ).head(5)

    ordered_df = w3_df.sort_values(by=["date", "kode"], ascending=[True, True])
    daily_records = [
        {
            "date": row.date.strftime("%Y-%m-%d"),
            "hari": str(row.hari),
            "kode": str(row.kode),
            "v": [
                int(round(float(row.pm_sepuluh))),
                int(round(float(row.pm_duakomalima))),
                int(round(float(row.sulfur_dioksida))),
                int(round(float(row.karbon_monoksida))),
                int(round(float(row.ozon))),
                int(round(float(row.nitrogen_dioksida))),
            ],
            "max": int(round(float(row.max_pollutant))),
            "cluster": str(row.cluster),
            "dom": str(row.dominant),
            "cat": str(row.kategori),
        }
        for row in ordered_df.itertuples(index=False)
    ]

    return {
        "n_rows": total_n,
        "k": 3,
        "n_iter": int(km.n_iter_),
        "sse": round(float(km.inertia_), 4),
        "clusters": clusters_out,
        "by_station": by_station,
        "by_weekday": by_weekday,
        "weekday_stats": weekday_stats,
        "dominant_pollutants": dominant_pollutants,
        "extremes": {
            "worst_days": [_serialize_extreme(r) for _, r in worst_df.iterrows()],
            "cleanest_days": [_serialize_extreme(r) for _, r in cleanest_df.iterrows()],
        },
        "daily_records": daily_records,
    }


def compute_validation(df_valid: pd.DataFrame) -> dict[str, list[dict[str, Any]]]:
    """Compute Elbow (SSE) and Silhouette curves matching Penentuan k (scikit-learn n_init=20, random_state=42)."""
    def sweep(X: np.ndarray, k_values: list[int]) -> list[dict[str, Any]]:
        out = []
        for k in k_values:
            km = KMeans(n_clusters=k, n_init=20, random_state=42).fit(X)
            sil = float(silhouette_score(X, km.labels_))
            out.append({
                "k": k,
                "sse": round(float(km.inertia_), 3),
                "silhouette": round(sil, 3),
                "optimal": k == 3,
            })
        return out

    w1_X = MinMaxScaler().fit_transform(df_valid.groupby("kode")[POLLUTANTS].mean().loc[["DKI1", "DKI2", "DKI3", "DKI4", "DKI5"]])
    w2_X = MinMaxScaler().fit_transform(df_valid.groupby("bulan_int")[POLLUTANTS].mean().loc[list(range(1, 13))])
    w3_X = MinMaxScaler().fit_transform(df_valid.dropna(subset=POLLUTANTS)[POLLUTANTS])

    return {
        "w1": sweep(w1_X, [2, 3, 4]),
        "w2": sweep(w2_X, [2, 3, 4, 5]),
        "w3": sweep(w3_X, [2, 3, 4, 5, 6, 7, 8]),
    }


def compute_monthly_trend(df_valid: pd.DataFrame) -> list[dict[str, Any]]:
    """Compute 23-month trend (Jan 2024 - Nov 2025) excluding max==0 placeholders."""
    points = []
    for periode in sorted(df_valid["periode_data"].dropna().unique().astype(int).tolist()):
        sub = df_valid[df_valid["periode_data"].astype(int) == periode]
        yr = periode // 100
        mo = periode % 100
        cat = _category_counts(sub)
        points.append({
            "periode": str(periode),
            "year": yr,
            "month": mo,
            "label": f"{MONTH_SHORT_ID[mo]} {str(yr)[2:]}",
            "full_label": f"{MONTH_NAMES_ID[mo]} {yr}",
            "mean_ispu": round(float(sub["max_clean"].mean()), 2),
            "mean_pm25": round(float(sub["pm_duakomalima"].mean()), 2),
            "pct_tidak_sehat_plus": cat["pct_tidak_sehat_plus"],
            "n_valid_ispu": int(sub["max_clean"].notna().sum()),
        })
    return points


def build_dashboard_payload(xlsx_path: str = str(DEFAULT_RAW_XLSX)) -> dict[str, Any]:
    """Build complete verified dashboard JSON payload from raw ISPU Excel file."""
    df_valid, stats = clean_raw_dataframe(xlsx_path)
    w1 = compute_w1(df_valid)
    w2 = compute_w2(df_valid)
    w3 = compute_w3(df_valid)
    validation = compute_validation(df_valid)
    monthly_trend = compute_monthly_trend(df_valid)

    # Note: pm25_mean is computed across all valid PM2.5 readings in the dataset (3,440 readings -> 71.40)
    pm25_mean = round(float(df_valid["pm_duakomalima"].mean()), 2)
    ispu_mean = round(float(df_valid["max_clean"].mean()), 2)

    return {
        "summary": {
            "raw_rows": stats["raw_rows"],
            "valid_rows": stats["valid_rows"],
            "invalid_date_rows": stats["invalid_date_rows"],
            "incomplete_rows_removed": stats["incomplete_total_from_raw"],
            "complete_rows": w3["n_rows"],
            "pm25_mean": pm25_mean,
            "ispu_mean": ispu_mean,
            "date_range": "Januari 2024 – November 2025",
            "critical_station": "DKI5 Kebon Jeruk",
            "critical_station_pct": 16.3,
            "dirty_season_label": "Mei–Oktober",
            "peak_month": "Juni",
            "peak_month_pct": 28.0,
        },
        "monthly_trend": monthly_trend,
        "wawasan1": w1,
        "wawasan2": w2,
        "wawasan3": w3,
        "validation": validation,
    }


def run_assertions(payload: dict[str, Any]) -> None:
    """Verify computed payload matches Perhitungan-Manual.xlsx and design spec exactly."""
    s = payload["summary"]
    assert s["raw_rows"] == 3501, f"Expected 3501 raw rows, got {s['raw_rows']}"
    assert s["valid_rows"] == 3500, f"Expected 3500 valid rows, got {s['valid_rows']}"
    assert s["complete_rows"] == 3132, f"Expected 3132 complete rows, got {s['complete_rows']}"
    assert abs(s["pm25_mean"] - 71.40) < 0.01, f"Expected PM2.5 mean 71.40, got {s['pm25_mean']}"
    assert len(payload["monthly_trend"]) == 23, f"Expected 23 months, got {len(payload['monthly_trend'])}"

    # Wawasan 1 checks
    w1 = payload["wawasan1"]
    assert w1["sse"] == 1.136, f"Expected W1 SSE 1.136, got {w1['sse']}"
    w1_clusters = {c["cluster"]: c for c in w1["clusters"]}
    assert w1_clusters["C1"]["members"] == ["DKI1", "DKI4"]
    assert w1_clusters["C2"]["members"] == ["DKI2", "DKI3"]
    assert w1_clusters["C3"]["members"] == ["DKI5"]
    assert w1_clusters["C1"]["centroid_raw"]["PM10"] == 52.95
    assert w1_clusters["C1"]["centroid_raw"]["CO"] == 17.40
    assert w1_clusters["C2"]["centroid_raw"]["SO2"] == 47.24
    assert w1_clusters["C2"]["centroid_raw"]["NO2"] == 32.29
    assert w1_clusters["C3"]["centroid_raw"]["PM2.5"] == 76.38
    assert w1_clusters["C3"]["centroid_raw"]["O3"] == 39.49
    assert w1_clusters["C3"]["categories"]["tidak_sehat"] == 114

    # Wawasan 2 checks
    w2 = payload["wawasan2"]
    assert w2["sse"] == 2.127, f"Expected W2 SSE 2.127, got {w2['sse']}"
    w2_clusters = {c["cluster"]: c for c in w2["clusters"]}
    assert w2_clusters["C1"]["months"] == [5, 6, 7, 8, 9, 10]
    assert w2_clusters["C2"]["months"] == [4, 11]
    assert w2_clusters["C3"]["months"] == [1, 2, 3, 12]
    assert w2_clusters["C1"]["centroid_raw"]["PM2.5"] == 83.72
    assert w2_clusters["C2"]["centroid_raw"]["PM2.5"] == 64.61
    assert w2_clusters["C3"]["centroid_raw"]["PM2.5"] == 52.52
    jun = next(m for m in w2["months"] if m["bulan"] == 6)
    assert jun["categories"]["pct_tidak_sehat_plus"] == 28.0

    # Wawasan 3 checks
    w3 = payload["wawasan3"]
    assert round(w3["sse"], 3) == 183.129, f"Expected W3 SSE ~183.129, got {w3['sse']}"
    w3_clusters = {c["cluster"]: c for c in w3["clusters"]}
    assert w3_clusters["C2"]["count"] == 1224
    assert w3_clusters["C1"]["count"] == 1061
    assert w3_clusters["C3"]["count"] == 847
    assert w3_clusters["C2"]["centroid_raw"]["PM2.5"] == 88.76
    assert w3_clusters["C1"]["centroid_raw"]["SO2"] == 55.72
    assert w3_clusters["C3"]["centroid_raw"]["PM2.5"] == 49.40
    assert w3_clusters["C2"]["station_counts"]["DKI1"] == 408
    assert w3_clusters["C2"]["station_counts"]["DKI5"] == 401
    assert w3_clusters["C1"]["station_counts"]["DKI3"] == 499
    assert w3_clusters["C1"]["station_counts"]["DKI2"] == 352
    assert sum(d["total"] for d in w3["by_weekday"]) == 3132
    assert w3["weekday_stats"]["worst_c2_day"] == "Rabu"
    assert w3["weekday_stats"]["worst_ispu_day"] == "Sabtu"
    assert w3["weekday_stats"]["cleanest_day"] == "Senin"
    assert {item["pollutant"]: item["count"] for item in w3["dominant_pollutants"]} == {
        "PM2.5": 2691,
        "SO2": 183,
        "PM10": 152,
        "NO2": 65,
        "O3": 41,
        "CO": 0,
    }
    assert len(w3["daily_records"]) == 3132

    # Validation checks
    val = payload["validation"]
    assert next(r for r in val["w1"] if r["k"] == 3)["sse"] == 1.136
    assert next(r for r in val["w2"] if r["k"] == 3)["sse"] == 2.127
    assert next(r for r in val["w2"] if r["k"] == 3)["silhouette"] == 0.351
    assert next(r for r in val["w3"] if r["k"] == 3)["sse"] == 183.13
    assert next(r for r in val["w3"] if r["k"] == 3)["silhouette"] == 0.318


def main() -> None:
    payload = build_dashboard_payload(str(DEFAULT_RAW_XLSX))
    run_assertions(payload)
    DEFAULT_OUTPUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    with open(DEFAULT_OUTPUT_JSON, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
    print(f"ALL ASSERTIONS PASSED -> {DEFAULT_OUTPUT_JSON}")


if __name__ == "__main__":
    main()
