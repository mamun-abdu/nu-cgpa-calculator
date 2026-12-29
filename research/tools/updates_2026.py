"""Syllabus updates checked against nu.ac.bd on 29 December 2026.

Applied by build_data.py after the base tables are built.
"""
import copy, json, os, urllib.parse

NOTICE = "https://www.nu.ac.bd/uploads/notices/notice_6229_pub_date_30112026.pdf"


def c(code, name, credits=4, marks=None, **kw):
    d = {"code": code, "name": name, "marks": marks if marks is not None else credits * 25, "credits": credits}
    d.update(kw)
    return d


def opt(label, *items):
    return {"label": label, "items": list(items)}


def group(title, pick, options, note=None):
    g = {"group": title, "pick": pick, "options": options}
    if note:
        g["note"] = note
    return g


def one(*courses, title="Allied paper (choose one)"):
    return group(title, 1, [opt(x["name"], x) for x in courses])


def core(*rows):
    return [c(code, name) for code, name in rows]


def common1():
    return [c("219901", "History of Bangladesh: Language, Culture and Identity"),
            c("219903", "Information and Communication Technology", 3),
            c("219904", "Lab: Information and Communication Technology", 1)]


def common2(code, name, ict_first=False):
    eng = c("8221171", "Functional English")
    ict = [c("8226601", "Applied Information and Communication Technology (Applied ICT)", 3),
           c("8226602", "Practical: Applied ICT", 1)]
    return (ict + [eng] if ict_first else [eng] + ict) + [c(code, name, 2)]


def soc1(): return c("212009", "Introducing Sociology")
def sw1(): return c("212109", "Introduction to Social Work")
def pol1(): return c("211909", "Introduction to Political Science")
def soc2(): return c("8222059", "Sociology of Bangladesh")
def bsc2(): return c("8222165", "Bangladesh Society and Culture")
def eco2(): return c("8222259", "Bangladesh Economy")


ARTS1, ARTS2, SCI2 = (700, 28), (850, 34), (950, 38)

