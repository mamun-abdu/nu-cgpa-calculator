"""Builds app/data/syllabus.js from the official NU syllabus tables.
Simple rows are taken straight from the parsed .doc tables (parsed.json).
Rows with merged cells ("or" choices, "any two" groups) are written out by hand below,
and every year is checked against the official 'Total =' row before it is accepted."""
import os as _os; ROOT = _os.path.abspath(_os.path.join(_os.path.dirname(__file__), '..', '..'))
import json, re, sys, os
P = json.load(open(ROOT + '/research/hons1314/parsed.json'))

def c(code, name, marks, credits, **kw):
    d = {"code": code, "name": name, "marks": marks, "credits": credits}; d.update(kw); return d
def opt(label, *items): return {"label": label, "items": list(items)}
def group(title, pick, options, note=None):
    g = {"group": title, "pick": pick, "options": options}
    if note: g["note"] = note
    return g
def single(*courses):  # options that are one course each
    return [opt(x["name"], x) for x in courses]
def nc(code, name, marks): return c(code, name, marks, 0, nonCredit=True)

ENG = nc("221109", "English (Compulsory)", 100)

# Allied paper names used when the .doc merged two titles into one cell
ALLIED = {
 "212807": "Chemistry-I", "212808": "Chemistry-I Practical",
 "213105": "Zoology-I", "213106": "Zoology Practical-I",
 "213007": "Botany-I", "213008": "Botany-I Practical",
 "213607": "Introduction to Statistics", "213608": "Statistics Practical-I",
 "213709": "Fundamentals of Mathematics", "213711": "Calculus-I",
 "212905": "Biochemistry-I", "212906": "Biochemistry-I Practical",
 "212707": "Physics-I (Mechanics, Properties of Matter, Waves & Optics)", "212709": "Physics-II (Heat, Thermodynamics and Radiation)",
 "222807": "General Chemistry-II", "222809": "Environmental Chemistry",
 "223007": "Botany-II", "223008": "Botany Practical-II",
 "223107": "Zoology-II", "223108": "Zoology Practical-II",
 "223609": "Methods of Statistics", "223610": "Statistics Practical-II",
 "223707": "Calculus-II", "223708": "Math Lab (Practical)",
 "222909": "Biochemistry-II", "222910": "Biochemistry Practical-II",
 "222707": "Physics-III (Electricity and Modern Physics)", "222708": "Physics-IV (Physics Practical)",
}
def A(code, marks, credits): return c(code, ALLIED[code], marks, credits)
def bundle(label, *cs): return opt(label, *cs)

SOC1_3 = lambda third: group("Allied subject (choose one)", 1, single(
    c("212009", "Introducing Sociology", 100, 4), c("212111", "Introduction to Social Work", 100, 4), third))
POLT = c("211909", "Introduction to Political Theory", 100, 4)
ECON1 = c("212209", "Principles of Economics", 100, 4)
SOC2 = group("Allied subject (choose one)", 1, single(
    c("222009", "Sociology of Bangladesh", 100, 4), c("222115", "Bangladesh Society and Culture", 100, 4)))
CHEM1 = lambda: bundle("Chemistry", A("212807",100,4), A("212808",50,2))
STAT1 = lambda: bundle("Statistics", A("213607",100,4), A("213608",50,2))
BIOC1 = lambda: bundle("Biochemistry", A("212905",100,4), A("212906",50,2))
BOT1 = lambda: bundle("Botany", A("213007",100,4), A("213008",50,2))
ZOO1 = lambda: bundle("Zoology", A("213105",100,4), A("213106",50,2))
MATH1 = lambda: bundle("Mathematics", A("213709",100,4), A("213711",50,2))
PHY1 = lambda: bundle("Physics", A("212707",100,4), A("212709",50,2))
CHEM2 = lambda: bundle("Chemistry", A("222807",100,4), A("222809",50,2))
STAT2 = lambda: bundle("Statistics", A("223609",100,4), A("223610",50,2))
BIOC2 = lambda: bundle("Biochemistry", A("222909",100,4), A("222910",50,2))
BOT2 = lambda: bundle("Botany", A("223007",100,4), A("223008",50,2))
ZOO2 = lambda: bundle("Zoology", A("223107",100,4), A("223108",50,2))
MATH2 = lambda: bundle("Mathematics", A("223707",100,4), A("223708",50,2))
PHY2 = lambda: bundle("Physics", A("222707",100,4), A("222708",50,2))

def base(key, drop=(), only=None):
    """Simple rows from the parsed table, optionally dropping codes."""
    out = []
    for x in P[key]["courses"]:
        if x["code"] in drop: continue
        if only and x["code"] not in only: continue
        y = dict(x)
        out.append(y)
    # fix merged allied names (two neighbouring rows with the same title)
    names = [y["name"] for y in out]
    for i, y in enumerate(out):
        dup = (i > 0 and names[i-1] == names[i]) or (i+1 < len(out) and names[i+1] == names[i])
        if dup and y["code"] in ALLIED: y["name"] = ALLIED[y["code"]]
    return out

# ---------- overrides for tables with merged cells ----------
O = {}
def hon(dept, y, items, total, note=None): O[(dept, y)] = {"items": items, "total": total, "note": note}

hon("Anthropology","y2", base("Anthropology|y2", drop={"222009","222115"}) + [SOC2, ENG], (600,24))
hon("Arabic","y2", base("Arabic|y2") + [ENG], (600,24))
hon("Bangla","y1", base("Bangla|y1") + [SOC1_3(POLT)], (600,24))
hon("Bangla","y2", base("Bangla|y2") + [SOC2, ENG], (600,24))
hon("Biochemistry and Molecular Biology","y2", base("Biochemistry and Molecular Biology|y2", drop={"223008"}) + [
    c("222907","Computer Fundamentals",50,2), A("223007",100,4), A("223008",50,2), A("223107",100,4), A("223108",50,2), ENG], (700,28))
hon("Botany","y2", base("Botany - Old|y2") + [ENG], (700,28))
hon("Chemistry","y2", base("Chemistry-2H|y2") + [ENG], (700,28))
hon("Economics","y1", base("Economics|y1") + [group("Allied subject (choose one)",1,single(c("212009","Introducing Sociology",100,4), c("212111","Introduction to Social Work",100,4)))], (600,24))
hon("Economics","y2", base("Economics|y2") + [SOC2, ENG], (600,24))
EOPT = ["242215","242217","242219","242221"]
hon("Economics","y4", base("Economics|y4", drop=set(EOPT)+set() if False else set(EOPT)|{"242222"}) + [
    group("Optional papers (any two)", 2, single(*[x for x in P["Economics|y4"]["courses"] if x["code"] in EOPT])),
    c("242222","Viva-voce",100,4)], (1000,40))
hon("English","y1", base("English|y1") + [SOC1_3(POLT)], (600,24))
hon("English","y2", base("English|y2") + [SOC2], (600,24))
hon("English","y4", [dict(x, name=("American Literature: Fiction and Drama" if x["code"]=="241111" else x["name"])) for x in base("English|y4", drop={"241120"})] + [
    group("Choose one paper", 1, single(c("241117","Continental Literature",100,4), c("241119","Approaches and Methods of Language Teaching",100,4))),
    c("241120","Viva-voce",100,4)], (1000,40))
hon("Environmental Science","y2", base("Environment Science|y2") + [ENG], (700,28))
GEO_NOTE = "The official table lists Group A (science pairs) and Group B (social-science papers). Both routes give 12 credits, which is what the year total needs, so you take one route."
hon("Geography and Environment","y1", base("Geography and Environment|y1", only={"213201","213203","213205","213206","211501"}) + [
    group("Allied subjects: choose a route", 1, [
      opt("Group A: any two science subjects", group("Group A (any two)", 2, [CHEM1(), MATH1(), BOT1(), ZOO1(), STAT1()])),
      opt("Group B: any three social-science papers", group("Group B (any three)", 3, [
          opt("Sociology or Social Work", group("Choose one", 1, single(c("212009","Introductory Sociology",100,4), c("212111","Introduction to Social Work",100,4)))),
          opt(POLT["name"], POLT), opt("Introduction to Psychology", c("213905","Introduction to Psychology",100,4)), opt(ECON1["name"], ECON1)]))
    ], note=GEO_NOTE)], (700,28), note=GEO_NOTE)
hon("Geography and Environment","y2", base("Geography and Environment|y2", only={"223201","223203","223205","223206"}) + [
    group("Allied subjects: choose a route", 1, [
      opt("Group A: any two science subjects", group("Group A (any two)", 2, [CHEM2(), MATH2(), BOT2(), ZOO2(), STAT2()])),
      opt("Group B: three social-science papers", SOC2, c("221909","Political Organization and The Political System of UK and USA",100,4), c("222209","Bangladesh Economy",100,4))
    ], note=GEO_NOTE), ENG], (700,28), note=GEO_NOTE)
hon("History","y1", base("History|y1") + [SOC1_3(POLT)], (600,24))
hon("History","y2", [c("221501","History of South Asia, 1526-1757",None,4), c("221503","History of Bengal, 1204-1765",None,4),
    c("221505","History of Ancient Civilization",None,4), c("221507","History of Medieval Civilization",None,4),
    group("Allied subject (choose one)",1,single(c("222009","Sociology of Bangladesh",None,4), c("222115","Bangladesh Society and Culture",None,4))),
    c("222209","Bangladesh Economy",None,4), nc("221109","English (Compulsory)",None)], (None,24),
    note="The official 2nd-year History table lists credits only, no marks.")
