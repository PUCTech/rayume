"""The tables from docs/database/README.md, one class each."""

import enum
import secrets
import uuid
from datetime import date, datetime, timezone
from decimal import Decimal

from sqlalchemy import BigInteger, CheckConstraint, Enum, FetchedValue, ForeignKey, Index, Numeric, String, Text, UniqueConstraint, func, select, text
from sqlalchemy.dialects.postgresql import ARRAY, INET, JSONB
from sqlalchemy.orm import Mapped, column_property, mapped_column, object_session, relationship

from .ai import Usage
from .db import Base


def new_public_id() -> str:
    return secrets.token_urlsafe(9)  # 12 url-safe characters


class ExperienceType(enum.StrEnum):
    professional = "professional"
    education = "education"
    project = "project"
    certification = "certification"
    volunteering = "volunteering"


class RenderKind(enum.StrEnum):
    pdf = "pdf"
    preview = "preview"


class RenderStatus(enum.StrEnum):
    queued = "queued"
    running = "running"
    ok = "ok"
    failed = "failed"


class LogLevel(enum.StrEnum):
    info = "info"
    warning = "warning"
    error = "error"


class ChatRole(enum.StrEnum):
    user = "user"
    assistant = "assistant"


class Id:
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)


class Created(Id):
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())


class Timestamps(Created):
    updated_at: Mapped[datetime] = mapped_column(server_default=func.now(), onupdate=func.now())


class User(Timestamps, Base):
    __tablename__ = "users"
    __table_args__ = (
        Index("uq_users_username_lower", text("lower(username)"), unique=True),
        CheckConstraint("career_stage IN ('student', 'graduating', 'junior', 'experienced')", name="ck_users_career_stage"),
        CheckConstraint("language IN ('en', 'pt-BR')", name="ck_users_language"),
        CheckConstraint("email = lower(email)", name="ck_users_email_lower"),
        CheckConstraint("jsonb_typeof(links) IN ('array', 'null')", name="ck_users_links"),
        CheckConstraint("jsonb_typeof(skills) = 'array'", name="ck_users_skills"),
        CheckConstraint("jsonb_typeof(preferences) IN ('object', 'null')", name="ck_users_preferences"),
        CheckConstraint("erase_after IS NULL OR disabled_at IS NOT NULL", name="ck_users_erase_needs_disabled"),
    )

    public_id: Mapped[str] = mapped_column(unique=True, default=new_public_id)
    username: Mapped[str]
    email: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str | None]
    github_id: Mapped[str | None] = mapped_column(unique=True)
    google_id: Mapped[str | None] = mapped_column(unique=True)
    linkedin_id: Mapped[str | None] = mapped_column(unique=True)
    name: Mapped[str]
    profession: Mapped[str | None]
    summary: Mapped[str | None]
    phone: Mapped[str | None]
    address: Mapped[str | None]
    picture_url: Mapped[str | None]
    language: Mapped[str] = mapped_column(server_default="en")
    # the Master Resume's language (BCP 47), set by the first CV import; null: languages.master_language works it out
    resume_language: Mapped[str | None]
    links: Mapped[list | None] = mapped_column(JSONB)
    # what they know that no entry names, spoken languages included: ["SQL", "Inglês (Fluente)"]. An entry's own are in its data
    skills: Mapped[list] = mapped_column(JSONB, default=list, server_default=text("'[]'::jsonb"))
    # schemas.Preferences: settings that follow the account to every browser and the extension; null = all defaults
    preferences: Mapped[dict | None] = mapped_column(JSONB)
    disabled_at: Mapped[datetime | None]
    # set by DELETE /me: until then signing in undoes it, after it cleanup.py erases everything. Null on a disabled
    # account: closed by us, or before 2026-12, when people were told their data stays
    erase_after: Mapped[datetime | None]
    # when the user finished onboarding (PATCH /me {"onboarded": true}); null until then. A timestamp, like disabled_at
    onboarded_at: Mapped[datetime | None]
    # where they are (schemas.CareerStage) and the role they're after, asked once in onboarding. Both optional
    career_stage: Mapped[str | None]
    target_role: Mapped[str | None]
    # when the user proved they own `email` (the link from POST /auth/register, a provider's verified email, or a reset link)
    email_verified_at: Mapped[datetime | None]
    # when they turned on two-step sign-in: a password alone then only gets a code emailed (auth.login). Null while it's off
    two_step_at: Mapped[datetime | None]
    # the Terms and Privacy Policy they agreed to by signing up (auth.LEGAL_VERSION), at created_at. Null: before 2026-12-24
    legal_version: Mapped[date | None]
    # SHA-256 of the secret in their private calendar address (routers/calendar.py); null while it's off
    calendar_feed_hash: Mapped[str | None] = mapped_column(unique=True)
    # when their own AI app last read their email for news (job_news.py), so the next look starts there
    news_checked_at: Mapped[datetime | None]
    # the last day they got a reminder email (reminders.py): at most one a day
    reminded_on: Mapped[date | None]
    # what the link in those emails carries to turn them off without signing in. Made with the first one
    unsubscribe_token: Mapped[str | None] = mapped_column(unique=True)

    @property
    def can_sign_in(self) -> bool:
        return self.disabled_at is None or (self.erase_after is not None and self.erase_after > datetime.now(timezone.utc))

    @property
    def onboarded(self) -> bool:
        return self.onboarded_at is not None

    @property
    def email_verified(self) -> bool:
        return self.email_verified_at is not None

    @property
    def has_password(self) -> bool:
        return self.password_hash is not None

    @property
    def two_step(self) -> bool:
        return self.two_step_at is not None

    @property
    def github_connected(self) -> bool:
        return self.github_id is not None

    @property
    def google_connected(self) -> bool:
        return self.google_id is not None

    @property
    def linkedin_connected(self) -> bool:
        return self.linkedin_id is not None

    @property
    def written_in(self) -> str:
        """languages.master_language, reading the live entries only when resume_language doesn't say."""
        from .languages import master_language  # languages.py imports this module

        db = object_session(self)
        live = select(Experience).where(Experience.user_id == self.id, Experience.deleted_at.is_(None))
        return master_language(self, [] if self.resume_language or db is None else db.scalars(live))


