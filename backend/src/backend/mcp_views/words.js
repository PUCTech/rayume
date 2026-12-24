// ---- words: both languages say the same, and each tool's error code in plain words ----------------------------------
const WORDS = {
  en: {
    // resume
    version: (n) => `Version ${n}`, page: (n, all) => `Page ${n} of ${all}`, before: "Previous page", after: "Next page",
    changed: (n) => (n === 1 ? "1 line changed from your Master Resume" : `${n} lines changed from your Master Resume`), same: "The same words as your Master Resume",
    asSent: (n) => `Version ${n}, as it was then`, download: "Download", downloadPdf: "Download PDF", open: "Open", openFull: "See changes and styles", close: "Close", inRayume: "Open in Rayume",
    changes: "Changes", look: "Look", versions: "Versions", marks: "Show changes on the page",
    left: "Left out", added: "Added", undo: "Undo", undoing: "Undoing", putBack: "Put back", noChanges: "This resume says what your Master Resume says.",
    beside: "Compare with Master Resume", alone: "Back to this resume", master: "Master Resume", mine: "This resume", noMaster: "The Master Resume couldn't be typeset right now.",
    headline: "Headline", summary: "Summary", skills: "Skills",
    template: "Template", font: "Font", size: "Size", margin: "Margins", own: "Template's own", narrow: "Narrow", wide: "Wide",
    trying: "Typesetting", keep: "Keep this look", back: "Go back", fixed: "This template sets its own font, size and margins.",
    now: "Current", restore: "Bring this version back", looking: (n) => `You're looking at version ${n}`, toNow: "Back to the current one",
    rewrite: "Rewrite", shorten: "Shorten", asked: "Asked in the chat",
    doRewrite: "Rewrite this line", doShorten: "Make this line shorter",
    request: (c, text, what) => `${what}, in my resume “${c.title}”:\n\n“${text}”`,
    zoomIn: "Zoom in", zoomOut: "Zoom out",
    // job search
    title: "Your job search", next: "Next", applications: "Applications", calendar: "Calendar", resumes: "Resumes",
    lanes: { to_tailor: "To tailor", ready_to_send: "Ready to send", applied: "Applied", interviewing: "Interviewing", offer: "Offer", rejected: "Rejected", withdrawn: "Withdrawn" },
    kinds: { interview: "Interview", follow_up: "Follow up", deadline: "Deadline", other: "Date" },
    news: { received: "They got your application", reply: "They wrote back", assessment: "They sent a test", interview: "They want an interview", cancelled: "They called it off", offer: "They made an offer", rejected: "They said no", other: "News" },
    send: "Your resume is ready to send", follow: (d) => `No word since you applied, ${d}`, tailor: "No resume for it yet",
    more: (n) => `${n} more`, openSearch: "Open job search", check: "Check my email", checked: (d) => `Email last checked ${d}`,
    doCheck: "Check my email for news about my job applications, record what you find in Rayume and tell me what needs an answer from me.",
    nothing: "Nothing waiting for you", nothingWhy: "Save a job and it shows up here with its next step.", noJobs: "No jobs saved yet", noJobsWhy: "Paste a job posting in the chat and ask to save it, or save one from LinkedIn with the Rayume extension.",
    noDates: "No dates ahead", noDatesWhy: "Tell the chat about an interview, or let it check your email.", noResumes: "No resumes yet", noResumesWhy: "Ask the chat to tailor one to a job you saved.",
    find: "Find a job", none: "No job by that name.", all: "All", allJobs: "All jobs", appliedOn: (d) => `Applied ${d}`, savedOn: (d) => `Saved ${d}`, stage: "Stage", moved: "Saved",
    sent: "The resume you sent", tailored: "The resume you tailored", noSent: "No resume recorded", seeResume: "Open the resume", dates: "Dates", happened: "What happened", notes: "Notes", missing: "Asked for, and not on your Master Resume",
    prepare: "Prepare for the interview", tailorIt: "Tailor a resume", toCalendar: "Add to my calendar", past: "Past", posting: "The posting", openPosting: "Open the posting",
    doPrepare: (j) => `Get me ready for my interview at ${j.company} (${j.title}). Prepare the interview sheet in Rayume, then rehearse with me, one question at a time.`,
    doTailor: (j) => `Tailor my resume to the ${j.title} job at ${j.company}, saved in Rayume, then show it to me and tell me what you changed.`,
    doFollow: (j) => `Help me write a short follow-up message to ${j.company} about my ${j.title} application.`, writeFollow: "Write the follow-up", stopFollow: "Don't suggest it",
    fit: (n) => `Fit ${n}`, showResume: (r) => `Show me my resume “${r.title}” from Rayume.`, whole: "See everything on rayume.com",
    iSent: "I sent it", stages: { saved: "Saved", applied: "Applied", interviewing: "Interviewing", offer: "Offer", rejected: "Rejected", withdrawn: "Withdrawn" }, closed: "Closed", backTo: "Back", monthBefore: "Previous month", monthAfter: "Next month",
    marked: (lane) => `Marked as ${lane}`, takenBack: "Taken back", youApplied: "You applied", youSaved: "You saved it", clear: "Show all",
    today: "Today", tomorrow: "Tomorrow", yesterday: "yesterday", minutes: (n) => `${n} min`,
    failed: "That didn't work. Try again in a minute.", retry: "Try again",
    errors: {
      render_failed: "It couldn't be typeset. Try again in a minute.", render_still_running: "Typesetting is taking longer than usual. Try again in a minute.",
      rate_limited: "Too many tries in a row. Wait a minute.", version_conflict: "The resume changed somewhere else. Ask to see it again.", change_not_found: "This changed already. Ask to see the resume again.",
      resume_not_found: "This resume isn't in your account any more.", job_posting_not_found: "This job isn't in your account any more.", cancelled: "Stopped before it was ready.",
    },
    told: {
      undid: (c, v) => `In the resume view the user undid a change in “${c.title}” (resume_id ${c.resume_id}). It is now version ${v}; read it again before editing.`,
      look: (c) => `In the resume view the user changed the look of “${c.title}” (resume_id ${c.resume_id}) to the ${c.template} template. It is now version ${c.version}.`,
      restored: (c) => `In the resume view the user brought back an older version of “${c.title}” (resume_id ${c.resume_id}). It is now version ${c.version}.`,
      selected: (c, text) => `The user is looking at “${c.title}” (resume_id ${c.resume_id}, version ${c.version}) and selected this text: “${text}”. If they say "this", they mean it.`,
      moved: (j) => `In the job search view the user moved ${j.title} at ${j.company} (job_id ${j.job_id}) to ${j.stage}.`,
      job: (j) => `The user is looking at the job ${j.title} at ${j.company} (job_id ${j.job_id}) in the job search view.`,
    },
  },
  "pt-BR": {
    version: (n) => `Versão ${n}`, page: (n, all) => `Página ${n} de ${all}`, before: "Página anterior", after: "Próxima página",
    changed: (n) => (n === 1 ? "1 linha mudou em relação ao currículo mestre" : `${n} linhas mudaram em relação ao currículo mestre`), same: "O mesmo texto do currículo mestre",
    asSent: (n) => `Versão ${n}, como estava na época`, download: "Baixar", downloadPdf: "Baixar PDF", open: "Abrir", openFull: "Ver mudanças e estilos", close: "Fechar", inRayume: "Abrir no Rayume",
    changes: "Mudanças", look: "Visual", versions: "Versões", marks: "Mostrar mudanças na página",
    left: "Ficou de fora", added: "Novo", undo: "Desfazer", undoing: "Desfazendo", putBack: "Pôr de volta", noChanges: "Este currículo diz o mesmo que o currículo mestre.",
    beside: "Comparar com o currículo mestre", alone: "Voltar a este currículo", master: "Currículo mestre", mine: "Este currículo", noMaster: "Não deu para montar o currículo mestre agora.",
    headline: "Título", summary: "Resumo", skills: "Habilidades",
    template: "Modelo", font: "Fonte", size: "Tamanho", margin: "Margens", own: "Do modelo", narrow: "Estreitas", wide: "Largas",
    trying: "Montando a página", keep: "Ficar com este visual", back: "Voltar", fixed: "Este modelo define a própria fonte, tamanho e margens.",
    now: "Atual", restore: "Trazer esta versão de volta", looking: (n) => `Você está vendo a versão ${n}`, toNow: "Voltar à atual",
    rewrite: "Reescrever", shorten: "Encurtar", asked: "Pedido no chat",
    doRewrite: "Reescreva esta linha", doShorten: "Encurte esta linha",
    request: (c, text, what) => `${what}, no meu currículo “${c.title}”:\n\n“${text}”`,
    zoomIn: "Aumentar", zoomOut: "Diminuir",
    title: "Sua busca por emprego", next: "Próximos passos", applications: "Vagas", calendar: "Calendário", resumes: "Currículos",
    lanes: { to_tailor: "Para adaptar", ready_to_send: "Pronto para enviar", applied: "Candidatura enviada", interviewing: "Em entrevista", offer: "Proposta", rejected: "Não aprovada", withdrawn: "Desisti" },
    kinds: { interview: "Entrevista", follow_up: "Acompanhamento", deadline: "Prazo", other: "Data" },
    news: { received: "Receberam sua candidatura", reply: "Responderam", assessment: "Mandaram um teste", interview: "Querem uma entrevista", cancelled: "Cancelaram", offer: "Fizeram uma proposta", rejected: "Disseram não", other: "Novidade" },
    send: "Seu currículo está pronto para enviar", follow: (d) => `Sem resposta desde a candidatura, ${d}`, tailor: "Ainda sem currículo",
    more: (n) => `Mais ${n}`, openSearch: "Abrir a busca", check: "Ver meu e-mail", checked: (d) => `E-mail visto pela última vez ${d}`,
    doCheck: "Procure no meu e-mail novidades sobre as minhas candidaturas, registre no Rayume o que encontrar e me diga o que precisa de resposta minha.",
    nothing: "Nada esperando por você", nothingWhy: "Salve uma vaga e ela aparece aqui com o próximo passo.", noJobs: "Nenhuma vaga salva ainda", noJobsWhy: "Cole uma vaga no chat e peça para salvar, ou salve uma do LinkedIn com a extensão do Rayume.",
    noDates: "Nenhuma data marcada", noDatesWhy: "Conte ao chat sobre uma entrevista, ou deixe ele olhar seu e-mail.", noResumes: "Nenhum currículo ainda", noResumesWhy: "Peça ao chat para adaptar um a uma vaga que você salvou.",
    find: "Buscar vaga", none: "Nenhuma vaga com esse nome.", all: "Todas", allJobs: "Todas as vagas", appliedOn: (d) => `Candidatura ${d}`, savedOn: (d) => `Salva ${d}`, stage: "Etapa", moved: "Salvo",
    sent: "O currículo que você enviou", tailored: "O currículo que você adaptou", noSent: "Nenhum currículo registrado", seeResume: "Abrir o currículo", dates: "Datas", happened: "O que aconteceu", notes: "Anotações", missing: "A vaga pede, e não está no currículo mestre",
    prepare: "Me preparar para a entrevista", tailorIt: "Adaptar um currículo", toCalendar: "Pôr no meu calendário", past: "Passadas", posting: "A vaga", openPosting: "Abrir a vaga",
    doPrepare: (j) => `Me prepare para a entrevista na ${j.company} (${j.title}). Monte a ficha da entrevista no Rayume e depois ensaie comigo, uma pergunta por vez.`,
    doTailor: (j) => `Adapte meu currículo para a vaga de ${j.title} na ${j.company}, salva no Rayume, depois me mostre e diga o que mudou.`,
    doFollow: (j) => `Me ajude a escrever uma mensagem curta de acompanhamento para a ${j.company} sobre a vaga de ${j.title}.`, writeFollow: "Escrever a mensagem", stopFollow: "Não sugerir mais",
    fit: (n) => `Compatibilidade ${n}`, showResume: (r) => `Me mostre meu currículo “${r.title}” do Rayume.`, whole: "Ver tudo em rayume.com",
    iSent: "Já enviei", stages: { saved: "Salva", applied: "Enviada", interviewing: "Em entrevista", offer: "Proposta", rejected: "Não aprovada", withdrawn: "Desisti" }, closed: "Encerradas", backTo: "Voltar", monthBefore: "Mês anterior", monthAfter: "Próximo mês",
    marked: (lane) => `Marcada como ${lane}`, takenBack: "Desfeito", youApplied: "Você se candidatou", youSaved: "Você salvou a vaga", clear: "Ver todas",
    today: "Hoje", tomorrow: "Amanhã", yesterday: "ontem", minutes: (n) => `${n} min`,
    failed: "Não deu certo. Tente de novo em um minuto.", retry: "Tentar de novo",
    errors: {
      render_failed: "Não deu para montar a página. Tente de novo em um minuto.", render_still_running: "A montagem está demorando mais que o normal. Tente de novo em um minuto.",
      rate_limited: "Muitas tentativas seguidas. Espere um minuto.", version_conflict: "O currículo mudou em outro lugar. Peça para ver de novo.", change_not_found: "Isto já mudou. Peça para ver o currículo de novo.",
      resume_not_found: "Este currículo não está mais na sua conta.", job_posting_not_found: "Esta vaga não está mais na sua conta.", cancelled: "Parou antes de ficar pronto.",
    },
    told: {
      undid: (c, v) => `Na tela do currículo o usuário desfez uma mudança em “${c.title}” (resume_id ${c.resume_id}). Agora é a versão ${v}; leia de novo antes de editar.`,
      look: (c) => `Na tela do currículo o usuário mudou o visual de “${c.title}” (resume_id ${c.resume_id}) para o modelo ${c.template}. Agora é a versão ${c.version}.`,
      restored: (c) => `Na tela do currículo o usuário trouxe de volta uma versão antiga de “${c.title}” (resume_id ${c.resume_id}). Agora é a versão ${c.version}.`,
      selected: (c, text) => `O usuário está vendo “${c.title}” (resume_id ${c.resume_id}, versão ${c.version}) e selecionou este trecho: “${text}”. Se disser "isto", é dele que fala.`,
      moved: (j) => `Na tela da busca o usuário moveu ${j.title}, na ${j.company} (job_id ${j.job_id}), para ${j.stage}.`,
      job: (j) => `O usuário está vendo a vaga ${j.title}, na ${j.company} (job_id ${j.job_id}), na tela da busca.`,
    },
  },
};
let t = WORDS.en;
let onspeak = () => {};
function speak(locale) {
  const lang = /^pt/i.test(locale) ? "pt-BR" : "en";
  if (host.lang === lang && root.lang === lang) return;
  host.lang = root.lang = lang;
  t = WORDS[lang];
  onspeak();
}
// "Error executing tool x: rate_limited: wait a minute" says rate_limited
const why = (error) => Object.entries(t.errors).find(([code]) => String(error?.message ?? error).includes(code))?.[1] ?? t.failed;