hon("Home Economics","y2", base("Home Economics|y2") + [ENG], (700,28))
hon("Islamic History and Culture","y1", base("Islamic History and Culture|y1") + [SOC1_3(POLT)], (600,24))
hon("Islamic History and Culture","y2", base("Islamic History & Culture|y2", drop={"221909"}) [:1] + [c("221603","History of the Muslims in India (1526-1858)",100,4,creditNote="Credit cell is blank in the official table; 4 is the only value that makes the official 24-credit total.")] + base("Islamic History & Culture|y2", drop={"221601","221909"}) + [SOC2, c("221909","Political Organization and Political System of UK and USA",100,4), ENG], (600,24))
hon("Islamic Studies","y1", base("Islamic Studies|y1") + [SOC1_3(POLT)], (600,24))
hon("Islamic Studies","y2", base("Islamic Studies|y2") + [SOC2, ENG], (600,24))
hon("Library and Information Science","y1", base("Library and Information Science|y1") + [SOC1_3(POLT)], (600,24))
hon("Library and Information Science","y2", base("Library and Information Science|y2") + [SOC2, ENG], (600,24))
hon("Mathematics","y1", base("Mathematics|y1", only={"213701","213703","213705","213707","211501"}) + [
    group("Allied subjects (any two)", 2, [CHEM1(), STAT1(), PHY1()])], (700,28))
hon("Mathematics","y2", base("Mathematics|y2", only={"223701","223703","223705","223706"}) + [
    group("Allied subjects (any two)", 2, [PHY2(), CHEM2(), STAT2()]), ENG], (700,28))
MOPT = ["243713","243715","243717"]
hon("Mathematics","y4", base("Mathematics|y4", drop=set(MOPT)) + [
    group("Optional papers (any two)", 2, single(*[x for x in P["Mathematics|y4"]["courses"] if x["code"] in MOPT]),
          note="The table puts 'any two' above five rows; only the three theory papers can be optional, because Math Lab and Viva are needed to reach the official 40 credits.")], (1000,40))
hon("Philosophy","y1", base("Philosophy|y1", drop={"212009","212111","211909"}) + [SOC1_3(POLT)], (600,24))
hon("Philosophy","y2", base("Philosophy|y2") + [SOC2, ENG], (600,24))
hon("Physics","y1", base("Physics|y1") + [group("Allied subject (choose one)", 1, [CHEM1(), STAT1()])], (700,28))
hon("Physics","y2", base("Physics|y2") + [group("Allied subject (choose one)", 1, [CHEM2(), STAT2()]), ENG], (700,28))
hon("Political Science","y1", base("Political Science|y1") + [SOC1_3(ECON1)], (600,24))
hon("Political Science","y2", base("Political Science|y2", drop={"222009","222115"}) + [SOC2, ENG], (600,24))
hon("Psychology","y1", base("Psychology|y1") + [group("Allied subjects (any three)", 3, [
    opt("Sociology or Social Work", group("Choose one",1,single(c("212009","Introducing Sociology",100,4), c("212111","Introduction to Social Work",100,4)))),
    opt(POLT["name"], POLT),
    opt("Philosophy or Economics", group("Choose one",1,single(c("211709","Introduction to Philosophy",100,4), ECON1))),
    opt("Mathematics or Statistics", group("Choose one",1,single(c("213709","Fundamentals of Mathematics",100,4), c("213607","Introduction to Statistics",100,4)))),
    opt("Zoology or Geography", group("Choose one",1,single(c("213105","Zoology-I",100,4), c("213207","Introduction to Geography and Environment",100,4)))),
    opt("Introduction to Computer", c("215021","Introduction to Computer",100,4))])], (700,28))
hon("Psychology","y2", base("Psychology|y2") + [group("Allied subjects (any three)", 3, [
    opt("Sociology of Bangladesh or Bangladesh Society and Culture", SOC2),
    opt("Political Organization and Political System of UK and USA", c("221909","Political Organization and Political System of UK and USA",100,4)),
    opt("Philosophy or Economics", group("Choose one",1,single(c("221709","Bangladesh Philosophy",100,4), c("222209","Bangladesh Economy",100,4)))),
    opt("Calculus or Statistics", group("Choose one",1,single(c("223707","Calculus-II",100,4), c("223609","Methods of Statistics",100,4)))),
    opt("Zoology or Geography", group("Choose one",1,single(c("223107","Zoology-II",100,4), c("223201","Geomorphology",100,4)))),
    opt("Structured Programming Language", c("225021","Structured Programming Language",100,4,creditNote="Marks/credit cells are merged with the other allied papers (100 marks, 4 credits each)."))]), ENG], (700,28))
hon("Psychology","y3", base("Psychology|y3"), (800,32))
hon("Psychology","y4", base("Phycology|y4"), (1000,40))
hon("Sanskrit","y1", base("Sanskrit|y1") + [SOC1_3(POLT)], (600,24))
hon("Sanskrit","y2", base("Sanskrit|y2") + [SOC2, ENG], (600,24))
hon("Social Work","y2", base("Social Work|y2") + [group("Allied subject (choose one)",1,single(c("222111","Introduction to Sociology",100,4), c("222113","Bangladesh Economy",100,4)),
    note="The official table merges these two titles into one cell beside codes 222111 and 222113; codes are matched in the order they are printed."), ENG], (600,24))
hon("Social Work","y4", base("Social Work|y4") + [c("242118","Field Practicum + Viva-voce",100,4)], (1000,40))
hon("Sociology","y1", base("Sociology|y1") + [group("Allied subject (choose one)",1,single(POLT, ECON1))], (600,24))
hon("Sociology","y2", base("Sociology|y2") + [ENG], (600,24))
hon("Soil Science","y2", base("Soil Science|y2") + [ENG], (700,28))
hon("Statistics","y2", base("Statistic|y2") + [ENG], (700,28))
SOP = ["243611","243613","243615"]; SLO = ["243620","243622","243624"]
sc = {x["code"]: x for x in P["Statistic|y4"]["courses"]}
hon("Statistics","y4", base("Statistic|y4", drop=set(SOP)|set(SLO)|{"243616","243618","243626"}) + [
    group("Optional papers (any two)", 2, single(*[sc[k] for k in SOP])),
    sc["243616"], sc["243618"],
    group("Optional practicals (any two)", 2, single(*[sc[k] for k in SLO])),
    sc["243626"]], (1000,40))
hon("Zoology","y1", base("Zoology-1H|y1") + [
    group("Chemistry or Biochemistry (choose one)", 1, [CHEM1(), BIOC1()],
          note="The table says 'any two of' Botany and Chemistry-or-Biochemistry, so Botany is always taken plus one of the other two.")], (700,28))
hon("Zoology","y2", base("Zoology|y2", only={"223101","223103","223105","223106"}) + [BOT2()["items"][0], BOT2()["items"][1],
    group("Chemistry or Biochemistry (choose one)", 1, [CHEM2(), BIOC2()]), nc("221109","English (Non-Credit)",100)], (700,28))

# CSE: semester based, credit hours only
def cs(code, name, cr, sem): return {"code": code, "name": name, "marks": None, "credits": cr, "semester": sem}
CSE = {}
CSE["y1"] = [cs("510201","Computer Fundamentals",3,1), cs("510203","Structured Programming Language",3,1), cs("510204","Computer Programming Lab I",1.5,1),
  cs("510205","Physics",3,1), cs("510207","Calculus",3,1), cs("510209","English",3,1),
  cs("510211","Discrete Mathematics",3,2), cs("510213","Digital Systems Design",3,2), cs("510215","Electrical & Electronic Circuit",3,2), cs("510217","Linear Algebra",3,2),
  cs("510219","Introduction to Statistics and Probability",3,2), cs("510220","Digital Systems and VHDL Lab",1.5,2), cs("510222","Electrical & Electronic Circuit Lab",1.5,2)]
CSE["y2"] = [cs("520201","Data Structure",3,3), cs("520203","Object Oriented Programming",3,3), cs("520205","Computer Architecture",3,3), cs("520206","Data Structure Lab",1.5,3),
  cs("520208","Object Oriented Programming Lab",1.5,3), cs("520209","Ordinary Differential Equation",3,3), cs("520211","Fundament of Business Studies",3,3),
  cs("520213","Database Management System",3,4), cs("520215","Microprocessor and Assembly Language",3,4), cs("520217","Design and Analysis of Algorithms",3,4),
  cs("520218","Database Management System Lab",1.5,4), cs("520220","Microprocessor and Assembly Language Lab",1.5,4), cs("520222","Design and Analysis of Algorithms Lab",1.5,4), cs("520223","Numerical Analysis",3,4)]
CSE["y3"] = [cs("530201","Peripheral and Interfacing",3,5), cs("530203","Data and Telecommunications",3,5), cs("530205","Operating System",3,5), cs("530206","Peripheral and Interfacing Lab",1.5,5),
  cs("530208","Data and Telecommunications Lab",1.5,5), cs("530210","Operating System Lab",1.5,5), cs("530211","Economics",3,5),
  cs("530213","Software Engineering",3,6), cs("530215","Computer Networking",3,6), cs("530217","Theory of Computation",3,6), cs("530219","Embedded System Programming",3,6),
  cs("530220","Software Engineering Lab",1.5,6), cs("530222","Computer Networking Lab",1.5,6), cs("530224","System programming Lab",1.5,6)]