class Experience(Timestamps, Base):
    __tablename__ = "experiences"
    __table_args__ = (CheckConstraint("jsonb_typeof(data) = 'object'", name="ck_experiences_data"),)

    public_id: Mapped[str] = mapped_column(unique=True, default=new_public_id)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    type: Mapped[ExperienceType] = mapped_column(Enum(ExperienceType, name="experience_type"))
    raw_text: Mapped[str]
    data: Mapped[dict] = mapped_column(JSONB)
    position: Mapped[int]
    # Soft delete, like users.disabled_at: null means live. A deleted entry stays as a row but no route serves it.
    deleted_at: Mapped[datetime | None]


class MasterText(Timestamps, Base):
    """The words of one entry, or of the profile (experience_id null), in the language they weren't written in
    (translate.py). Only words: dates, employers and links are read from the original, so the two can't disagree."""

    __tablename__ = "master_texts"
    __table_args__ = (
        UniqueConstraint("user_id", "experience_id", "language", name="uq_master_texts_entry_language", postgresql_nulls_not_distinct=True),
        CheckConstraint("language IN ('en', 'pt-BR')", name="ck_master_texts_language"),
        CheckConstraint("jsonb_typeof(data) = 'object'", name="ck_master_texts_data"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    experience_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("experiences.id", ondelete="CASCADE"), index=True)
    language: Mapped[str]
    data: Mapped[dict] = mapped_column(JSONB)
    source_hash: Mapped[str]  # of the original's words it was made from; another one now means the original changed
    edited_at: Mapped[datetime | None]  # the user corrected it: never overwritten unless they ask


class JobPosting(Timestamps, Base):
    __tablename__ = "job_postings"

    public_id: Mapped[str] = mapped_column(unique=True, default=new_public_id)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str]
    company: Mapped[str]
    url: Mapped[str | None]
    description: Mapped[str]
    language: Mapped[str | None]  # the description's: en or pt-BR (languages.py), null when it's neither or can't be told
    keywords: Mapped[list] = mapped_column(JSONB)
    logo_url: Mapped[str | None]  # our copy of the company's logo (logos.py), or null
    # How well the Master Resume fits it (job_fit.py, schemas.JobFit), or null: never scored, or the model failed.
    fit: Mapped[dict | None] = mapped_column(JSONB)
    # The day the user says they applied (they pick a day, never a time); null means saved, not applied.
    applied_on: Mapped[date | None]
    # where it stands (schemas.JobStage), and the day it got there; saved has no day of its own
    stage: Mapped[str] = mapped_column(server_default="saved")
    stage_on: Mapped[date | None]
    # The exact resume version sent with the application. It outlives its resume: cleanup.py never deletes it.
    sent_resume_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("resumes.id", ondelete="SET NULL"), index=True)
    sent_resume: Mapped["Resume | None"] = relationship(foreign_keys=[sent_resume_id], lazy="joined")
    # The user's own notes (who they talked to, interview days); never sent to the AI.
    notes: Mapped[str | None]
    # What to walk into the interview with (interview_prep.py, schemas.InterviewPrep), or null: never asked for
    prep: Mapped[dict | None] = mapped_column(JSONB)
    # "No thanks" to the calendar's follow-up suggestion: it isn't made again
    follow_up_dismissed_at: Mapped[datetime | None]
    # when a reminder email named it as worth a follow-up: once is enough
    follow_up_emailed_at: Mapped[datetime | None]
    # What it asks for, in the posting's order. Empty for a job from before 2026-12 (backfill_skills.py): `keywords` has it
    skills: Mapped[list["JobSkill"]] = relationship(order_by="JobSkill.position", lazy="selectin",
                                                    cascade="all, delete-orphan", passive_deletes=True)
    # What the company answered, the latest first, without what was undone
    news: Mapped[list["JobNews"]] = relationship(
        primaryjoin="and_(JobNews.job_posting_id == JobPosting.id, JobNews.undone_at.is_(None))",
        order_by="JobNews.happened_on.desc(), JobNews.created_at.desc()", viewonly=True)

    @property
    def fit_now(self) -> dict | None:
        """`fit` as the API shows it: `met` from the skills as last checked, for any job; null while one was never checked."""
        if not self.fit or not self.skills:
            return self.fit
        checked = all(s.skill.status != "unknown" for s in self.skills)
        return self.fit | {"met": [s.label for s in self.skills if s.skill.status == "shown"] if checked else None}

    __table_args__ = (
        CheckConstraint("sent_resume_id IS NULL OR applied_on IS NOT NULL", name="ck_job_postings_sent_needs_applied"),
        CheckConstraint("stage IN ('saved', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn')", name="ck_job_postings_stage"),
        CheckConstraint("language IN ('en', 'pt-BR')", name="ck_job_postings_language"),
        CheckConstraint("jsonb_typeof(keywords) = 'array'", name="ck_job_postings_keywords"),
        CheckConstraint("jsonb_typeof(fit) IN ('object', 'null')", name="ck_job_postings_fit"),
        CheckConstraint("jsonb_typeof(prep) IN ('object', 'null')", name="ck_job_postings_prep"),
    )


