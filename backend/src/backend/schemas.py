"""Pydantic shapes for the jsonb columns and the HTTP bodies, from docs/backend/api.md."""

import json
import re
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Annotated, Literal, TypedDict

from pydantic import AliasChoices, AliasPath, AwareDatetime, BaseModel, BeforeValidator, ConfigDict, Field, HttpUrl, EmailStr, ValidationInfo, field_validator, model_validator, with_config

from .models import ChatRole, ExperienceType, RenderKind, RenderStatus

# "2024-03"
# YYYY-MM, or YYYY when only the year is known ("2022 – 2026"): the resume prints the year alone
# a resume's language as a BCP 47 tag ("en", "pt-BR", "es", "de-AT"), any language: words.json prints the ones it
# knows in their own words and the rest in English
ResumeLanguage = Annotated[str, Field(pattern=r"^[a-z]{2,3}(-[A-Za-z0-9]{2,8}){0,2}$", max_length=20)]
YearMonth = Annotated[str, Field(pattern=r"^\d{4}(-(0[1-9]|1[0-2]))?$")]
# the frontend's top-level routes, plus names that read as official
RESERVED_USERNAMES = frozenset({
    "admin", "api", "app", "auth", "calendar", "docs", "forgot-password", "jobs", "legal", "login", "logout", "me", "onboarding", "prep",
    "rayume", "reset-password", "resources", "resumes", "root", "settings", "signup", "support", "system",
    "templates", "users",
})


class Link(BaseModel):
    label: Annotated[str, Field(min_length=1, max_length=40)]
    url: HttpUrl


Skills = Annotated[list[Annotated[str, Field(min_length=1, max_length=40)]], Field(max_length=30)]
# the profile's: a CV's whole skills section, not one entry's
ProfileSkills = Annotated[list[Annotated[str, Field(min_length=1, max_length=40)]], Field(max_length=60)]


# the headings every resume has, in any language it prints, and what else CVs call them: an entry under one of these
# goes where its type does
_USUAL = {h.casefold() for words in json.loads((Path(__file__).parent / "words.json").read_text(encoding="utf-8")).values()
          for h in (*words["headings"].values(), words["skills"])} | {
    "contact", "contato", "summary", "resumo", "work experience", "professional experience", "experiência profissional",
    "academic background", "formação acadêmica", "personal projects", "projetos pessoais"}


def _section(value: object) -> object:
    """A section's name on one line, without markup. None for a usual one or an empty one."""
    if not isinstance(value, str):
        return value
    name = " ".join(re.sub(r"</?[biu]>|[<>\x00-\x1f\x7f]", " ", value).split()).rstrip(" :")
    return None if not name or name.casefold() in _USUAL else name


SectionName = Annotated[Annotated[str, Field(max_length=40)] | None, BeforeValidator(_section)]


def _web(value: object) -> object:
    """An address as people paste it, with its scheme."""
    if not isinstance(value, str):
        return value
    return (value if re.match(r"[a-z][a-z0-9+.-]*:", value, re.IGNORECASE) else f"https://{value}") if (value := value.strip()) else None


class ExperienceData(BaseModel):
    """experiences.data: the AI's structured output for one entry. The caps bound model output too (security doc)."""

    title: str = Field(min_length=1, max_length=200)
    organization: str | None = Field(None, max_length=200)
    start: YearMonth | None = None
    end: YearMonth | None = None  # null means current
    location: str | None = Field(None, max_length=100)
    bullets: list[Annotated[str, Field(min_length=1, max_length=300)]] = Field([], max_length=8)
    hard_skills: Skills = []
    soft_skills: Skills = []
    section: SectionName = Field(None, description="The heading it prints under when that isn't its type's own, like "
                                 "Hackathons, Awards or Leadership; else null")
    url: Annotated[Annotated[str, Field(max_length=500, pattern=r"^https?://[^\s<>\"]+$")] | None, BeforeValidator(_web)] = Field(
        None, description="A certification's verification page (Credly, the issuer's), linked from its name. Only one the user gave")
    code: str | None = Field(None, max_length=20, pattern=r"^[A-Za-z0-9][A-Za-z0-9 .+/-]*$", description="A certification's exam code, like CLF-C02, "
                             "printed after its name. Leave it out: Rayume fills it for the exams it knows")


Language = Literal["en", "pt-BR"]  # languages.LANGUAGES: the ones a resume can be translated into


class EntryWords(BaseModel):
    """PUT /master-texts/{language}/experiences/{public_id}: an entry's words in its other language. Its employer and
    dates are the original's."""

    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=200)
    location: str | None = Field(None, max_length=100)
    bullets: list[Annotated[str, Field(min_length=1, max_length=300)]] = Field([], max_length=8)
    hard_skills: Skills = []
    soft_skills: Skills = []
    section: SectionName = None  # left out: it stays as it was


class ProfileWords(BaseModel):
    """PUT /master-texts/{language}/profile."""

    model_config = ConfigDict(extra="forbid")

    profession: str | None = Field(None, max_length=100)
    summary: str | None = Field(None, max_length=2000)


class MasterTextState(BaseModel):
    """`original`: the user wrote it in this language. `edited`: the user corrected the translation. `stale`: they did,
    and its original changed since."""

    original: bool
    edited: bool = False
    stale: bool = False


class MasterProfileText(MasterTextState):
    data: ProfileWords | None  # null: not translated yet


class MasterEntryText(MasterTextState):
    experience_id: str
    data: EntryWords | None