OPT8 = [("540217","Simulation and modeling"),("540219","Network and Information Security"),("540221","Digital Signal Processing"),("540223","Digital Image Processing"),("540225","Multimedia"),("540227","Pattern Recognition"),("245029","Design and Analysis of VLSI Systems"),("540231","Micro-controller and Embedded System"),("540233","Cyber Law and Computer Forensic"),("540235","Natural Language Processing"),("540237","System Analysis and Design"),("540239","Optical Fiber Communication"),("540241","Human Computer Interaction"),("540243","Graph Theory")]
LAB8 = [("540246","Simulation and modeling Lab"),("540248","Network and Information security Lab"),("540250","Digital Signal Processing Lab"),("540252","Digital Image Processing Lab"),("540254","Multimedia Lab"),("540256","Pattern Recognition Lab"),("540258","Design and Testing of VLSI Systems Lab"),("540260","Micro-controller and Embedded System Lab"),("540262","Cyber Law and Computer Forensic Lab"),("540264","Natural Language Processing Lab"),("540266","System Analysis and Design Lab"),("540268","Optical Fiber Communication Lab"),("540270","Human Computer Interaction Lab"),("540272","Graph Theory Lab")]
CSE["y4"] = [cs("540201","Artificial Intelligence",3,7), cs("540203","Compiler Design and Construction",3,7), cs("540205","Computer Graphics",3,7), cs("540207","E-Commerce and Web Engineering",3,7),
  cs("540208","Artificial Intelligent Lab",1.5,7), cs("540210","Compiler Lab",1.5,7), cs("540212","Computer Graphics Lab",1.5,7), cs("540214","E-Commerce and Web Engineering Lab",1.5,7),
  cs("540215","Distributed Systems",3,8), group("Semester 8 optional course (any one)",1,single(*[cs(a,b,3,8) for a,b in OPT8])),
  cs("540244","Distributed Systems Lab",1.5,8), group("Semester 8 optional lab (any one)",1,single(*[cs(a,b,1.5,8) for a,b in LAB8])),
  cs("540274","Project/Industry Attachment",6,8)]
CSE_TOT = {"y1": 34.5, "y2": 34.5, "y3": 33, "y4": 33}

# file name -> canonical department, faculty
DEPTS = [
 ("bangla","Bangla","BA",{"y1":"Bangla","y2":"Bangla","y3":"Bangla","y4":"Bangla"}),
 ("english","English","BA",{"y1":"English","y2":"English","y3":"English","y4":"English"}),
 ("history","History","BA",{"y1":"History","y2":"History","y3":"History","y4":"History"}),
 ("ihc","Islamic History and Culture","BA",{"y1":"Islamic History and Culture","y2":"Islamic History & Culture","y3":"Islamic History & Culture","y4":"Islamic History & Culture"}),
 ("islamic-studies","Islamic Studies","BA",{k:"Islamic Studies" for k in ["y1","y2","y3","y4"]}),
 ("philosophy","Philosophy","BA",{k:"Philosophy" for k in ["y1","y2","y3","y4"]}),
 ("arabic","Arabic","BA",{k:"Arabic" for k in ["y1","y2","y3","y4"]}),
 ("sanskrit","Sanskrit","BA",{k:"Sanskrit" for k in ["y1","y2","y3","y4"]}),
 ("lis","Library and Information Science","BA",{k:"Library and Information Science" for k in ["y1","y2","y3","y4"]}),
 ("economics","Economics","BSS",{k:"Economics" for k in ["y1","y2","y3","y4"]}),
 ("political-science","Political Science","BSS",{k:"Political Science" for k in ["y1","y2","y3","y4"]}),
 ("sociology","Sociology","BSS",{k:"Sociology" for k in ["y1","y2","y3","y4"]}),
 ("social-work","Social Work","BSS",{k:"Social Work" for k in ["y1","y2","y3","y4"]}),
 ("anthropology","Anthropology","BSS",{k:"Anthropology" for k in ["y1","y2","y3","y4"]}),
 ("accounting","Accounting","BBA",{k:"Accounting" for k in ["y1","y2","y3","y4"]}),
 ("management","Management","BBA",{"y1":"Management","y2":"Management","y3":"Management","y4":"Managment"}),
 ("marketing","Marketing","BBA",{k:"Marketing" for k in ["y1","y2","y3","y4"]}),
 ("finance","Finance and Banking","BBA",{k:"Finance and Banking" for k in ["y1","y2","y3","y4"]}),
 ("physics","Physics","BSc",{k:"Physics" for k in ["y1","y2","y3","y4"]}),
 ("chemistry","Chemistry","BSc",{"y1":"Chemistry-1H","y2":"Chemistry-2H","y3":"Chemistry-3H","y4":"Chemistry-4H"}),
 ("mathematics","Mathematics","BSc",{k:"Mathematics" for k in ["y1","y2","y3","y4"]}),
 ("statistics","Statistics","BSc",{"y1":"Statistics","y2":"Statistic","y3":"Statistics","y4":"Statistic"}),
 ("botany","Botany","BSc",{"y1":"Botany","y2":"Botany - Old","y3":"Botany","y4":"Botany"}),
 ("zoology","Zoology","BSc",{"y1":"Zoology-1H","y2":"Zoology","y3":"Zoology","y4":"Zoology"}),
 ("geography","Geography and Environment","BSc",{k:"Geography and Environment" for k in ["y1","y2","y3","y4"]}),
 ("psychology","Psychology","BSc",{"y1":"Psychology","y2":"Psychology","y3":"Psychology","y4":"Phycology"}),
 ("soil-science","Soil Science","BSc",{k:"Soil Science" for k in ["y1","y2","y3","y4"]}),
 ("home-economics","Home Economics","BSc",{k:"Home Economics" for k in ["y1","y2","y3","y4"]}),
 ("biochemistry","Biochemistry and Molecular Biology","BSc",{k:"Biochemistry and Molecular Biology" for k in ["y1","y2","y3","y4"]}),
 ("environmental-science","Environmental Science","BSc",{"y1":"Environmental Science","y2":"Environment Science","y3":"Environmental Science","y4":"Environment Science"}),
 ("cse","Computer Science and Engineering","BSc",{}),
]
ZIP = {"y1":"https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/1st%20Year%20Honours%20Syllabus%202013-2014.zip",
       "y2":"https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/2nd%20Year%20Honours%20Syllabus%202013-2014.zip",
       "y3":"https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/3rd%20Year%20Honours%20Syllabus%202013-2014.zip",
       "y4":"https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/4th%20Year%20Honours%20Syllabus%202013-2014.zip"}

def walk_min(items):
    """credits/marks counted when every group takes its first N options (all options in our data are equal-credit, checked below)."""
    cr = 0; mk = 0; mk_known = True
    for it in items:
        if "group" in it:
            sums = []
            for o in it["options"]:
                sums.append(walk_min(o["items"]))
            crs = {round(s[0],2) for s in sums}
            if len(crs) != 1: raise SystemExit(f"unequal option credits in {it['group']}: {sums}")
            for s in sums[:it["pick"]]:
                cr += s[0]; mk += (s[1] or 0); mk_known &= s[2]
        elif it.get("nonCredit"): continue
        else:
            cr += it["credits"]
            if it["marks"] is None: mk_known = False
            else: mk += it["marks"]
    return cr, mk, mk_known

errors = []; out = {"honours": {}, "masters": {}}
for did, name, fac, files in DEPTS:
    years = {}
    for y in ["y1","y2","y3","y4"]:
        if did == "cse":
            items = CSE[y]; tot = (None, CSE_TOT[y]); note = "Semester-based; credit hours from the official table."
            src = ZIP[y]; fname = {"y1":"Computer Science-1st Year","y2":"Computer Science-2nd Year","y3":"Computer Science-3rd Year","y4":"Computer Science-4th Year"}[y]
        elif (name, y) in O:
            o = O[(name, y)]; items, tot, note = o["items"], o["total"], o["note"]; src = ZIP[y]
        elif y in files and P.get(f"{files[y]}|{y}", {}).get("ok"):
            p = P[f"{files[y]}|{y}"]; items = base(f"{files[y]}|{y}"); tot = tuple(p["total"]); note = None; src = ZIP[y]
        elif name == "Botany" and y == "y2":
            raise SystemExit("botany y2 missing")
        else:
            errors.append(f"{name} {y}: no data"); continue
        cr, mk, known = walk_min(items)
        if abs(cr - tot[1]) > 1e-9 or (tot[0] is not None and known and mk != tot[0]):
            errors.append(f"{name} {y}: computed {mk}/{cr} vs official {tot}"); continue
        years[y] = {"source": src, "file": (files.get(y) if did!="cse" else fname) + ".doc", "totalCredits": tot[1], "totalMarks": tot[0], "items": items}
        if note: years[y]["note"] = note
    out["honours"][did] = years

# ---------- Masters (Final), 2013-14 syllabus, credits only ----------
MT = json.load(open(ROOT + '/research/masters/tables.json'))
MZIP = "https://www.nu.ac.bd/uploads/2018/01/2-Masters-Final-2013-14pub_date_14122015.zip"
def mrows(key):
    rows = []
    for r in MT[key][0]:
        if len(r) >= 3 and re.fullmatch(r"\d{6}", r[0]) and re.fullmatch(r"\d", r[-1]):
            rows.append(c(r[0], r[1], None, int(r[-1])))
    return rows
def m_auto(key, total):
    rows = mrows(key); return rows, total
M = {}
simple = {"bangla":"MA__Bangla","english":"MA__English","history":"MA__History","islamic-studies":"MA__Islamic Studies","arabic":"MA__Arabic",
          "accounting":"MBA__Accounting","management":"MBA__Management","marketing":"MBA__Marketing","political-science":"MSS__Political Science",
          "sociology":"MSS__Sociology","environmental-science":"MSc__Environmental Science","home-economics":"MSc__Home Economics","soil-science":"MSc__Soil Science"}
MTOT = {"MA":32,"MBA":32,"MSS":32,"MSc":36}
for did, key in simple.items():
    M[did] = (mrows(key), MTOT[key.split("__")[0]], key)
def mr(key): return {x["code"]: x for x in mrows(key)}
def pick_of(key, codes, title, n, note=None): r = mr(key); return group(title, n, single(*[r[k] for k in codes]), note)
k="MA__Islamic History & Culture"; r=mr(k)
M["ihc"] = ([r["311601"], r["311603"], r["311605"], group("Optional group (choose one group of four papers)", 1, [
    opt("Group A", *[r[x] for x in ["311607","311609","311611","311613"]]),
    opt("Group B", *[r[x] for x in ["311615","311617","311619","311621"]]),
    opt("Group C", *[r[x] for x in ["311623","311625","311627","311629"]])]), r["311630"], r["311632"]], 32, k)
