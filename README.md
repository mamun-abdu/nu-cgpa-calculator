# NU CGPA Calculator

Mobile-first, installable offline PWA GPA & CGPA calculator for **National University, Bangladesh** — supporting **32 official departments** across Honours (2013–14 to 2023–24 & 2024–25+ new syllabus), CSE 2017–18+, Masters, Preliminary to Masters, and Custom / Degree Pass.

**Live app:** https://mamun-abdu.github.io/nu-cgpa-calculator/

## Highlights (v3.0.0)
- **Installable Mobile App Shell (PWA)**: Offline Service Worker (`sw.js`), `manifest.webmanifest`, crisp PNG/maskable icons, self-hosted Plus Jakarta Sans + JetBrains Mono fonts, Lucide SVG icons, and mobile bottom navigation (`Year GPA`, `Cumulative`, `Target`, `Scale`).
- **Guided Bangladeshi NU Flow**: Pick **Programme → Department → Session** (real NU sessions `2025–26` down to `2013–14` automatically map to the right official syllabus) → **Year GPA** or **Cumulative CGPA**.
- **Paste Official NU Result**: Copy-paste your marksheet table from `results.nu.ac.bd` to auto-fill grades by course code 100% locally.
- **Cumulative Yes/No Toggle**: Already know your yearly GPAs? Enter them for instant credit-weighted CGPA; otherwise roll up live from your course grades.
- **Target CGPA Solver & Save as PDF**: Solve required GPA for First Class (3.00), 3.25, 3.50, 3.75, or custom targets, and print/save a crisp A4 PDF transcript for any single year or cumulative degree.

## Development & Verification
```bash
npm test       # 40 unit, syllabus-total, session-mapping & result-parser tests
npm run verify # Strict CSP, zero inline scripts, PWA manifest/SW, fonts & icons check
```