class MasterTextsOut(BaseModel):
    """The Master Resume's words in one language."""

    language: Language
    written_in: str  # the Master's own language
    profile: MasterProfileText
    experiences: list[MasterEntryText]


class MasterTranslate(BaseModel):
    """POST /master-texts/{language}: `redo` translates again one the user corrected (an experience's id, or `profile`)."""

    model_config = ConfigDict(extra="forbid")

    redo: str | None = None


RawText = Annotated[str, Field(min_length=1, max_length=5000)]


class ExperienceCreate(BaseModel):
    """POST /experiences: the fields filled in (data, saved as is, no AI), or what the user typed (raw_text, which
    the AI turns into data). With both, data is saved and raw_text kept for a later /refine."""

    model_config = ConfigDict(extra="forbid")

    type: ExperienceType
    raw_text: RawText | None = None
    data: ExperienceData | None = None

    @model_validator(mode="after")
    def data_or_raw_text(self) -> "ExperienceCreate":
        if self.data is None and self.raw_text is None:
            raise ValueError("data_or_raw_text_required")
        return self


@with_config(ConfigDict(extra="forbid"))
class ExperienceUpdate(TypedDict, total=False):
    """PATCH /experiences/{public_id}: only the keys sent change. No field accepts null; data is a full replacement."""

    type: ExperienceType
    raw_text: RawText
    data: ExperienceData


class ExperienceImport(BaseModel):
    """POST /experiences/import: the text of the user's CV (the browser reads a PDF to text; files never reach the API)."""

    model_config = ConfigDict(extra="forbid")

    text: str = Field(min_length=1, max_length=20000)
    # write the entries in this language, translating the CV (onboarding asks when the CV's differs from the app's);
    # absent, they stay in the CV's own
    language: ResumeLanguage | None = None


def _github_username(value: object) -> object:
    """A username, from one or from any github.com address of theirs."""
    if isinstance(value, str):
        value = re.sub(r"^(https?://)?(www\.)?github\.com/", "", value.strip(), flags=re.IGNORECASE).lstrip("@").split("/")[0].split("?")[0]
    return value


class GitHubImport(BaseModel):
    """POST /experiences/github: whose public repositories to read. The pattern is GitHub's own, so it can only be a name in the path we call."""

    model_config = ConfigDict(extra="forbid")

    username: Annotated[str, BeforeValidator(_github_username), Field(pattern=r"^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$")]
    repository: Annotated[str, Field(max_length=100, pattern=r"^[A-Za-z0-9._-]*[A-Za-z0-9_-][A-Za-z0-9._-]*$")] | None = None
    language: ResumeLanguage | None = None  # absent: the one the Master Resume is written in


class ExperienceOut(BaseModel):
    """One Master Resume entry. Never the uuid or user_id."""

    model_config = ConfigDict(from_attributes=True)

    public_id: str
    type: ExperienceType
    raw_text: str
    data: ExperienceData
    position: int
    created_at: datetime
    updated_at: datetime


class ExperienceOrder(BaseModel):
    """PUT /experiences/order: every public_id of the user's experiences, once each, in the new order."""

    model_config = ConfigDict(extra="forbid")

    ids: list[str]


class ResumeEntry(ExperienceData):
    type: ExperienceType


class ResumeProfile(BaseModel):
    """The caps match PATCH /me: a client-saved version (POST /versions) can't hold more than the profile can."""

    name: str = Field(min_length=1, max_length=100)
    profession: str | None = Field(None, max_length=100)
    summary: str | None = Field(None, max_length=2000)
    email: str = Field(max_length=254)
    phone: str | None = Field(None, max_length=30)
    address: str | None = Field(None, max_length=200)
    links: list[Link] = Field([], max_length=10)


SetupFont = Literal["times", "palatino", "charter", "modern", "helvetica"]
SetupSize = Literal["10", "11", "12"]
SetupMargin = Literal["narrow", "wide"]


class SkillGroup(BaseModel):
    """One line of a resume's Technical Skills section, as recruiters read them: a category and its tools
    ("Languages: TypeScript, Python"). Never soft skills: those show in the bullets."""

    label: str = Field(min_length=1, max_length=40)
    items: list[Annotated[str, Field(min_length=1, max_length=40)]] = Field(min_length=1, max_length=20)


class ResumeSetup(BaseModel):
    """A resume's font, type size and margins where they differ from the template's (null: the template's own).
    Each one of the fixed choices in frontend/resumes/setup.json (latex.SETUP_FONTS...), never free text into TeX."""

    model_config = ConfigDict(extra="forbid")

    font: SetupFont | None = None
    size: SetupSize | None = None
    margin: SetupMargin | None = None


# the worker's own cap on a document (routers/live.py MAX_TEX)
MAX_TEX = 100_000


class LineRewrite(BaseModel):
    """What the tailoring reworded: the line it is now (or the lines a long one became), the user's own lines it replaced, and
    what in the job it answers."""

    now: list[Annotated[str, Field(min_length=1, max_length=2000)]] = Field(min_length=1, max_length=8)
    was: list[Annotated[str, Field(min_length=1, max_length=2000)]] = Field([], max_length=8)
    why: str | None = Field(None, max_length=120)
    # what the line names that the entry only says by definition (Supabase is PostgreSQL), so the person can check it
    implied: list[Annotated[str, Field(max_length=100)]] = Field([], max_length=20)


