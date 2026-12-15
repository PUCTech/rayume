import Link from "next/link";
import type { Article } from "../../content";
import { Cite, Note } from "../../parts";
import { post as en } from "../why-we-write-resumes-in-latex";

// the pt-BR version of ../why-we-write-resumes-in-latex.tsx; the extracted text samples are quoted as they came out
export const post: Article = {
  ...en,
  title: "Por que escrevemos currículos em LaTeX",
  description: "Boa tipografia, uma estrutura rígida e uma camada de texto que dá para conferir. Extraímos o texto dos nossos próprios PDFs para ver quais modelos se sustentam.",
  author: "Time do Rayume",
  sections: [
    {
      id: "why",
      title: "O modelo de estudante que todo mundo copia",
      body: (
        <>
          <p>
            O Overleaf, o editor de LaTeX no navegador, passou de 20 milhões de usuários em 2025, segundo a dona dele, a Digital Science.
            <Cite n={1} /> A maioria escreve artigos e teses. Passe uma tarde em fóruns de carreira em Computação, porém, e você vai ver quantos estão escrevendo currículos.
          </p>
          <p>
            O modelo que eles pegam é o Jake’s Resume: <code>jakegut/resume</code> no GitHub, 2.828 estrelas e cerca de 740 forks, criado em 2020 e hoje arquivado.
            <Cite n={2} /> Ele descende do <code>sb2nov/resume</code>, um modelo de 2015 com 7.080 estrelas.
            <Cite n={3} /> Nome em negrito centralizado no topo, formação primeiro, datas alinhadas à direita: se você viu o currículo de um estudante de Computação
            recentemente, provavelmente viu um dos netos deles.
          </p>
          <p>
            Parte do apelo é a aparência. O TeX quebra as linhas pesando o parágrafo inteiro em vez de encher uma linha por vez, ajusta o espaço entre letras direito e espaça
            tudo de forma consistente. O motivo maior é que um modelo é uma restrição. Uma coluna, títulos padrão, a mesma estrutura em toda página. Por acaso é isso que os
            parsers querem: o Greenhouse coloca “layouts em colunas” e “tabelas, cabeçalhos e rodapés” entre o que não consegue interpretar,
            <Cite n={4} /> e a Gupy pede uma coluna só.
            <Cite n={5} />
          </p>
        </>
      ),
    },
    {
      id: "text-layer",
      title: "A parte que ninguém vê",
      body: (
        <>
          <p>
            Um PDF é duas coisas ao mesmo tempo: a imagem que você vê e o texto que uma máquina extrai. Elas podem discordar. O modelo do Jake sabe disso. A linha 60 do código
            dele diz:
          </p>
          <blockquote>
            <code>% Ensure that generate pdf is machine readable/ATS parsable</code>
          </blockquote>
          <p>
            seguida de <code>\pdfgentounicode=1</code>.
            <Cite n={2} /> O motivo são as ligaduras. O TeX junta pares como “fi” e “ff” em um único glifo, e sem um mapa de cada glifo de volta para as letras, copiar ou buscar
            no PDF pode devolver lixo ou comer letras. Essa configuração, com <code>glyphtounicode</code>, acrescenta o mapa no pdfTeX.
            <Cite n={6} /> “Currículos em LaTeX passam bem pelo ATS” só é verdade quando a camada de texto está certa.
          </p>
        </>
      ),
    },
    {
      id: "our-pdfs",
      title: "O que achamos nos nossos próprios PDFs",
      body: (
        <>
          <p>
            O Rayume compila com o Tectonic, que roda XeTeX em vez de pdfTeX, então aquela linha não vale para nós. Em vez de supor que estava tudo certo, extraímos o texto dos
            seis PDFs de exemplo da nossa galeria com o pdf.js, o motor de PDF do Firefox.
          </p>
          <p>Ligaduras: nenhuma. Nenhum glifo de ligadura nos seis. “Certified”, “Pontifical” e “Figma” saíram como letras normais.</p>
          <p>
            Os ícones foram outra história. Três dos seis, AltaCV, Awesome CV e moderncv, são modelos populares da comunidade, e os três desenham iconezinhos ao lado do email e do
            telefone usando fontes de ícones. Na página você vê um envelope. Na camada de texto, este é o cabeçalho do nosso exemplo em AltaCV:
          </p>
          <blockquote>
            <code>LUCAS MENDES Full Stack Developer Ɵ lucas@lucasmendes.dev × +55 11 98765-4321</code>
          </blockquote>
          <p>
            O Awesome CV dá <code>Ħ +55 11 98765-4321 | ć lucas@lucasmendes.dev</code>, e o moderncv coloca um <code>Ȳ</code> antes do telefone. Um parser preenchendo o campo
            de telefone agora precisa adivinhar o que Ħ quer dizer. As versaletes do Awesome CV também saem como “COMPUTER SCiENCE”.
          </p>
          <p>
            A causa é simples quando você vê. Uma fonte de ícones é uma fonte cujas letras por acaso são desenhos. O PDF continua registrando um código de caractere para cada
            glifo, e quando algo extrai o texto, recebe o caractere que esse código representa. Para o ícone de telefone do nosso exemplo em Awesome CV, é um H maiúsculo cortado.
          </p>
          <p>Nossos exemplos Classic, Modern e Jake’s Resume não têm nada disso. O cabeçalho do Jake sai exatamente como se lê:</p>
          <blockquote>
            <code>Lucas Mendes +55 11 98765-4321 | lucas@lucasmendes.dev | linkedin.com/in/lucasmendes</code>
          </blockquote>
          <p>
            Ícones ficam bonitos e viram lixo no parser. Mantemos os modelos com ícones na galeria porque as pessoas gostam e no fim uma pessoa lê o PDF, mas quando a candidatura
            passa primeiro por um ATS, escolha um sem ícones.
          </p>
        </>
      ),
    },
    {
      id: "limits",
      title: "Onde o LaTeX não te salva",
      body: (
        <>
          <p>
            LaTeX não é mágica. Um CV em LaTeX com duas colunas e barra lateral tem o mesmo problema de um export de ferramenta de design com duas colunas: o parser lê
            atravessando as colunas e suas habilidades vão parar no meio da descrição de um emprego. O AltaCV foi feito para barras laterais, e é dele que fugiríamos quando a vaga
            passa por um ATS.
          </p>
          <p>
            Tabelas são mais sutis. O Jake’s Resume usa uma tabela em cada item para empurrar as datas para a margem direita, o que parece exatamente o que o Greenhouse condena.
            Na prática ele extrai limpo, como dá para ver acima, porque cada linha ainda é lida da esquerda para a direita como uma linha só. Uma tabela usada para montar a página
            inteira é outra conversa.
          </p>
          <p>
            E LaTeX é difícil de escrever. Uma chave faltando vira uma mensagem de erro que cita uma linha que você nem tocou, e um “&amp;” sem escape em “P&amp;D” quebra a
            compilação. Tudo bem se você gosta. A maioria das pessoas atrás de um estágio não gosta, e é por isso que o Rayume escreve o LaTeX e você nunca vê. E nenhum modelo,
            por mais bem diagramado, salva um tópico que diz “Responsável pelos testes”.
          </p>
        </>
      ),
    },
    {
      id: "check-yours",
      title: "Confira qualquer PDF em dez segundos",
      body: (
        <>
          <p>
            Você não precisa do pdf.js. Abra o PDF, selecione tudo, copie e cole num editor de texto simples. Procure letras faltando em volta de “fi” e “ff”, símbolos estranhos
            perto dos seus contatos e seções fora de ordem (layouts de duas colunas costumam intercalar). Se tiver o Poppler instalado, <code>pdftotext curriculo.pdf -</code> faz
            o mesmo no terminal.
          </p>
          <p>
            Se aparecer lixo, a solução normalmente é tirar a decoração: tire os ícones ou troque para um modelo de uma coluna. Rótulos como “Email:” são mais feios e passam
            perfeitamente no parser. Funciona em qualquer currículo, em LaTeX ou não. Teste também num exportado de uma ferramenta de design; o resultado pode ser educativo.
          </p>
          <Note>
            <p>
              O resto das regras do parser está no <Link href="/pt-br/resources/ats-checklist">checklist de ATS</Link>.
            </p>
          </Note>
        </>
      ),
    },
  ],
};
