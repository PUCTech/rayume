# Check your email for news

Companies answer by email, and Rayume can't read yours. Your AI app can, if you let it: it finds the replies, and Rayume moves each application and puts the interviews on your calendar.

## Set it up

1. [Connect Rayume](/docs/connect) to Claude or ChatGPT.
2. In the same app, connect the email you apply with, like Gmail or Outlook. That's between you and the app: Rayume never gets access to it.
3. Ask: "Check my email for news about my applications."

The first look goes back 30 days. The next ones start where the last one ended.

## What happens

Your app asks Rayume which applications are open, searches your inbox for those companies, and tells Rayume what it found:

| The email says | In Rayume |
|---|---|
| We got your application | A saved job moves to applied |
| Here's a test | Its deadline, when it gives one, goes on your calendar |
| Let's talk | The job moves to interviewing, with the interview on your calendar |
| The interview moved, or was called off | The date moves, or goes |
| We'd like to make an offer | The job moves to offer |
| We won't move forward | The job moves to rejected |

A job only moves forward, so a late automatic answer never takes an interview back to applied. The same email read twice counts once.

Then your app tells you what needs an answer from you.

## Make it daily

Have your app do it every morning, so an interview never waits in your inbox.

**In Claude,** on a paid plan, open **Scheduled** in the sidebar, choose **New task**, set it to every day and paste this:

```
Use Rayume to check my email for news about my job applications. Record what you find, then tell me what needs an answer from me and what's on my calendar this week. If there's nothing new, just say so.
```

**In ChatGPT,** if your plan has it, open **Scheduled**, choose **New task** and paste the same text.

If a run stops to ask for permission, set Rayume's tools to always allowed in the app.

## If it got something wrong

Every piece of news has an **Undo**, [in the chat](/docs/chat) and on the job at [rayume.com/jobs](/jobs). The stage and the calendar go back to what they were, and that email won't bring it back.

You can also say it: "That rejection was for another job, undo it."

## No email connected

Tell your app instead: "Nubank wants an interview on Friday at 2, on Google Meet." It does the same thing.

## What Rayume keeps

The kind of news, its day, a sentence or two your app wrote, and the date it brought. Never the email itself or its subject. To recognise one it has already seen, Rayume keeps a hash of the email's id.