class ResumeContent(BaseModel):
    """resumes.content: a full snapshot, so rendering never reads users or experiences.

    tex, when set, is the whole document as written by hand (Code mode, or an assistant over MCP): it's typeset
    instead of the template with the body, in the sandbox, raw. A rewrite of the content (AI) or a template switch
    drops it, since it would no longer match.

    rewrites and left_out are what a tailoring did to the Master Resume, so each line can be put back. They never print."""

    profile: ResumeProfile
    entries: list[ResumeEntry] = Field(max_length=50)
    # the Technical Skills section; empty (the Master, a version from before) lists every entry's hard skills
    skills: list[SkillGroup] = Field([], max_length=8)
    education_first: bool = False  # Education above Experience: a resume for an internship
    setup: ResumeSetup | None = None
    tex: str | None = Field(None, min_length=1, max_length=MAX_TEX)
    # the language its text is written in, so headings, months and "Present" match; null (older versions) is English
    language: ResumeLanguage | None = None
    rewrites: list[LineRewrite] = Field([], max_length=100)
    left_out: list[ResumeEntry] = Field([], max_length=50)  # an entry the resume still has holds only the bullets it lost


Title = Annotated[str, Field(min_length=1, max_length=200)]
ExperienceIds = Annotated[list[str], Field(min_length=1, max_length=50)]


class ResumeCreate(BaseModel):
    """POST /resumes: version 1, written by the AI from the Master Resume (tailored when job_posting_id is set)."""

    model_config = ConfigDict(extra="forbid")

    title: Title
    template: str  # slug
    job_posting_id: str | None = None
    experience_ids: ExperienceIds | None = None  # null: the AI picks from all of them
    language: Language | None = None  # null: the job's, else the Master Resume's


class ResumeRegenerate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    experience_ids: ExperienceIds | None = None


class ResumeTranslate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    language: Language


class ResumeChange(BaseModel):
    """POST /resumes/{public_id}/changes: a change in the user's words."""

    model_config = ConfigDict(extra="forbid")

    message: str = Field(min_length=1, max_length=500)


