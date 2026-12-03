# Painel de Capacitação de Servidores

Dashboard web em HTML, CSS e JavaScript que lê, em tempo real, as planilhas de capacitação do Google Sheets pela **Google Sheets API v4** e mostra indicadores, gráficos e filtros sobre a participação dos servidores em cursos.

Exercício prático da disciplina **Laboratório de Inovação IV** (Prof. Edilberto Silva).

- **Dashboard publicado:** https://SEU-PROJETO.vercel.app  <!-- substituir após o deploy -->
- **Planilhas de origem (leitura):**
  - ParticipacaoCurso: https://docs.google.com/spreadsheets/d/1VnuZbcm8OagEnWVmgk1x4WizrwhKPReigAswvskvegI
  - Curso: https://docs.google.com/spreadsheets/d/1WutLpADbAOq4OArnqjFcAV686WqjSl7N3e58gKgjUdI
  - Pasta do Drive: https://drive.google.com/drive/folders/1DbJe2iVAtHsCFqgZJfhm3rvbjYdxaPtF

## 1. Descrição do projeto

O painel ajuda a gestão de pessoas a acompanhar o programa de capacitação (PDS – desenvolvimento técnico e PDL – desenvolvimento de lideranças). Ele cruza duas planilhas da pasta indicada pelo professor:

| Planilha | Conteúdo | Uso no painel |
|---|---|---|
| **ParticipacaoCurso** | uma linha por participação de servidor em um curso (processo, matrícula, servidor, unidade, evento, programa, modalidade, datas) | base de todos os indicadores e gráficos |
| **Curso** | cadastro dos cursos (código, categoria, carga horária, valor contratado) | completa cada participação com categoria, carga horária e valor, ligando pelo código do processo |

### Perguntas que o painel responde

| Visualização | Pergunta |
|---|---|
| Linha – participações por mês | Como a procura por cursos evolui ao longo do tempo? |
| Barras – participações por unidade | Quais unidades mais se capacitam? |
| Rosca – participações por categoria | Que tipo de capacitação predomina (técnica, gerencial, pessoal, transversal)? |
| Tabela – top 10 cursos | Quais cursos têm maior procura, quanto custaram e qual a taxa de conclusão? |

### Indicadores (KPIs)

| KPI | Cálculo |
|---|---|
| Participações | número de linhas de participação na seleção |
| Servidores capacitados | matrículas distintas (e média de cursos por servidor) |
| Horas de capacitação | soma da carga horária do curso de cada participação |
| Taxa de conclusão | participações com data de conclusão ÷ total |
| Investimento contratado | soma do valor contratado de cada curso distinto presente na seleção |

### Filtros

Ano de início, Programa (PDS/PDL), Unidade e Modalidade (EAD/Presencial). Todos alteram os KPIs, os três gráficos e a tabela ao mesmo tempo. O botão **Limpar filtros** volta à visão completa.

### Tratamento dos dados

As planilhas têm células vazias e valores fora do padrão (por exemplo, `y` no formato, `v` em "É gestor?"). O módulo `transformacao.js`:

- aceita só valores válidos para campos de domínio fechado (PDS/PDL, INTERNO/EXTERNO, EAD/PRESENCIAL, Sim/Não); o resto vira vazio;
- completa curso, programa, formato e modalidade vazios da participação com o cadastro de cursos;
- converte números no formato brasileiro (`2.150,75`) e datas (`dd/mm/aaaa` ou número de série do Sheets);
- mostra no rodapé do painel quantos registros tinham problemas.

## 2. Regras do exercício: como foram atendidas

| Regra | Como o projeto atende |
|---|---|
| **1. Atualização no carregamento** | `js/app.js` chama `carregar()` assim que a página abre. A função `/api/dados` responde com `Cache-Control: no-store` e o navegador busca com `cache: 'no-store'`, então cada recarga lê a planilha de novo. Há também atualização automática periódica e um botão **Atualizar agora**. |
| **2. Conexão via Sheets API v4** | `api/dados.js` chama `GET https://sheets.googleapis.com/v4/spreadsheets/{ID}/values/{INTERVALO}?key=…&valueRenderOption=UNFORMATTED_VALUE` (método `values.get`), autenticado com chave de API. Não há dados copiados no código, CSV, publicação na web nem `gviz`. |
| **3. Fonte exclusiva Google Sheets** | Os dados vêm só das planilhas Google da pasta indicada. |

