// Função serverless do Vercel: GET /api/dados
// Lê as planilhas do Google Sheets pela Sheets API v4 (values.get) e devolve
// os valores brutos à página. A chave de API fica só no servidor (variável de
// ambiente), nunca no navegador.

const SHEETS_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

function lerConfig(env = process.env) {
  return {
    apiKey: env.GOOGLE_SHEETS_API_KEY,
    participacao: {
      id: env.GOOGLE_SHEETS_ID_PARTICIPACAO,
      range: env.GOOGLE_SHEETS_RANGE_PARTICIPACAO || 'A1:Z',
    },
    curso: {
      id: env.GOOGLE_SHEETS_ID_CURSO,
      range: env.GOOGLE_SHEETS_RANGE_CURSO || 'A1:Z',
    },
    refreshMinutes: Number(env.REFRESH_INTERVAL_MINUTES) || 5,
  };
}

class ErroPlanilha extends Error {
  constructor(tipo, mensagem, status = 502) {
    super(mensagem);
    this.tipo = tipo;
    this.status = status;
  }
}

async function buscarValores(apiKey, { id, range }, nome) {
  const url =
    `${SHEETS_BASE}/${encodeURIComponent(id)}/values/${encodeURIComponent(range)}` +
    `?key=${encodeURIComponent(apiKey)}&valueRenderOption=UNFORMATTED_VALUE` +
    `&dateTimeRenderOption=FORMATTED_STRING`;

  let resp;
  try {
    resp = await fetch(url);
  } catch {
    throw new ErroPlanilha('rede', `Não foi possível conectar à Google Sheets API (planilha ${nome}).`);
  }

  if (resp.status === 403) {
    throw new ErroPlanilha('permissao', `Sem permissão para ler a planilha ${nome}. Verifique se ela está compartilhada como "Qualquer pessoa com o link: Leitor" e se a chave de API permite a Sheets API.`, 403);
  }
  if (resp.status === 404) {
    throw new ErroPlanilha('nao_encontrada', `Planilha ${nome} não encontrada. Confira o ID e o intervalo configurados.`, 404);
  }
  if (resp.status === 400) {
    throw new ErroPlanilha('configuracao', `Requisição inválida para a planilha ${nome} (chave de API ou intervalo incorretos).`, 400);
  }
  if (!resp.ok) {
    throw new ErroPlanilha('api', `A Google Sheets API respondeu com erro ${resp.status} (planilha ${nome}).`);
  }

  const corpo = await resp.json();
  // Aba vazia: o campo "values" não vem na resposta.
  return Array.isArray(corpo.values) ? corpo.values : [];
}

export async function obterDados(env = process.env) {
  const cfg = lerConfig(env);
  const faltando = [];
  if (!cfg.apiKey) faltando.push('GOOGLE_SHEETS_API_KEY');
  if (!cfg.participacao.id) faltando.push('GOOGLE_SHEETS_ID_PARTICIPACAO');
  if (!cfg.curso.id) faltando.push('GOOGLE_SHEETS_ID_CURSO');
  if (faltando.length) {
    throw new ErroPlanilha('configuracao', `Variáveis de ambiente ausentes: ${faltando.join(', ')}.`, 500);
  }

  const [participacao, curso] = await Promise.all([
    buscarValores(cfg.apiKey, cfg.participacao, 'ParticipacaoCurso'),
    buscarValores(cfg.apiKey, cfg.curso, 'Curso'),
  ]);

  return {
    atualizadoEm: new Date().toISOString(),
    refreshMinutes: cfg.refreshMinutes,
    participacao,
    curso,
  };
}

export default async function handler(req, res) {
  // Sem cache: cada carregamento da página lê a planilha de novo (Regra 1).
  res.setHeader('Cache-Control', 'no-store');
  try {
    const dados = await obterDados();
    res.status(200).json(dados);
  } catch (erro) {
    const status = erro instanceof ErroPlanilha ? erro.status : 500;
    res.status(status).json({
      erro: true,
      tipo: erro.tipo || 'interno',
      mensagem: erro instanceof ErroPlanilha ? erro.message : 'Erro interno ao buscar os dados.',
    });
  }
}