class ResumeRename(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Title


class ResumeVersionCreate(BaseModel):
    """POST /resumes/{public_id}/versions: a user edit and/or a template switch. Sending neither is a 400 in the route."""

    model_config = ConfigDict(extra="forbid")

    base_version: int = Field(ge=1)
    content: ResumeContent | None = None
    template: str | None = None


class ResumeListItem(BaseModel):
    """A resume's current version without content. template is the slug, job_posting_id the posting's public id."""

    public_id: str
    version: int
    title: str
    template: str
    job_posting_id: str | None
    created_at: datetime  # when this version was made
    updated_at: datetime


class DeletedResume(ResumeListItem):
    deleted_at: datetime


class ResumeOut(ResumeListItem):
    content: ResumeContent


class ResumeChangeOut(ResumeOut):
    reply: str  # the model's one line for the chat


class VersionSummary(BaseModel):
    version: int
    template: str
    created_at: datetime


class ChatMessageOut(BaseModel):
    """GET /chat: one message. version is the resume version it was about (null in the general chat)."""

    role: ChatRole
    text: str
    version: int | None
    created_at: datetime


class ChatDraft(BaseModel):
    """A resume line written from the user's words. The model's output, so capped like experiences.data."""

    experience_id: str | None = Field(None, max_length=20)  # the entry it belongs to; null: the user picks
    type: ExperienceType  # for a new entry
    bullet: str = Field(min_length=1, max_length=300)
    skills: list[Annotated[str, Field(min_length=1, max_length=40)]] = Field([], max_length=5)
    replaces: str | None = Field(None, max_length=1000)  # the entry's line this is a better version of, as it stands
    revises: bool = False  # a new version of the line proposed just before, which it takes the place of


class ChatStep(BaseModel):
    """Something to do with a saved job: tailor a resume to it, or move it to where the user says it stands."""

    job_id: str = Field(max_length=20)
    do: Literal["tailor", "applied", "interviewing", "offer", "rejected", "withdrawn"]
    day: str | None = None  # the interview's, YYYY-MM-DD
    time: str | None = None  # HH:MM, in the user's own time zone

    @field_validator("day", "time")
    @classmethod
    def real(cls, value: str | None, info: ValidationInfo) -> str | None:
        """One that isn't a real day or time (February 31) is left out: the user still confirms the rest."""
        try:
            form = "%Y-%m-%d" if info.field_name == "day" else "%H:%M"
            return value and datetime.strptime(value, form).strftime(form)
        except ValueError:
            return None


class ChatJob(BaseModel):
    """The job a pasted posting is for."""

    title: str = Field(min_length=1, max_length=200)
    company: str = Field(max_length=200)


class ChatReplyOut(BaseModel):
    reply: str
    draft: ChatDraft | None
    job: ChatJob | None
    step: ChatStep | None
    title: str | None  # the conversation's name for the list of chats; null while there's nothing to name
    suggestion: str | None  # the draft's id, for POST /events when it's added; null without a draft
    seen: str | None
    search: str | None


class _Card(BaseModel):
    model_config = ConfigDict(extra="forbid")


class CardLine(_Card):
    """A draft as the user is editing it: empty for a moment, and with the skill asked about added."""

    experience_id: str | None = Field(None, max_length=20)
    type: ExperienceType
    bullet: str = Field(max_length=300)
    skills: list[Annotated[str, Field(max_length=200)]] = Field(max_length=6)
    replaces: str | None = Field(None, max_length=1000)
    revises: bool = False


class CardAdded(_Card):
    """Where a line went, and what Undo takes back out."""

    to: str = Field(max_length=200)
    id: str | None = Field(None, max_length=20)
    skills: list[Annotated[str, Field(max_length=200)]] | None = Field(None, max_length=6)


class AskCard(_Card):
    kind: Literal["ask"]
    skill: str | None = Field(None, max_length=200)


class DraftCard(_Card):
    kind: Literal["draft"]
    draft: CardLine
    words: str = Field(max_length=5000)
    done: CardAdded | None = None
    suggestion: str | None = Field(None, max_length=20)  # ChatReplyOut's
    edited: bool | None = None  # the user changed the line before adding it


class JobCard(_Card):
    kind: Literal["job"]
    title: str = Field(max_length=200)
    company: str = Field(max_length=200)
    description: str = Field(max_length=20000)
    done: str | None = Field(None, max_length=200)


class StepCard(_Card):
    kind: Literal["step"]
    step: ChatStep
    company: str = Field(max_length=200)
    done: bool | None = None


class FileCard(_Card):
    kind: Literal["file"]
    name: str = Field(max_length=300)


class NewsCard(_Card):
    kind: Literal["news"]
    done: Literal[True]


class GitHubProposal(BaseModel):
    """A repository written as a project entry, to send to POST /experiences as it is if the user wants it."""

    repository: str
    url: str
    raw_text: str
    data: ExperienceData


class ProjectsCard(_Card):
    kind: Literal["projects"]
    proposals: list[GitHubProposal] = Field(max_length=36)
    off: list[Annotated[str, Field(max_length=500)]] = Field([], max_length=36)
    done: int | None = None


HomeCard = AskCard | DraftCard | JobCard | StepCard | FileCard | NewsCard | ProjectsCard


class FoundPage(_Card):
    title: str = Field(max_length=200)
    url: str = Field(max_length=500, pattern=r"^https?://")


class ChatSource(_Card):
    kind: Literal["page", "github", "pdf", "image", "search"]
    name: str = Field(max_length=300)
    url: str | None = Field(None, max_length=500)
    title: str | None = Field(None, max_length=300)
    text: str | None = Field(None, max_length=20000)
    found: list[FoundPage] | None = Field(None, max_length=6)
    state: Literal["failed"] | None = None


Sources = Annotated[list[ChatSource], Field(max_length=10)]


class HomeMessage(_Card):
    """One message of chats.messages, as the home page draws it (frontend/app/[lang]/home/cards.tsx, Card)."""

    id: str = Field(min_length=1, max_length=300)
    role: ChatRole
    text: str = Field(max_length=20000)
    sources: Sources | None = None
    card: Annotated[HomeCard, Field(discriminator="kind")] | None = None


class ChatTurn(BaseModel):
    """Something already said, and its card as it is now, for the model to read."""

    model_config = ConfigDict(extra="forbid")

    role: ChatRole
    text: str = Field(max_length=2000)
    sources: Sources | None = None
    card: Annotated[HomeCard, Field(discriminator="kind")] | None = None


class ChatMessageCreate(BaseModel):
    """POST /chat: what the user typed on the home page, what was said before it, and the skill Rayume had asked about."""

    model_config = ConfigDict(extra="forbid")

    message: str = Field("", max_length=20000)  # a whole job posting fits
    topic: str | None = Field(None, max_length=40)
    history: list[ChatTurn] = Field([], max_length=30)
    sources: Sources = []
    images: list[Annotated[str, Field(max_length=1_500_000, pattern=r"^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$")]] = Field([], max_length=3)

    @model_validator(mode="after")
    def says_something(self):
        if not (self.message or self.sources or self.images):
            raise ValueError("empty message")
        return self


class PageRead(BaseModel):
    model_config = ConfigDict(extra="forbid")

    url: Annotated[str, Field(max_length=500, pattern=r"^https?://([A-Za-z0-9-]+\.)+[A-Za-z][A-Za-z0-9-]+([/?#][^\s<>\"]*)?$")]


class PageOut(BaseModel):
    title: str
    text: str


class SearchAsk(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    query: str = Field(min_length=2, max_length=150)


class SearchOut(BaseModel):
    text: str
    found: list[FoundPage]


class ChatSave(BaseModel):
    """PUT /chats/{id}: the whole conversation as it is now."""

    model_config = ConfigDict(extra="forbid")

    messages: list[HomeMessage] = Field(min_length=1, max_length=100)
    title: str | None = Field(None, min_length=1, max_length=80)  # POST /chat's; without one, the first thing said

    @model_validator(mode="after")
    def not_too_big(self):
        if sum(len(m.model_dump_json()) for m in self.messages) > 400_000:
            raise ValueError("chat too long")
        return self


class ChatItem(BaseModel):
    """A row of GET /chats."""

    model_config = ConfigDict(from_attributes=True)

    public_id: str
    title: str
    updated_at: datetime


class ChatFound(ChatItem):
    match: str | None = None  # the words around what was searched, when the title alone doesn't have it


class ChatOut(ChatItem):
    messages: list[HomeMessage]


class TemplateOut(BaseModel):
    """A gallery card in GET /templates. The author, license, abstract and shape fields moved here from
    the frontend's hardcoded data.ts (a null value means the template isn't curated yet)."""

    model_config = ConfigDict(from_attributes=True)

    slug: str
    name: str
    preview_url: str | None
    pdf_url: str | None
    tags: list[str]
    author: str | None
    license: str | None
    abstract: str | None
    source: str | None
    layout: str | None
    color: str | None
    density: str | None
    language: str | None
    ats: bool
    popular: int
    created_at: datetime
    updated_at: datetime


class TemplateDetail(TemplateOut):
    """GET /templates/{slug}: the card plus the LaTeX, which the template page shows and lets people edit."""

    tex_source: str

# Class for a existing user to Login
class LoginRequest(BaseModel):
    email: EmailStr = Field(examples=["ana@example.com"])
    password: str = Field(max_length=128, examples=["correct-horse-battery"])
    # the emailed code, sent again with the same email and password after a 403 code_needed
    code: str | None = Field(default=None, pattern=r"^[0-9]{6}$", examples=["482913"])

# Class for a non-existing user to register
# the site a visitor came from: the host of the page's referrer, never its path
CameFrom = Annotated[str, Field(pattern=r"^[a-z0-9.-]{1,100}$")]


class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100, examples=["Ana Souza"])
    email: EmailStr = Field(examples=["ana@example.com"])
    username: str = Field(min_length=3, max_length=30, pattern=r"^[a-z0-9_-]+$", examples=["ana_souza"])
    password: str = Field(min_length=8, max_length=128, examples=["correct-horse-battery"])
    language: Literal["en", "pt-BR"] = "en"
    came_from: CameFrom | None = None

    @field_validator("username", mode="before")
    @classmethod
    def lower_username(cls, v: object) -> object:
        return v.lower() if isinstance(v, str) else v  # non-str falls through to string_type → 422

    @field_validator("username")
    @classmethod
    def username_not_reserved(cls, v: str) -> str:
        if v in RESERVED_USERNAMES:
            raise ValueError("username_reserved")
        return v

    @field_validator("email")  # after: lowercase only once EmailStr has validated it
    @classmethod
    def lower_email(cls, v: str) -> str:
        return v.lower()


class ForgotPasswordRequest(BaseModel):
    email: EmailStr = Field(examples=["ana@example.com"])


class SessionOut(BaseModel):
    """One signed-in device (a live session)."""
    current: bool  # the device asking
    os: str | None
    browser: str | None
    mobile: bool
    country: str | None  # ISO 3166 alpha-2, from Cloudflare
    extension: bool  # the browser extension has used this session
    last_used_at: datetime


class SessionsOut(BaseModel):
    """GET /auth/sessions: every signed-in device, this one first."""
    others: int  # shortcut: kept for frontends deployed before `sessions`; drop once they're gone
    sessions: list[SessionOut]


class VerifyEmailRequest(BaseModel):
    token: str = Field(min_length=1, max_length=1024)


class ChangePasswordRequest(BaseModel):
    """POST /auth/password/change: the current password and the new one."""
    model_config = ConfigDict(extra="forbid")

    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class TwoStepRequest(BaseModel):
    """PUT /auth/two-step: on or off, with the current password."""
    model_config = ConfigDict(extra="forbid")

    on: bool
    current_password: str = Field(min_length=1, max_length=128)


class PasskeyOptionsRequest(BaseModel):
    """POST /auth/passkeys/options: the password, when the sign-in isn't recent."""
    model_config = ConfigDict(extra="forbid")

    current_password: str | None = Field(default=None, min_length=1, max_length=128)


class PasskeyCredential(BaseModel):
    """What the browser made, as `JSON.stringify(credential)`."""
    model_config = ConfigDict(extra="forbid")

    credential: str = Field(min_length=2, max_length=20_000)


class PasskeyOut(BaseModel):
    """One passkey, named by the browser it was made in."""
    id: str
    os: str | None
    browser: str | None
    mobile: bool
    created_at: datetime
    last_used_at: datetime | None


class VerifyResetCodeRequest(BaseModel):
    email: EmailStr = Field(examples=["ana@example.com"])
    code: str = Field(pattern=r"^\d{6}$", examples=["482913"])

    @field_validator("email")
    @classmethod
    def lower_email(cls, v: str) -> str:
        return v.lower()


class ResetCodeOut(BaseModel):
    """POST /auth/password/verify: the one-time token POST /auth/password/reset takes, good for 10 minutes."""
    token: str


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=1, max_length=128)
    password: str = Field(min_length=8, max_length=128, examples=["correct-horse-battery"])