### Atualização periódica

O intervalo é definido pela variável `REFRESH_INTERVAL_MINUTES` (padrão: **5 minutos**). Escolhi 5 minutos porque os dados de capacitação mudam poucas vezes por dia: um intervalo menor só gastaria cota da API (a Sheets API limita leituras por minuto por projeto) sem ganho real, e um maior deixaria o painel desatualizado numa reunião. A atualização periódica só roda quando a aba está visível, e, se falhar, o painel mantém os dados anteriores e avisa no topo.

## 3. Diagrama de implantação

```mermaid
flowchart LR
    subgraph Usuario["Dispositivo do usuário"]
        B["Navegador<br/>index.html + css/ + js/"]
    end

    subgraph GH["GitHub"]
        R["Repositório<br/>(código-fonte)"]
    end

    subgraph V["Vercel"]
        S["Hospedagem estática<br/>(CDN)"]
        F["Função serverless<br/>/api/dados (Node.js)"]
        E[("Variáveis de ambiente<br/>GOOGLE_SHEETS_API_KEY, IDs")]
    end

    subgraph G["Google Cloud"]
        API["Google Sheets API v4<br/>values.get"]
        P1[("Planilha<br/>ParticipacaoCurso")]
        P2[("Planilha<br/>Curso")]
    end

    CDN["jsDelivr CDN<br/>(Chart.js)"]

    R -- "push na main → deploy automático (CI)" --> V
    B -- "HTTPS GET /, /css, /js" --> S
    B -- "HTTPS GET Chart.js" --> CDN
    B -- "HTTPS GET /api/dados (JSON)" --> F
    E -. "lidas em tempo de execução" .-> F
    F -- "HTTPS GET values.get?key=…" --> API
    API -- "lê" --> P1
    API -- "lê" --> P2
```

## 4. Diagrama de componentes

```mermaid
flowchart TB
    HTML["index.html<br/>(estrutura da página)"]
    CSS["css/estilo.css<br/>(layout responsivo)"]

    subgraph Front["Front-end (js/, módulos ES)"]
        APP["app.js<br/>orquestração, estados de tela,<br/>atualização periódica"]
        APIJS["api-sheets.js<br/>acesso aos dados + erros"]
        TR["transformacao.js<br/>limpeza, junção e agregações"]
        FI["filtros.js<br/>opções e aplicação dos filtros"]
        IN["indicadores.js<br/>cálculo e exibição dos KPIs"]
        GR["graficos.js<br/>gráficos e tabela"]
    end

    CHART["Chart.js 4<br/>(biblioteca externa)"]

    subgraph Back["Back-end (Vercel)"]
        FN["api/dados.js<br/>chamada à Sheets API v4"]
    end

    HTML --> CSS
    HTML --> APP
    APP --> APIJS
    APP --> TR
    APP --> FI
    APP --> IN
    APP --> GR
    GR --> TR
    GR --> CHART
    APIJS -- "fetch /api/dados" --> FN
    FN -- "HTTPS" --> SHEETS["Google Sheets API v4"]
```

A separação entre acesso a dados e exibição é a seguinte: só `api-sheets.js` (no navegador) e `api/dados.js` (no servidor) sabem de onde os dados vêm. `transformacao.js` recebe as linhas brutas (lista de listas, como a API devolve) e não toca no HTML. `indicadores.js` e `graficos.js` recebem registros já limpos. Para trocar a fonte de dados, basta mudar os dois arquivos de acesso.

## 5. Estrutura do repositório

```
.
├── index.html            página do dashboard
├── css/
│   └── estilo.css        estilos e layout responsivo
├── js/
│   ├── api-sheets.js     acesso aos dados (/api/dados) e tratamento de erros
│   ├── transformacao.js  limpeza, junção Participação × Curso e agregações
│   ├── filtros.js        filtros de ano, programa, unidade e modalidade
│   ├── indicadores.js    KPIs
│   ├── graficos.js       gráficos (Chart.js) e tabela
│   └── app.js            orquestração e atualização periódica
├── api/
│   └── dados.js          função serverless do Vercel que chama a Sheets API v4
├── docs/
│   └── uso-ia.md         registro do uso de inteligência artificial
├── server-local.mjs      servidor de desenvolvimento local (sem dependências)
├── package.json
├── .env.example          nomes das variáveis de ambiente (sem valores)
├── .gitignore
└── README.md
```

