import re
def clean(n):
    n = re.sub(r'\s{3,}(SSAEC|SC|CCC|Core|Allied|Compulsory)\s*$', '', n)
    n = re.sub(r'\s*\((SC|SSAEC|CCC)\)\s*', ' ', n)
    n = re.sub(r'\b(Common Courses|Compulsory Courses|Core Courses?|Allied Courses?)\s*$', '', n)
    n = re.sub(r'^(Core Course|Allied|Embedded|Course)\s{2,}', '', n)
    n = re.sub(r'\s{2,}(Course|Or)\b', ' ', n)
    n = re.sub(r'\s+Or\s*$', '', n)
    n = re.sub(r'\s+', ' ', n).strip(' ,;')
    return n
