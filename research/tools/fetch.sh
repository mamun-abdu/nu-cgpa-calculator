#!/usr/bin/env bash
# Downloads NU's official syllabus files and converts them so build_data.py can read them.
# Needs: curl, unzip, LibreOffice (soffice), poppler (pdftotext), python3 + python-docx.
set -euo pipefail
cd "$(dirname "$0")/.."
R=$(pwd)

mkdir -p hons1314 masters new2024/raw new2024/txt
for y in 1st 2nd 3rd 4th; do
  curl -sL -o "hons1314/${y}.zip" "https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/${y}%20Year%20Honours%20Syllabus%202013-2014.zip"
done
n=0; for y in 1st 2nd 3rd 4th; do n=$((n+1)); mkdir -p "hons1314/y$n" "hons1314/docx/y$n"; unzip -o -q "hons1314/${y}.zip" -d "hons1314/y$n"; done
for n in 1 2 3 4; do find "hons1314/y$n" -name '*.doc' -print0 | xargs -0 soffice --headless --convert-to docx --outdir "hons1314/docx/y$n" >/dev/null; done

curl -sL -o masters/masters-final-2013-14.zip "https://www.nu.ac.bd/uploads/2018/01/2-Masters-Final-2013-14pub_date_14122015.zip"
unzip -o -q masters/masters-final-2013-14.zip -d masters/final
mkdir -p masters/src masters/docx
find masters/final -type f \( -name '*.doc' -o -name '*.docx' \) ! -name '~*' | while read -r f; do
  g=$(basename "$(dirname "$f")"); cp "$f" "masters/src/${g}__$(basename "$f")"; done
(cd masters/src && soffice --headless --convert-to docx --outdir ../docx ./*.doc >/dev/null; cp ./*.docx ../docx/ 2>/dev/null || true)

curl -sL -o honours.html https://www.nu.ac.bd/syllabus-honours.php
while read -r l; do
  [ -z "$l" ] && continue
  url="https://www.nu.ac.bd/$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$l")"
  curl -sL -o "new2024/raw/$(basename "$l")" "$url"
done < new2024/links.txt
for f in new2024/raw/*.pdf; do pdftotext -layout "$f" "new2024/txt/$(basename "${f%.pdf}").txt"; done
(cd new2024/raw && soffice --headless --convert-to "txt:Text (encoded):UTF8" --outdir ../txt ./*.docx >/dev/null || true)

# Preliminary to Masters (all departments, effective 2016-17)
mkdir -p prelim/ex prelim/pdf prelim/txt
curl -sL -o prelim/prelim-2016-17.zip "https://www.nu.ac.bd/uploads/2018/01/Preliminary-to-Masters-Syllabus-2016-2017-20-04-16.zip"
unzip -o -q prelim/prelim-2016-17.zip -d prelim/ex
find prelim/ex -name '*.pdf' | while read -r f; do
  g=$(basename "$(dirname "$f")" | sed 's/Preliminary to Master *of //;s/ /_/g'); cp "$f" "prelim/pdf/${g}__$(basename "$f" | sed 's/^[0-9]*\. *//')"; done
for f in prelim/pdf/*.pdf; do pdftotext -layout "$f" "prelim/txt/$(basename "${f%.pdf}").txt"; done

# CSE Honours 2017-18 syllabus (typed into build_data.py by hand; downloaded here so it can be re-checked)
mkdir -p cse/pdf
curl -sL -o cse/cse-hons-2017-18.zip "https://www.nu.ac.bd/uploads/2018/Computer%20Science%20and%20Engineering,%20CSE%20(Hon's)%20Syllabus%202017-2018.zip"
unzip -o -q -j cse/cse-hons-2017-18.zip -d cse/pdf
for f in cse/pdf/*.pdf; do pdftotext -layout "$f" "${f%.pdf}.txt"; done

python3 tools/dump_tables.py >/dev/null
python3 tools/parse.py >/dev/null
python3 tools/parse_2024.py >/dev/null
python3 tools/parse_prelim.py >/dev/null
echo "Done. Now run: npm run build:data"
