# FAQ

The landing page's FAQ ends with a box where a visitor asks their own question. No table of its own: each ask is a `faq.asked` log with the IP, which is what the limits count, and an `ai_calls` row with no user and no IP. Code: [`routers/faq.py`](../../../backend/src/backend/routers/faq.py).

## POST /faq/ask

No auth. Answers a question about Rayume from the facts in [`faq_knowledge.md`](../../../backend/src/backend/faq_knowledge.md) only, with `FAQ_MODEL` (default `anthropic/claude-haiku-5.5`, through OpenRouter). Synchronous.

```json
{ "question": "Is Rayume free?", "lang": "en" }
```

- `question`: 3 to 300 characters. Untrusted: sent between `<question>` tags, never logged.
- `lang`: `en` (default) or `pt-BR`, the page's language. The answer follows the question's own language, and `lang` when that's unclear.

**200**

```json
{ "answer": "Yes, Rayume is currently free because it is in beta, and there is no paid plan." }
```

At most 800 characters, plain text. URLs, emails and phone numbers that aren't in the facts are removed. Questions about Rayume are answered from the facts; a feature they don't list is answered as "not today", with the closest thing Rayume does. General resume and job-search questions get general advice. Anything else gets a one-line refusal.

**Errors**

- `422`: question too short or long, or an unknown `lang`.
- `429 rate_limited`: 10 questions from this IP in the last 6 hours (`Retry-After: 21600`), or 300 from everyone in the last hour (`Retry-After: 3600`). Failed asks count too.
- `502 answer_failed`: the AI call failed or its output didn't validate. Nothing is returned; the failure is logged.

Keep `faq_knowledge.md` in step with the product: the model knows nothing else about Rayume.
