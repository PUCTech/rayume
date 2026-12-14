import { ApiError } from "../../../lib/auth";
import { copy, type Lang } from "../../../lib/i18n";

const text = copy({
  en: {
    offline: "We couldn't reach Rayume. Check your connection and try again.",
    wait: "Too many tries from here. Wait a bit and try again.",
    retry: (when: string) => `Too many tries from here. Try again in ${when}.`,
    minute: "a minute",
    hour: "an hour",
    minutes: (n: number) => `${n} minutes`,
    broke: "Something broke on our side. Try again in a moment.",
    fields: {
      email: "That email doesn't look right. Check it for typos.",
      username: "That username isn't available. Try another.",
      password: "Use 8 to 128 characters.",
      name: "Tell us what to call you, in up to 100 characters.",
    } as Record<string, string>,
  },
  "pt-BR": {
    offline: "Não conseguimos falar com o Rayume. Confira sua conexão e tente de novo.",
    wait: "Muitas tentativas daqui. Espere um pouco e tente de novo.",
    retry: (when: string) => `Muitas tentativas daqui. Tente de novo em ${when}.`,
    minute: "um minuto",
    hour: "uma hora",
    minutes: (n: number) => `${n} minutos`,
    broke: "Algo quebrou do nosso lado. Tente de novo daqui a pouco.",
    fields: {
      email: "Esse email não parece certo. Confira se não tem erro de digitação.",
      username: "Esse nome de usuário não está disponível. Tente outro.",
      password: "Use de 8 a 128 caracteres.",
      name: "Diga como devemos te chamar, em até 100 caracteres.",
    },
  },
});

// what went wrong when the API couldn't say anything more specific about the fields
export function failure(e: unknown, lang: Lang = "en") {
  const t = text[lang];
  if (!(e instanceof ApiError) || e.status === 0) return t.offline;
  if (e.status === 429) {
    const minutes = e.retryAfter && Math.ceil(e.retryAfter / 60);
    if (!minutes) return t.wait;
    return t.retry(minutes === 1 ? t.minute : minutes >= 60 ? t.hour : t.minutes(minutes));
  }
  return t.broke;
}

// A 422's first field (FastAPI's detail is [{loc: ["body", field], ...}]) and what to say under it. The
// browser lets through emails the API refuses (a@b), and a reserved username only fails on the API.
export function badField(e: unknown, lang: Lang = "en"): [field: string, message: string] | undefined {
  if (!(e instanceof ApiError) || e.status !== 422 || !Array.isArray(e.detail)) return;
  const field = e.detail[0]?.loc?.[1];
  const messages = text[lang].fields;
  return field in messages ? [field, messages[field]] : undefined;
}
