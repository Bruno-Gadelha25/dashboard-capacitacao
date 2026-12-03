# Registro do uso de inteligência artificial

## 1. Ferramenta utilizada

| Item | Valor |
|---|---|
| Ferramenta | Claude Code (aplicativo desktop do Claude, aba Code) |
| Modelo | Claude Opus 5.5 (`claude-opus-5-5`), Anthropic |
| Data | 3 de dezembro de 2026 |
| Forma de uso | assistente de código com acesso a uma pasta local, terminal e navegador embutido |

## 2. Principais prompts (ordem cronológica)

1. **Prompt inicial:** enviei o PDF do enunciado (`Exercicio-Dashboard-HTML-Google-Sheets.pdf`) e três vídeos do YouTube como referência ("Como Fazer um Dashboard HTML com IA", "Conecte sua Planilha Excel a um Dashboard Web…" e "Dashboard de projetos que se atualiza sozinho com IA (Gemini + Planilhas Google)"), pedindo implicitamente que a IA construísse o dashboard conforme o exercício.
2. **"Usa meu nome Bruno e faz os commits"**: a IA configurou o autor só neste repositório e dividiu o trabalho em 8 commits, um por etapa.
3. **"Cria o repositório no GitHub e faz o push e roda aqui para mim"**: criou o repositório público `Bruno-Gadelha25/dashboard-capacitacao` e rodou o painel localmente com dados de teste. Na primeira tentativa, a criação foi bloqueada pela checagem de permissões da ferramenta; rodei o comando no terminal, mas na pasta errada, e a IA identificou o erro lendo o terminal.
4. **"Me guia"** (criação da chave): a IA passou o passo a passo no Google Cloud Console; eu mandei prints de cada tela e ela ajustou as instruções à tela nova, que pede as restrições já na criação da chave.
5. **"Da o deploy" / "faz vc o deploy"**: a conexão da IA com o Vercel não tinha permissão para criar projetos (erro 403), então ela usou o Vercel CLI, já logado no meu computador: criou o projeto, ligou ao GitHub e cadastrou as variáveis que não são segredo. A chave eu mesmo colei no terminal, sem passar pelo chat.
6. **"Pronto, colei a chave"**: a IA refez o deploy, testou a API em produção e encontrou o erro 5 da seção 5.
7. **"Escreve a reflexão do uso-ia pra mim"**: a IA escreveu o rascunho da seção 6 a partir do que aconteceu nesta sessão.

O que a IA fez a partir do prompt 1, em resumo:

- leu o PDF e listou as regras e os entregáveis;
- abriu a pasta do Google Drive indicada e encontrou três planilhas: `Curso`, `Funcionario` e `ParticipacaoCurso`;
- inspecionou as colunas e os valores para escolher KPIs e gráficos;
- escreveu a função serverless, os módulos do front-end, o README e este registro;
- testou o painel no navegador com dados de teste, em desktop e celular, e os estados de erro.

## 3. Respostas da IA que aceitei (e por quê)

1. **Usar uma função serverless (`/api/dados`) em vez de pôr a chave no JavaScript da página.** Aceitei porque a chave não fica visível no navegador nem no repositório, o que elimina o risco de credencial exposta (critério 4). O próprio enunciado cita essa opção nas perguntas frequentes.
2. **Usar `ParticipacaoCurso` como base e completar com `Curso` pelo código do processo.** A planilha de participações sozinha não tem carga horária nem valor; o cruzamento permitiu os KPIs de horas e investimento e o gráfico por categoria. A planilha `Funcionario` ficou de fora porque as perguntas escolhidas não dependem dela (unidade e lotação já vêm na própria participação).
3. **Escolher as visualizações a partir de perguntas** (evolução mensal, unidades, categorias, top 10 cursos), com o título de cada cartão escrito como pergunta. Isso atende ao critério "cada visualização responde a uma pergunta".
4. **Limpar valores inválidos em vez de descartá-los.** A IA mostrou que havia valores como `y` em FORMATO e `v` em "É GESTOR?", nomes de servidor vazios e cursos sem nome. Aceitei a proposta de aceitar só valores de um domínio conhecido, completar com o cadastro de cursos e mostrar a contagem de problemas no rodapé, para não esconder a qualidade dos dados.
5. **Escrever as células da tabela com `textContent`** em vez de `innerHTML`. Como o conteúdo vem de uma planilha editável, `innerHTML` permitiria injetar HTML/JavaScript na página.

## 4. Respostas da IA que rejeitei ou alterei (e o motivo)