k="MA__Library and Information Science1"
M["lis"] = ([c("313801","Organization of Knowledge (Advanced Classification-Theory)",None,4), c("313803","Organization of Knowledge (Advanced Cataloguing-Theory)",None,4),
    c("313805","Library Software Packages: Design and Application",None,4), c("313807","Information Uses and Their Needs",None,4),
    group("Library Systems and Services (choose one)", 1, single(c("313809","Library Systems and Services (Public Library System)",None,4), c("313811","Library Systems and Services (Academic Library System)",None,4),
        c("313813","Library Systems and Services (Special Types of Library: Research & Technical Library System)",None,4), c("313815","Library Systems and Services (National Library System)",None,4))),
    c("313802","Organization of Knowledge (Advanced Classification-Practical)",None,2), c("313804","Organization of Knowledge (Advanced Cataloguing-Practical)",None,2),
    c("313806","Library Software Packages: Design and Application-Practical",None,2), c("313808","Internship in Different Types of Libraries",None,2),
    c("313810","Term Paper",None,2), c("313812","Viva-Voce",None,2)], 32, k)
M["pali"] = (mrows("MA__Pali"), 32, "MA__Pali")
k="MA__Philosophy"; r=mr(k)
M["philosophy"] = ([pick_of(k,["311701","311703","311705","311707","311709","311711"],"Group A (any four)",4), pick_of(k,["311713","311715","311717"],"Group B (any one)",1),
    pick_of(k,["311719","311721","311723"],"Group C (any one)",1), pick_of(k,["311725","311727","311729"],"Group D (any one)",1), r["311730"], r["311732"]], 32, k)
k="MA__Sanskrit"; r=mr(k)
M["sanskrit"] = ([r["311301"], r["311303"], r["311305"], r["311307"], group("Choose one",1,single(c("311309","Indian Philosophy",None,4), c("311311","Sanskrit Rhetoric and Dramaturgy",None,4))),
    r["311313"], r["311315"], r["311316"], r["311318"]], 32, k)
k="MBA__Finance and Banking"; r=mr(k)
M["finance"] = ([r[x] for x in ["312401","312403","312405","312407","312409","312411"]] + [group("Choose one",1,single(c("312413","Project Appraisal and Management",None,4), c("312415","Retail and E-Banking",None,4))), r["312416"], r["312418"]], 32, k)
k="MSS__Anthropology"; r=mr(k)
M["anthropology"] = ([r[x] for x in ["314001","314003","314005","314007"]] + [pick_of(k,["314009","314011","314013","314015","314017","314019"],"Optional papers (any three)",3), r["314020"], r["314022"]], 32, k)
k="MSS__Economics"; r=mr(k)
M["economics"] = ([r[x] for x in ["312201","312203","312205","312207"]] + [pick_of(k,["312209","312211","312213","312215","312217"],"Optional papers (any three)",3), r["312218"], r["312220"]], 32, k)
k="MSS__Social Work"; M["social-work"] = (mrows(k), 32, k)
k="MSc__Biochemistry and Molecular Biology"; r=mr(k)
M["biochemistry"] = ([r[x] for x in ["312901","312903","312905","312907","312909","312911","312913"]] + [group("Practical or Thesis (choose one)",1,[
    opt("Practical group", r["312914"], c("312916","Viva-Voce",None,2)), opt("Thesis group", r["312918"], r["312920"])],
    note="The table prints Practical + Viva-Voce 'Or' Thesis + Viva-Voce; either way the year is 36 credits.")], 36, k)
k="MSc__Computer Science"; r=mr(k)
M["cse"] = ([pick_of(k,["610201","610203","610205","610207","610209","610211","610213"],"Semester 1 (any four)",4),
    pick_of(k,["610115","610117","610119","610121","610123","610125"],"Semester 2 (any four)",4), r["610126"]], 36, k)
k="MSc__Mathematics"; r=mr(k)
M["mathematics"] = ([pick_of(k,[f"3137{n:02d}" for n in range(1,24,2)],"Papers (any seven)",7), r["313724"], r["313726"]], 36, k)
k="MSc__Physics"; r=mr(k)
M["physics"] = ([r["312701"], r["312703"], r["312705"], pick_of(k,["312707","312709","312711","312713","312715","312717","312719"],"Optional papers (any four)",4),
    group("Practical or Thesis (choose one)",1,[opt("Practical group", r["312720"], r["312722"]), opt("Thesis group", r["312724"], r["312726"])],
          note="Practical + its viva and Thesis + its viva add up to 44 credits together, but the official total is 36, so a student takes one of the two.")], 36, k)
k="MSc__Psychology"; r=mr(k)
M["psychology"] = ([r[x] for x in ["313401","313403","313405","313407"]] + [group("Optional group (choose one)",1,[
    opt("Group A: School Psychology & Counseling", *[r[x] for x in ["313409","313411","313413"]]),
    opt("Group B: I-O Psychology", *[r[x] for x in ["313415","313417","313419"]])]), r["313420"], r["313422"]], 36, k)
k="MSc__Statistic"; r=mr(k)
M["statistics"] = ([r[x] for x in ["313601","313603","313605","313607"]] + [pick_of(k,["313609","313611","313613","313615","313617"],"Optional papers (any three)",3), r["313618"], r["313620"]], 36, k)

# Science departments whose table lists both a practical route and a thesis route.
# Each is read from the same file's own text (group rules / "Or" rows) and total-checked.
k="MSc__Chemistry-MF"; r=mr(k)
M["chemistry"] = ([group("General or Thesis group (choose one)", 1, [
    opt("Group A: General group", *[r[x] for x in ["312801","312803","312805","312807","312809","312811","312813"]], r["312814"], r["312816"]),
    opt("Group B: Thesis group", *[r[x] for x in ["312801","312803","312805","312809","312811"]],
        group("Sixth theory paper (choose one)", 1, single(r["312807"], r["312813"]),
              note="Thesis students take 24 theory credits (six papers). Five are compulsory, so the sixth is one of the other two."),
        r["312818"], r["312816"], r["312820"])],
    note="From the file's own rules: Group A = 28 theory + 6 practical + 2 viva; Group B (thesis) = 24 theory + 8 thesis + 2 paper viva + 2 thesis defence. Both are 36 credits.")], 36, k)
k="MSc__Geography and Environment"
GEOM = [("313201","Hydrology and River Morphology"),("313203","Urban and Regional Planning"),("313205","Disaster Management"),("313207","World Regional Geography"),
        ("313209","Climate Change-Mitigation and Adaptation"),("313211","Coastal and Marine Studies"),("313213","Medical Geography"),("313215","Transportation Geography"),
        ("313217","Migration and Refugee Studies"),("313219","Gender, Development and Environment"),("313221","Agriculture Dynamics and Food Security"),
        ("313223","Geography of Settlement and Housing"),("313225","Rural Development")]
assert [x[0] for x in GEOM] == [x["code"] for x in mrows(k)][:13]
M["geography"] = ([group("Theory papers (any seven)", 7, single(*[c(a, b, 100, 4) for a, b in GEOM])),
    group("General or Thesis group (choose one)", 1, [
      opt("Group A: General group", c("313228","Practical",100,4), c("313226","Research Project",50,2)),
      opt("Group B: Thesis group", c("313230","Thesis",100,4), c("313232","Thesis Defense/Thesis Viva",50,2))],
      note="The file says Group B (thesis) is for selected students with at least 55% in Honours, and the thesis is taken 'in lieu of practical'. Group A takes Practical + Research Project."),
    c("313234","Viva-Voce",50,2)], 36, k, 900)
k="MSc__Zoology"
def ztable(i):  # the Zoology file has one course table per branch (tables 0, 12 and 24)
    return {x[0]: c(x[0], x[1], None, int(x[-1])) for x in MT[k][i] if len(x) >= 3 and re.fullmatch(r"\d{6}", x[0]) and re.fullmatch(r"\d", x[-1])}
ZT = {"313103": 0, "313115": 12, "313127": 24}
def zbranch(label, papers, th, thv, pr, prv):
    r = ztable(ZT[papers[1]])
    return opt(label, *[r[x] for x in papers], group("Practical or Thesis group (choose one)", 1, [
        opt("Group A: Practical", r[pr], c(prv, "Viva-Voce (Field record and practical note book)", None, 2)),
        opt("Group B: Thesis", c(th, "Thesis", None, 6), r[thv])]))
M["zoology"] = ([group("Branch (choose one)", 1, [
    zbranch("Wildlife Biology", ["313101","313103","313105","313107","313109","313111","313113"], "313114","313116","313118","313120"),
    zbranch("Fisheries", ["313101","313115","313117","313119","313121","313123","313125"], "313122","313124","313126","313128"),
    zbranch("Entomology", ["313101","313127","313129","313131","313133","313135","313137"], "313130","313132","313134","313136")],
    note="The file has one table per branch. Each prints Thesis + Viva-Voce 'Or' Practical + Viva-Voce (Practical Group = A, Thesis Group = B); either way the year is 36 credits. The thesis row is printed as 'Thesis/Theory'.")], 36, k)

for did, v in M.items():
    items, tot, key = v[:3]; tmarks = v[3] if len(v) > 3 else None
    cr, mk, known = walk_min(items)
    if abs(cr - tot) > 1e-9: errors.append(f"masters {did}: {cr} vs {tot}"); continue
    if tmarks is not None and (not known or mk != tmarks): errors.append(f"masters {did}: marks {mk} vs {tmarks}"); continue
    out["masters"][did] = {"final": {"source": MZIP, "file": key.split("__")[1] + ".doc", "totalCredits": tot, "totalMarks": tmarks, "items": items}}

