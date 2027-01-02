# Security policy

Rayume holds people's resumes, contacts and job searches. If you found a way to reach something you shouldn't, please tell us privately, in English or Portuguese.

## Reporting a vulnerability

1. **On GitHub (preferred):** [report it privately](https://github.com/PUCTech/rayume/security/advisories/new). Only you and the maintainers see it.
2. **By email:** [hello@rayume.com](mailto:hello@rayume.com), with "Security" in the subject.

Never open a public issue or pull request for it. Include what it lets someone do, the steps to reproduce it, and the address, file or extension version affected. Leave other people's data out of the report.

## What happens next

- We answer within 7 days and tell you whether we could reproduce it.
- We keep you posted until it's fixed, and agree with you on when to make it public.
- We credit you in the advisory, unless you'd rather we didn't.

There is no bug bounty: we can't pay for reports.

## What is covered

| Covered | Version |
|---|---|
| `rayume.com`, its API and the MCP server | What is live now |
| The browser extension | The latest on the Chrome Web Store |
| The code in this repository | `main` |

We care most about reaching another person's data, getting into an account, escaping the LaTeX sandbox, and a job posting or CV that makes the AI act against the person using it. [The threat model](docs/security/README.md) says how each is defended.

Not covered, unless you can show real harm:

- A scanner's output, a missing header or an outdated library with no working attack.
- Denial of service, spam, social engineering and physical attacks.
- Attacks that need a device or browser that is already compromised.
- Flaws in services we use, such as GitHub or Vercel. Report those to them.

## Testing safely

- Use only accounts you created. If you come across someone else's data, stop, don't keep a copy, and tell us.
- Don't slow down or break the service, and don't run automated scanners against `rayume.com`. Most of it [runs on your computer](README.md#quick-start), where you can test as hard as you like.
- Give us a reasonable time to fix it before you tell anyone else.

If you follow this policy in good faith, we consider your testing authorized, even where our [terms](https://rayume.com/legal/terms) forbid probing our security, and we won't take legal action over it.
