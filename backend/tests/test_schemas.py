import pytest
from pydantic import ValidationError

from backend.schemas import ExperienceData


def test_experience_data_accepts_the_caps():
    ExperienceData(title="t" * 200, organization="o" * 200, location="l" * 100,
                   bullets=["b" * 300] * 8, hard_skills=["s" * 40] * 30, soft_skills=["s" * 40] * 30)


@pytest.mark.parametrize("over", [
    {"title": ""}, {"title": "t" * 201}, {"organization": "o" * 201}, {"location": "l" * 101},
    {"bullets": ["b"] * 9}, {"bullets": ["b" * 301]}, {"bullets": [""]},
    {"hard_skills": ["s"] * 31}, {"soft_skills": ["s" * 41]},
])
def test_experience_data_rejects_past_the_caps(over):
    with pytest.raises(ValidationError):
        ExperienceData(**{"title": "t", **over})


def test_header_settings_lose_pasted_whitespace(monkeypatch):
    from backend.config import Settings

    monkeypatch.setenv("COMPILE_TOKEN", "abc123\n")
    monkeypatch.setenv("RENDER_WORKER_URL", " https://latex.example.com\n")
    s = Settings()
    assert s.compile_token == "abc123"
    assert s.render_worker_url == "https://latex.example.com"


@pytest.mark.parametrize(("name", "kept"), [
    ("Hackathons", "Hackathons"), ("  Prêmios e\nhonrarias: ", "Prêmios e honrarias"), ("<b>Awards</b>", "Awards"),
    ("Projects", None), ("EXPERIÊNCIA", None), ("Habilidades", None), ("Work Experience", None), ("", None), (None, None),
])
def test_a_sections_name(name, kept):
    assert ExperienceData(title="x", section=name).section == kept


def test_a_long_section_name_is_refused():
    with pytest.raises(ValidationError):
        ExperienceData(title="x", section="a" * 41)