class CalendarEvent(Timestamps, Base):
    """Something with a day in a job's process. Not `events`, which is what people use in the app."""

    __tablename__ = "calendar_events"
    __table_args__ = (
        CheckConstraint("kind IN ('interview', 'follow_up', 'deadline', 'other')", name="ck_calendar_events_kind"),
        CheckConstraint("(day IS NULL) <> (starts_at IS NULL)", name="ck_calendar_events_when"),
        CheckConstraint("minutes IS NULL OR (starts_at IS NOT NULL AND minutes > 0)", name="ck_calendar_events_minutes"),
    )

    public_id: Mapped[str] = mapped_column(unique=True, default=new_public_id)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_posting_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("job_postings.id", ondelete="CASCADE"), index=True)
    job: Mapped[JobPosting] = relationship()
    kind: Mapped[str]
    # one or the other: a day is the same everywhere, a time is a moment and each device shows it in its own zone
    day: Mapped[date | None]
    starts_at: Mapped[datetime | None]
    minutes: Mapped[int | None]
    place: Mapped[str | None]  # an address or a link
    note: Mapped[str | None]


class JobNews(Timestamps, Base):
    """One thing that happened to an application, as the user or their AI app told it (job_news.py)."""

    __tablename__ = "job_news"
    __table_args__ = (
        # the same email read twice is the same news
        UniqueConstraint("user_id", "email_hash", name="uq_job_news_user_email"),
        CheckConstraint("kind IN ('received', 'reply', 'assessment', 'interview', 'cancelled', 'offer', 'rejected', 'other')", name="ck_job_news_kind"),
        CheckConstraint("jsonb_typeof(undo) = 'object'", name="ck_job_news_undo"),
    )

    public_id: Mapped[str] = mapped_column(unique=True, default=new_public_id)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_posting_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("job_postings.id", ondelete="CASCADE"), index=True)
    job: Mapped[JobPosting] = relationship()
    kind: Mapped[str]
    happened_on: Mapped[date]
    summary: Mapped[str]  # one or two sentences in the app's words, never the email
    email_hash: Mapped[str | None]  # SHA-256 of the email's id in the user's mailbox
    # what the job and the calendar were before it, to put back
    undo: Mapped[dict] = mapped_column(JSONB)
    # undone, but kept: the same email read again must not bring it back
    undone_at: Mapped[datetime | None]


