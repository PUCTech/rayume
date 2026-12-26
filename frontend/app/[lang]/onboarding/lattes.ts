// A Lattes export (CNPq's XML, zipped as it downloads) as the text of a CV, which the CV import then reads. Written here,
// in the browser, from the fields a resume uses: the CPF, the parents' names and the teammates' never leave the device.
const MAX_XML = 20 * 1024 * 1024;

async function inflate(data: Uint8Array<ArrayBuffer>) {
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  for (let size = 0; ; ) {
    const { done, value } = await reader.read();
    if (done) return new Uint8Array(await new Blob(parts).arrayBuffer());
    if ((size += value.length) > MAX_XML) throw new Error("too big");
    parts.push(value);
  }
}

// the first .xml in a zip, found through its central directory: the header beside the file may not say its size
async function unzip(data: Uint8Array<ArrayBuffer>) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  let end = data.length - 22;
  while (view.getUint32(end, true) !== 0x06054b50) end--;
  for (let at = view.getUint32(end + 16, true); view.getUint32(at, true) === 0x02014b50; ) {
    const name = view.getUint16(at + 28, true);
    if (/\.xml$/i.test(new TextDecoder().decode(data.subarray(at + 46, at + 46 + name)))) {
      const local = view.getUint32(at + 42, true);
      const from = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const file = data.slice(from, from + view.getUint32(at + 20, true));
      return view.getUint16(at + 10, true) ? inflate(file) : file;
    }
    at += 46 + name + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  throw new Error("no xml");
}

const get = (e: Element | null | undefined, ...names: string[]) => {
  for (const n of names) {
    const v = e?.getAttribute(n)?.replace(/\s+/g, " ").trim();
    if (v) return v;
  }
  return "";
};
const list = (...parts: string[]) => parts.filter(Boolean).join(", ");
const said = (label: string, value: string) => (value ? `- ${label}: ${value}` : "");
const block = (...lines: string[]) => lines.filter(Boolean).join("\n");
const section = (title: string, blocks: string[]) => (blocks.some(Boolean) ? `${title}\n\n${blocks.filter(Boolean).join("\n\n")}` : "");

function dates(e: Element) {
  const on = (month: string, year: string) => (year && month ? `${month.padStart(2, "0")}/${year}` : year);
  const from = on(get(e, "MES-INICIO"), get(e, "ANO-INICIO", "ANO-DE-INICIO"));
  const to = on(get(e, "MES-FIM"), get(e, "ANO-FIM", "ANO-DE-CONCLUSAO", "ANO-DE-OBTENCAO-DO-TITULO"));
  const status = get(e, "STATUS-DO-CURSO");
  if (status === "INCOMPLETO") return list(from && to ? `${from} - ${to}` : from || to, "incompleto");
  if (status === "EM_ANDAMENTO") return from ? `${from} - atual` : "em andamento";
  // a finished course with no year of its own isn't a current one
  if (!to && status === "CONCLUIDO") return list(from, "concluído");
  return from && from !== to ? `${from} - ${to || "atual"}` : to;
}

const DEGREES: Record<string, string> = {
  DOUTORADO: "Doutorado",
  MESTRADO: "Mestrado",
  "MESTRADO-PROFISSIONALIZANTE": "Mestrado profissional",
  ESPECIALIZACAO: "Especialização",
  APERFEICOAMENTO: "Aperfeiçoamento",
  GRADUACAO: "Graduação",
  "CURSO-TECNICO-PROFISSIONALIZANTE": "Curso técnico",
};
// what someone did under an institution, and the field that says it
const ACTIVITIES: Record<string, [string, string]> = {
  ESTAGIO: ["Estágio", "ESTAGIO-REALIZADO"],
  "EXTENSAO-UNIVERSITARIA": ["Extensão universitária", "ATIVIDADE-DE-EXTENSAO-REALIZADA"],
  "DIRECAO-E-ADMINISTRACAO": ["Direção e administração", "CARGO-OU-FUNCAO"],
  "SERVICO-TECNICO-ESPECIALIZADO": ["Serviço técnico", "SERVICO-REALIZADO"],
  "CONSELHO-COMISSAO-E-CONSULTORIA": ["Conselho, comissão ou consultoria", "ESPECIFICACAO"],
  "OUTRA-ATIVIDADE-TECNICO-CIENTIFICA": ["Atividade", "ATIVIDADE-REALIZADA"],
  "TREINAMENTO-MINISTRADO": ["Treinamento ministrado", ""],
  ENSINO: ["Ensino", ""],
};
const words = (s: string) => s.toLowerCase().replace(/_/g, " ");