# ---------- 2024-25 syllabus (1st and 2nd year only; NU has not published 3rd/4th yet) ----------
import sys, urllib.parse
sys.path.insert(0, ROOT + '/research/tools')
from clean2024 import clean
N = json.load(open(ROOT + '/research/new2024/parsed.json'))
LINKS = [l.strip() for l in open(ROOT + '/research/new2024/links.txt') if l.strip()]
def link_for(fname):
    for l in LINKS:
        if os.path.basename(l).rsplit('.', 1)[0] == fname: return 'https://www.nu.ac.bd/' + urllib.parse.quote(l)
    raise SystemExit('no link for ' + fname)
FILE2024 = {
 ('accounting','y1'):'Accounting_First_Year_Pub_Date_12112025', ('anthropology','y1'):'Anthropology_First_Year_Pub_Date_12112025',
 ('arabic','y1'):'Arabic_First_Year_Pub_Date_12112025', ('biochemistry','y1'):'Biochemistry_and_Molecular_Biology_First_Year_Pub_Date_12112025',
 ('botany','y1'):'Botany_First_Year_Pub_Date_12112025', ('economics','y1'):'Economics_First_Year_Pub_Date_12112025',
 ('finance','y1'):'Finance_and_Banking_First_Year_Pub_Date_12112025', ('history','y1'):'History_First_Year_Pub_Date_12112025',
 ('home-economics','y1'):'Home_Economics_First_Year_Pub_Date_12112025', ('lis','y1'):'Library_Science_First_Year_Pub_Date_12112025',
 ('management','y1'):'Management_First_Year_Pub_Date_12112025', ('marketing','y1'):'Marketing_First_Year_Pub_Date_12112025',
 ('soil-science','y1'):'Soil_Science_First_Year_Pub_Date_12112025', ('statistics','y1'):'Statistics_First_Year_Pub_Date_12112025',
 ('zoology','y1'):'Zoology_First_Year_Pub_Date_12112025',
 ('accounting','y2'):'Second-Year-Syllabus_Accounting_Session-2024–2025', ('bangla','y2'):'Second-Year-Syllabus_Bangla_Session-2024–2025',
 ('biochemistry','y2'):'Second-Year-Syllabus_Biochemistry_Session-2024–2025', ('economics','y2'):'Second-Year-Syllabus_Economics_Session-2024–2025',
 ('english','y2'):'Second-Year-Syllabus_English_Session-2024–2025', ('finance','y2'):'Second-Year-Syllabus_Finance-and-Banking_Session-2024–2025',
 ('history','y2'):'Second-Year-Syllabus_History_Session-2024–2025', ('management','y2'):'Second-Year-Syllabus_Management_Session-2024–2025',
 ('marketing','y2'):'Second-Year-Syllabus_Marketing_Session-2024–2025', ('philosophy','y2'):'Second-Year-Syllabus_Philosophy_Session-2024–2025',
 ('soil-science','y2'):'Second-Year-Syllabus_Soil_Science_Session-2024–2025', ('statistics','y2'):'Second-Year-Syllabus_Statistics_Session-2024–2025',
 ('zoology','y2'):'Second-Year-Syllabus_Zoology_Session-2024–2025', ('ihc','y2'):'honours-second-year-2024–2025-Islamic-History-and-Culture',
}
# names that the PDF layout splits across lines; fixed from the same table / detailed syllabus
NAME2024 = {"219901": "History of Bangladesh: Language, Culture and Identity", "219903": "Information and Communication Technology",
  "219904": "Lab: Information and Communication Technology", "8221171": "Functional English",
  "8226601": "Applied Information and Communication Technology (Applied ICT)", "8226602": "Practical: Applied ICT",
  "8223655": "Mathematical Methods", "8223656": "Lab-3: Numerical Analysis, Probability Distribution, and Sampling Technique",
  "8222263@statistics": "Bangladesh Economy", "8221557": "History of Europe, 1453-1815", "8221565": "Bangla Language and Literature",
  "8222651": "Principles of Accounting", "212807": "Chemistry-I", "212808": "Chemistry-I Practical"}