class UserSkill(Timestamps, Base):
    """One thing this person's jobs ask for, once, whatever the wording or language (skills.py). Per user, never shared:
    the names come from postings, and one person's posting must not write on another's screen."""

    __tablename__ = "user_skills"
    __table_args__ = (
        UniqueConstraint("user_id", "key", name="uq_user_skills_user_key"),
        CheckConstraint("kind IN ('tool', 'practice', 'field', 'language', 'trait')", name="ck_user_skills_kind"),
        CheckConstraint("status IN ('shown', 'missing', 'unknown')", name="ck_user_skills_status"),
        CheckConstraint("(status = 'unknown') = (checked_at IS NULL)", name="ck_user_skills_checked"),
    )

    public_id: Mapped[str] = mapped_column(unique=True, default=new_public_id)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    key: Mapped[str]  # a stable English name: "computer-science"
    kind: Mapped[str]
    names: Mapped[dict] = mapped_column(JSONB)  # {"en": ..., "pt-BR": ...}
    # whether the Master Resume shows it, and when that was asked; older than the last change to an experience, it's stale
    status: Mapped[str] = mapped_column(default="unknown", server_default="unknown")
    checked_at: Mapped[datetime | None]
    hidden_at: Mapped[datetime | None]  # "Not yet": the home chat doesn't ask about it


class JobSkill(Base):
    """A skill a job asks for, in the posting's own words."""

    __tablename__ = "job_skills"

    job_posting_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("job_postings.id", ondelete="CASCADE"), primary_key=True)
    user_skill_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("user_skills.id", ondelete="CASCADE"), primary_key=True, index=True)
    label: Mapped[str]
    position: Mapped[int]
    skill: Mapped[UserSkill] = relationship(lazy="joined", innerjoin=True)