CareerStage = Literal["student", "graduating", "junior", "experienced"]


class Preferences(BaseModel):
    """users.preferences: what the account picked in Settings. A missing key is its default."""
    # a templates.slug; PATCH /me checks it exists
    template: str = Field(default="classic", min_length=1, max_length=100)
    # the extension's main button on a job: both buttons, Tailor only (it saves too), or Save only
    tailor_action: Literal["ask", "tailor", "save"] = "ask"
    # the extension's "Tailor with Rayume" pill on job sites, and Rayume in the browser's side panel instead of a popup
    page_button: bool = True
    side_panel: bool = False
    # new resumes open with a summary, when the profile has one; off keeps the text and leaves it out
    summary: bool = True
    # how the Master Resume prints: its type and margins, and its Technical Skills lines, as the CV had them. The skills
    # themselves are users.skills and the entries' own: one that is in neither isn't printed
    master_setup: ResumeSetup | None = None
    skill_groups: list[SkillGroup] = Field([], max_length=8)
    # starting a new job search: jobs saved up to this moment (the created_at of the newest one then), and the resumes
    # tailored to them, are "past" on the site. Null: everything is current
    past_jobs_until: AwareDatetime | None = None
    # record which features they use (events.py). Null: an account from before that was in the privacy policy, whose
    # owner hasn't answered the notice yet, so nothing is recorded
    usage_events: bool | None = None
    # Plus and Pro: an email on the mornings something is due (reminders.py)
    reminder_emails: bool = True
    # when they last opened the bell: what came up after it is new
    bell_seen_at: AwareDatetime | None = None

    @field_validator("template", "tailor_action", "page_button", "side_panel", "summary", "reminder_emails", "skill_groups", mode="before")
    @classmethod
    def reject_explicit_null(cls, value: object) -> object:
        if value is None:
            raise ValueError("field_cannot_be_null")
        return value


