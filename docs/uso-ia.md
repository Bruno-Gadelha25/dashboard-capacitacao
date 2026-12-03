# Registro do uso de inteligência artificial

> **Atenção (apagar antes de entregar):** este registro foi iniciado durante a sessão com a IA e descreve o que de fato aconteceu nela. Revise cada item, acrescente os prompts e as decisões que você tomar a partir daqui (deploy, ajustes visuais, testes na planilha) e escreva a reflexão da seção 6 **com suas palavras**. O professor avalia se o registro bate com o código entregue.

## 1. Ferramenta utilizada

| Item | Valor |
|---|---|
| Ferramenta | Claude Code (aplicativo desktop do Claude, aba Code) |
| Modelo | Claude Opus 5.5 (`claude-opus-5-5`), Anthropic |
| Data | 3 de dezembro de 2026 |
| Forma de uso | assistente de código com acesso a uma pasta local, terminal e navegador embutido |

## 2. Principais prompts (ordem cronológica)

1. **Prompt inicial:** enviei o PDF do enunciado (`Exercicio-Dashboard-HTML-Google-Sheets.pdf`) e três vídeos do YouTube como referência ("Como Fazer um Dashboard HTML com IA", "Conecte sua Planilha Excel a um Dashboard Web…" e "Dashboard de projetos que se atualiza sozinho com IA (Gemini + Planilhas Google)"), pedindo implicitamente que a IA construísse o dashboard conforme o exercício.
2. *(acrescente aqui os próximos prompts: por exemplo, pedidos de ajuste de layout, de mudança de KPI, de ajuda no deploy do Vercel etc.)*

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
5. *(acrescente aqui o que você mesmo mudar ao revisar o código)*

## 5. Erros da IA identificados e corrigidos

| # | Erro | Como apareceu | Correção |
|---|---|---|---|
| 1 | Todas as seções (carregando, erro, vazio e painel) apareciam ao mesmo tempo | no primeiro teste no navegador | a regra CSS `.aviso { display: grid }` anulava o atributo `hidden`. Foi adicionado `[hidden] { display: none !important; }` em `css/estilo.css`. |
| 2 | O topo continuava mostrando "Carregando…" quando a planilha dava erro ou estava vazia | no teste do erro 403 e da planilha vazia | `js/app.js` agora escreve "Dados indisponíveis" ou "Planilha sem dados". |
| 3 | Risco de expor o `.env` no servidor local | revisão de segurança do `server-local.mjs` | o servidor local recusa caminhos que começam com `.env`, `api` ou `..` (testado: responde 404). |
| 4 | A restrição por referenciador sugerida pelo enunciado não funciona com chamadas feitas pelo servidor | análise da arquitetura | ver item 2 da seção 4. |
| 5 | Números soltos em colunas de data (`56` e `34` na conclusão, `67` na inclusão de um curso) eram lidos como datas de 1900, e essas participações contavam como concluídas | só apareceu no primeiro teste com a API real em produção: a cópia usada nos testes locais trazia esses valores como texto, e a API devolve como número | `data()` em `js/transformacao.js` só aceita número de série a partir de 1970; o resto é descartado e contado como "data inválida" na linha de qualidade dos dados. |

Como os testes foram feitos: a IA criou, fora do repositório, um simulador da Sheets API que devolvia uma cópia dos dados reais, para validar KPIs, filtros e os cenários de erro (403, falha de rede e aba vazia) sem gastar a chave. Esse simulador **não faz parte do projeto entregue**.

## 6. Reflexão (máximo de uma página)

*(Escreva aqui, com suas palavras, o que você aprendeu. Algumas perguntas que podem ajudar:)*

- *Em que pontos a IA acelerou o trabalho, e em quais você precisou entender o código para avaliar se estava certo?*
- *Algum erro da IA só apareceu quando você testou no navegador? O que isso diz sobre confiar em código gerado sem testar?*
- *Como você decidiu entre seguir o enunciado ao pé da letra (restrição por referenciador) e a solução proposta pela IA (função serverless)?*
- *O que você faria diferente num próximo projeto com IA?*