class Template(Timestamps, Base):
    __tablename__ = "templates"

    slug: Mapped[str] = mapped_column(unique=True)
    name: Mapped[str]
    # ~10 KB a row and only compiling or the source view read it: deferred, so lists and resume.template skip it
    tex_source: Mapped[str] = mapped_column(deferred=True)
    # Rayume can write a resume into it: it sets the shared body (latex.build_body) with its own header, section
    # and role macros, or common.tex's. The body alone isn't enough: a few raw imports \input a body.tex of their own
    fills: Mapped[bool] = column_property(
        (func.strpos(tex_source, "\\input{body}") > 0)
        & ((func.strpos(tex_source, "\\resheader") > 0) | (func.strpos(tex_source, "\\input{common}") > 0)))
    preview_url: Mapped[str | None]
    pdf_url: Mapped[str | None]  # the sample PDF the gallery opens; null: none yet
    tags: Mapped[list[str]] = mapped_column(ARRAY(Text), server_default="{}")
    # gallery metadata (docs/backend/api.md): who made it, what it's like, how it ranks.
    # Moved here from the frontend's hardcoded data.ts so the API is the single source of truth.
    author: Mapped[str | None]
    license: Mapped[str | None]
    abstract: Mapped[str | None]
    source: Mapped[str | None]  # "Rayume" or "Overleaf"
    layout: Mapped[str | None]  # "One column" | "Two column"
    color: Mapped[str | None]  # "Black & white" | "Color"
    density: Mapped[str | None]  # "Compact" | "Roomy"
    language: Mapped[str | None]  # the sample's language, by English name: "English", "Chinese"...
    ats: Mapped[bool] = mapped_column(server_default="false")
    popular: Mapped[int] = mapped_column(server_default="0")


class ResumeDocument(Timestamps, Base):
    """The resume itself: what's the same in every version. `resumes` holds the versions."""

    __tablename__ = "resume_documents"

    public_id: Mapped[str] = mapped_column(unique=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_posting_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("job_postings.id", ondelete="SET NULL"), index=True)
    title: Mapped[str]
    deleted_at: Mapped[datetime | None]  # it can come back for 30 days, then cleanup.py deletes it with its versions, but one a job was sent
    job_posting: Mapped[JobPosting | None] = relationship()


class Resume(Timestamps, Base):
    __tablename__ = "resumes"
    # public_id is shared by every version of one resume
    __table_args__ = (
        UniqueConstraint("public_id", "version"),
        CheckConstraint("origin IN ('ai', 'user', 'mcp', 'restore', 'duplicate')", name="ck_resumes_origin"),
        CheckConstraint("version > 0", name="ck_resumes_version"),
        CheckConstraint("jsonb_typeof(content) = 'object'", name="ck_resumes_content"),
    )

    public_id: Mapped[str] = mapped_column(default=new_public_id)
    version: Mapped[int] = mapped_column(default=1)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    template_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("templates.id", ondelete="RESTRICT"), index=True)
    job_posting_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("job_postings.id", ondelete="SET NULL"), index=True
    )
    title: Mapped[str]
    content: Mapped[dict] = mapped_column(JSONB)
    # who wrote this version (mcp: by hand, through a connected app); null: from before 2026-12
    origin: Mapped[str | None]
    ai_call_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("ai_calls.id", ondelete="SET NULL"), index=True)
    template: Mapped[Template] = relationship()
    # A first version's document is made by the trigger resumes_document (migration), from its public_id, title and job.
    # shortcut: public_id, user_id, title and job_posting_id are the document's, still written here for the code before
    # it: read them from the document, make it in save_version and drop the trigger and the columns a release later
    document_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("resume_documents.id", ondelete="CASCADE"), index=True,
                                                   server_default=FetchedValue())
    document: Mapped[ResumeDocument] = relationship()


# every query for a user's resumes takes it: a deleted one is a 404
LIVE = Resume.document.has(ResumeDocument.deleted_at.is_(None))
# a version some job was sent
SENT = select(JobPosting.id).where(JobPosting.sent_resume_id == Resume.id).correlate(Resume).exists()