# Class for the backend  to return to the frontend (user information)
class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    public_id: str
    name: str
    email: EmailStr
    username: str
    language: str  # the app's: its pages, emails and Rayume's chat
    resume_language: str | None  # the Master Resume's: as an import or the user said (null: neither has)
    written_in: str  # the same, always known: resume_language, else what the entries' words say, else the app's

    profession: str | None
    summary: str | None
    phone: str | None
    address: str | None
    picture_url: str | None
    links: list[Link]
    skills: list[str]  # what no entry names, spoken languages included
    career_stage: CareerStage | None
    target_role: str | None
    preferences: Preferences

    onboarded: bool
    email_verified: bool
    has_password: bool
    two_step: bool
    github_connected: bool
    google_connected: bool
    linkedin_connected: bool

    created_at: datetime
    updated_at: datetime

    @field_validator("links", mode="before")
    @classmethod
    def normalize_links(cls, v: object) -> object:
        return [] if v is None else v

    @field_validator("preferences", mode="before")
    @classmethod
    def default_preferences(cls, v: object) -> object:
        return {} if v is None else v

class RenderOut(BaseModel):
    """A render in POST and GET /resumes/{public_id}/renders/{kind} (docs/backend/api.md).

    Never the storage path (file_url) or the compile log. error is the first line only, capped.
    """

    kind: RenderKind
    version: int
    template: str  # slug
    status: RenderStatus
    url: str | None = None  # signed, once the render is ok
    error: str | None = None
    queued_at: datetime
    updated_at: datetime


# Class for the backend to return to the frontend (containg acess token and user information)
class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"]
    expires_in: int
    user: UserOut
    restored: bool = False  # this sign-in undid DELETE /me


class UserUpdate(BaseModel):
    username: str | None = Field(default=None, min_length=3, max_length=30, pattern=r"^[a-z0-9_-]+$")

    name: str | None = Field(default=None, min_length=1, max_length=100)
    profession: str | None = Field(default=None, max_length=100)
    summary: str | None = Field(default=None, max_length=2000)
    phone: str | None = Field(default=None, max_length=30)
    address: str | None = Field(default=None, max_length=200)
    language: Literal["en", "pt-BR"] | None = None
    resume_language: ResumeLanguage | None = None
    links: list[Link] | None = Field(default=None, max_length=10)
    skills: ProfileSkills = []  # replaces the list; [] clears it
    career_stage: CareerStage | None = None
    target_role: str | None = Field(default=None, max_length=100)
    # partial too: only the keys sent change
    preferences: Preferences | None = None
    # one way only: onboarding, once done, stays done
    onboarded: Literal[True] | None = None

    @field_validator("username", mode="before")
    @classmethod
    def lower_username(cls, value: object) -> object:
        return value.lower() if isinstance(value, str) else value

    @field_validator("username", "name", "language", "onboarded", "preferences")
    @classmethod
    def reject_explicit_null(cls, value: str | None) -> str:
        if value is None:
            raise ValueError("field_cannot_be_null")
        return value

    @field_validator("username")
    @classmethod
    def username_not_reserved(cls, value: str) -> str:
        if value in RESERVED_USERNAMES:
            raise ValueError("username_reserved")
        return value


class PublicUserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    username: str
    name: str
    profession: str | None
    summary: str | None
    picture_url: str | None
    links: list[Link]

    @field_validator("links", mode="before")
    @classmethod
    def normalize_links(cls, value: object) -> object:
        return [] if value is None else value


class JobPostingCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=200)
    company: str = Field(min_length=1, max_length=200)
    url: HttpUrl | None = None
    description: str = Field(min_length=1, max_length=20000)
    # where the company's logo is (the extension sends LinkedIn's); the API keeps its own copy, never this URL
    logo_source: HttpUrl | None = Field(default=None, exclude=True)


JobKeywords = Annotated[list[Annotated[str, Field(max_length=40)]], Field(max_length=30)]


class SentResume(BaseModel):
    """The resume version sent with an application, by its public id (never the uuid)."""

    model_config = ConfigDict(from_attributes=True)

    public_id: str
    version: int
    title: str


class JobFit(BaseModel):
    """job_postings.fit: how well the Master Resume fits the job, from a Decisions model (job_fit.py)."""

    score: int = Field(ge=0, le=100)
    stack: bool  # has used most of the tools the job requires
    level: bool  # experience level matches what the job asks
    education: bool  # meets the education requirement, or there is none
    seniority: Literal["intern", "junior", "mid", "senior"]  # the level the job is for
    scored_at: datetime
    met: list[str] | None = None  # the keywords the Master Resume backs up; null: not checked


class PrepLine(BaseModel):
    """One of the user's own lines, word for word."""

    title: str
    organization: str | None
    text: str
    sent: bool  # whether it was on the resume that was sent


class PrepQuestion(BaseModel):
    question: str
    lines: list[PrepLine]  # empty: nothing they wrote answers it
    tip: str | None


