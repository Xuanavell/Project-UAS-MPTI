"""
SiagaGempa Jateng — Entry Point Deploy Streamlit Community Cloud (SKPL-SC-08 Rev. B)

Cara menjalankan lokal:
    streamlit run streamlit_app.py

Cara deploy ke Streamlit Community Cloud (https://share.streamlit.io):
    1. Push seluruh folder proyek ini ke repository GitHub.
    2. Pilih repository tersebut di share.streamlit.io.
    3. Isi Main file path: streamlit_app.py
    4. Klik Deploy.
"""

from __future__ import annotations

import base64
import json
import re
import urllib.request
from pathlib import Path
from typing import Any

import streamlit as st
import streamlit.components.v1 as components

BASE_DIR = Path(__file__).resolve().parent

BMKG_ENDPOINTS = {
    "autogempa": "https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json",
    "gempaterkini": "https://data.bmkg.go.id/DataMKG/TEWS/gempaterkini.json",
    "gempadirasakan": "https://data.bmkg.go.id/DataMKG/TEWS/gempadirasakan.json",
}

JS_LOAD_ORDER = [
    "js/ui/icons.js",
    "js/data/titikKumpulData.js",
    "js/data/bmkgFallbackData.js",
    "js/data/mitigasiData.js",
    "js/data/edukasiData.js",
    "js/storage/localDb.js",
    "js/entities/models.js",
    "js/controllers/GempaController.js",
    "js/controllers/AlertController.js",
    "js/controllers/EvakuasiController.js",
    "js/controllers/MitigasiController.js",
    "js/controllers/EdukasiController.js",
    "js/controllers/ProfilController.js",
    "js/controllers/SafetyController.js",
    "js/app.js",
]


def _read_text(rel_path: str) -> str:
    path = BASE_DIR / rel_path
    if not path.exists():
        return ""
    return path.read_text(encoding="utf-8")


def _safe_inline_js(code: str) -> str:
    return re.sub(r"</script", r"<\/script", code, flags=re.IGNORECASE)


def _safe_json_js(data: Any) -> str:
    return json.dumps(data, ensure_ascii=False).replace("</", "<\\/")


@st.cache_data(ttl=60, show_spinner=False)
def fetch_bmkg_live() -> dict[str, Any]:
    """Menarik data terbuka resmi BMKG di sisi server Python (bebas CORS, cache 60 detik)."""
    result: dict[str, Any] = {}
    headers = {
        "User-Agent": "SiagaGempa-Jateng-Streamlit/1.0 (SKPL-SC-08)",
        "Accept": "application/json",
    }
    for key, url in BMKG_ENDPOINTS.items():
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=5) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
                parsed = json.loads(raw)
                if isinstance(parsed, dict) and "Infogempa" in parsed:
                    result[key] = parsed
        except Exception:
            # Jika BMKG tidak dapat dijangkau, aplikasi otomatis memakai dataset fallback lokal
            continue
    return result


@st.cache_data(show_spinner=False)
def load_static_assets() -> tuple[str, str, str, str, str]:
    """Memuat file HTML, CSS, JS, ikon SVG, dan mockup sekali dari disk."""
    index_html = _read_text("index.html")
    css_text = _read_text("css/styles.css")
    mockup_html = _read_text("mockup.html")
    icon_svg = _read_text("assets/icon.svg")
    icon_data_uri = (
        "data:image/svg+xml;base64,"
        + base64.b64encode(icon_svg.encode("utf-8")).decode("ascii")
        if icon_svg
        else ""
    )

    body_match = re.search(r"<body[^>]*>(.*)</body>", index_html, flags=re.DOTALL | re.IGNORECASE)
    body_html = body_match.group(1) if body_match else ""
    # Hapus tag <script src="..."> lokal karena akan di-inline langsung
    body_html = re.sub(
        r'<script[^>]+src=["\'][^"\']+["\'][^>]*>\s*</script>',
        "",
        body_html,
        flags=re.IGNORECASE,
    )

    js_bundle_parts = []
    for rel in JS_LOAD_ORDER:
        content = _read_text(rel)
        if content:
            js_bundle_parts.append(f"\n/* ===== {rel} ===== */\n{_safe_inline_js(content)}")
    js_bundle = "\n".join(js_bundle_parts)

    return body_html, css_text, js_bundle, icon_data_uri, mockup_html


def build_app_html(bmkg_live: dict[str, Any]) -> str:
    """Merakit seluruh aplikasi PWA SiagaGempa menjadi satu dokumen HTML mandiri untuk Streamlit."""
    body_html, css_text, js_bundle, icon_data_uri, mockup_html = load_static_assets()

    if icon_data_uri:
        body_html = body_html.replace("./assets/icon.svg", icon_data_uri)
        js_bundle = js_bundle.replace("./assets/icon.svg", icon_data_uri)

    bootstrap_vars = (
        "window.__STREAMLIT_MODE__ = true;\n"
        f"window.__STREAMLIT_BMKG_LIVE__ = {_safe_json_js(bmkg_live)};\n"
        f"window.__STREAMLIT_MOCKUP_HTML__ = {_safe_json_js(mockup_html)};\n"
    )

    return f"""<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SiagaGempa Jateng — Informasi & Peringatan Dini Gempa BMKG</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="" />
  <style>
{css_text}
  </style>
</head>
<body>
{body_html}
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin=""></script>
  <script>
{bootstrap_vars}
{js_bundle}
  </script>
</body>
</html>
"""


def main() -> None:
    st.set_page_config(
        page_title="SiagaGempa Jateng — Informasi & Peringatan Dini Gempa BMKG",
        layout="wide",
        initial_sidebar_state="collapsed",
    )

    # Hilangkan padding & chrome bawaan Streamlit agar aplikasi tampil penuh dan rapi
    st.markdown(
        """
        <style>
          header[data-testid="stHeader"] { display: none; }
          footer { display: none; }
          #MainMenu { visibility: hidden; }
          .stApp, section[data-testid="stMain"] { background: #f5f7fa; }
          section[data-testid="stMain"] .block-container {
            padding: 0 !important;
            max-width: 100% !important;
          }
          div[data-testid="stElementContainer"] {
            margin: 0 !important;
          }
          iframe {
            display: block;
            width: 100% !important;
            height: 100vh !important;
            min-height: 760px;
            border: none !important;
          }
        </style>
        """,
        unsafe_allow_html=True,
    )

    bmkg_live = fetch_bmkg_live()
    app_html = build_app_html(bmkg_live)
    components.html(app_html, height=900, scrolling=True)


if __name__ == "__main__":
    main()