class ResumeRender(Timestamps, Base):
    __tablename__ = "resume_renders"
    __table_args__ = (
        UniqueConstraint("resume_id", "kind", "template_id", "content_hash"),
        Index("ix_resume_renders_queue", "status", "created_at"),
    )

    resume_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("resumes.id", ondelete="CASCADE"), index=True)
    template_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("templates.id", ondelete="CASCADE"), index=True)
    kind: Mapped[RenderKind] = mapped_column(Enum(RenderKind, name="render_kind"))
    status: Mapped[RenderStatus] = mapped_column(
        Enum(RenderStatus, name="render_status"), default=RenderStatus.queued
    )
    content_hash: Mapped[str]
    file_url: Mapped[str | None]
    error: Mapped[str | None]


class UserSession(Created, Base):
    """One signed-in device, updated in place. The cookie is `<public_id>.<secret>`; only the secret's SHA-256 is kept."""

    __tablename__ = "sessions"
    __table_args__ = (
        CheckConstraint("end_reason IN ('logout', 'other_device', 'password', 'reuse', 'account')", name="ck_sessions_end_reason"),
        CheckConstraint("(ended_at IS NULL) = (end_reason IS NULL)", name="ck_sessions_ended"),
        CheckConstraint("client IN ('web', 'extension')", name="ck_sessions_client"),
        Index("ix_sessions_expires", "expires_at"),
    )

    public_id: Mapped[str] = mapped_column(unique=True, default=new_public_id)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    secret_hash: Mapped[str]
    # the secret before this one still works: whoever sends it never got the answer that replaced it
    previous_hash: Mapped[str | None]
    rotated_at: Mapped[datetime]
    last_seen_at: Mapped[datetime]
    expires_at: Mapped[datetime]
    ended_at: Mapped[datetime | None]
    end_reason: Mapped[str | None]
    # The device list in settings (GET /auth/sessions): the browser's user agent, its country (never the IP), and
    # `extension` once the browser extension has used this session (it shares the site's cookie)
    client: Mapped[str]
    user_agent: Mapped[str | None]
    country: Mapped[str | None] = mapped_column(String(2))


class RateLimit(Base):
    """Tries counted per key (rate_limits.py). A row starts over when its window has passed."""

    __tablename__ = "rate_limits"

    key: Mapped[str] = mapped_column(primary_key=True)
    window_start: Mapped[datetime]
    count: Mapped[int]


# What sign-ins used before `sessions`: one row per token issued. Nothing writes here anymore; a cookie from then
# still finds its family, which becomes a session (auth_session.adopt). Drop it once the last ones expired.
class RefreshToken(Created, Base):
    __tablename__ = "refresh_tokens"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    family_id: Mapped[uuid.UUID] = mapped_column(index=True)
    token_hash: Mapped[str] = mapped_column(unique=True)
    expires_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None]
    # The device list in settings (GET /auth/sessions): each new token copies the browser's user agent, its country
    # (never the IP) and whether the extension has used this session. Its created_at is when the device was last used.
    user_agent: Mapped[str | None]
    country: Mapped[str | None] = mapped_column(String(2))
    extension: Mapped[bool] = mapped_column(default=False, server_default=text("false"))


# A "forgot password" link: like refresh_tokens, only the SHA-256 of the token is stored
class PasswordResetToken(Created, Base):
    __tablename__ = "password_reset_tokens"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str] = mapped_column(unique=True)
    expires_at: Mapped[datetime]
    used_at: Mapped[datetime | None]


# A two-step sign-in's emailed code, stored as its HMAC (auth.code_hash)
class SignInCode(Created, Base):
    __tablename__ = "sign_in_codes"

    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    code_hash: Mapped[str]
    expires_at: Mapped[datetime]
    used_at: Mapped[datetime | None]