class PrepGap(BaseModel):
    requirement: str  # in the posting's words
    line: PrepLine | None  # the closest thing they've done


class PrepResume(BaseModel):
    public_id: str
    version: int


class InterviewPrep(BaseModel):
    """job_postings.prep: a sheet for the interview (interview_prep.py)."""

    language: Language  # the posting's, so the interview's
    questions: list[PrepQuestion]
    gaps: list[PrepGap]
    ask: list[str]
    resume: PrepResume | None  # the version sent when it was made
    made_at: datetime


class JobFitRequest(BaseModel):
    """POST /job-postings/fit and /skills: the job to read, with JobPostingCreate's caps."""

    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=200)
    company: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=20000)


class JobFitPreview(BaseModel):
    """POST /job-postings/fit: a job's fit, scored and not saved."""

    fit: JobFit


class PreviewSkill(BaseModel):
    label: str = Field(max_length=40)  # in the posting's own words
    met: bool  # the Master Resume shows it


class JobSkillsPreview(BaseModel):
    """POST /job-postings/skills: what a job asks for, checked and not saved."""

    skills: list[PreviewSkill] = Field(max_length=30)


class SentResumeRef(BaseModel):
    model_config = ConfigDict(extra="forbid")

    public_id: str
    version: int | None = Field(None, ge=1)  # null means the current version


JobStage = Literal["saved", "applied", "interviewing", "offer", "rejected", "withdrawn"]


