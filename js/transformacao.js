// Módulo de transformação: limpeza das linhas brutas da planilha e junção
// das participações com o cadastro de cursos. Não sabe nada de HTML.

const VAZIO = '(não informado)';

// "DATA DE INÍCIO DO CURSO" -> "data_de_inicio_do_curso"
export function normalizarChave(cabecalho) {
  return String(cabecalho)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

export function linhasParaObjetos(valores) {
  if (!Array.isArray(valores) || valores.length < 2) return [];
  const chaves = valores[0].map(normalizarChave);
  return valores.slice(1)
    .filter((linha) => linha.some((c) => String(c ?? '').trim() !== ''))
    .map((linha) => Object.fromEntries(chaves.map((k, i) => [k, linha[i]])));
}

export function texto(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s === '' ? null : s;
}

// Aceita número puro (UNFORMATTED_VALUE) ou texto no formato brasileiro "2.150,75".
export function numero(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = texto(v);
  if (!s) return null;
  const limpo = s.replace(/[^\d,.-]/g, '');
  const n = limpo.includes(',') ? Number(limpo.replace(/\./g, '').replace(',', '.')) : Number(limpo);
  return Number.isFinite(n) ? n : null;
}

// Aceita número de série do Sheets, "dd/mm/aaaa" ou ISO "aaaa-mm-dd".
// Números pequenos (ex.: 56 digitado numa coluna de data) não são datas válidas:
// só aceitamos séries a partir de 1970 (25569), senão viram datas de 1900.
const SERIE_MINIMA = 25569;
export function data(v) {
  if (typeof v === 'number') {
    if (v < SERIE_MINIMA) return null;
    const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000);
    return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  }
  const s = texto(v);
  if (!s) return null;
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return validarData(+m[3], +m[2], +m[1]);
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return validarData(+m[1], +m[2], +m[3]);
  return null;
}

function validarData(ano, mes, dia) {
  const d = new Date(ano, mes - 1, dia);
  return d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia ? d : null;
}

// Só "Sim"/"Não" são válidos; qualquer outro valor vira null.
export function simNao(v) {
  const s = (texto(v) || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  if (s === 'sim' || s === 's') return true;
  if (s === 'nao' || s === 'n') return false;
  return null;
}

// Valores aceitos de domínio fechado; outros (ex.: "y") viram null.
function dominio(v, aceitos) {
  const s = (texto(v) || '').toUpperCase();
  return aceitos.includes(s) ? s : null;
}

export function limparCursos(valores) {
  return linhasParaObjetos(valores).map((r) => ({
    codigo: texto(r.curso),
    nome: texto(r.nome_curso),
    programa: dominio(r.programa, ['PDS', 'PDL']),
    categoria: texto(r.categoria)?.toUpperCase() ?? null,
    formato: dominio(r.formato, ['INTERNO', 'EXTERNO']),
    dataInclusao: data(r.data_de_inclusao_do_curso),
    cargaHoraria: numero(r.carga_horaria),
    modalidade: dominio(r.modalidade, ['EAD', 'PRESENCIAL']),
    situacao: texto(r.situacao),
    valor: numero(r.valor_contratado),
  })).filter((c) => c.codigo);
}

// Junta cada participação ao seu curso (pelo código do processo) e completa
// campos vazios da participação com os dados do cadastro de cursos.
export function limparParticipacoes(valores, cursos) {
  const porCodigo = new Map(cursos.map((c) => [c.codigo, c]));
  const problemas = { semServidor: 0, semEvento: 0, campoInvalido: 0, semCursoCadastrado: 0, dataInvalida: 0 };

  const registros = linhasParaObjetos(valores).map((r) => {
    const processo = texto(r.processo);
    const curso = porCodigo.get(processo) || null;
    if (!curso) problemas.semCursoCadastrado++;

    const servidor = texto(r.servidor);
    if (!servidor) problemas.semServidor++;
    const eventoOriginal = texto(r.evento);
    if (!eventoOriginal) problemas.semEvento++;

    const gestor = simNao(r.e_gestor);
    if (texto(r.e_gestor) && gestor === null) problemas.campoInvalido++;

    const inicio = data(r.data_de_inicio_do_curso);
    const conclusao = data(r.data_de_conclusao_do_curso);
    if ((texto(r.data_de_inicio_do_curso) && !inicio) || (texto(r.data_de_conclusao_do_curso) && !conclusao)) {
      problemas.dataInvalida++;
    }

    return {
      processo,
      matricula: texto(r.matricula),
      servidor: servidor || VAZIO,
      gestor,
      lotacao: texto(r.lotacao) || VAZIO,
      unidade: texto(r.unidade) || VAZIO,
      evento: eventoOriginal || curso?.nome || VAZIO,
      programa: dominio(r.programa, ['PDS', 'PDL']) || curso?.programa || VAZIO,
      formato: dominio(r.formato, ['INTERNO', 'EXTERNO']) || curso?.formato || VAZIO,
      modalidade: dominio(r.modalidade, ['EAD', 'PRESENCIAL']) || curso?.modalidade || VAZIO,
      categoria: curso?.categoria || VAZIO,
      cargaHoraria: curso?.cargaHoraria ?? 0,
      valorCurso: curso?.valor ?? null,
      inicio,
      conclusao,
      concluido: Boolean(conclusao),
      ano: inicio ? inicio.getFullYear() : null,
    };
  });

  return { registros, problemas };
}

export function transformar(bruto) {
  const cursos = limparCursos(bruto.curso);
  const { registros, problemas } = limparParticipacoes(bruto.participacao, cursos);
  return { cursos, registros, problemas };
}

// ---------- Agregações usadas por indicadores e gráficos ----------

export function contarPor(registros, campo) {
  const mapa = new Map();
  for (const r of registros) mapa.set(r[campo], (mapa.get(r[campo]) || 0) + 1);
  return [...mapa.entries()].sort((a, b) => b[1] - a[1]);
}

export function participacoesPorMes(registros) {
  const mapa = new Map();
  for (const r of registros) {
    if (!r.inicio) continue;
    const chave = `${r.inicio.getFullYear()}-${String(r.inicio.getMonth() + 1).padStart(2, '0')}`;
    mapa.set(chave, (mapa.get(chave) || 0) + 1);
  }
  const chaves = [...mapa.keys()].sort();
  if (!chaves.length) return [];
  // Preenche meses sem participações com zero, para a linha não "pular" meses.
  const [a0, m0] = chaves[0].split('-').map(Number);
  const [a1, m1] = chaves[chaves.length - 1].split('-').map(Number);
  const serie = [];
  for (let a = a0, m = m0; a < a1 || (a === a1 && m <= m1); m === 12 ? (a++, m = 1) : m++) {
    const chave = `${a}-${String(m).padStart(2, '0')}`;
    serie.push([chave, mapa.get(chave) || 0]);
  }
  return serie;
}

export function rankingCursos(registros, limite = 10) {
  const mapa = new Map();
  for (const r of registros) {
    const item = mapa.get(r.evento) || {
      curso: r.evento, programa: r.programa, categoria: r.categoria,
      carga: r.cargaHoraria, valor: r.valorCurso, participantes: 0, concluidos: 0,
    };
    item.participantes++;
    if (r.concluido) item.concluidos++;
    mapa.set(r.evento, item);
  }
  return [...mapa.values()]
    .sort((a, b) => b.participantes - a.participantes || a.curso.localeCompare(b.curso))
    .slice(0, limite);
}