# A passkey's public half: useless to whoever reads this table. The private half never leaves the person's device
class Passkey(Created, Base):
    __tablename__ = "passkeys"

    public_id: Mapped[str] = mapped_column(unique=True, default=new_public_id)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    credential_id: Mapped[bytes] = mapped_column(unique=True)
    public_key: Mapped[bytes]
    # goes up on every use of a security key, so a copied one shows; synced passkeys always say 0
    sign_count: Mapped[int] = mapped_column(BigInteger)
    user_agent: Mapped[str | None]  # the browser it was made in, for the list in Settings
    last_used_at: Mapped[datetime | None]


# What a browser is asked to sign, deleted when it answers. user_id: who is adding a passkey; null on a sign-in
class PasskeyChallenge(Created, Base):
    __tablename__ = "passkey_challenges"

    challenge: Mapped[bytes] = mapped_column(unique=True)
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expires_at: Mapped[datetime]


# A personal API token for the MCP server (docs/backend/mcp.md): like refresh_tokens, only the SHA-256 of
# the token is stored; it's shown once when created. Revoked tokens stay, so the list can say when they stopped.
class ApiToken(Created, Base):
    __tablename__ = "api_tokens"

    public_id: Mapped[str] = mapped_column(unique=True, default=new_public_id)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str]
    token_hash: Mapped[str] = mapped_column(unique=True)
    last_used_at: Mapped[datetime | None]
    revoked_at: Mapped[datetime | None]


# An app registered for "Connect Rayume" (OAuth dynamic client registration, docs/backend/mcp.md).
# Public clients only: no secret, PKCE on every code.
class OAuthClient(Created, Base):
    __tablename__ = "oauth_clients"

    client_id: Mapped[str] = mapped_column(unique=True)
    name: Mapped[str]
    redirect_uris: Mapped[list] = mapped_column(JSONB)


# A one-time authorization code: only its SHA-256 is stored, it lives 60 s, and a second use revokes the token the
# first one produced.
class OAuthCode(Created, Base):
    __tablename__ = "oauth_codes"

    code_hash: Mapped[str] = mapped_column(unique=True)
    client_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("oauth_clients.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    redirect_uri: Mapped[str]
    code_challenge: Mapped[str]
    expires_at: Mapped[datetime]
    used_at: Mapped[datetime | None]
    token_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("api_tokens.id", ondelete="SET NULL"), index=True)


class Log(Created, Base):
    __tablename__ = "logs"
    __table_args__ = (
        Index("ix_logs_user_created", "user_id", "created_at"),
        Index("ix_logs_event_created", "event", "created_at"),
        Index("ix_logs_created", "created_at"),
    )

    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    level: Mapped[LogLevel] = mapped_column(Enum(LogLevel, name="log_level"))
    event: Mapped[str]
    entity_type: Mapped[str | None]
    entity_id: Mapped[uuid.UUID | None]  # no FK: may point at any table and outlive the row
    data: Mapped[dict | None] = mapped_column(JSONB)
    ip: Mapped[str | None] = mapped_column(INET)


class AiCall(Id, Base):
    """One call to a model: what for, how long, how much and how it ended. Never what was sent or answered."""

    __tablename__ = "ai_calls"
    __table_args__ = (
        CheckConstraint("status IN ('running', 'ok', 'failed')", name="ck_ai_calls_status"),
        Index("ix_ai_calls_user_started", "user_id", "started_at"),
        Index("ix_ai_calls_started", "started_at"),
    )

    # null: a visitor (the FAQ), or an account erased since. The cost stays
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    purpose: Mapped[str]  # ai_calls.Purpose
    model: Mapped[str]
    prompt_version: Mapped[str | None]  # ai.Usage
    input_tokens: Mapped[int | None]
    output_tokens: Mapped[int | None]
    cost_usd: Mapped[Decimal | None] = mapped_column(Numeric(12, 8))
    contacts_removed: Mapped[bool | None]  # the model wrote a link, email or phone the user didn't
    status: Mapped[str]
    error: Mapped[str | None]
    started_at: Mapped[datetime]
    finished_at: Mapped[datetime | None]
    # what it wrote: a resume version, an experience or a job, by purpose. No FK: it outlives the row
    entity_id: Mapped[uuid.UUID | None]

    def used(self, usage: Usage, contacts_removed: bool | None = None) -> None:
        self.input_tokens, self.output_tokens, self.cost_usd, self.prompt_version = usage
        self.contacts_removed = contacts_removed


