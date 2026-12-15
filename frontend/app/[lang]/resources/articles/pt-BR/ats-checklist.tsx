import Link from "next/link";
import type { Article } from "../../content";
import { Checklist, Cite, Note } from "../../parts";
import { article as en } from "../ats-checklist";

// the pt-BR version of ../ats-checklist.tsx; the checklists keep their ids, so ticks carry over between languages
export const article: Article = {
  ...en,
  title: "O checklist de ATS",
  description: "O que os sistemas de recrutamento fazem de verdade com o seu currículo, e o que conferir antes de cada candidatura.",
  author: "Time do Rayume",
  sections: [
    {
      id: "myth",
      title: "O mito dos 75%",
      body: (
        <>
          <p>
            Você já viu a frase: 75% dos currículos são rejeitados por um ATS antes de um humano ler. Ela está na página de todo gerador de currículo e em mil posts do
            LinkedIn. Não existe estudo por trás.
          </p>
          <p>
            Seguindo o rastro, o número leva à Preptel, uma startup de otimização de currículos que usou a frase em marketing por volta de 2012, vendia software para driblar os
            sistemas de recrutamento, fechou em 2013 e nunca publicou metodologia.
            <Cite n={1} /> Também não achamos o comunicado original; o rastro se apoia em vários textos secundários que concordam entre si. Ou seja: uma empresa que vendia a
            solução para a rejeição por ATS anunciou que a rejeição por ATS estava em todo lugar. Difícil pensar numa fonte mais neutra.
          </p>
          <p>
            Recrutadores descrevem outra coisa. A Enhancv, que vende um gerador de currículos, entrevistou 25 recrutadores dos EUA em 2025, e 23 disseram que o ATS deles não
            rejeita ninguém automaticamente por formatação, conteúdo ou design.
            <Cite n={2} /> É uma amostra pequena, feita por uma empresa do setor, e a própria Enhancv diz que não é representativa, mas as falas são difíceis de interpretar
            errado. “Os ATS com que trabalhei não descartam ninguém sozinhos”, contou uma recrutadora. “A gente tem que entrar e fazer isso.”
            <Cite n={2} />
          </p>
          <p>
            A Gupy diz o mesmo sobre a própria ordenação: “a ordenação, por si só, não elimina ninguém. Ela apenas organiza a lista.”
            <Cite n={3} />
          </p>
          <p>
            O mito sobrevive porque é útil para quem o repete. Um número assustador vende scanners de currículo, relatórios de palavras-chave e modelos “à prova de ATS”. E faz o
            silêncio depois de uma candidatura parecer culpa de uma máquina, o que é mais fácil de ouvir do que “duzentas pessoas se candidataram até terça”.
          </p>
        </>
      ),
    },
    {
      id: "what-ats-do",
      title: "O que um ATS faz de verdade",
      body: (
        <>
          <p>Quatro tarefas, mais ou menos nesta ordem:</p>
          <ol>
            <li>
              <strong>Ler.</strong> Ele lê o arquivo e preenche campos: nome, contatos, empregadores, datas, formação. Quando a leitura dá errado, o resultado no Greenhouse é “uma
              leitura parcial do currículo, que vai precisar ser corrigida e conferida à mão”.
              <Cite n={4} /> Isso quer dizer um recrutador olhando um perfil meio vazio.
            </li>
            <li>
              <strong>Guardar.</strong> Sua candidatura vira uma linha que o time de recrutamento pode buscar. A Jobscan, que vende ferramentas de comparação de palavras-chave,
              chama o ATS de “um banco de dados pesquisável que os recrutadores usam para filtrar candidatos”, e na pesquisa dela de 2025 com 384 recrutadores, 76,4% disseram
              filtrar primeiro por palavras-chave de habilidades.
              <Cite n={5} />
            </li>
            <li>
              <strong>Ordenar.</strong> Alguns sistemas ordenam os candidatos por aderência. A IA da Gupy faz isso, e segundo a Gupy a ordenação só organiza a lista.
              <Cite n={3} /> A triagem por IA é menos comum do que o hype sugere: na pesquisa de primavera de 2025 da NACE, 11% dos empregadores dos EUA disseram usar IA para
              triar currículos.
              <Cite n={6} />
            </li>
            <li>
              <strong>Eliminar.</strong> A rejeição automática acontece nos requisitos que a empresa marca como obrigatórios: autorização de trabalho, uma certificação,
              disponibilidade, localização. A Gupy diz que a rejeição automática dela só funciona assim,
              <Cite n={7} /> e nas entrevistas da Enhancv essas perguntas eliminatórias eram o filtro automático de verdade.
              <Cite n={2} />
            </li>
          </ol>
          <h3>A parte que é verdade</h3>
          <p>
            A Harvard Business School e a Accenture ouviram mais de 2.250 executivos nos EUA, no Reino Unido e na Alemanha para o relatório <em>Hidden Workers</em>, de 2021.
            Mais de 90% dos empregadores usam seus sistemas para filtrar ou ordenar os candidatos de início, e 88% concordaram que candidatos qualificados ficam de fora “porque
            não batem exatamente com os critérios definidos na descrição da vaga”.
            <Cite n={8} /> Esses 88% são o que os empregadores acreditam, não uma taxa de rejeição medida, mas o risco que eles descrevem é real.
          </p>
          <p>
            Só que não é um robô picotando seu PDF. É uma ordenação que premia correspondência exata, uma pergunta eliminatória respondida sem atenção e um recrutador digitando
            “PostgreSQL” numa caixa de busca. Por isso o checklist tem duas metades: fazer o arquivo ser lido sem erro, e fazer o conteúdo bater com a vaga, com honestidade.
          </p>
        </>
      ),
    },
    {
      id: "layout",
      title: "Layout",
      body: (
        <>
          <p>
            O Greenhouse publica o que quebra a leitura dele: “gráficos, fotos ou WordArt”, “tabelas, cabeçalhos e rodapés”, “layouts em colunas” e currículos enviados como
            imagem.
            <Cite n={4} /> A orientação da Gupy para candidatos diz quase o mesmo.
            <Cite n={9} />
          </p>
          <Checklist
            id="ats-layout"
            items={[
              {
                label: "Uma coluna",
                detail: (
                  <>
                    A Gupy avisa que duas colunas podem se misturar ou se sobrepor quando o texto é extraído.
                    <Cite n={9} /> Pessoas também preferem: no estudo de rastreamento ocular da Ladders, várias colunas foram o pior resultado.
                    <Cite n={10} />
                  </>
                ),
              },
              {
                label: "Nada de tabelas para montar o layout",
                detail: (
                  <>
                    Tabelas estão na lista do Greenhouse do que ele não consegue interpretar.
                    <Cite n={4} />
                  </>
                ),
              },
              { label: "Contatos no corpo, não no cabeçalho ou rodapé da página", detail: "Cabeçalho e rodapé estão na mesma lista, e seu telefone é a última coisa que você quer que seja pulada." },
              {
                label: "Sem foto, ícones, gráficos ou WordArt",
                detail: (
                  <>
                    Gupy: “Não insira imagens nem fotos.”
                    <Cite n={9} /> Fontes de ícones são mais traiçoeiras: o envelope ao lado do seu email pode sair como um caractere solto.
                  </>
                ),
              },
              {
                label: "Títulos de seção simples",
                detail: (
                  <>
                    Formação, Experiência, Projetos, Habilidades. Não “Minha jornada”, e sem símbolos nos títulos.
                    <Cite n={11} />
                  </>
                ),
              },
              {
                label: "Uma fonte comum, de 10 pt para cima",
                detail: (
                  <>
                    A regra prática do Tech Interview Handbook.
                    <Cite n={11} />
                  </>
                ),
              },
            ]}
          />
        </>
      ),
    },
    {
      id: "content",
      title: "Conteúdo e palavras-chave",
      body: (
        <>
          <p>
            Palavras-chave importam porque pessoas buscam por elas, não porque um parser as conta. Use as palavras da vaga para o que você sabe de verdade, e nada além disso.
          </p>
          <Checklist
            id="ats-content"
            items={[
              { label: "Use os termos exatos da vaga para as habilidades que você tem", detail: "Se a vaga diz PostgreSQL, não escreva só “Postgres”. Escreva a sigla por extenso uma vez: “integração contínua (CI)”." },
              {
                label: "Escreva no idioma da vaga",
                detail: (
                  <>
                    A IA da Gupy compara o texto da vaga com o do seu currículo e não traduz. Vaga em inglês, currículo em inglês.
                    <Cite n={9} />
                  </>
                ),
              },
              { label: "Coloque o projeto mais relevante primeiro", detail: "O recrutador lê de cima para baixo, e quem decide a ordenação também." },
              { label: "Um formato de data em tudo", detail: "“mar/2025 – atual”, do mesmo jeito em toda linha. Nenhum fornecedor documenta isso; é só boa prática." },
              {
                label: "Inclua Ltda., S.A., Inc. ou LLC quando fizer parte do nome do empregador",
                detail: (
                  <>
                    O Greenhouse diz que nomes de empresa sem esses identificadores podem confundir o parser.
                    <Cite n={4} />
                  </>
                ),
              },
              {
                label: "Nada de texto escondido",
                detail: (
                  <>
                    Palavras-chave em branco e prompt injections são pegas. Na pesquisa de 2025 do Greenhouse, 22% dos gestores disseram ter encontrado prompt injections
                    escondidas em currículos.
                    <Cite n={12} />
                  </>
                ),
              },
              {
                label: "Nada que você não consiga defender numa entrevista",
                detail: (
                  <>
                    Gupy: “Descrições infladas ou irreais podem prejudicar sua candidatura quando chegar à análise humana.”
                    <Cite n={7} />
                  </>
                ),
              },
            ]}
          />
        </>
      ),
    },
    {
      id: "file",
      title: "Arquivo",
      body: (
        <>
          <Checklist
            id="ats-file"
            items={[
              {
                label: "Texto de verdade, não uma digitalização",
                detail: "Abra o PDF, selecione tudo e cole num editor de texto simples. Toda palavra tem que sair, na ordem de leitura.",
              },
              {
                label: "Menos de 2,5 MB",
                detail: (
                  <>
                    “O Greenhouse Recruiting não consegue ler currículos com mais de 2,5 MB.”
                    <Cite n={4} /> Normalmente é a foto que deixa o currículo pesado.
                  </>
                ),
              },
              {
                label: "PDF, ou DOCX quando pedirem",
                detail: (
                  <>
                    O Greenhouse aceita DOC, DOCX, PDF, RTF e TXT.
                    <Cite n={13} /> A Gupy pede DOC ou DOCX.
                    <Cite n={9} />
                  </>
                ),
              },
              { label: "Um nome de arquivo que o recrutador consiga achar", detail: "Nome-Sobrenome-Curriculo.pdf. Não curriculo_final_v3.pdf." },
            ]}
          />
          <Note>
            <p>
              Os modelos Classic, Modern e Jake’s Resume do Rayume têm uma coluna, nenhum ícone e passam no teste de copiar e colar. Nossa galeria também tem AltaCV, Awesome CV e
              moderncv, que são lindos e vazam caracteres de ícones para o texto. Escrevemos sobre <Link href="/pt-br/resources/blog/why-we-write-resumes-in-latex">o que encontramos</Link>.
            </p>
          </Note>
        </>
      ),
    },
    {
      id: "before-apply",
      title: "Antes de clicar em candidatar",
      body: (
        <>
          <Checklist
            id="ats-apply"
            items={[
              { label: "Responda às perguntas eliminatórias com a verdade", detail: "Elas são o filtro que rejeita automaticamente de verdade, e um “sim” errado sobre autorização de trabalho aparece mais tarde de qualquer jeito." },
              {
                label: "Confira cada campo que o sistema preencheu",
                detail: (
                  <>
                    Na Gupy, as empresas veem os campos do seu perfil, não o arquivo que você enviou, então corrija o que o parser errou.
                    <Cite n={9} />
                  </>
                ),
              },
              {
                label: "Candidate-se cedo",
                detail: (
                  <>
                    Uma recrutadora contou à Enhancv que avalia “por ordem de chegada, porque não tenho tempo de revisar tantos currículos”.
                    <Cite n={2} />
                  </>
                ),
              },
              {
                label: "Adapte esta cópia a esta vaga",
                detail: (
                  <>
                    Reordene, troque projetos, use os mesmos termos. <Link href="/pt-br/resources/blog/what-tailoring-should-change">Onde fica o limite</Link>.
                  </>
                ),
              },
              { label: "Leia uma vez como uma pessoa leria", detail: "O software é o primeiro leitor. Quem decide é um humano." },
            ]}
          />
          <p>
            Candidatar-se é mais do que fazer upload. Indicações, cartas de apresentação e follow-ups estão no <Link href="/pt-br/resources/applications">guia de candidaturas</Link>.
          </p>
        </>
      ),
    },
  ],
};