# Hand-written 2024-25 years: the parser saw the right totals but could not read the merged
# "or" cells / "any two sets" headings on its own. Each is copied from the PDF table and total-checked below.
COMMON1 = [c("219901","History of Bangladesh: Language, Culture and Identity",100,4), c("219903","Information and Communication Technology",75,3), c("219904","Lab: Information and Communication Technology",25,1)]
COMMON2 = lambda viva: [c("8221171","Functional English",100,4), c("8226601","Applied Information and Communication Technology (Applied ICT)",75,3), c("8226602","Practical: Applied ICT",25,1), viva]
SOC1N = lambda *opts: group("Allied paper (choose one)", 1, single(*opts))
SOCI = c("212009","Introducing Sociology",100,4); SW = c("212109","Introduction to Social Work",100,4); POLS = c("211909","Introduction to Political Science",100,4); ECO = c("212209","Principles of Economics",100,4)
SOC2N = SOC1N(c("8222059","Sociology of Bangladesh",100,4), c("8222165","Bangladesh Society and Culture",100,4))
def sets(title, n, *bundles): return group(title, n, [opt(b[0], *b[1:]) for b in bundles])
HAND2024 = {
 ('english','y1'): ('English_First_Year_Pub_Date_12112025', [c("211101","English Reading Skills",100,4), c("211103","English Writing Skills",100,4), c("211105","Introduction to Poetry",100,4),
    c("211107","Introduction to Prose: Fiction and Non-Fiction",100,4), SOC1N(c("211009","Bangla Language and Literature (বাংলা ভাষা ও সাহিত্য)",100,4), SOCI, POLS)] + COMMON1, (700,28)),
 ('sanskrit','y1'): ('Sanskrit_First_Year_Pub_Date_12112025', [c("211301","History of Sanskrit Literature",100,4), c("211303","Sanskrit Language and Grammar-1",100,4), c("211305","History of Vedic Literature",100,4),
    c("211307","Sanskrit Story Literature",100,4), SOC1N(c("211011","History of Bangla Language and Functional Bangla (বাংলা ভাষার ইতিহাস ও ব্যবহারিক বাংলা)",100,4), SOCI, POLS)] + COMMON1, (700,28)),
 ('philosophy','y1'): ('Philosophy_First_Year_Pub_Date_12112025', [c("211701","Problems of Philosophy",100,4), c("211703","History of Western Philosophy: Ancient and Medieval",100,4), c("211705","General Ethics",100,4),
    c("211707","Psychology",100,4), SOC1N(SOCI, SW, POLS)] + COMMON1, (700,28)),
 ('pali','y1'): ('Pali_First_Year_Pub_Date_12112025', [c("211401","Life and Teaching of Gautam Buddha",100,4), c("211433","Introduction to Pali Grammar and Translation",100,4), c("211405","History of Pali Language and Literature",100,4),
    c("211407","Pali Poetical Texts and Translation",100,4), SOC1N(SOCI, SW, POLS)] + COMMON1, (700,28)),
 ('political-science','y1'): ('Political_Science_First_Year_Pub_Date_12112025', [c("211901","Political Institutions and Organizations",100,4), c("211903","Ancient and Medieval Political Thought",100,4),
    c("211905","Government and Politics in South Asia",100,4), c("211907","Introduction to Public Administration",100,4), SOC1N(SOCI, SW, ECO)] + COMMON1, (700,28)),
 ('sociology','y1'): ('NU_HONOURS_1ST_YEAR_SOCIOLOGY_SYLLABUS_FINAL_24.11.25', [c("212001","Introduction to Sociology",100,4), c("212003","Social History and World Civilization",100,4), c("212005","Sociology of Marriage and Family",100,4),
    c("212007","Social Problem and Issues",100,4), SOC1N(ECO, POLS)] + COMMON1, (700,28)),
 ('physics','y1'): ('Physics_First_Year_Pub_Date_12112025', [c("212701","Mechanics",100,4), c("212703","Properties of Matter, Waves & Oscillations",100,4), c("212705","Heat, Thermodynamics and Radiation",100,4),
    c("212706","Practical-I (Properties of Matter, Waves & Oscillations, Heat, Thermodynamics and Radiation)",100,4),
    sets("Allied subjects (any two sets)", 2, ("Mathematics", c("213709","Foundations of Mathematics",100,4), c("213711","Calculus-1",50,2)),
         ("Chemistry", c("212807","Chemistry-I",100,4), c("212808","Chemistry-I Practical",50,2)), ("Statistics", c("213607","Fundamentals of Statistics",100,4), c("213610","Lab-1: Fundamentals of Statistics",50,2)))] + COMMON1, (900,36)),
 ('environmental-science','y1'): ('Environment_Science_First_Year_Pub_Date_12112025', [c("214401","Introduction to Environmental Science",100,4), c("214403","Fundamental of Earth Sciences",100,4), c("214405","Fundamental of Biotic Environment",100,4),
    c("214406","Laboratory and Field Work on Environmental Sciences-I",100,4)] + COMMON1 + [
    sets("Allied subjects (any two)", 2, ("Chemistry", c("212807","Chemistry-I",100,4), c("212808","Chemistry-I Practical",50,2)),
         ("Geography and Environment", c("213207","Introduction to Geography and Environment",100,4), c("213208","Geography and Environment Practical-I",50,2)),
         ("Statistics", c("213607","Fundamentals of Statistics",100,4), c("213610","Lab-I: Fundamentals of Statistics",50,2)))], (900,36)),
 ('physics','y2'): ('Second-Year-Syllabus_Physics_Session-2024–2025', [c("8222751","Electricity and Magnetism",100,4), c("8222753","Geometrical and Physical Optics",100,4), c("8222755","Classical Mechanics",100,4),
    c("8222758","Physics Practical-II (Electricity and Magnetism, Geometrical and Physical Optics)",100,4),
    sets("Allied subjects (any two sets)", 2, ("Mathematics", c("8223757","Calculus-II and Ordinary Differential Equations",100,4), c("8223758","Math Lab (Mathematica)",50,2)),
         ("Chemistry", c("8222859","General Chemistry-II",100,4), c("8222861","Environmental Chemistry",50,2)), ("Statistics", c("8223659","Methods of Statistics",100,4), c("8223660","Statistics Practical-II",50,2)))]
    + COMMON2(c("8222760","Viva Voce (Physics)",50,2)), (950,38)),
 ('islamic-studies','y2'): ('honours-second-year-2024–2025-Islamic-studies', [c("8221851","Study of al-Tafsir",100,4), c("8221853","Study of Al-Hadith",100,4), c("8221855","Al-Sirat al-Nabawiyyah",100,4),
    c("8221859","Social System and Family Welfare in Islam",100,4), SOC2N, c("8221959","Political Organization and Political System of UK and USA",100,4)] + COMMON2(c("8221862","Viva-voce (Islamic Studies)",50,2)), (850,34)),
 ('political-science','y2'): ('honours-second-year-2024–2025-Political_Science', [c("8221951","Political and Constitutional Development in British India (1757 to 1947)",100,4), c("8221953","Oriental Political Thought",100,4),
    c("8221955","Geopolitics and Bangladesh",100,4), c("8221957","International Politics",100,4), SOC2N, c("8222259","Bangladesh Economy",100,4)] + COMMON2(c("8221960","Viva-voce (Political Science)",50,2)), (850,34)),
}
# ---- added in the "more-departments" pass: tables with "any two/three", Group A/B routes or merged cells ----
GEO_NOTE24 = "The table says 'Students follow either Group-A or Group-B'. Group A is any two science sets (theory + practical), Group B is any three social-science papers. Both give the 12 allied credits the total needs."
HAND2024.update({
 ('chemistry','y1'): ('Chemistry_First_Year_Pub_Date_12112025', [c("212801","Physical Chemistry-I",100,4), c("212803","Fundamentals of Organic Chemistry",100,4),
    c("212805","Fundamentals of Inorganic Chemistry",100,4),
    c("212806","Chemistry Practical (Part A: Qualitative Inorganic Analysis; Part B: Inorganic Purification & Preparations, Elementary Crystal Chemistry)",100,4,
      creditNote="One course code with two printed parts of 50 marks / 2 credits each."),
    c("213709","Foundations of Mathematics",100,4), c("213711","Calculus-I",50,2),
    c("212707","Physics-I (Mechanics, Properties of Matter, Waves and Optics)",100,4), c("212709","Physics-II (Heat, Thermodynamics and Radiation)",50,2)] + COMMON1, (900,36)),
 ('chemistry','y2'): ('Second-Year-Syllabus_Chemistry_Session-2024–2025', [c("8222851","Physical Chemistry-II",100,4), c("8222853","Organic Chemistry",100,4),
    c("8222855","Chemistry of the Representative Elements & Its Applications",100,4), c("8222856","Quantitative Inorganic Analysis (Practical)",100,4),
    c("8223757","Calculus II and Ordinary Differential Equations",100,4), c("8223758","Math Lab (Mathematica)",50,2),
    c("8222757","Physics-III (Electricity and Modern Physics)",100,4), c("8222758","Physics-IV (Physics Practical)",50,2)]
    + COMMON2(c("8222858","Viva-Voce (Chemistry)",50,2)), (None,38),
    "Credits match the official 38. The table's Total row says 900 marks, but its own rows add up to 950 (the Mathematics and Physics 2nd-year tables with the same layout say 950), so no marks total is shown."),
 ('mathematics','y1'): ('Mathematics_Frist_Year_Pub_Date_12112025', [c("213701","Fundamentals of Mathematics",100,4), c("213703","Fundamentals of Calculus",100,4),
    c("213705","Linear Algebra and Analytic Geometry",100,4), c("213706","Math Lab-Practical I (Mathematica)",100,4),
    sets("Allied subjects (any two sets)", 2,
      ("Physics", c("212707","Physics-I (Mechanics, Properties of Matter, Waves and Optics)",100,4), c("212709","Physics-II (Heat, Thermodynamics and Radiation)",50,2)),
      ("Statistics", c("213607","Fundamentals of Statistics",100,4), c("213610","Lab-1: Fundamentals of Statistics",50,2)),
      ("Economics", c("212209","Principles of Economics",100,4), c("212211","Bangladesh Agricultural Economics",50,2)),
      ("Chemistry", c("212807","Chemistry-I",100,4), c("212808","Chemistry-I Practical",50,2)))] + COMMON1, (900,36)),
 ('mathematics','y2'): ('Second-Year-Syllabus_Mathematics_Session-2024–2025', [c("8223751","Advanced Calculus",100,4), c("8223753","Ordinary Differential Equations",100,4),
    c("8223755","Programming Fundamentals (FORTRAN)",100,4), c("8223756","Math Lab-Practical II (Mathematica and FORTRAN)",100,4),
    sets("Allied subjects (any two sets)", 2,
      ("Physics", c("8222757","Physics-III (Electricity and Modern Physics)",100,4), c("8222758","Physics-IV (Physics Practical)",50,2)),
      ("Statistics", c("8223659","Methods of Statistics",100,4), c("8223660","Lab: Methods of Statistics",50,2)),
      ("Economics", c("8222259","Bangladesh Economy",100,4), c("8222267","Mathematical Economics",50,2)),
      ("Chemistry", c("8222859","General Chemistry-II",100,4), c("8222861","Environmental Chemistry",50,2)))]
    + COMMON2(c("8223760","Viva-Voce (Mathematics)",50,2)), (950,38)),
 ('psychology','y1'): ('Psychology_First_Year_Pub_Date_12112025', [c("213401","Introduction to Psychology",100,4), c("213403","Experimental Psychology",100,4),
    c("213405","Statistics in Psychology I",100,4), c("213406","Practical: Introduction to Psychology",100,4)] + COMMON1 + [
    group("Allied subjects (any three)", 3, [
      opt("Sociology or Social Work", group("Choose one", 1, single(c("212009","Introducing Sociology",100,4), c("212109","Introduction to Social Work",100,4)))),
      opt("Introduction to Political Science", c("211909","Introduction to Political Science",100,4)),
      opt("Introduction to Philosophy", c("211709","Introduction to Philosophy",100,4)),
      opt("Introduction to Geography and Environment", c("213207","Introduction to Geography and Environment",100,4)),
      opt("Zoology-I", c("213107","Zoology-I",100,4))],
      note="The table prints one merged cell (100 x 3 marks, 3 x 4 credits) beside these papers, so each is 100 marks and 4 credits.")], (900,36)),
 ('psychology','y2'): ('Second-Year-Syllabus_Psychology_Session-2024–2025', [c("8223451","Child and Adolescent Psychology",100,4), c("8223453","Psychological Test and Measurement",100,4),
    c("8223455","Social Psychology",100,4), c("8223456","Practical: Experimentation",100,4),
    c("8221171","Functional English",100,4), c("8226601","Applied Information and Communication Technology (Applied ICT)",75,3), c("8226602","Practical: Applied ICT",25,1),
    group("Allied subjects (any three)", 3, [
      opt("Sociology of Bangladesh or Bangladesh Society and Culture", group("Choose one", 1, single(c("8222059","Sociology of Bangladesh",100,4), c("8222165","Bangladesh Society and Culture",100,4)))),
      opt("Political Organization and Political System of UK and USA", c("8221959","Political Organization and Political System of UK and USA",100,4)),
      opt("Bangladesh Philosophy", c("8221759","Bangladesh Philosophy",100,4)),
      opt("Geography of Landforms", c("8223257","Geography of Landforms",100,4)),
      opt("Chordates, Evolutionary and Applied Zoology", c("8223157","Chordates, Evolutionary and Applied Zoology",100,4))],
      note="The table prints one merged cell (100 x 3 marks, 3 x 4 credits) beside these papers, so each is 100 marks and 4 credits."),
    c("8223460","Viva Voce (Psychology)",50,2)], (950,38)),
 ('geography','y1'): ('Geography_and_Environment_First_Year_Pub_Date_12112025', [c("213201","Introduction to Geography and Environment",100,4),
    c("213203","Introduction to Physical Geography and Environment",100,4), c("213205","Introduction to Human Geography and Environment",100,4),
    c("213206","Practical-I",100,4)] + COMMON1 + [
    group("Allied subjects: choose a route", 1, [
      opt("Group A: any two science sets", sets("Group A (any two)", 2,
          ("Chemistry", c("212807","Chemistry-I",100,4), c("212808","Chemistry-I Practical",50,2)),
          ("Mathematics", c("213709","Foundations of Mathematics",100,4), c("213711","Calculus-I",50,2)),
          ("Botany", c("213007","Botany-I",100,4), c("213008","Botany Practical-I",50,2)),
          ("Zoology", c("213107","Zoology-I",100,4), c("213108","Zoology Practical-I",50,2)),
          ("Statistics", c("213607","Fundamentals of Statistics",100,4), c("213610","Lab-I: Fundamentals of Statistics",50,2)))),
      opt("Group B: any three social-science papers", group("Group B (any three)", 3, single(
          c("212009","Introducing Sociology",100,4), c("212109","Introduction to Social Work",100,4), c("211909","Introduction to Political Science",100,4),
          c("213407","Basic Psychology",100,4), c("212209","Principles of Economics",100,4))))], note=GEO_NOTE24)], (900,36)),
 ('geography','y2'): ('bachelor-of-science-honours-second-year-2024–2025-geography-and-environment', [c("8223251","Geomorphology",100,4), c("8223253","Climatology",100,4),
    c("8223255","Economic Geography",100,4), c("8223256","Practical-II",100,4),
    c("8221171","Functional English",100,4), c("8226601","Applied Information and Communication Technology (Applied ICT)",75,3), c("8226602","Practical: Applied ICT",25,1),
    c("8223258","Viva-voce (Geography and Environment)",50,2),
    group("Allied subjects: choose a route", 1, [
      opt("Group A: any two science sets", sets("Group A (any two)", 2,
          ("Chemistry", c("8222859","General Chemistry-II",100,4), c("8222861","Environmental Chemistry",50,2)),
          ("Mathematics", c("8223757","Calculus-II and Differential Equations",100,4), c("8223758","Math Lab (Mathematica)",50,2)),
          ("Botany", c("8223057","Botany-II",100,4), c("8223058","Botany Practical-II",50,2)),
          ("Zoology", c("8223157","Zoology-II",100,4), c("8223158","Zoology Practical-II",50,2)),
          ("Statistics", c("8223659","Methods of Statistics",100,4), c("8223660","Statistics Practical-II",50,2)))),
      opt("Group B: three social-science papers", group("Choose one", 1, single(c("8222059","Sociology of Bangladesh",100,4), c("8222165","Bangladesh Society and Culture",100,4))),
          c("8221959","Political Organization and The Political System of UK and USA",100,4), c("8222259","Bangladesh Economy",100,4))], note=GEO_NOTE24)], (950,38)),
 ('social-work','y1'): ('Social_Work_First_Year_Pub_Date_12112025', [c("212101","Induction of Social Work",100,4), c("212103","Bangladesh Studies: Society, Governance and Politics",100,4),
    c("212105","History and Philosophy of Social Welfare",100,4), c("212107","Social Problem Analysis and Interventions",100,4),
    SOC1N(c("213407","Basic Psychology",100,4), c("212009","Introducing Sociology",100,4)),
    c("219903","Information and Communication Technology (ICT)",75,3), c("219904","Lab-Information and Communication Technology (ICT)",25,1),
    c("219901","History of Bangladesh: Language, Culture and Identity",100,4)], (700,28)),
 ('social-work','y2'): ('bachelor-of-social-sciences-honours-second-year-2024–2025-social-work', [c("8222151","Mental Health and Psychiatric Social Work",100,4),
    c("8222153","Social Policy Analysis and Planning",100,4), c("8222155","Gender Studies and Social Development",100,4), c("8222157","Green Social Work and Climate Justice",100,4),
    c("8221061","History of Bangla Language and Functional Bangla (বাংলা ভাষার ইতিহাস ও ব্যবহারিক বাংলা)",100,4),
    SOC1N(c("8222269","Fundamentals of Economics",100,4), c("8221969","Fundamentals of Political Science",100,4)),
    c("8226601","Applied Information and Communication Technology (Applied ICT)",75,3), c("8226602","Practical: Applied ICT",25,1),
    c("8221171","Functional English",100,4), c("8221064","Viva-voce (Social Work)",50,2)], (850,34)),
})
out["honours2024"] = {}
for (did, y), fname in FILE2024.items():
    v = N[fname]
    if not v.get('ok'): errors.append(f'2024 {did} {y}: parser did not accept {fname}'); continue
    items = []
    for x in v['items']:
        def nm(code, name):
            return NAME2024.get(f'{code}@{did}') or NAME2024.get(code) or clean(name)
        if 'choice' in x:
            items.append(group("Choose one", 1, single(*[c(o['code'], nm(o['code'], o['name']), x['marks'], int(x['credits']) if x['credits'] == int(x['credits']) else x['credits']) for o in x['choice']])))
        else:
            cr = x['credits']; cr = int(cr) if cr == int(cr) else cr
            items.append(c(x['code'], nm(x['code'], x['name']), x['marks'], cr))
    if (did, y) == ('bangla', 'y2'):
        items = [it for it in items if it.get('code') != '8222159'] 
        items.insert(4, group("Allied paper (choose one)", 1, single(c("8222059", "Sociology of Bangladesh", 100, 4), c("8222159", "Social Work Practice", 100, 4))))
    tot = v['total']; cr, mk, known = walk_min(items)
    if cr != tot[1] or mk != tot[0]: errors.append(f'2024 {did} {y}: {mk}/{cr} vs {tot}'); continue
    out["honours2024"].setdefault(did, {})[y] = {"source": link_for(fname), "file": os.path.basename(link_for(fname)).replace('%E2%80%93','–'), "totalCredits": tot[1], "totalMarks": tot[0], "items": items}

