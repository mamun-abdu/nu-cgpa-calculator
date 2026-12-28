# Sources

Everything the calculator knows about courses, credits and grading comes from files published by National University, Bangladesh. This page lists those files, what was taken from each, and where we had to make a judgement call.

Checked on 27 November 2026 (Asia/Dhaka).

## Grading and CGPA rules

| What | Source |
|---|---|
| Letter grades and grade points (80% and above = A+ = 4.00, down to below 40% = F = 0.00) | [Hon_consolidated_result_rule.pdf](https://results.nu.ac.bd/Hon_consolidated_result_rule.pdf) on results.nu.ac.bd, and section 12 of the [Honours regulation (revised 2009-10)](https://www.nu.ac.bd/uploads/2017/09/Bachelor-of-Honours-DegreeRevised-Regulation-2009-10.pdf), which says NU follows the UGC uniform grading system |
| GPA = earned points ÷ credits for the year; CGPA = all earned points ÷ all credits | Same two files. The results PDF has a full worked example (93 ÷ 28 = 3.32 ... 464.5 ÷ 128 = 3.63). That example is one of the unit tests. |
| A grade below D earns no credit (F) and no CGPA is shown while an F is outstanding | Results PDF footnote and regulation section 14 |
| Minimum CGPA 2.00 for the degree; 3.75 to 4.00 is awarded "with distinction" | Honours regulation, section 18 |
| Masters and Preliminary to Masters are one-year programmes, each with its own CGPA; MA/MSS/MBA = 32 credits, MSc = 36 credits | [Masters programme regulation](https://www.nu.ac.bd/uploads/2018/01/1The-Masters-Program-Regulation_pub_date_05042016.pdf): course structure tables and section 14 (CGPA) |

The regulations are typed in a legacy Bangla font (Bijoy/SutonnyMJ), so a copy-paste of them looks garbled. The numbers and English terms in them are clear.

## Honours, 2013-14 syllabus (sessions 2013-14 to 2023-24)

NU's [Honours syllabus page](https://www.nu.ac.bd/syllabus-honours.php) lists the 2013-14 syllabus as four all-subject ZIP files of Word documents, one per year. Each department's course table ("Year wise papers and marks distribution") was read from these:

- 1st year: https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/1st%20Year%20Honours%20Syllabus%202013-2014.zip
- 2nd year: https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/2nd%20Year%20Honours%20Syllabus%202013-2014.zip
- 3rd year: https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/3rd%20Year%20Honours%20Syllabus%202013-2014.zip
- 4th year: https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/4th%20Year%20Honours%20Syllabus%202013-2014.zip

**Verified (all four years): 31 departments.** Accounting, Anthropology, Arabic, Bangla, Biochemistry and Molecular Biology, Botany, Chemistry, Computer Science and Engineering, Economics, English, Environmental Science, Finance and Banking, Geography and Environment, History, Home Economics, Islamic History and Culture, Islamic Studies, Library and Information Science, Management, Marketing, Mathematics, Philosophy, Physics, Political Science, Psychology, Sanskrit, Social Work, Sociology, Soil Science, Statistics, Zoology.

**Manual entry:** Pali. It is not in the 2013-14 ZIPs (checked both the files above and the second copy at `uploads/2017/09/3_1st-Year-Honours-Syllabus-2013-14.zip`). NU's pages only link a Pali syllabus "effective from the session 2009-2010" ([1st](https://www.nu.ac.bd/uploads/2018/Pali%201st%20year.pdf), [2nd](https://www.nu.ac.bd/uploads/2017/09/66_Pali-2nd-year.pdf), [3rd year](https://www.nu.ac.bd/uploads/2017/09/67_Pali-3rd-year.pdf)). Those use the old 4-digit course codes (1452, 1453 ...), not the 6-digit codes of the 2013-14 syllabus, so we can't tell whether they match a 2013-14 to 2023-24 marksheet. We left them out rather than guess.

**CSE:** the 2013-14 tables are kept for sessions 2013-14 to 2016-17. NU later published a separate CSE syllabus effective from 2017-18 (next section), and the app offers it as its own session choice for CSE only.

"Verified" means: every course code, title, marks and credits value is copied from the official table, and the year's credits (and marks, where printed) add up exactly to the table's own "Total" row. The build script refuses any year that doesn't add up. You can rerun it with `npm run build:data`.

That one syllabus covers every session up to 2023-24 because NU's page lists no other Honours syllabus between 2013-14 and 2024-25. An earlier deep check for Statistics confirmed this. For other departments it rests on the same page listing; an unpublished circular could still have changed something.

## Honours CSE, 2017-18 syllabus (sessions 2017-18 to 2023-24)

Source: [Computer Science and Engineering, CSE (Hon's) Syllabus 2017-2018.zip](https://www.nu.ac.bd/uploads/2018/Computer%20Science%20and%20Engineering,%20CSE%20(Hon's)%20Syllabus%202017-2018.zip), linked from NU's [professional programmes syllabus page](https://www.nu.ac.bd/syllabus-professionals.php). Four PDFs dated 15 Sep 2019, each "Effective from the Session: 2017-2018".

**Verified: all four years.** Every semester matches the PDF's own "Total Credits in ... Semester" row: 18 + 16.5, 18 + 16.5, 16.5 + 16.5, 18 + 18 (34.5, 34.5, 33 and 36 credit hours). Credit hours only, like the 2013-14 CSE tables. Semester 8 has "Optional Course (any one)" and "Optional Course Lab (Any one)", 14 of each. The Pattern Recognition Lab code is printed as 245034 (all the others are 5402xx); it is kept exactly as printed.

NU lists no other CSE Honours syllabus between this one and 2024-25, and no 2024-25 CSE syllabus at all yet, so CSE 2024-25 is manual entry.

## Honours, new syllabus (sessions 2024-25 onward)

NU has published 1st-year syllabi (dated 12 Nov 2025) and 2nd-year syllabi (Oct 2026) for most departments. 3rd and 4th year are not out yet, so those years are manual entry for everyone.

A table was added only when it matched the official total exactly. Most were read by the parser. Twenty-one had merged "or" cells, "any two sets" / "any three" headings or Group A/B routes, so they were typed out by hand from the PDF and total-checked the same way (`HAND2024` in `research/tools/build_data.py`). The rest stay as manual entry for now. 31 departments, 50 department-years:

| Department | 1st year | 2nd year |
|---|---|---|
| Accounting | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BBA_Honours/Accounting_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Accounting_Session-2024%E2%80%932025.pdf) |
| Anthropology | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSS_Honours/Anthropology_First_Year_Pub_Date_12112025.pdf) | manual |
| Arabic | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Arabic_First_Year_Pub_Date_12112025.pdf) | manual |
| Bangla | manual | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Bangla_Session-2024%E2%80%932025.docx) |
| Biochemistry and Molecular Biology | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Biochemistry_and_Molecular_Biology_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Biochemistry_Session-2024%E2%80%932025.pdf) |
| Botany | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Botany_First_Year_Pub_Date_12112025.pdf) | manual |
| Chemistry | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Chemistry_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Chemistry_Session-2024%E2%80%932025.pdf) (credits; see note 17) |
| Economics | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSS_Honours/Economics_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Economics_Session-2024%E2%80%932025.pdf) |
| English | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/English_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_English_Session-2024%E2%80%932025.pdf) |
| Environmental Science | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Environment_Science_First_Year_Pub_Date_12112025.pdf) | manual |
| Finance and Banking | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BBA_Honours/Finance_and_Banking_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Finance-and-Banking_Session-2024%E2%80%932025.pdf) |
| Geography and Environment | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Geography_and_Environment_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/bachelor-of-science-honours-second-year-2024%E2%80%932025-geography-and-environment.pdf) |
| History | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/History_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_History_Session-2024%E2%80%932025.pdf) |
| Home Economics | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Home_Economics_First_Year_Pub_Date_12112025.pdf) | manual |
| Islamic History and Culture | manual | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/honours-second-year-2024%E2%80%932025-Islamic-History-and-Culture.pdf) |
| Islamic Studies | manual | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/honours-second-year-2024%E2%80%932025-Islamic-studies.pdf) |
| Library and Information Science | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Library_Science_First_Year_Pub_Date_12112025.pdf) | manual |
| Management | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BBA_Honours/Management_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Management_Session-2024%E2%80%932025.pdf) |
| Marketing | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BBA_Honours/Marketing_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Marketing_Session-2024%E2%80%932025.pdf) |
| Mathematics | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Mathematics_Frist_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Mathematics_Session-2024%E2%80%932025.pdf) |
| Pali | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Pali_First_Year_Pub_Date_12112025.pdf) | manual |
| Philosophy | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Philosophy_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Philosophy_Session-2024%E2%80%932025.pdf) |
| Physics | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Physics_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Physics_Session-2024%E2%80%932025.pdf) |
| Political Science | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSS_Honours/Political_Science_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/honours-second-year-2024%E2%80%932025-Political_Science.pdf) |
| Psychology | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Psychology_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Psychology_Session-2024%E2%80%932025.pdf) |
| Sanskrit | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Sanskrit_First_Year_Pub_Date_12112025.pdf) | manual |
| Social Work | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSS_Honours/Social_Work_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/bachelor-of-social-sciences-honours-second-year-2024%E2%80%932025-social-work.pdf) |
| Sociology | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSS_Honours/NU_HONOURS_1ST_YEAR_SOCIOLOGY_SYLLABUS_FINAL_24.11.25.pdf) | manual |
| Soil Science | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Soil_Science_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Soil_Science_Session-2024%E2%80%932025.pdf) |
| Statistics | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Statistics_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Statistics_Session-2024%E2%80%932025.pdf) |
| Zoology | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BSc_Honours/Zoology_First_Year_Pub_Date_12112025.pdf) | [yes](https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Zoology_Session-2024%E2%80%932025.pdf) |