1. **Leitura das planilhas pelo endpoint `gviz`/exportação CSV.** A IA usou esse caminho apenas para *inspecionar* a estrutura das planilhas antes de ter a chave. Esse método é proibido pela Regra 2, então ele não entrou no código: o painel usa só `values.get` da Sheets API v4.
2. **Restrição da chave por referenciador HTTP.** O enunciado manda restringir por referenciador, mas com a função serverless quem chama a API é o servidor do Vercel, que não envia `Referer`. Aplicar a restrição quebraria a produção. Alterei a decisão: restrição só por API (Sheets) e justificativa no README.
3. **Grade dos KPIs com `auto-fit`.** A primeira versão deixava 4 cartões numa linha e 1 sozinho embaixo em telas médias. Troquei por 5 colunas no desktop, 3 em telas médias e 2 no celular.
4. **Números dos eixos dos gráficos em formato americano** (`1,400`). Configurei o Chart.js com `locale: 'pt-BR'`.
5. **Criar o projeto no Vercel pela conexão da IA.** A tentativa deu erro 403 (sem permissão); a IA trocou para o Vercel CLI, que já estava logado no meu computador. A chave da API ficou fora do chat: eu mesmo colei no terminal.

## 5. Erros da IA identificados e corrigidos

| # | Erro | Como apareceu | Correção |
|---|---|---|---|
| 1 | Todas as seções (carregando, erro, vazio e painel) apareciam ao mesmo tempo | no primeiro teste no navegador | a regra CSS `.aviso { display: grid }` anulava o atributo `hidden`. Foi adicionado `[hidden] { display: none !important; }` em `css/estilo.css`. |
| 2 | O topo continuava mostrando "Carregando…" quando a planilha dava erro ou estava vazia | no teste do erro 403 e da planilha vazia | `js/app.js` agora escreve "Dados indisponíveis" ou "Planilha sem dados". |
| 3 | Risco de expor o `.env` no servidor local | revisão de segurança do `server-local.mjs` | o servidor local recusa caminhos que começam com `.env`, `api` ou `..` (testado: responde 404). |
| 4 | A restrição por referenciador sugerida pelo enunciado não funciona com chamadas feitas pelo servidor | análise da arquitetura | ver item 2 da seção 4. |
| 5 | Números soltos em colunas de data (`56` e `34` na conclusão, `67` na inclusão de um curso) eram lidos como datas de 1900, e essas participações contavam como concluídas | só apareceu no primeiro teste com a API real em produção: a cópia usada nos testes locais trazia esses valores como texto, e a API devolve como número | `data()` em `js/transformacao.js` só aceita número de série a partir de 1970; o resto é descartado e contado como "data inválida" na linha de qualidade dos dados. |

Como os testes foram feitos: a IA criou, fora do repositório, um simulador da Sheets API que devolvia uma cópia dos dados reais, para validar KPIs, filtros e os cenários de erro (403, falha de rede e aba vazia) sem gastar a chave. Esse simulador **não faz parte do projeto entregue**.

## 6. Reflexão

> Rascunho escrito pela IA (prompt 7) a partir do que aconteceu na sessão, revisado por mim.

O que mais me chamou atenção foi a velocidade. Em poucas horas saiu um projeto com função serverless, seis módulos de front-end, README com diagramas e deploy funcionando, coisa que sozinho eu levaria dias. Mas a velocidade não substituiu a verificação: quase todos os erros reais só apareceram quando o código foi executado. As caixas de "carregando", "erro" e "vazio" apareciam todas ao mesmo tempo por causa de um detalhe de CSS que nenhuma leitura do código tinha pegado, e o problema das datas (`56` e `34` lidos como datas de 1900) só surgiu quando a API de verdade respondeu em produção. A cópia dos dados usada nos testes trazia esses valores como texto, então o teste passava. Aprendi que testar com dados "parecidos" não é o mesmo que testar com a fonte real.

Também aprendi que seguir o enunciado ao pé da letra nem sempre é o certo, e que a IA ajuda a perceber isso, mas a decisão é minha. O enunciado manda restringir a chave por referenciador HTTP; com a chave guardada numa função serverless, essa restrição quebraria a produção. A IA explicou o porquê, eu concordei e deixei a justificativa no README. Do mesmo jeito, a IA usou o endpoint `gviz` para olhar a estrutura das planilhas, mas não colocou isso no código, porque a Regra 2 proíbe. Se eu não tivesse lido as regras, não saberia avaliar se ela estava certa.

Outro ponto foi a parte que a IA não pode fazer. Criar a chave no Google Cloud, colar a chave no terminal e decidir o que fica público ficaram comigo, e em alguns momentos a própria ferramenta bloqueou ações (criar o repositório público) até eu deixar claro que era isso que eu queria. Achei isso bom: a chave nunca passou pelo chat e não está no código nem no histórico do Git.

Por fim, percebi que eu errei mais nos passos manuais do que a IA no código: rodei o mesmo comando três vezes na pasta errada antes de entender o erro. Num próximo projeto eu pediria para a IA explicar cada comando antes de rodar e conferiria o resultado de cada etapa (repositório criado, deploy pronto, API respondendo) em vez de assumir que deu certo. A IA é uma ótima parceira para escrever e revisar, mas quem responde pelo resultado sou eu.
