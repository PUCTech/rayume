"""Which language a text is in, and which one a Master Resume is written in. No AI: it counts the small words."""

import re
from collections.abc import Iterable

from .models import Experience, User

LANGUAGES = ("en", "pt-BR")  # the ones a resume can be translated into

# words one language has and the others don't, or that settle it by number ("de" is Portuguese and Spanish)
WORDS = {
    "en": "the and of to in for with on by from that is was were at an using into through across you we our your will "
          "built developed created led designed engineer developer",
    "pt-BR": "de da do das dos e em para com uma um os que na nos nas por ao aos pela pelo usando você nós sua seu "
             "desenvolvi desenvolveu criei criou liderei projetei desenvolvedor desenvolvedora engenheiro engenheira estágio",
    "es": "de del la el los las y en para con una un que por al usando tu su nuestro desarrollé creé desarrollador ingeniero",
}
WORDS = {language: frozenset(words.split()) for language, words in WORDS.items()}


def language_of(text: str) -> str | None:
    """`en`, `pt-BR` or `es`, or None when the words don't say (a bare title, a list of tools)."""
    words = re.findall(r"[^\W\d_]+", text.lower())
    score = {language: sum(w in small for w in words) for language, small in WORDS.items()}
    score["pt-BR"] += sum(bool(re.search("ã|õ|ç", w)) for w in words)
    score["es"] += sum("ñ" in w for w in words)
    first, second = sorted(score, key=score.get, reverse=True)[:2]
    return first if score[first] > score[second] else None


def supported(tag: str | None) -> str | None:
    """`en` or `pt-BR` for any tag of either ("pt", "en-GB"), else None."""
    base = (tag or "").split("-")[0].lower()
    return next((language for language in LANGUAGES if language.split("-")[0] == base), None)


def master_language(user: User, experiences: Iterable[Experience]) -> str:
    """The language the Master Resume is written in: what its import said, else what its words say, else the app's."""
    if user.resume_language:
        return supported(user.resume_language) or user.resume_language
    said = " ".join(" ".join([e.data["title"], *e.data.get("bullets", [])]) for e in experiences)
    return language_of(said) or user.language


# how a resume's verbs read, for every prompt that writes one
VOICE = ("In Portuguese, verbs are in the first person without the pronoun ('Configurei', 'Desenvolvo'), never the third "
         "('Configurou', 'Desenvolve'), in the summary too, even when the source has the third. ")