Every other department/year in the new syllabus: **manual entry** (layout the parser couldn't read safely and not yet typed by hand). The Social Work 1st-year PDF failed to download in the first pass; it downloaded fine on 27 Nov 2026 and is now in. NU has published no 2024-25 syllabus for Computer Science and Engineering, so CSE is manual entry for 2024-25.

## Masters (Final), 2013-14 syllabus

Source: https://www.nu.ac.bd/uploads/2018/01/2-Masters-Final-2013-14pub_date_14122015.zip (linked from https://www.nu.ac.bd/syllabus-masters.php). These tables give credits only, no marks.

**Verified: 31 departments.** Accounting, Anthropology, Arabic, Bangla, Biochemistry and Molecular Biology, Chemistry, Computer Science and Engineering, Economics, English, Environmental Science, Finance and Banking, Geography and Environment, History, Home Economics, Islamic History and Culture, Islamic Studies, Library and Information Science, Management, Marketing, Mathematics, Pali, Philosophy, Physics, Political Science, Psychology, Sanskrit, Social Work, Sociology, Soil Science, Statistics, Zoology.

Chemistry, Geography and Environment and Zoology were added in a second pass. Their tables list both a practical route and a thesis route, and the same file says which is which (see notes 15 and 16). Geography's file also prints marks (900), so marks are shown and checked for it.

**Manual entry:** Botany. Its table lists Practical (6), Thesis (6) and Viva-Voce (2) after 28 theory credits. That is 42, not the official 36, and unlike Chemistry, Geography and Zoology the file has no group rule or "Or" row saying which replaces which. We did not guess.

## Preliminary to Masters (syllabus effective from session 2016-17)

Source: [Preliminary-to-Masters-Syllabus-2016-2017-20-04-16.zip](https://www.nu.ac.bd/uploads/2018/01/Preliminary-to-Masters-Syllabus-2016-2017-20-04-16.zip), linked from NU's [Preliminary to Master's page](https://www.nu.ac.bd/preliminary-to-masters.php). One PDF per department, each "Effective from the Session: 2016-2017". The programme regulation is [here](https://www.nu.ac.bd/uploads/2018/01/1-Preliminary-to-Masters-Program-Regulation.pdf) (typed in the Bijoy font, like the other regulations).

`research/tools/parse_prelim.py` reads each course table; `build_data.py` checks that the rows add up to that file's own "Total" row. These tables give credits only, no marks.

**Verified: 30 departments.** Arts (36 credits): Arabic, Bangla, English, History, Islamic History and Culture, Islamic Studies, Library and Information Science, Pali, Philosophy, Sanskrit. Business (40): Accounting, Finance and Banking, Management, Marketing. Science (32): Biochemistry and Molecular Biology, Botany, Chemistry, Geography and Environment, Home Economics, Mathematics, Physics, Psychology, Soil Science, Statistics, Zoology; Computer Science (39). Social Science (36): Economics, Political Science, Social Work, Sociology.

**Manual entry:** Anthropology and Environmental Science (no file for them in the ZIP).

The ZIP is dated 2016-17. We found no newer Preliminary syllabus on NU's site, so it is used for all sessions from 2016-17; for earlier sessions, check your marksheet.

## Degree (Pass)

Source: [Bachelor of Pass Degree Regulation 2013-2014](https://www.nu.ac.bd/uploads/2018/01/Bachelor-of-Pass-Degree-Regulation-2013-2014.pdf), section 8.

| Programme | 1st year | 2nd year | 3rd year | Total |
|---|---|---|---|---|
| B.A., B.S.S., B.B.S. | 28 | 28 | 28 | 84 |
| B.Sc. | 28 | 28 | 40 | 96 |

Each year is one 4-credit compulsory course and two 4-credit papers in each of three subjects. B.Sc. adds three 4-credit practicals in the 3rd year. The rows are editable and carry no course codes, since the subject mix differs from student to student.

NU started publishing a new Degree (Pass) syllabus for 2025–26 in December 2026. Its year totals are not confirmed yet, so the 2013–14 layout is used and labelled as such.

## Professional programmes

| Programme | Credits | Source | Shown as |
|---|---|---|---|
| CSE | 18, 16.5, 18, 16.5, 16.5, 16.5, 18, 18 = 138 | CSE 2017-18 syllabus above | Official courses, split by semester |
| ECE | 19.5, 18, 18, 18, 18, 18, 19.5, 15 = 144 | [ECE syllabus 2019-20](https://www.nu.ac.bd/uploads/2018/syllabus_2019/BSc%20(Honours)%20in%20Electronics%20and%20Communication%20Engineering%20(ECE)_pub_date_03072019.pdf) | Official courses |
| BBA | 15 ×5, 18, 15, 18 = 126 | [BBA regulation 2017-18](https://www.aift.edu.bd/syllabus/BBA%20Syllabus%20%26%20Regulation%202017-2018_pub_date_20032018.pdf), a copy hosted by an affiliated college | Template |
| B.Ed | 22 + 26 = 48 | [B.Ed regulation 2024](https://www.nu.ac.bd/uploads/notices/Bachelor_of_Education_Regulation-10_July_2024.pdf) | Template |
| MBA | 15 + 21 = 36 | [MBA (Professional) 2017-18](https://www.nu.ac.bd/uploads/2018/syllabus_2019/MBA%20Regulations%20%26%20Syllabus%20(Final)_pub_date_03072019.pdf) | Template |
| LL.B | 7 + 8 papers | [National Law College subject list](https://www.nlcdhaka.com/academic/pastquestions) | Template, equal weight per paper |

Templates have no course codes. A provisional B.Ed curriculum for 2026 is also on NU's site; the 2024 regulation is used here.

## Promotion and improvement

From section 15 of the Honours regulation and section 16 of the Degree (Pass) regulation. Improvement is open for C and D grades, at most two courses a year, and an F that is later passed is capped at B+. BBA (2017-18 regulation, section 9) allows D to B-, and ECE (section 17) allows C or below for 25% of a year's courses. The simulator applies these. It does not hide practical or viva courses, which NU excludes from improvement.

## Judgement calls (where the official table needed reading, not just copying)

These are all cases where the table uses merged cells or a heading like "any two". In every case the reading below is the only one that gives the official total.

1. **"A or B or C" allied papers** (most 1st/2nd-year BA and BSS departments): shown as "choose one". Codes are matched to titles in the order they're printed (for example 212009 Introducing Sociology, 212111 Introduction to Social Work, 211909 Introduction to Political Theory). The department part of each code agrees with this order.
2. **Science allied pairs** (Physics, Mathematics, Zoology, Biochemistry and others): a theory paper and its practical are kept together as one choice.
3. **Geography and Environment, 1st and 2nd year:** the table lists Group A (science pairs, "any two") and Group B (social-science papers, "any three"). Both give 12 credits, and the year total needs exactly 12, so the student takes one group. Shown as a choice between the two routes.
4. **Mathematics 4th year:** "Any two of the following" sits above five rows. Only the three theory papers (243713, 243715, 243717) can be the optional ones, because Math Lab and Viva are needed to reach 40 credits.
5. **Zoology 1st and 2nd year:** "Any two of" Botany and "Chemistry or Biochemistry". So Botany is fixed and you choose Chemistry or Biochemistry.
6. **Psychology 1st and 2nd year:** "Any three subjects from the following", where some subjects are themselves "A or B". Shown as pick three, then choose within each.
7. **Islamic History and Culture 2nd year:** the credit cell for 221603 is blank. 4 is the only value that gives the official 24 credits.
8. **History 2nd year (2013-14):** the table prints credits only, so marks are left blank.
9. **Social Work 2nd year:** codes 222111 and 222113 sit beside one merged cell "Introduction to Sociology or Bangladesh Economy". Matched in printed order.
10. **Masters Physics and Biochemistry:** Practical + its viva "or" Thesis + its viva. Shown as one choice; either way the year is 36 credits.
11. **2nd-year English (2013-14 syllabus)** is non-credit: shown, but not in the GPA. In the new syllabus, Functional English is a normal 4-credit course.
12. **New syllabus "any two sets" (Physics 1st/2nd year, Environmental Science 1st year):** each set is a theory paper plus its lab, and you pick two. Two sets give exactly the 12 allied credits the total needs.
13. **Bangla titles in a legacy font:** two new-syllabus PDFs print one Bangla title in the Bijoy font (211009 in English, 211011 in Sanskrit). They're shown as "Bangla Language and Literature (বাংলা ভাষা ও সাহিত্য)" and "History of Bangla Language and Functional Bangla (বাংলা ভাষার ইতিহাস ও ব্যবহারিক বাংলা)", decoded from that font.
14. **Spelling:** shared courses keep one spelling (for example 211501 "History of the Emergence of Independent Bangladesh"). Department-specific titles stay as printed, including NU's own spellings like "Advance Sampling Technique".

15. **Masters Chemistry:** the file's own rules: Group A (General) = 28 theory credits + 6 practical + 2 paper viva; Group B (Thesis) = 24 theory + 8 thesis + 2 paper viva + 2 thesis defence, and 5 named theory papers are compulsory for Group B. 24 credits is six papers, so a thesis student takes the five compulsory ones plus one of the other two (Inorganic Polymers and Macromolecules or Food Chemistry). Both routes are 36.
16. **Masters Geography and Zoology:** Geography's file says Group B (thesis, for selected students) takes Thesis + Thesis Defence "in lieu of practical", and Group A takes Practical + Research Project; both take seven of the thirteen papers and the general viva (900 marks, 36 credits either way). Zoology prints one table per branch (Wildlife Biology, Fisheries, Entomology), each with Thesis + Viva "Or" Practical + Viva.
17. **2024-25 Chemistry 2nd year:** the credits add up to the official 38, but the printed marks total (900) is 50 less than its own rows (950). The Mathematics and Physics 2nd-year tables with the same rows print 950. So the year is kept for its credits, each paper keeps its own printed full marks, and no marks total is shown.
18. **2024-25 Chemistry 1st year, 212806:** one code covers two printed practical parts (50 marks / 2 credits each), shown as one 100-mark, 4-credit course.
19. **2024-25 Mathematics, Geography (Group A), Psychology:** "Any two of the following" over theory + practical pairs is read as two sets (as in note 12); only that gives the 12 allied credits. Psychology's "Any three subjects" shares one merged 100×3 / 3×4 cell, so each subject is 100 marks and 4 credits.
20. **2024-25 Social Work 2nd year, 8221061:** the title is printed in Bangla Unicode that the text layer drops: "বাংলা ভাষার ইতিহাস ও ব্যবহারিক বাংলা", shown as "History of Bangla Language and Functional Bangla (বাংলা ভাষার ইতিহাস ও ব্যবহারিক বাংলা)" (read from the page image of the table and of the course's detail page). Several 2nd-year PDFs carry a "PROVISIONAL" watermark.
21. **Preliminary:** "A or B" rows (Philosophy 411707/411709, Accounting 412301/412217) are choose-one; Mathematics "(Optional Course) Any Two" and Statistics "Optional Papers (Any one)" are groups; "2+2" credit cells (English, Library and Information Science, Sanskrit) are one 4-credit course. Bangla's titles are printed in the Bijoy font with an English line under each; the English lines are used.

## Things we could not verify

- Whether later circulars changed the promotion and improvement rules for a given session.
- Credit weights for LL.B, and the year totals of the 2025–26 Degree (Pass) syllabus.
- Whether any department changed courses between 2013-14 and 2023-24 through a circular that isn't on the syllabus page.
- New-syllabus years 3 and 4 (not published), and the new-syllabus tables listed as manual above.
- Masters Botany (see above), and Preliminary to Masters for Anthropology and Environmental Science.
- Whether the 2009-10 Pali Honours syllabus (old 4-digit codes) is what Pali students of sessions 2013-14 to 2023-24 actually sit.
- Whether any Preliminary department changed its courses after the 2016-17 syllabus.
- NU's Honours page also links some "revised" single-year files (for example `100-History-Revised-2nd-Year.pdf`, `98-English-Revised-2nd-Year.zip`). We have not checked which sessions they apply to.

## Bundled fonts

| Font | Use | License & Source |
|---|---|---|
| SolaimanLipi | Bangla body & UI typography (classic Bangladeshi editorial style) | SIL Open Font License 1.0 ([OmicronLab](https://www.omicronlab.com/bangla-fonts.html)) |
| Tiro Bangla | Bangla display & heading typography | SIL Open Font License 1.1 ([Google Fonts](https://fonts.google.com/specimen/Tiro+Bangla)) |
| Hanken Grotesk | English UI typography | SIL Open Font License 1.1 ([Google Fonts](https://fonts.google.com/specimen/Hanken+Grotesk)) |
| Literata | Display numerals & headings | SIL Open Font License 1.1 ([Google Fonts](https://fonts.google.com/specimen/Literata)) |