class Payment(Created, Base):
    """One payment for 1 to 6 months of a plan, through Stripe (billing.py). Never a card, a tax number or a name."""

    __tablename__ = "payments"
    __table_args__ = (
        CheckConstraint("plan IN ('plus', 'pro')", name="ck_payments_plan"),
        CheckConstraint("months BETWEEN 1 AND 6", name="ck_payments_months"),
        CheckConstraint("amount > 0", name="ck_payments_amount"),
        CheckConstraint("credit >= 0", name="ck_payments_credit"),
        CheckConstraint("currency IN ('brl', 'eur', 'usd')", name="ck_payments_currency"),
        CheckConstraint("status IN ('pending', 'processing', 'paid', 'failed', 'expired', 'refunded', 'disputed')", name="ck_payments_status"),
        CheckConstraint("status <> 'paid' OR paid_at IS NOT NULL", name="ck_payments_paid_at"),
    )

    public_id: Mapped[str] = mapped_column(unique=True, default=new_public_id)
    # null: the account was erased since. The payment stays, for the books
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    plan: Mapped[str]
    months: Mapped[int]
    amount: Mapped[int]  # cents, as billing.price said when it started, less the credit
    credit: Mapped[int] = mapped_column(default=0, server_default="0")  # what unused Plus days took off a Pro (billing.credit)
    currency: Mapped[str] = mapped_column(default="brl", server_default="brl")
    status: Mapped[str] = mapped_column(default="pending")
    paid_at: Mapped[datetime | None]
    stripe_payment_intent: Mapped[str | None] = mapped_column(unique=True)
    stripe_dispute: Mapped[str | None]  # the last one that took or returned the money


class Event(Created, Base):
    """Something a person did, for product analysis: which feature, never what they wrote (events.py lists them all)."""

    __tablename__ = "events"
    __table_args__ = (
        CheckConstraint("source IN ('web', 'extension', 'mcp')", name="ck_events_source"),
        Index("ix_events_user_created", "user_id", "created_at"),
        Index("ix_events_name_created", "name", "created_at"),
        Index("ix_events_created", "created_at"),
    )

    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    session_id: Mapped[uuid.UUID | None]  # no FK, like entity_id: it outlives the row
    source: Mapped[str]
    name: Mapped[str]
    entity_type: Mapped[str | None]
    entity_id: Mapped[uuid.UUID | None]
    ai_call_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("ai_calls.id", ondelete="SET NULL"), index=True)
    props: Mapped[dict] = mapped_column(JSONB)


class Chat(Timestamps, Base):
    """One conversation on the home page, whole: the page's messages with the lines and jobs in them (schemas.HomeMessage),
    replaced on every save, since a line is edited, added and undone after it was said."""

    __tablename__ = "chats"
    # the page picks the id, so it's unique per user: nobody's save can tell whether another user has it
    __table_args__ = (UniqueConstraint("user_id", "public_id", name="uq_chats_user_public"),
                      CheckConstraint("jsonb_typeof(messages) = 'array'", name="ck_chats_messages"))

    public_id: Mapped[str]
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    title: Mapped[str]
    messages: Mapped[list] = mapped_column(JSONB)


class ChatMessage(Created, Base):
    """A resume's chat, one row per message, on the version it was about (resume_id). Written by the AI routes that
    answer in words; never updated."""

    __tablename__ = "chat_messages"
    __table_args__ = (Index("ix_chat_messages_user_created", "user_id", "created_at"),)

    # user_id is indexed by ix_chat_messages_user_created, which leads with it
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    resume_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("resumes.id", ondelete="CASCADE"), index=True)
    role: Mapped[ChatRole] = mapped_column(Enum(ChatRole, name="chat_role"))
    text: Mapped[str]