for (did, y), v in HAND2024.items():
    fname, items, tot = v[:3]; note = v[3] if len(v) > 3 else None
    cr, mk, known = walk_min(items)
    if tot[0] is None:  # marks total printed wrong in the PDF: credits must still match the PDF's Total row
        if cr != tot[1] or tot[1] != N[fname]['total'][1] or not note: errors.append(f'2024 hand {did} {y}: {cr} vs {tot} / pdf {N[fname]["total"]}'); continue
    elif cr != tot[1] or mk != tot[0] or tot != tuple(N[fname]['total']): errors.append(f'2024 hand {did} {y}: {mk}/{cr} vs {tot} / pdf {N[fname]["total"]}'); continue
    out["honours2024"].setdefault(did, {})[y] = {"source": link_for(fname), "file": os.path.basename(link_for(fname)).replace('%E2%80%93','–'), "totalCredits": tot[1], "totalMarks": tot[0], "items": items}
    if note: out["honours2024"][did][y]["note"] = note

# ---------- Preliminary to Masters (syllabus effective from session 2016-17) ----------
# Rows (code, credits) come from research/prelim/parsed.json (parse_prelim.py reads each PDF's course table).
# Titles that the PDF splits over two lines, and the Bangla department's titles (printed in the Bijoy font with
# an English line under each), are written out below from the same table.
PZIP = "https://www.nu.ac.bd/uploads/2018/01/Preliminary-to-Masters-Syllabus-2016-2017-20-04-16.zip"
PP = json.load(open(ROOT + '/research/prelim/parsed.json'))
PFILE = {"arabic": "Arts__Arabic", "bangla": "Arts__Bangla", "english": "Arts__English", "history": "Arts__History", "ihc": "Arts__Islamic History & Culture",
  "islamic-studies": "Arts__Islamic Studies", "lis": "Arts__Librry and Information Science", "pali": "Arts__Pali", "philosophy": "Arts__Philosophy",
  "sanskrit": "Arts__Sanskrit", "accounting": "Business_Administration__Accounting", "finance": "Business_Administration__Finance and Banking",
  "management": "Business_Administration__Management", "marketing": "Business_Administration__Marketing",
  "biochemistry": "Science__Biochemistry and Molecular Biology", "botany": "Science__Botany", "chemistry": "Science__Chemistry",
  "cse": "Science__Computer Science", "geography": "Science__Geography and Environment", "home-economics": "Science__Home Economics",
  "mathematics": "Science__Mathematics", "physics": "Science__Physics", "psychology": "Science__Psychology", "soil-science": "Science__Soil Science",
  "statistics": "Science__Statistics", "zoology": "Science__Zoology", "economics": "Social_Science__Economics",
  "political-science": "Social_Science__Political Science", "social-work": "Social_Science__Social Work", "sociology": "Social_Science__Sociology"}
PTITLE = {
  "411001": "History of Bengali Literature (Ancient & Medieval Era)", "411003": "History of Bengali Literature (Modern Era)",
  "411005": "Ancient & Medieval Literature", "411007": "Bengali Folk Literature & Theory", "411009": "Modern Literature",
  "411011": "Literary Theory, Morphology, Poetical Metre and Adornments", "411013": "Phonetics, Linguistics and Bengali Grammar",
  "411015": "History of Bengali Language and Script/Epigraphs", "411016": "Viva-Voce",
  "411101": "Language: Grammar, Reading, Writing and Comprehension", "411116": "Viva and Tutorial",
  "411507": "History of Russia and USA (1776-1917) (Selected topics)",
  "411601": "History of the Muslim Rule in North Africa and Spain (712-1492)",
  "411603": "Development of Muslim Administration (Prophet (s), Khulafa i Rashidun, Umayyad and Abbasids)",
  "411605": "Muslim Administration in India (Sultanat and Mugal)", "411613": "Development of Muslim Historiography (Arab Khilafat and India)",
  "413807": "Computer Application in Libraries; Information Science; Documentation and Information Retrieval",
  "413809": "Organization of Knowledge (Classification-theory)", "413811": "Organization of Knowledge (Cataloguing-theory)",
  "413814": "Organization of Knowledge (Classification-Practical)", "413816": "Organization of Knowledge (Cataloguing-Practical)",
  "413005": "Bryophyta and Pteridophyta, Gymnosperms and Palaeobotany and Palynology",
  "413007": "Taxonomy of Angiosperms, Economic Botany, Plant Anatomy, Embryology of Angiosperms",
  "413009": "Plant Ecology, Environment Science, Soil and Plant Nutrition",
  "413013": "Cytology and Cytogenetics, Genetics, Plant Breeding and Evolution", "413014": "Practical (with Viva-Voce)",
  "412814": "Practical (any 3 experiments, lab note book + viva-voce)",
  "410216": "Practical (seven labs of 1 credit each)",
  "413201": "Development of Geographical Thoughts and Concepts",
  "413603": "Methods of Statistics-II", "413605": "Sampling Technique", "413607": "Design of Experiments", "413609": "Regression Analysis", "413611": "Research Methodology",
  "413107": "Genetic Engineering, Biotechnology, Demography and Family Planning",
  "412209": "Economic History of UK, USA, China, Japan and Russia",
}
PNOTE = {"410216": "One 7-credit practical code: Digital System, OOP, Microprocessor, Software Engineering, Computer Graphics, Compiler and AI labs (1 credit each)."}
def prow(code, r):
    x = c(code, PTITLE.get(code) or r["title"], None, int(r["credits"]) if r["credits"] == int(r["credits"]) else r["credits"])
    if code in PNOTE: x["creditNote"] = PNOTE[code]
    return x
