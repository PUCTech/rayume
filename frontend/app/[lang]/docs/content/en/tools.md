# What your AI can do

These are the tools Rayume gives a connected app. The app picks them from what you ask; you don't name them. Every change is saved as a new version, and no tool deletes anything.

Tools marked **Rayume AI** run Rayume's own AI, one at a time per account and within its rate limits. Every other tool runs no AI on Rayume's side: when your app writes text or LaTeX for you, that writing is its own.

## Your profile and experience

| Tool | What it does |
|---|---|
| Get profile | Your name, contacts, links and summary |
| Update profile | Changes any of them |
| List experiences | Your jobs, projects, education, certifications and volunteering |
| Add experience | Adds one from a description in your words. **Rayume AI** structures it |
| Update experience | Changes one's type, text or structured details |
| Refine experience | Has **Rayume AI** structure an entry again from its text |
| Reorder experiences | Puts them in a new order |
| Import CV | Turns the text of a CV into entries. **Rayume AI** |

## Jobs

| Tool | What it does |
|---|---|
| List saved jobs | Your saved jobs, with which ones you applied to |
| Get job | One job with its description and keywords |
| Save job | Saves a posting. **Rayume AI** picks its keywords |
| Mark job as applied | Records the day you applied, and which resume you sent. Can be undone |

## Resumes

| Tool | What it does |
|---|---|
| List resumes | Your resumes, newest change first |
| Get resume | One resume's current content |
| Write tailored resume | Writes a new resume from your experience, tailored to a saved job if you name one. **Rayume AI**, up to a minute |
| Change resume | Applies a change you describe ("shorter summary"). **Rayume AI** |
| Regenerate resume | Writes it again from your current experience. **Rayume AI** |
| Rename resume | Changes its title |
| Duplicate resume | Copies it into a new resume |
| List, get and restore versions | Reads old versions and brings one back as the newest |

## How it looks

| Tool | What it does |
|---|---|
| List templates | The template gallery, ATS-friendly ones first |
| Get template | One template's details |
| Set template | Switches a resume to another template |
| Set resume style | Sets the font, type size and margins |
| Edit resume | Saves text your app wrote for the whole resume |
| Get resume LaTeX | Reads the whole LaTeX document a resume is typeset from |
| Edit resume LaTeX | Saves LaTeX your app wrote, for layout changes the template can't make. It's typeset first, and saved only if it compiles |

Fonts are Times, Palatino, Charter, Latin Modern and Helvetica; sizes 10, 11 and 12 pt; margins narrow or wide. They work on every template Rayume writes into: Classic, Modern, Jake's Resume, Awesome CV, AltaCV, moderncv, Harvard-like CV, Clean Resume, MBZUAI Resume, Minimal CV, SDE Resume and DTU Resume.

Rewriting a resume's text (Edit resume, Change resume, Regenerate resume) or switching its template keeps the font, size and margins, and drops LaTeX written by hand, since it was written for the old text.

## Show resume

Typesets the resume, waiting up to 45 seconds, and gives your app a download link that works for a few minutes. In Claude and ChatGPT it also shows the pages in the chat, with **Download PDF** and **Open in Rayume** under them. Apps that don't show views get the link.

In the pages you can also:

- **Style:** pick the template, font, size and margins, then **Apply**. Rayume saves them as a new version and shows the pages again, without asking your AI or using Rayume's AI.
- **Select text** on a page, then **Rewrite**, **Shorten** or ask for something else. It goes to the chat as your message, and your AI makes the change.
- **Zoom:** pinch on a trackpad, or use **−** and **+**. Click a page to read it full screen.

## Compare with master

Shows the resume beside your Master Resume (your profile and every experience), both typeset in the resume's template and style. Words the resume added or changed are highlighted green on it, and the master's words it left out are highlighted red on the master, right in the typeset pages. Download PDF still gives the clean resume. Zoom and full screen work as in Show resume; on a phone, tabs switch between the two.
