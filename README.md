<div align="center">

  <!-- Dinamik yoziluvchi SVG Sarlavha -->
  <a href="https://davronbek-m.github.io/markdown-live-previiuw/">
    <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=700&size=28&duration=3000&pause=1000&color=2F81F7¢er=true&vCenter=true&width=650&lines=📝+Markdown+Live+Preview;🚀+GitHub+README.md+Pro+Editor;⚡+Oflayn+PWA+%26+Mermaid+Qo'llab-quvvatlovi" alt="Typing SVG" />
  </a>

  <p align="center">
    <strong>GitHub loyihalaringiz uchun professional <code>README.md</code>, <code>LICENSE</code> va <code>About</code> ma'lumotlarini real vaqtda yaratuvchi all-in-one veb-muharrir.</strong>
  </p>

  <!-- Asosiy Nishonchalar (Badges) -->
  <p align="center">
    <a href="https://davronbek-m.github.io/markdown-live-previiuw/">
      <img src="https://img.shields.io/badge/🌐_JONLI_SAYT-OCHISH-2f81f7?style=for-the-badge&logo=githubpages&logoColor=white" alt="Live Demo" />
    </a>
    <a href="#-ornatish-va-ishga-tushirish">
      <img src="https://img.shields.io/badge/PWA-OFFLINE_TAYYOR-2ea043?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA Ready" />
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/LITSENZIYA-MIT-orange?style=for-the-badge" alt="MIT License" />
    </a>
  </p>

  <!-- Tezkor Navigatsiya -->
  <p align="center">
    <a href="#-asosiy-imkoniyatlar">Imkoniyatlar</a> •
    <a href="#-tizim-arxitekturasi">Arxitektura</a> •
    <a href="#-klaviatura-yorliqlari">Qisqa tugmalar</a> •
    <a href="#-ornatish-va-ishga-tushirish">O'rnatish</a>
  </p>

  <br />

  <!-- Asosiy Preview Banner (Dark/Light moslashuvchan) -->
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/preview-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="assets/preview-light.png">
    <img alt="Markdown Live Preview Interfeysi" src="assets/preview-dark.png" width="95%" style="border-radius: 12px; border: 1px solid #30363d;">
  </picture>

</div>

---

## 🎯 Nima uchun aynan ushbu muharrir?

Ko‘pchilik Markdown muharrirlar oddiy matnni ko‘rsatish bilan cheklanadi. **Markdown Live Preview** esa aynan **GitHub ekotizimi** uchun maxsus ishlab chiqilgan bo‘lib, repozitoriy yaratishdagi barcha rutinalarni avtomatlashtiradi:

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>⚡ Jonli GitHub Ko‘rinishi</h3>
      <p>Yozilgan har bir belgi soniyaning ulushida haqiqiy <code>github-markdown-css</code> uslubida aks etadi. Kod bloklari <b>Highlight.js</b> orqali avtomatik ranglanadi.</p>
    </td>
    <td width="50%" valign="top">
      <h3>🧰 Built-in Repo Kit</h3>
      <p>Alohida saytlarga kirishga hojat yo‘q: ichki <b>Shields.io Badge Generator</b>, <b>MIT License</b> yaratuvchisi va <b>About/Topics</b> generatori bir joyda.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📊 Diagramma va Formulalar</h3>
      <p><b>Mermaid.js</b> yordamida blok-sxemalar chizing va <b>KaTeX</b> orqali murakkab matematik formulalarni (<code>$E=mc^2$</code>) qo‘shing.</p>
    </td>
    <td width="50%" valign="top">
      <h3>📴 100% Oflayn PWA</h3>
      <p><b>Service Worker</b> keshlash texnologiyasi tufayli bir marta ochilganidan so‘ng internetsiz ham kompyuter va telefonda ilova sifatida ishlaydi.</p>
    </td>
  </tr>
</table>

---

## ✨ Asosiy imkoniyatlar

- **🎨 5 ta Tayyor Professional Shablon:**
  - `🚀 Standart Loyiha` — Open-source va veb-ilovalar uchun
  - `🤖 Telegram Bot / API` — Bot buyruqlari va `.env` sozlamalari bilan
  - `👤 GitHub Profil README` — Dasturchi portfoliosi uchun
  - `📦 Kutubxona / Paket` — `npm`/`pip` va API hujjatlar uchun
  - `📄 Minimalistik` — Ixcham skriptlar uchun
- **🔔 GitHub Alerts (Callouts):** `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]` va `> [!CAUTION]` bloklarini asliy GitHub dizaynida ko‘rsatish.
- **📑 Avtomatik Mundarija (TOC):** Hujjatdagi barcha sarlavhalarni tahlil qilib, bir bosishda havolali mundarija yasash.
- **🖥️ Moslashuvchan Ish Maydoni:** `Split`, `Editor` va `Preview` rejimlari, oyna chegarasini surish (*Resizable Pane*) hamda chalg‘ituvchi panellarsiz **Zen Mode**.
- **💾 Ko‘p formatli Import va Eksport:** `.md` fayllarni *Drag & Drop* orqali yuklash, bir nechta qoralamalarni saqlash hamda `.md`, `.html` yoki `PDF` ko‘rinishida yuklab olish.

---

## 🏗️ Tizim Arxitekturasi

Muharrirning ichki ishlash mexanizmi (ushbu chizma aynan **Mermaid.js** orqali yaratilgan):

```mermaid
graph LR
    A[✍️ Markdown Kiritish] --> B{Marked.js Parser}
    B --> C[🛡️ DOMPurify Xavfsizlik Filtri]
    C --> D[🎨 GitHub CSS Render]
    C --> E[📊 Mermaid.js Diagrammalar]
    C --> F[∑ KaTeX Formulalar]
    D & E & F --> G[👁️ Jonli GitHub Ko'rinishi]
    A -.-> H[(💾 LocalStorage & PWA Cache)]
