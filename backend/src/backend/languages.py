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


CHAT = {
    "en": "i my hi hello hey yes yeah thanks please this it they but not did does have had what how why when where which can could should "
          "would want need help about some fixed made worked think know",
    "pt-BR": "o eu meu minha meus minhas oi olá ola sim não nao pra pro fiz fui foi era tenho tive trabalhei ajudei arrumei isso esse essa "
             "está tá mas ou como quando onde qual quero queria preciso ajuda vaga currículo curriculo obrigado obrigada muito já também "
             "sobre acho sei vou posso",
}
CHAT = {language: WORDS[language] | set(words.split()) for language, words in CHAT.items()}


def typed_in(text: str) -> str | None:
    # a link or an address has one of these inside it; one regex over the whole text takes minutes on a long unbroken string
    prose = " ".join(w for w in text.lower().split() if not re.search(r"[.:/@]", w[1:-1]))
    words = re.findall(r"[^\W\d_]+", prose)
    en = sum(w in CHAT["en"] for w in words)
    pt = sum(w in CHAT["pt-BR"] or bool(re.search("ã|õ|ç", w)) for w in words)
    return None if en == pt else "en" if en > pt else "pt-BR"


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

# not "foi": "Foi utilizada por 50 alunos" is the project's
IRREGULAR = {"fez": "fiz", "refez": "refiz", "teve": "tive", "obteve": "obtive", "manteve": "mantive", "esteve": "estive",
             "propôs": "propus", "compôs": "compus", "deu": "dei"}
_PAST = [("çou", "cei"), ("cou", "quei"), ("gou", "guei"), ("ou", "ei"), ("eu", "i"), ("aiu", "aí"), ("uiu", "uí"), ("iu", "i")]
# where a bullet's own verbs stand: at its start, and after a semicolon, a full stop, a comma or "e"
_VERB = re.compile(r"(^|[;.,]\s+(?:e\s+)?|\se\s)(\w+)")


PRESENT = {"apoia": "apoio", "atua": "atuo", "automatiza": "automatizo", "constrói": "construo", "coordena": "coordeno", "cria": "crio",
           "desenvolve": "desenvolvo", "gerencia": "gerencio", "implementa": "implemento", "lidera": "lidero", "mantém": "mantenho",
           "organiza": "organizo", "participa": "participo", "realiza": "realizo"}
# English drops the "I" too, so "Leads" is "Lead"; founding something happened once, however long it runs. Only words that
# can't open a bullet as a noun ("Builds", "Designs")
ENGLISH = {"co-founds": "co-founded", "cofounds": "cofounded", "founds": "founded", "leads": "lead", "manages": "manage", "develops": "develop",
           "maintains": "maintain", "creates": "create", "coordinates": "coordinate", "organizes": "organize", "implements": "implement"}


def _opening(bullet: str, verbs: dict[str, str]) -> str | None:
    first = re.match(r"[\w-]+", bullet)
    new = first and verbs.get(first[0].lower())
    return (new[0].upper() + new[1:] if first[0][0].isupper() else new) + bullet[first.end():] if new else None


def voiced(bullet: str, pt: bool) -> str:
    """A bullet as its writer would say it, in Portuguese or, where it opens with one of a few verbs, in English."""
    return first_person(bullet) if pt else _opening(bullet, ENGLISH) or bullet


def first_person(bullet: str) -> str:
    """A Portuguese bullet in the past tense, as its writer would say it: "Configurou" is "Configurei". Only when it opens
    with such a verb, and not past a "que", where the verb may be something else's ("um sistema que reduziu").
    shortcut: of the present only the opening verbs in PRESENT, since its ending is a noun's too; add the ones that show up."""
    if new := _opening(bullet, PRESENT):
        return new
    def mine(word: str) -> str:
        low = word.lower()
        new = IRREGULAR.get(low) or next((low[:-len(a)] + b for a, b in _PAST if low.endswith(a) and len(low) > len(a) + 1), low)
        return new[0].upper() + new[1:] if word[0].isupper() else new

    first = re.match(r"\w+", bullet)
    if not first or mine(first[0]) == first[0] or first[0].lower() in ("seu", "museu", "meu"):
        return bullet
    own, que, rest = re.match(r"(.*?)(\bque\b|$)(.*)", bullet, re.DOTALL).groups()
    return _VERB.sub(lambda m: m[1] + (m[2] if m[2].lower() in ("seu", "museu", "europeu") else mine(m[2])), own) + que + rest
