// Módulo de acesso aos dados.
// Única parte da página que sabe de onde vêm os dados: chama a função
// serverless /api/dados, que consulta a Google Sheets API v4.
// Para trocar a fonte, basta alterar este arquivo.

export class ErroDados extends Error {
  constructor(tipo, mensagem) {
    super(mensagem);
    this.tipo = tipo;
  }
}

const ENDPOINT = '/api/dados';
const TEMPO_LIMITE_MS = 20000;

export async function buscarDados() {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);

  let resp;
  try {
    // cache: 'no-store' garante leitura nova a cada carregamento (Regra 1).
    resp = await fetch(ENDPOINT, { cache: 'no-store', signal: controle.signal });
  } catch (e) {
    if (e.name === 'AbortError') {
      throw new ErroDados('rede', 'O servidor demorou demais para responder. Tente novamente em instantes.');
    }
    throw new ErroDados('rede', 'Sem conexão com o servidor. Verifique sua internet e tente novamente.');
  } finally {
    clearTimeout(timer);
  }

  let corpo;
  try {
    corpo = await resp.json();
  } catch {
    throw new ErroDados('api', `Resposta inválida do servidor (HTTP ${resp.status}).`);
  }

  if (!resp.ok || corpo.erro) {
    throw new ErroDados(corpo.tipo || 'api', corpo.mensagem || `Erro HTTP ${resp.status} ao buscar os dados.`);
  }

  return {
    participacao: corpo.participacao ?? [],
    curso: corpo.curso ?? [],
    atualizadoEm: corpo.atualizadoEm ? new Date(corpo.atualizadoEm) : new Date(),
    refreshMinutes: corpo.refreshMinutes,
  };
}
