"""Calendar events as iCalendar text (RFC 5545), for Google Calendar, Apple Calendar and Outlook.

Titles and companies come from job postings, which are untrusted: every text value goes through `escape`, so none can
end its line and add a property or an event of its own. Notes are never written here."""

import re
from datetime import datetime, timedelta, timezone

from .models import CalendarEvent

WORDS = {
    "en": {"interview": "Interview", "follow_up": "Follow up", "deadline": "Deadline", "other": "Event"},
    "pt-BR": {"interview": "Entrevista", "follow_up": "Acompanhamento", "deadline": "Prazo", "other": "Evento"},
}
NEWLINE = re.compile(r"\r\n|[\r\n\x0b\x0c\x85\u2028\u2029]")
CONTROL = re.compile(r"[\x00-\x08\x0e-\x1f\x7f-\x9f]")


def escape(value: str) -> str:
    value = value.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,")
    return CONTROL.sub("", NEWLINE.sub(r"\\n", value))


def fold(line: str) -> str:
    """At most 75 bytes a line, never cutting a character in two; the next line starts with a space."""
    parts, size = [""], 0
    for char in line:
        width = len(char.encode())
        if size + width > 75:
            parts.append(" ")
            size = 1
        parts[-1] += char
        size += width
    return "\r\n".join(parts)


def stamp(moment: datetime) -> str:
    return moment.astimezone(timezone.utc).strftime("%Y%m%dT%H%M%SZ")


def lines(event: CalendarEvent, language: str) -> list[str]:
    job = event.job
    out = ["BEGIN:VEVENT", f"UID:{event.public_id}@rayume.com", f"DTSTAMP:{stamp(event.updated_at)}",
           "SUMMARY:" + escape(f"{WORDS[language][event.kind]}: {job.company}, {job.title}")]
    if event.starts_at:
        out.append(f"DTSTART:{stamp(event.starts_at)}")
        if event.minutes:
            out.append(f"DTEND:{stamp(event.starts_at + timedelta(minutes=event.minutes))}")
    else:
        # an all-day event ends on the day after, and doesn't mark the person as busy
        out += [f"DTSTART;VALUE=DATE:{event.day:%Y%m%d}", f"DTEND;VALUE=DATE:{event.day + timedelta(days=1):%Y%m%d}", "TRANSP:TRANSPARENT"]
    if event.place:
        out.append("LOCATION:" + escape(event.place))
    return [*out, "END:VEVENT"]


def calendar(events: list[CalendarEvent], language: str) -> str:
    out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rayume//Calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Rayume",
           "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"]
    for event in events:
        out += lines(event, language)
    return "".join(fold(line) + "\r\n" for line in [*out, "END:VCALENDAR"])
