import pytest

from backend import exam_codes
from backend.exam_codes import exam_code


class Day(exam_codes.date):
    @classmethod
    def today(cls):
        return cls(2026, 12, 26)


@pytest.fixture(autouse=True)
def today(monkeypatch):
    monkeypatch.setattr(exam_codes, "date", Day)


@pytest.mark.parametrize("title, organization, start, code", [
    ("AWS Certified Cloud Practitioner", "AWS", "2023-12", "CLF-C02"),
    ("AWS Cloud Practitioner", None, "2022-05", "CLF-C01"),
    ("AWS Cloud Practitioner", None, "2023-09", None),  # both versions were offered that month
    ("AWS Certified Solutions Architect - Associate", "AWS", None, "SAA-C03"),  # the only one in the last three years
    ("AWS Certified Solutions Architect – Professional", "AWS", None, None),  # changed in 2026
    ("AWS Solutions Architect", "AWS", None, None),  # which level?
    ("Solutions Architect Associate", "Oracle", None, None),
    ("AWS Certified AI Practitioner", "Amazon Web Services", None, "AIF-C01"),
    ("AWS Certified Generative AI Developer - Professional", "AWS", None, "AIP-C01"),
    ("AWS Certified Developer - Associate", "AWS", "2024-02", "DVA-C02"),
    ("Microsoft Certified: Azure Fundamentals", "Microsoft", "2021-03", "AZ-900"),
    ("AZ-900: Azure Fundamentals", "Microsoft", None, None),  # said already
    ("AWS Certified Cloud Practitioner (CLF-C01)", "AWS", "2024-01", None),
    ("Cisco Certified Network Associate (CCNA)", "Cisco", "2025-01", "200-301"),
    ("CCNA Security", "Cisco", "2021-01", None),
    ("CompTIA Security+", "CompTIA", "2023-01", "SY0-601"),
    ("CompTIA Security+", "CompTIA", None, None),
    ("Make.com Foundation", "Make Academy", "2024-07", None),
])
def test_the_code_of_the_only_exam_it_can_be(title, organization, start, code):
    assert exam_code("certification", {"title": title, "organization": organization, "start": start}) == code


def test_only_a_certification_has_one():
    assert exam_code("project", {"title": "AWS Cloud Practitioner", "start": None}) is None