export function lattesText(doc: Document) {
  const all = (path: string, within: ParentNode = doc) => [...within.querySelectorAll(path)];
  const me = doc.querySelector("DADOS-GERAIS");
  const newest = (path: string, year: string, most: number) =>
    all(path)
      .sort((a, b) => +get(b.querySelector(`[${year}]`) ?? b, year) - +get(a.querySelector(`[${year}]`) ?? a, year))
      .slice(0, most);

  const home = doc.querySelector("ENDERECO-RESIDENCIAL[CIDADE]:not([CIDADE=''])") ?? doc.querySelector("ENDERECO-PROFISSIONAL");
  const about = get(doc.querySelector("RESUMO-CV"), "TEXTO-RESUMO-CV-RH");

  const course = (e: Element) => {
    const name = get(e, "NOME-CURSO");
    return name && list(DEGREES[e.tagName] ? `${DEGREES[e.tagName]} em ${name}` : name, get(e, "NOME-INSTITUICAO"), dates(e));
  };
  const degrees = all(Object.keys(DEGREES).join(","), doc.querySelector("FORMACAO-ACADEMICA-TITULACAO") ?? new DocumentFragment()).map((e) =>
    block(
      course(e),
      said("Trabalho final", get(e, "TITULO-DO-TRABALHO-DE-CONCLUSAO-DE-CURSO", "TITULO-DA-DISSERTACAO-TESE", "TITULO-DA-MONOGRAFIA")),
      get(e, "FLAG-BOLSA") === "SIM" ? said("Bolsista", get(e, "NOME-AGENCIA")) : "",
    ),
  );
  const school = all("ENSINO-MEDIO-SEGUNDO-GRAU").map((e) => list("Ensino médio", get(e, "NOME-INSTITUICAO"), dates(e)));

  const jobs = all("ATUACAO-PROFISSIONAL").flatMap((work) => {
    const where = get(work, "NOME-INSTITUICAO");
    const done = all(Object.keys(ACTIVITIES).join(","), work).flatMap((e) => {
      const [kind, field] = ACTIVITIES[e.tagName];
      const what = field ? get(e, field) : all("DISCIPLINA,TREINAMENTO", e).map((d) => d.textContent?.trim()).filter(Boolean).join("; ");
      return what ? [{ what: `${kind}: ${what}`, when: dates(e) }] : [];
    });
    const roles = all("VINCULOS", work).map((e) => {
      const kind = [get(e, "ENQUADRAMENTO-FUNCIONAL"), get(e, "TIPO-DE-VINCULO")].find((k) => k && !/^(OUTRO|LIVRE)$/.test(k)) ?? "";
      const title = get(e, "OUTRO-ENQUADRAMENTO-FUNCIONAL-INFORMADO", "OUTRO-VINCULO-INFORMADO") || words(kind) || "Vínculo";
      return [list(title, where, dates(e)), said("Descrição", get(e, "OUTRAS-INFORMACOES"))];
    });
    // with one role there, what was done belongs to it; with none or several, nothing says to which
    if (roles.length === 1) return [block(...roles[0], ...done.map((d) => `- ${list(d.what, d.when)}`))];
    return [...roles.map((r) => block(...r)), ...done.map((d) => list(d.what, where, d.when))];
  });

  const name = get(me, "NOME-COMPLETO").toLowerCase();
  const projects = newest("PROJETO-DE-PESQUISA", "ANO-INICIO", 12).map((e) => {
    const team = all("INTEGRANTES-DO-PROJETO", e);
    const mine = team.find((p) => get(p, "NOME-COMPLETO").toLowerCase() === name);
    // the description is the whole project's: without the role, the import would credit it all to one person
    const role = get(mine, "FLAG-RESPONSAVEL") === "SIM" ? "coordenação" : team.length > 1 ? `integrante de uma equipe de ${team.length} pessoas` : "";
    const nature = get(e, "NATUREZA");
    return block(
      list(get(e, "NOME-DO-PROJETO"), get(e.closest("ATUACAO-PROFISSIONAL"), "NOME-INSTITUICAO"), dates(e)),
      said("Tipo", nature === "OUTRA" ? "" : words(nature)),
      said("Papel", role),
      said("Sobre o projeto", get(e, "DESCRICAO-DO-PROJETO")),
    );
  });
  const software = newest("SOFTWARE", "ANO", 10).map((e) => {
    const [base, more] = [e.querySelector("DADOS-BASICOS-DO-SOFTWARE"), e.querySelector("DETALHAMENTO-DO-SOFTWARE")];
    return block(
      list(get(base, "TITULO-DO-SOFTWARE"), get(base, "ANO")),
      said("Finalidade", get(more, "FINALIDADE")),
      said("Plataforma", get(more, "PLATAFORMA")),
      said("Ambiente", get(more, "AMBIENTE")),
      said("Link", get(base, "HOME-PAGE-DO-TRABALHO").replace(/^\[|\]$/g, "")),
    );
  });

  const courses = newest("FORMACAO-COMPLEMENTAR > *", "ANO-DE-CONCLUSAO", 10).map((e) => {
    const hours = get(e, "CARGA-HORARIA");
    return course(e) && list(course(e), hours && `${hours} horas`);
  });
  const prizes = newest("PREMIO-TITULO", "ANO-DA-PREMIACAO", 10).map((e) =>
    list(get(e, "NOME-DO-PREMIO-OU-TITULO"), get(e, "NOME-DA-ENTIDADE-PROMOTORA"), get(e, "ANO-DA-PREMIACAO")),
  );
  const papers = [
    ...newest("ARTIGO-PUBLICADO", "ANO-DO-ARTIGO", 5).map((e) =>
      list(get(e.querySelector("DADOS-BASICOS-DO-ARTIGO"), "TITULO-DO-ARTIGO"), get(e.querySelector("DETALHAMENTO-DO-ARTIGO"), "TITULO-DO-PERIODICO-OU-REVISTA"), get(e.querySelector("DADOS-BASICOS-DO-ARTIGO"), "ANO-DO-ARTIGO")),
    ),
    ...newest("TRABALHO-EM-EVENTOS", "ANO-DO-TRABALHO", 5).map((e) =>
      list(get(e.querySelector("DADOS-BASICOS-DO-TRABALHO"), "TITULO-DO-TRABALHO"), get(e.querySelector("DETALHAMENTO-DO-TRABALHO"), "NOME-DO-EVENTO"), get(e.querySelector("DADOS-BASICOS-DO-TRABALHO"), "ANO-DO-TRABALHO")),
    ),
  ];
  // only where they presented something: sitting in the audience isn't an entry
  const talks = newest("PARTICIPACAO-EM-EVENTOS-CONGRESSOS > *", "ANO", 50)
    .map((e) => [e.querySelector("[ANO]"), e.querySelector("[NOME-DO-EVENTO]")])
    .filter(([base]) => get(base, "TITULO") && !/ouvinte/i.test(get(base, "TIPO-PARTICIPACAO") + get(base, "FORMA-PARTICIPACAO")))
    .slice(0, 5)
    .map(([base, more]) => list(get(base, "TITULO"), get(more, "NOME-DO-EVENTO"), get(base, "ANO")));
  const languages = all("IDIOMAS > IDIOMA").map((e) => {
    const level = get(e, "PROFICIENCIA-DE-FALA");
    return get(e, "DESCRICAO-DO-IDIOMA") && `${get(e, "DESCRICAO-DO-IDIOMA")}${level && level !== "NAO_INFORMADO" ? ` (fala ${words(level)})` : ""}`;
  });

  return [
    list(get(home, "CIDADE"), get(home, "UF"), get(home, "PAIS")),
    // Lattes writes one itself for whoever left it blank, and says so in it
    /gerado automaticamente/i.test(about) ? "" : section("Resumo", [about]),
    section("Formação", degrees.some(Boolean) ? degrees : school),
    section("Experiência", jobs),
    section("Projetos", projects),
    section("Software", software),
    section("Prêmios", prizes),
    section("Certificados e cursos", courses),
    section("Publicações", papers),
    section("Apresentações em eventos", talks),
    section("Idiomas", [languages.filter(Boolean).join(", ")]),
  ]
    .filter(Boolean)
    .join("\n\n");
}

// null when it isn't a Lattes export
export async function readLattes(file: File) {
  try {
    let data = new Uint8Array(await file.arrayBuffer());
    if (data[0] === 0x50 && data[1] === 0x4b) data = await unzip(data);
    // CNPq writes ISO-8859-1; a file saved again by another program may be UTF-8, and says so
    const encoding = /encoding=["']([\w-]+)/.exec(new TextDecoder("latin1").decode(data.subarray(0, 200)))?.[1];
    const doc = new DOMParser().parseFromString(new TextDecoder(encoding).decode(data), "application/xml");
    return doc.documentElement.tagName === "CURRICULO-VITAE" ? lattesText(doc) : null;
  } catch {
    return null;
  }
}