## 6. Tecnologias utilizadas

| Tecnologia | Função no projeto |
|---|---|
| HTML5 | estrutura da página, estados de carregamento/erro/vazio |
| CSS3 (Grid, Flexbox, media queries) | layout responsivo para computador e celular |
| JavaScript (ES Modules) | lógica do front-end, dividida em módulos |
| [Chart.js 4.4](https://www.chartjs.org/) (via jsDelivr) | gráficos de linha, barras e rosca |
| Google Sheets API v4 (`values.get`) | leitura das planilhas com chave de API |
| Google Cloud Console | criação do projeto, ativação da API e da chave restrita |
| Vercel (hospedagem estática + Serverless Functions) | publicação da página e da rota `/api/dados`, que guarda a chave fora do navegador |
| Node.js 18+ | execução da função serverless e do servidor local |
| GitHub | versionamento e integração contínua com o Vercel (deploy a cada push na `main`) |
| Mermaid | diagramas deste README |

## 7. Segurança da chave de API

Optei pela função serverless (`/api/dados`) em vez de colocar a chave no JavaScript da página: a chave fica só nas variáveis de ambiente do Vercel e **nunca chega ao navegador** nem ao repositório. O arquivo `.env` está no `.gitignore`; o repositório só tem o `.env.example`, sem valores.

Restrições configuradas na chave no Google Cloud Console:

- **Restrições de API:** somente **Google Sheets API**.
- **Restrições de aplicativo:** a restrição por *referenciador HTTP* vale para chamadas feitas pelo navegador. Como aqui quem chama a API é o servidor do Vercel (que não envia cabeçalho `Referer` e não tem IP fixo), essa restrição bloquearia a própria função. Por isso a chave fica sem restrição de aplicativo, mas protegida por estar só no servidor e limitada à Sheets API, que só lê planilhas já públicas para leitura. Se a chave vazar, ela deve ser revogada e trocada no Vercel.

## 8. Como executar localmente

Pré-requisitos: **Node.js 18 ou superior** e uma chave da Google Sheets API.

1. Clone o repositório:
   ```bash
   git clone https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git
   cd SEU-REPOSITORIO
   ```
2. Crie a chave de API:
   1. Acesse https://console.cloud.google.com e crie um projeto.
   2. Em *APIs e serviços › Biblioteca*, ative a **Google Sheets API**.
   3. Em *Credenciais*, crie uma **chave de API** e, em *Restrições de API*, selecione só a Google Sheets API.
3. Copie o arquivo de exemplo e preencha os valores:
   ```bash
   cp .env.example .env
   ```
   ```
   GOOGLE_SHEETS_API_KEY=<sua chave>
   GOOGLE_SHEETS_ID_PARTICIPACAO=1VnuZbcm8OagEnWVmgk1x4WizrwhKPReigAswvskvegI
   GOOGLE_SHEETS_RANGE_PARTICIPACAO=A1:Z
   GOOGLE_SHEETS_ID_CURSO=1WutLpADbAOq4OArnqjFcAV686WqjSl7N3e58gKgjUdI
   GOOGLE_SHEETS_RANGE_CURSO=A1:Z
   REFRESH_INTERVAL_MINUTES=5
   ```
   O intervalo `A1:Z` sem nome de aba lê a primeira aba da planilha. Para ler outra aba, use `NomeDaAba!A1:Z`.
4. Inicie o servidor local (não precisa de `npm install`):
   ```bash
   npm run dev
   ```
5. Abra http://localhost:3000.

Também é possível usar `vercel dev` (Vercel CLI), que executa a função `api/dados.js` do mesmo jeito que em produção.

## 9. Deploy no Vercel

1. Envie o repositório para o GitHub.
2. Em https://vercel.com, clique em **Add New › Project** e importe o repositório (Framework Preset: *Other*; sem comando de build).
3. Em **Settings › Environment Variables**, cadastre as mesmas variáveis do `.env` (para *Production*, *Preview* e *Development*).
4. Faça o deploy. A cada `git push` na branch `main`, o Vercel publica uma nova versão automaticamente.
5. Teste: altere um valor na planilha, recarregue a página e confira que o painel mudou (Regra 1).

## 10. Uso de inteligência artificial

O processo, os prompts, as respostas aceitas e rejeitadas e os erros corrigidos estão em [docs/uso-ia.md](docs/uso-ia.md).
