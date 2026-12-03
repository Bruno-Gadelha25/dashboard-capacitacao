// Módulo de indicadores (KPIs): calcula e escreve os valores nos cartões.

const fmtInt = new Intl.NumberFormat('pt-BR');
const fmtPct = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
const fmtMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

export function calcularIndicadores(registros) {
  const total = registros.length;
  const servidores = new Set(registros.map((r) => r.matricula).filter(Boolean)).size;
  const horas = registros.reduce((s, r) => s + (r.cargaHoraria || 0), 0);
  const concluidos = registros.filter((r) => r.concluido).length;

  // Investimento: soma do valor contratado de cada curso distinto presente na seleção.
  const valores = new Map();
  for (const r of registros) if (r.valorCurso != null) valores.set(r.processo, r.valorCurso);
  const investimento = [...valores.values()].reduce((s, v) => s + v, 0);

  return {
    total,
    servidores,
    horas,
    taxaConclusao: total ? concluidos / total : 0,
    concluidos,
    investimento,
    cursosDistintos: valores.size,
  };
}

export function renderizarIndicadores(k) {
  const definir = (id, valor, detalhe) => {
    document.getElementById(id).textContent = valor;
    if (detalhe !== undefined) document.getElementById(`${id}-detalhe`).textContent = detalhe;
  };
  definir('kpi-participacoes', fmtInt.format(k.total), 'inscrições em cursos');
  definir('kpi-servidores', fmtInt.format(k.servidores),
    k.servidores ? `${(k.total / k.servidores).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} cursos por servidor` : '—');
  definir('kpi-horas', `${fmtInt.format(k.horas)} h`,
    k.total ? `média de ${Math.round(k.horas / k.total)} h por participação` : '—');
  definir('kpi-conclusao', fmtPct.format(k.taxaConclusao), `${fmtInt.format(k.concluidos)} com data de conclusão`);
  definir('kpi-investimento', fmtMoeda.format(k.investimento), `${k.cursosDistintos} cursos distintos`);
}