PGROUP = {  # rows that the table prints as "A or B" / "any two" / "any one"
  "philosophy": [("411707", "411709", "Symbolic Logic or Aesthetics (choose one)", 1)],
  "accounting": [("412301", "412217", "Principles of Marketing or Managerial Economics (choose one)", 1)],
  "mathematics": [("413711", "413717", "Optional courses (any two)", 2)],
  "statistics": [("413613", "413615", "Optional papers (any one)", 1)],
}
PGNOTE = {"accounting": "The table says students who did not study Economics or Marketing at degree level take one of these; those who studied Economics take Marketing, and those who studied Marketing take Economics."}
out["prelim"] = {}
for did, key in PFILE.items():
    rows = PP[key]["rows"]; tot = PP[key]["total"]; items = []; i = 0
    spans = {a: (b, t, n) for a, b, t, n in PGROUP.get(did, [])}
    codes = [r["code"] for r in rows]
    while i < len(rows):
        r = rows[i]
        if r["code"] in spans:
            b, t, n = spans[r["code"]]; j = codes.index(b)
            opts = [c(x["code"], PTITLE.get(x["code"]) or x["title"], None, 4) for x in rows[i:j + 1]]
            if any(x["credits"] not in (None, 4) for x in rows[i:j + 1]): errors.append(f"prelim {did}: group credits"); break
            items.append(group(t, n, single(*opts), note=PGNOTE.get(did))); i = j + 1; continue
        if r["credits"] is None: errors.append(f"prelim {did}: no credits for {r['code']}"); break
        items.append(prow(r["code"], r)); i += 1
    cr, mk, known = walk_min(items)
    if cr != tot: errors.append(f"prelim {did}: {cr} vs {tot}"); continue
    out["prelim"][did] = {"prelim": {"source": PZIP, "file": key.split("__")[1].replace("Librry", "Library") + ".pdf", "totalCredits": tot, "totalMarks": None, "items": items}}

# ---------- CSE Honours, 2017-18 syllabus (semester based, credit hours only) ----------
CZIP = "https://www.nu.ac.bd/uploads/2018/Computer%20Science%20and%20Engineering,%20CSE%20(Hon's)%20Syllabus%202017-2018.zip"
C17 = {}
C17["y1"] = [cs("510201","Structured Programming Language",3,1), cs("510202","Structured Programming Language Lab",1.5,1), cs("510203","Electrical and Electronic Circuit",3,1),
  cs("510204","Electrical and Electronic Circuit Lab",1.5,1), cs("510205","Calculus",3,1), cs("510207","Physics",3,1), cs("510209","English",3,1),
  cs("510221","Digital Systems Design",3,2), cs("510222","Digital Systems Lab",1.5,2), cs("510223","Discrete Mathematics",3,2), cs("510225","Linear Algebra",3,2),
  cs("510227","Statistics and Probability",3,2), cs("510229","History of the Emergence of Independent Bangladesh",3,2)]
C17["y2"] = [cs("520201","Data Structure",3,3), cs("520202","Data Structure Lab",1.5,3), cs("520203","Object Oriented Programming",3,3), cs("520204","Object Oriented Programming Lab",1.5,3),
  cs("520205","Computer Architecture",3,3), cs("520207","Ordinary Differential Equation",3,3), cs("520209","Fundamental of Business Studies",3,3),
  cs("520221","Database Management System",3,4), cs("520222","Database Management System Lab",1.5,4), cs("520223","Microprocessor and Assembly Language",3,4),
  cs("520224","Microprocessor and Assembly Language Lab",1.5,4), cs("520225","Design and Analysis of Algorithms",3,4), cs("520226","Design and Analysis of Algorithms Lab",1.5,4),
  cs("520227","Numerical Analysis",3,4)]
C17["y3"] = [cs("530201","Peripheral and Interfacing",3,5), cs("530202","Peripheral and Interfacing Lab",1.5,5), cs("530203","Data and Telecommunications",3,5),
  cs("530204","Data and Telecommunications Lab",1.5,5), cs("530205","Operating System",3,5), cs("530206","Operating System Lab",1.5,5), cs("530207","Economics",3,5),
  cs("530219","Software Engineering",3,6), cs("530220","Software Engineering Lab",1.5,6), cs("530221","Computer Networking",3,6), cs("530222","Computer Networking Lab",1.5,6),
  cs("530223","Embedded System Programming",3,6), cs("530224","Embedded System Programming Lab",1.5,6), cs("530225","Theory of Computation",3,6)]
C17OPT = [("540223","Simulation and Modeling"),("540225","Parallel and Distributed Systems"),("540227","Digital Signal Processing"),("540229","Digital Image Processing"),
  ("540231","Multimedia"),("540233","Pattern Recognition"),("540235","Design and Analysis of VLSI Systems"),("540237","Micro-controller and Embedded System"),
  ("540239","Cyber Law and Computer Forensic"),("540241","Natural Language Processing"),("540243","System Analysis and Design"),("540245","Optical Fiber Communication"),
  ("540247","Human Computer Interaction"),("540249","Graph Theory")]
C17LAB = [("540224","Simulation and Modeling Lab"),("540226","Parallel and Distributed Systems Lab"),("540228","Digital Signal Processing Lab"),("540230","Digital Image Processing Lab"),
  ("540232","Multimedia Lab"),("245034","Pattern Recognition Lab"),("540236","Design and Testing of VLSI Systems Lab"),("540238","Micro-controller and Embedded System Lab"),
  ("540240","Cyber Law and Computer Forensics Lab"),("540242","Natural Language Processing Lab"),("540244","System Analysis and Design Lab"),("540246","Optical Fiber Communication Lab"),
  ("540248","Human Computer Interaction Lab"),("540250","Graph Theory Lab")]
C17["y4"] = [cs("540201","Artificial Intelligence",3,7), cs("540202","Artificial Intelligence Lab",1.5,7), cs("540203","Compiler Design and Construction",3,7), cs("540204","Compiler Design Lab",1.5,7),
  cs("540205","Computer Graphics",3,7), cs("540206","Computer Graphics Lab",1.5,7), cs("540207","E-Commerce and Web Engineering",3,7), cs("540208","E-Commerce and Web Engineering Lab",1.5,7),
  cs("540219","Network and Information Security",3,8), cs("540220","Network and Information Security Lab",1.5,8), cs("540221","Information System Management",3,8),
  cs("540222","Project/Industry Attachment",6,8),
  group("Semester 8 optional course (any one)",1,single(*[cs(a,b,3,8) for a,b in C17OPT])),
  group("Semester 8 optional lab (any one)",1,single(*[cs(a,b,1.5,8) for a,b in C17LAB]),
        note="Printed as 'any one'. The Pattern Recognition Lab code is printed as 245034, unlike the other 5402xx lab codes; it is kept as printed.")]
C17TOT = {"y1": (18.0, 16.5), "y2": (18.0, 16.5), "y3": (16.5, 16.5), "y4": (18.0, 18.0)}  # the PDFs' "Total Credits in ... Semester" rows
C17FILE = {"y1": "1st", "y2": "2nd", "y3": "3rd", "y4": "4th"}
out["honours2017"] = {"cse": {}}
for y, items in C17.items():
    def sem_sum(items):
        acc = {}
        for it in items:
            if "group" in it:
                for k2, v2 in sem_sum(it["options"][0]["items"]).items(): acc[k2] = acc.get(k2, 0) + v2 * it["pick"]
            else: acc[it["semester"]] = acc.get(it["semester"], 0) + it["credits"]
        return acc
    ss = sem_sum(items); want = C17TOT[y]; got = tuple(ss[k] for k in sorted(ss))
    cr, _, _ = walk_min(items)
    if got != want or abs(cr - sum(want)) > 1e-9: errors.append(f"cse 2017 {y}: {got} vs {want}"); continue
    out["honours2017"]["cse"][y] = {"source": CZIP, "file": f"Computer Science and Engineering {C17FILE[y]} Year_Pub_Date_15092019.pdf", "totalCredits": sum(want), "totalMarks": None, "items": items,
        "note": "CSE 2017-18 syllabus (effective from session 2017-18). Credit hours only."}

CSE_NEWER = "NU published a newer CSE syllabus effective from session 2017-18. If your session is 2017-18 or later, pick the '2017-18 to 2023-24 (CSE)' syllabus above."
for y in out["honours"].get("cse", {}).values():
    y["note"] = (y["note"] + " " if y.get("note") else "") + CSE_NEWER
# cosmetic: one spelling per shared course code (official tables spell a few slightly differently)
NAME_FIX = {"211501": "History of the Emergence of Independent Bangladesh", "221109": "English (Compulsory)",
            "312720": "Practical (three experiments, lab note book, viva on experiments)"}
def fixnames(items):
    for it in items:
        if "group" in it:
            for o in it["options"]: fixnames(o["items"])
        elif it.get("code") in NAME_FIX: it["name"] = NAME_FIX[it["code"]]
for lv in out.values():
    for d in lv.values():
        for y in d.values(): fixnames(y["items"])
from updates_2026 import apply as apply_updates
apply_updates(ROOT, out, walk_min, errors)

meta = [{"id": d, "name": n, "faculty": f} for d, n, f, _ in DEPTS] + [{"id": "pali", "name": "Pali", "faculty": "BA"}]
if errors:
    print("ERRORS:"); print("\n".join(errors))
js = "/* Generated by research/tools/build_data.py from NU's official syllabus files. Do not edit by hand. */\n"
js += "(function (root) {\n  var SYLLABUS = " + json.dumps({"departments": meta, **out}, ensure_ascii=False, separators=(",",":")) + ";\n"
js += "  if (typeof module !== 'undefined' && module.exports) module.exports = SYLLABUS; else root.NU_SYLLABUS = SYLLABUS;\n})(this);\n"
import os; os.makedirs(ROOT + '/js', exist_ok=True)
open(ROOT + '/js/syllabus.js','w').write(js)
print("honours years:", sum(len(v) for v in out["honours"].values()), "masters:", len(out["masters"]))
print({d: sorted(v) for d, v in out["honours"].items() if len(v) < 4})