// ---- days, in the user's own time zone ----
const dayKey = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: host.zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const noon = (key) => new Date(`${key}T12:00:00Z`);
const daysFrom = (key) => Math.round((noon(key) - noon(dayKey(new Date()))) / 864e5);
const dayOf = (e) => e.day ?? dayKey(new Date(e.starts_at));
function dayName(key, { long = false } = {}) {
  const n = daysFrom(key);
  if (n === 0) return t.today;
  if (n === 1) return t.tomorrow;
  const year = noon(key).getUTCFullYear() !== new Date().getFullYear();
  return new Intl.DateTimeFormat(host.lang, { timeZone: "UTC", weekday: long || Math.abs(n) < 7 ? (long ? "long" : "short") : undefined, day: "numeric", month: long ? "long" : "short", year: year ? "numeric" : undefined }).format(noon(key));
}
// a day in the middle of a sentence: "3 days ago", "yesterday", "on Dec 2"
function ago(key) {
  const n = daysFrom(key);
  if (Math.abs(n) <= 13) return new Intl.RelativeTimeFormat(host.lang, { numeric: "auto" }).format(n, "day");
  const said = new Intl.DateTimeFormat(host.lang, { timeZone: "UTC", day: "numeric", month: "short" }).format(noon(key));
  return host.lang === "en" ? `on ${said}` : `em ${said}`;
}
const clock = (e) => (e.starts_at ? new Intl.DateTimeFormat(host.lang, { timeZone: host.zone, hour: "numeric", minute: "2-digit" }).format(new Date(e.starts_at)) : "");
const when = (e) => [dayName(dayOf(e)), clock(e)].filter(Boolean).join(", ");
