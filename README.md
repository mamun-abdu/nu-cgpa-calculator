# NU CGPA Calculator

A GPA and CGPA calculator for National University, Bangladesh students. It runs in the browser, works offline once opened, and keeps your grades on your own device.

**Open it:** https://mamun-abdu.github.io/nu-cgpa-calculator/

<p align="center">
  <img src="screenshots/desktop.png" width="620" alt="Desktop view with Statistics Honours courses and the CGPA panel">
  <img src="screenshots/mobile.png" width="190" alt="Mobile view in dark mode with the bottom tab bar">
</p>

## Programmes

- **Honours:** 32 departments, with the 2013–14 and 2024–25 syllabi.
- **Masters** and **Preliminary to Masters.**
- **Degree (Pass):** B.A., B.S.S., B.B.S. and B.Sc., using the credit layout from NU's 2013–14 regulation.
- **Professional:** CSE and ECE with their full course lists, plus editable templates for BBA, B.Ed, MBA and LL.B.

## What you can do

- Tap a grade for each course and watch the CGPA update. You can type marks instead, or paste a result table from results.nu.ac.bd.
- Use **Quick** if you already know your yearly or semester GPAs.
- See what GPA you need on your remaining credits to reach a target.
- Try out improvement exams and see how much they would move your CGPA.
- Save a result card as an image, or print a summary.
- Switch between English and Bangla, and back up your grades to a file.

Course lists and credit totals come from NU's own syllabus files. [SOURCES.md](SOURCES.md) lists each one and what couldn't be verified.

This is an unofficial tool. Your NU marksheet is the final word.

## Running it locally

```bash
npm start      # http://localhost:8080
npm test
npm run verify
```

## License

MIT. See [LICENSE](LICENSE).