NEW2024 = {
    ("bangla", "y1"): ("https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Bangla_First_Year_Pub_Date_12112025.pdf", ARTS1, core(
        ("211001", "History and Culture of Bangladesh and Bengalies (From Ancients to 2000 AD)"),
        ("211003", "History of Bangla Language and Functional Bangla"),
        ("211005", "Bangla Poetry-1"), ("211007", "Bangla Novel-1")) + [one(soc1(), sw1(), pol1())] + common1()),
    ("ihc", "y1"): ("https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Islamic_History_&_Culture_First_Year_Pub_Date_12112025.pdf", ARTS1, core(
        ("211601", "History of the Muslims (570-750, Prophet Muhammad (sm), Khulafa-i-Rashidun and the Umayyads)"),
        ("211603", "History of The Muslims (750-1258, The Abbasids and the Regional Dynasties)"),
        ("211605", "History of the Muslims in Spain (711-1492)"),
        ("211607", "Pre-Islamic Arabia and Ancient Civilization"))
        + [one(soc1(), pol1(), c("212209", "Principles of Economics"))] + common1()),
    ("islamic-studies", "y1"): ("https://www.nu.ac.bd/Syllabus/Syllabus_Honours/BA_Honours/Islamic_Studies_First%20Year_Pub_Date_12112025.pdf", ARTS1, core(
        ("211801", "Quranic Studies"), ("211807", "Principles and History of Tafsir Literature"),
        ("211803", "Introduction to Islam"), ("211805", "Introduction to Islamic Da'wah"))
        + [one(soc1(), sw1(), pol1())] + common1()),
    ("anthropology", "y2"): ("https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Anthropology_Session-2024%E2%80%932025.pdf", ARTS2, core(
        ("8224051", "Early Anthropological Theory"), ("8224053", "Research Methodology-I"),
        ("8224055", "Economic Anthropology"), ("8224057", "European Social History and Culture"))
        + [soc2(), eco2()] + common2("8224060", "Viva (Anthropology)")),
    ("arabic", "y2"): ("https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Arabic_Session-2024%E2%80%932025.pdf", ARTS2, core(
        ("8221251", "Classic Poetry"), ("8221253", "Communicative Arabic-II"), ("8221255", "Arabic Grammar (Nahu)"),
        ("8221257", "History of Arabic Literature (750-1258) AD"), ("8221259", "Islamic Ideology"),
        ("8221959", "Political Organization & Political System of UK & USA")) + common2("8221262", "Viva-Voce (Arabic)")),
    ("lis", "y2"): ("https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Library-and-Information-Science_Session-2024%E2%80%932025.pdf", ARTS2, core(
        ("8223851", "Records Management, Archives and Museology"), ("8223853", "Information Sources and Services"),
        ("8223855", "Information Resources Development"), ("8223857", "Information Networking and Resource Sharing"))
        + [one(c("8221969", "Fundamentals of Political Science"), c("8223461", "Social Psychology")), one(soc2(), bsc2())]
        + common2("8223860", "Viva-voce (Library and Information Science)", ict_first=True)),
    ("sanskrit", "y2"): ("https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Sanskrit_Session-2024%E2%80%932025.pdf", ARTS2, core(
        ("8221351", "Sanskrit Language and Grammar-2"), ("8221353", "Sanskrit Poetry"),
        ("8221355", "Sanskrit Prose"), ("8221357", "Sanskrit Poetics"))
        + [one(soc2(), c("8221061", "History of Bengali Literature")), one(bsc2(), eco2())]
        + common2("8221360", "Viva-voce (Sanskrit)")),
    ("botany", "y2"): ("https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/honours-second-year-2024%E2%80%932025-botany.pdf", SCI2, core(
        ("8223051", "Higher Cryptogams"), ("8223053", "Gymnosperm and Palaeobotany, Palynology"),
        ("8223055", "Taxonomy of Angiosperms"),
        ("8223056", "Practical-II (Higher Cryptogams, Gymnosperm and Palaeobotany, Palynology, Taxonomy of Angiosperms)"),
        ("8223157", "Zoology-II (Chordates, Evolutionary and Applied Zoology)"))
        + [c("8223158", "Zoology Practical-II (Chordates)", 2), c("8222861", "Environmental Chemistry", 2),
           one(c("8222859", "General Chemistry-II"), c("8222159", "Social Work Practice"), soc2(),
               c("8223257", "Geography of Landforms"))]
        + common2("8223058", "Viva-Voce (Botany)")),
    ("home-economics", "y2"): ("https://www.nu.ac.bd/Syllabus/Syllabus_Honours/honours-second-year-2024%E2%80%932025/Second-Year-Syllabus_Home-Economics_Session-2024%E2%80%932025.pdf", SCI2, core(
        ("8223551", "Food Science and Technology"), ("8223553", "Family Resource Management"),
        ("8223555", "Principles of Family Clothing"),
        ("8223556", "Practical: Food Science and Technology, Family Resource Management, Principles of Family Clothing"))
        + common2("8223558", "Viva-voce (Home Economics)")
        + [group("Allied subjects: choose a route", 1, [
            opt("Group A: any two sets", group("Group A (any two)", 2, [
                opt("Psychology", c("8223457", "Developmental Psychology"), c("8223458", "Practical: Developmental Psychology", 2)),
                opt("Biochemistry", c("8222959", "Biochemistry and Metabolism"), c("8222960", "Practical: Biochemistry", 2)),
                opt("Social Work", c("8222159", "Social Work Practice"), c("8222160", "Field Work", 2))])),
            opt("Group B: any three papers", group("Group B (any three)", 3, [opt(x["name"], x) for x in (
                soc2(), bsc2(), c("8223261", "Tourism Geography and Bangladesh Tourism Resources"), eco2())]))])]),
}

