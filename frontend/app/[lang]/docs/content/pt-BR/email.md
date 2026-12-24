# Notícias pelo seu e-mail

As empresas respondem por e-mail, e o Rayume não lê o seu. O seu app de IA lê, se você deixar: ele acha as respostas, e o Rayume avança cada candidatura e põe as entrevistas no seu calendário.

## Prepare uma vez

1. [Conecte o Rayume](/docs/connect) ao Claude ou ao ChatGPT.
2. No mesmo app, conecte o e-mail que você usa nas candidaturas, como Gmail ou Outlook. Isso fica entre você e o app: o Rayume nunca tem acesso.
3. Peça: "Vê no meu e-mail se tem novidade das minhas candidaturas."

A primeira busca volta 30 dias. As próximas começam onde a última parou.

## O que acontece

O seu app pergunta ao Rayume quais candidaturas estão abertas, procura essas empresas na sua caixa de entrada e conta ao Rayume o que achou:

| O e-mail diz | No Rayume |
|---|---|
| Recebemos sua candidatura | Uma vaga salva passa para candidatura enviada |
| Aqui está um teste | O prazo, quando tem um, vai para o seu calendário |
| Vamos conversar | A vaga passa para em entrevista, com a entrevista no seu calendário |
| A entrevista mudou, ou foi cancelada | A data muda, ou sai |
| Queremos fazer uma proposta | A vaga passa para proposta |
| Não vamos seguir | A vaga passa para não aprovada |

Uma vaga só anda para a frente, então uma resposta automática atrasada nunca volta uma entrevista para candidatura enviada. O mesmo e-mail lido duas vezes conta uma.

Depois, o seu app diz o que precisa de resposta sua.

## Todo dia, sem pedir

Deixe o app fazer isso toda manhã, para uma entrevista nunca ficar esperando na sua caixa de entrada.

**No Claude,** num plano pago, abra **Scheduled** na barra lateral, escolha **New task**, marque todos os dias e cole isto:

```
Use o Rayume para ver no meu e-mail se tem notícia das minhas candidaturas. Registre o que achar e depois me diga o que precisa de resposta minha e o que tenho no calendário esta semana. Se não houver nada novo, só avise.
```

**No ChatGPT,** se o seu plano tiver, abra **Scheduled**, escolha **New task** e cole o mesmo texto.

Se uma execução parar para pedir permissão, deixe as ferramentas do Rayume sempre permitidas no app.

## Se ele entendeu errado

Cada notícia tem um **Desfazer**, [no chat](/docs/chat) e na vaga em [rayume.com/jobs](/jobs). A etapa e o calendário voltam a ser como eram, e aquele e-mail não traz a notícia de volta.

Você também pode só dizer: "Essa recusa era de outra vaga, desfaz."

## Sem e-mail conectado

Conte ao seu app: "O Nubank quer uma entrevista na sexta às 14h, no Google Meet." Ele faz o mesmo.

## O que o Rayume guarda

O tipo da notícia, o dia, uma ou duas frases que o seu app escreveu e a data que veio com ela. Nunca o e-mail em si nem o assunto. Para reconhecer um que já viu, o Rayume guarda um hash do id do e-mail.
