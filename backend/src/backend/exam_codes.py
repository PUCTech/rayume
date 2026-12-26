"""The exam code of a well-known certification (CLF-C02 for AWS's Cloud Practitioner), as recruiters search for it. A vendor
changes the code with each version of the exam, so one is given only when a single version could have been taken: a month in which
two were offered, or a certification that isn't here, gets none. The user can write or clear it."""

import re
from datetime import date

# (its name, its vendor, [(code, first month it was the only one, last such month)]). "": since the certification exists.
# Dates: aws.amazon.com/blogs/training-and-certification and /certification/coming-soon, learn.microsoft.com, cisco.com, comptia.org.
CODES = [
    (r"cloud practitioner", "aws", [("CLF-C01", "", "2023-08"), ("CLF-C02", "2023-10", None)]),
    (r"\bai practitioner", "aws", [("AIF-C01", "", None)]),
    (r"solutions? architect\W+(\w+\W+)?associate", "aws", [("SAA-C02", "2020-04", "2022-07"), ("SAA-C03", "2022-09", None)]),
    (r"solutions? architect\W+(\w+\W+)?professional", "aws", [("SAP-C02", "2022-12", "2026-10"), ("SAP-C03", "2026-12", None)]),
    (r"(?<!ai )developer\W+associate", "aws", [("DVA-C02", "2023-03", "2026-11"), ("DVA-C03", "2026-12", None)]),
    (r"sysops administrator", "aws", [("SOA-C02", "2021-08", "2025-08")]),
    (r"cloudops engineer", "aws", [("SOA-C03", "", None)]),
    (r"data engineer\W+associate", "aws", [("DEA-C01", "", None)]),
    (r"machine learning engineer\W+associate", "aws", [("MLA-C01", "", "2026-08")]),
    (r"devops engineer\W+professional", "aws", [("DOP-C02", "2023-04", None)]),
    (r"generative ai developer\W+professional", "aws", [("AIP-C01", "", None)]),
    (r"security\W+specialty", "aws", [("SCS-C02", "2023-08", "2025-11"), ("SCS-C03", "2026-01", None)]),
    (r"advanced networking\W+specialty", "aws", [("ANS-C01", "2022-08", None)]),
    (r"machine learning\W+specialty", "aws", [("MLS-C01", "", "2026-03")]),
    (r"azure fundamentals", "microsoft", [("AZ-900", "", None)]),
    (r"azure data fundamentals", "microsoft", [("DP-900", "", None)]),
    (r"azure ai fundamentals", "microsoft", [("AI-900", "", "2026-03")]),
    (r"azure administrator", "microsoft", [("AZ-104", "2021-01", None)]),
    (r"azure developer associate", "microsoft", [("AZ-204", "2021-01", None)]),
    (r"\bccna\b(?!\W+\w)|cisco certified network associate(?!\W+(?!ccna)\w)", "cisco", [("200-301", "2020-03", None)]),
    (r"security\+", "comptia", [("SY0-601", "2021-08", "2023-10"), ("SY0-701", "2024-08", "2026-10")]),
]
VENDORS = {"aws": r"\b(aws|amazon)\b", "microsoft": r"\b(azure|microsoft)\b", "cisco": r"\b(cisco|ccna)\b", "comptia": r"comptia|security\+"}
YEARS = 3  # an AWS, Cisco or CompTIA certification lapses after three: one with no date was earned since then


def exam_code(kind: str, data: dict) -> str | None:
    title, when = data["title"], data.get("start")
    if kind != "certification" or re.search(r"\b[A-Z]{2,3}\d?-[A-Z]?\d{2,3}\b|\b\d{3}-\d{3,4}\b", title):  # it says one already
        return None
    said = f"{title} {data.get('organization') or ''}".lower()
    today = date.today()
    since = f"{today.year - YEARS}-{today.month:02}"
    for name, vendor, versions in CODES:
        if re.search(name, title.lower()) and re.search(VENDORS[vendor], said):
            fits = (lambda a, b: a <= when and (b is None or when <= b)) if when else (lambda a, b: a <= since and b is None)
            return next((code for code, first, last in versions if fits(first, last)), None)
    return None