# Title corrections taken from the 30 November 2026 notice.
TITLES = {
    "212007": "Social Problems and Issues",
    "214005": "Introduction to Biological Anthropology and Archaeology",
    "213008@biochemistry": "Botany Practical-I",
    "213108@biochemistry": "Zoology Practical-I",
}
SHARED1 = {"219901": "History of Bangladesh: Language, Culture and Identity",
           "219903": "Information and Communication Technology",
           "219904": "Lab: Information and Communication Technology"}


def courses(items):
    for it in items:
        if "group" in it:
            for o in it["options"]:
                yield from courses(o["items"])
        else:
            yield it


def rename(items, fn):
    """Rename courses in place, keeping single-course option labels in step."""
    out = []
    for it in items:
        if "group" in it:
            for o in it["options"]:
                before = o["items"][0].get("name") if len(o["items"]) == 1 else None
                o["items"] = rename(o["items"], fn)
                if before and o["label"] == before and o["items"]:
                    o["label"] = o["items"][0]["name"]
            out.append(it)
        else:
            out.extend(fn(it))
    return out


def apply(root, out, walk_min, errors):
    H = out["honours2024"]
    for (did, y), (url, (marks, credits), items) in NEW2024.items():
        cr, mk, _ = walk_min(items)
        if (mk, cr) != (marks, credits):
            errors.append(f"2024 new {did} {y}: {mk}/{cr} vs {marks}/{credits}")
            continue
        H.setdefault(did, {})[y] = {"source": url, "file": os.path.basename(urllib.parse.unquote(url)),
                                    "totalCredits": credits, "totalMarks": marks, "items": items}

    ch = json.load(open(root + "/research/new2024/code_changes_2026.json", encoding="utf-8"))
    common = ch["compulsory"]
    for did, table in ch["departments"].items():
        yr = H[did]["y1"]

        def remap(it, did=did, table=table):
            old = it["code"]
            mid = common.get(old, old)
            if mid not in table:
                errors.append(f"{did}: {old} is not in the 30 Nov 2026 code list")
                return [it]
            prev = [old] if mid == old else [old, mid]
            name = SHARED1.get(old) or TITLES.get(f"{old}@{did}") or TITLES.get(old) or it["name"]
            if old == "212806" and did == "chemistry":
                # The one 4-credit practical is now two 2-credit courses.
                return [c(table["212806"], "Part A: Chemistry Practical-I (Qualitative Inorganic Analysis)", 2),
                        c(table["212810"], "Part B: Chemistry Practical-II (Inorganic Purification & Preparations, Salts, Elementary Crystal Chemistry)", 2)]
            new = dict(it, code=table[mid], name=name)
            new["prev"] = prev
            return [new]

        yr["items"] = rename(copy.deepcopy(yr["items"]), remap)
        yr["codeSource"] = NOTICE
        got = {x["code"] for x in courses(yr["items"])}
        if got != set(table.values()):
            errors.append(f"{did}: course set differs from the notice: {got ^ set(table.values())}")
        if walk_min(yr["items"])[0] != yr["totalCredits"]:
            errors.append(f"{did}: total changed")

    
    H["pali"]["y1"]["noteKey"] = "paliNote"

    rev = json.load(open(root + "/research/prelim/revised_2021.json", encoding="utf-8"))
    for did, d in rev["departments"].items():
        yr = out["prelim"][did]["prelim"]

        def fix(it, d=d):
            if it["code"] in d["drop"]:
                return []
            chg = d["change"].get(it["code"])
            if not chg:
                return [it]
            new = dict(it, **chg)
            if chg["code"] != it["code"]:
                new["prev"] = [it["code"]]
            return [new]

        yr["items"] = rename(copy.deepcopy(yr["items"]), fix)
        yr["source"], yr["file"] = rev["source"], d["file"]
        if "total" in d:
            yr["totalCredits"] = d["total"]
        got = {k for x in courses(yr["items"]) for k in [x["code"]] + x.get("also", [])}
        if got != set(d["codes"]):
            errors.append(f"prelim {did}: {got ^ set(d['codes'])}")
        if walk_min(yr["items"])[0] != yr["totalCredits"]:
            errors.append(f"prelim {did}: total mismatch")
