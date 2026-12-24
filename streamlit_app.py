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

# Penyesuaian khusus agar layout terkunci penuh di dalam viewport Streamlit (Web & HP)
# tanpa mengubah tampilan/desain aplikasi.
STREAMLIT_EMBED_CSS = """
  html, body {
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0 !important;
    overflow: hidden !important;
    overscroll-behavior: none;
  }

  .app-layout {
    width: 100%;
    height: 100dvh;
    height: 100%;
    display: flex;
    overflow: hidden;
  }

  /* Sidebar kiri diam di tempat (Web) */
  .side-nav {
    position: relative !important;
    top: auto;
    bottom: auto;
    left: auto;
    height: 100%;
    flex-shrink: 0;
    overflow-y: auto;
  }

  /* Area kanan: header diam di atas, hanya konten utama yang bisa di-scroll */
  .main-area {
    margin-left: 0 !important;
    flex: 1;
    min-width: 0;
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .site-header {
    position: relative !important;
    flex-shrink: 0;
    width: 100%;
  }

  .offline-bar {
    flex-shrink: 0;
  }

  .page-container {
    flex: 1;
    width: 100%;
    max-width: 100% !important;
    margin: 0 !important;
    padding: 22px 24px 36px !important;
    overflow-y: auto;
    overflow-x: hidden;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
  }

  /* Membatasi lebar konten di layar lebar agar tetap rapi seperti desain asli */
  .page-container > * {
    max-width: 1080px;
    margin-left: auto;
    margin-right: auto;
  }

  @media (max-width: 900px) {
    .side-nav {
      display: none !important;
    }
    .page-container {
      padding: 14px 12px 80px !important;
    }
    .mobile-nav {
      position: fixed !important;
      bottom: 0;
      left: 0;
      right: 0;
      display: grid !important;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      padding: 6px 2px !important;
      height: 60px;
      align-items: center;
      background: #ffffff;
      border-top: 1px solid #dfe4ea;
      z-index: 60;
    }
    .mobile-nav button {
      min-width: 0 !important;
      width: 100%;
      padding: 4px 1px !important;
      font-size: 0.64rem !important;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
"""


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

    # Saat pindah tab di dalam container scrollable, scroll kontainer konten ke atas (bukan window)
    scroll_patch = """
    (function() {
      const origScrollTo = window.scrollTo.bind(window);
      window.scrollTo = function(opts) {
        const scroller = document.getElementById('appView');
        if (scroller) scroller.scrollTo(opts);
        else origScrollTo(opts);
      };
    })();
    """

    bootstrap_vars = (
        "window.__STREAMLIT_MODE__ = true;\n"
        f"window.__STREAMLIT_BMKG_LIVE__ = {_safe_json_js(bmkg_live)};\n"
        f"window.__STREAMLIT_MOCKUP_HTML__ = {_safe_json_js(mockup_html)};\n"
        + scroll_patch
    )

    return f"""<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>SiagaGempa Jateng — Informasi & Peringatan Dini Gempa BMKG</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="" />
  <style>
{css_text}
{STREAMLIT_EMBED_CSS}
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

    # Kunci penuh halaman luar Streamlit dan pin iframe tepat seukuran layar (100vw x 100dvh)
    # agar tidak ada scroll ganda dan UI tidak ikut bergeser di desktop maupun HP.
    st.markdown(
        """
        <style>
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            height: 100dvh !important;
            overflow: hidden !important;
            overscroll-behavior: none !important;
            background: #f5f7fa !important;
          }
          header[data-testid="stHeader"],
          footer,
          #MainMenu,
          div[data-testid="stToolbar"],
          div[data-testid="stDecoration"],
          div[data-testid="stStatusWidget"] {
            display: none !important;
          }
          .stApp,
          [data-testid="stAppViewContainer"],
          [data-testid="stMain"],
          section.main,
          [data-testid="stMainBlockContainer"],
          .block-container {
            margin: 0 !important;
            padding: 0 !important;
            width: 100vw !important;
            max-width: 100vw !important;
            height: 100vh !important;
            height: 100dvh !important;
            overflow: hidden !important;
            background: #f5f7fa !important;
          }
          [data-testid="stVerticalBlock"],
          [data-testid="stElementContainer"],
          [data-testid="stHtml"] {
            margin: 0 !important;
            padding: 0 !important;
            gap: 0 !important;
            width: 100% !important;
            height: 100% !important;
          }
          iframe,
          [data-testid="stIFrame"] {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            height: 100dvh !important;
            min-height: 0 !important;
            max-height: 100dvh !important;
            border: none !important;
            margin: 0 !important;
            padding: 0 !important;
            display: block !important;
            z-index: 99999 !important;
          }
        </style>
        """,
        unsafe_allow_html=True,
    )

    bmkg_live = fetch_bmkg_live()
    app_html = build_app_html(bmkg_live)
    components.html(app_html, height=800, scrolling=False)


if __name__ == "__main__":
    main()