class SkillNames(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    en: str
    pt: str = Field(alias="pt-BR")


class SkillOut(BaseModel):
    """One thing the user's jobs ask for (user_skills)."""

    public_id: str
    names: SkillNames
    kind: Literal["tool", "practice", "field", "language", "trait"]
    status: Literal["shown", "missing", "unknown"]  # whether the Master Resume shows it; unknown: never checked
    stale: bool  # never checked, or the Master Resume changed since
    hidden: bool  # "Not yet": the chat doesn't ask about it
    jobs: int  # how many jobs of the current search ask for it


class SkillUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    hidden: bool


NewsKind = Literal["received", "reply", "assessment", "interview", "cancelled", "offer", "rejected", "other"]


class JobNewsOut(BaseModel):
    """One thing that happened to an application, told by the user's AI app (job_news.py)."""

    model_config = ConfigDict(from_attributes=True)

    public_id: str
    kind: NewsKind
    happened_on: date
    summary: str


class JobPostingOut(JobPostingCreate):
    model_config = ConfigDict(from_attributes=True)

    public_id: str
    language: Language | None  # the posting's; null: neither, or it can't be told
    keywords: JobKeywords
    logo_url: str | None = None
    fit: JobFit | None = Field(None, validation_alias=AliasChoices("fit_now", "fit"))
    notes: str | None = None
    prep: InterviewPrep | None = None
    stage: JobStage
    stage_on: date | None  # the day it got there; null while saved
    applied_on: date | None
    sent_resume: SentResume | None = None
    news: list[JobNewsOut] = []  # the latest first
    created_at: datetime
    updated_at: datetime


class JobPostingListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    public_id: str
    title: str
    company: str
    url: HttpUrl | None
    language: Language | None  # the posting's; null: neither, or it can't be told
    keywords: JobKeywords
    logo_url: str | None
    fit: JobFit | None = Field(None, validation_alias=AliasChoices("fit_now", "fit"))
    stage: JobStage
    stage_on: date | None
    applied_on: date | None
    sent_resume: SentResume | None = None
    created_at: datetime
    updated_at: datetime


@with_config(ConfigDict(extra="forbid"))
class JobPostingUpdate(TypedDict, total=False):
    title: Annotated[str, Field(min_length=1, max_length=200)]
    company: Annotated[str, Field(min_length=1, max_length=200)]
    url: HttpUrl | None
    description: Annotated[str, Field(min_length=1, max_length=20000)]
    applied_on: date | None
    stage: JobStage
    stage_on: date
    sent_resume: SentResumeRef | None
    notes: Annotated[str, Field(max_length=5000)] | None


EventKind = Literal["interview", "follow_up", "deadline", "other"]
# years a calendar can show; it also keeps a time zone's offset from overflowing the date
EventDay = Annotated[date, Field(ge=date(2000, 1, 1), le=date(2100, 1, 1))]
EventTime = Annotated[AwareDatetime, Field(ge=datetime(2000, 1, 1, tzinfo=timezone.utc), le=datetime(2100, 1, 1, tzinfo=timezone.utc))]
EventMinutes = Annotated[int, Field(ge=5, le=1440)]
EventPlace = Annotated[str, Field(max_length=500)]
EventNote = Annotated[str, Field(max_length=2000)]


class CalendarEventCreate(BaseModel):
    """POST /calendar/events: `day` for all day, or `starts_at` (with its offset) and maybe `minutes`."""

    model_config = ConfigDict(extra="forbid")

    job_posting_id: str
    kind: EventKind
    day: EventDay | None = None
    starts_at: EventTime | None = None
    minutes: EventMinutes | None = None
    place: EventPlace | None = None
    note: EventNote | None = None


@with_config(ConfigDict(extra="forbid"))
class CalendarEventUpdate(TypedDict, total=False):
    kind: EventKind
    day: EventDay | None
    starts_at: EventTime | None
    minutes: EventMinutes | None
    place: EventPlace | None
    note: EventNote | None


class NewsItem(BaseModel):
    """One piece of news for the MCP server's record_news."""

    model_config = ConfigDict(extra="forbid")

    job_id: str = Field(description="The application it's about, from get_email_brief or list_jobs")
    kind: NewsKind = Field(description=(
        "received: an automatic \"we got your application\". reply: a person wrote back. assessment: a test or a task. interview: a date for "
        "one, or asking for one. cancelled: a date is off (send its event_id). offer, rejected, other"))
    happened_on: EventDay = Field(description="The day the message arrived (YYYY-MM-DD)")
    summary: str = Field(min_length=1, max_length=400, description="One or two plain sentences: what it says, and what the user has to do. Never the message itself")
    email_id: str | None = Field(None, min_length=1, max_length=300, description="The message's id in the mailbox, so the same one is never recorded twice")
    event_id: str | None = Field(None, description="A date already on the calendar that this moves or cancels")
    day: EventDay | None = Field(None, description="When the interview or the deadline is, with no time (YYYY-MM-DD)")
    starts_at: EventTime | None = Field(None, description="When it is, with a time: ISO 8601 with its offset, like 2027-01-15T14:00:00-03:00")
    minutes: EventMinutes | None = Field(None, description="How long, only with starts_at")
    place: EventPlace | None = Field(None, description="An address or the call's link")


class CalendarEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    public_id: str
    job_posting_id: str = Field(validation_alias=AliasPath("job", "public_id"))
    kind: EventKind
    day: date | None
    starts_at: datetime | None
    minutes: int | None
    place: str | None
    note: str | None
    created_at: datetime
    updated_at: datetime


class CalendarOut(BaseModel):
    events: list[CalendarEventOut]
    follow_ups: list[str]  # the jobs worth a follow-up, by public id
    feed: bool  # whether the private address is on; the address itself is never shown again


class CalendarFeedOut(BaseModel):
    """PUT /calendar/feed: the only time the address is shown."""

    url: str


class ExperienceImportOut(BaseModel):
    """What an import saved: the new entries in order, and which empty profile fields it filled."""

    experiences: list[ExperienceOut]
    profile: list[str]


class GitHubImportOut(BaseModel):
    """Nothing here is saved. The other lists are repository names: already in the Master Resume, not worth showing, with too
    little written about them to say anything, and past the ones read at a time."""

    username: str
    proposals: list[GitHubProposal]
    known: list[str]
    skipped: list[str]
    bare: list[str]
    unread: list[str]


class ApiTokenCreate(BaseModel):
    """POST /me/tokens: a name the user picks so they know which app holds it."""
    model_config = ConfigDict(extra="forbid")

    name: Annotated[str, Field(min_length=1, max_length=60)]


class ApiTokenOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    public_id: str
    name: str
    created_at: datetime
    last_used_at: datetime | None
    revoked_at: datetime | None


class ApiTokenCreated(ApiTokenOut):
    # the only time the token is shown; only its hash is stored
    token: str


class FaqAsk(BaseModel):
    """A visitor's own question for the landing FAQ (POST /faq/ask), answered in its language, else `lang` (the page's)."""
    question: str = Field(min_length=3, max_length=300)
    lang: Literal["en", "pt-BR"] = "en"


class FaqAnswer(BaseModel):
    answer: str = Field(min_length=1, max_length=800)


class SuggestionReport(BaseModel):
    """A line from POST /chat was added to the resume, or taken back out."""

    model_config = ConfigDict(extra="forbid")

    name: Literal["suggestion.added", "suggestion.undone"]
    suggestion: str = Field(min_length=1, max_length=20)
    edited: bool | None = None  # suggestion.added only


class DownloadReport(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: Literal["resume.downloaded"]
    resume_id: str = Field(min_length=1, max_length=20)


class EventOut(BaseModel):
    """One thing Rayume recorded about how the user uses it, for the download of their data."""

    model_config = ConfigDict(from_attributes=True)

    name: str
    source: str
    props: dict
    created_at: datetime


class CheckoutCreate(BaseModel):
    """What the browser may say about a purchase. The price is ours (billing.price)."""

    model_config = ConfigDict(extra="forbid")

    plan: Literal["plus", "pro"]
    months: int = Field(ge=1, le=6)
    currency: Literal["brl", "eur", "usd"] = "brl"


class CheckoutOut(BaseModel):
    url: str  # Stripe's page, to send the browser to


class PaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    public_id: str
    plan: Literal["plus", "pro"]
    months: int
    amount: int  # cents
    currency: Literal["brl", "eur", "usd"]
    status: Literal["pending", "processing", "paid", "failed", "expired", "refunded", "disputed"]
    created_at: datetime
    paid_at: datetime | None


class PlanPeriod(BaseModel):
    plan: Literal["plus", "pro"]
    until: datetime
    months: int  # bought in a row: what the price of more months goes by


class ChatLeft(BaseModel):
    limit: int | None
    used: int
    left: int | None


class PlanOut(BaseModel):
    """The user's plan (GET /me/plan). `limit` and `left` are null while the plans aren't on sale: nothing is limited."""

    on_sale: bool
    plan: Literal["free", "plus", "pro"]
    periods: list[PlanPeriod]  # the current plan first, then the one waiting for it to end
    limit: int | None
    used: int
    left: int | None
    chat: ChatLeft
    credit: int  # cents: what's left of Plus, off the price of a Pro
    currency: Literal["brl", "eur", "usd"] | None
    resets_at: datetime
    payments: list[PaymentOut]  # newest first, without the ones never paid


class OnSale(BaseModel):
    on_sale: bool
