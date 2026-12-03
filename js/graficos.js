// Módulo de gráficos: desenha as visualizações com Chart.js (carregado via CDN
// como variável global "Chart"). Recebe dados já agregados.

import { contarPor, participacoesPorMes, rankingCursos } from './transformacao.js';

const COR = {
  principal: '#2563eb',
  principalSuave: 'rgba(37, 99, 235, 0.12)',
  texto: '#475569',
  grade: '#e2e8f0',
  categorias: ['#2563eb', '#0d9488', '#d97706', '#9333ea', '#dc2626', '#64748b'],
};

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const graficos = {};
const fmtMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function configurarPadroes() {
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.color = COR.texto;
  Chart.defaults.locale = 'pt-BR';
  Chart.defaults.plugins.legend.labels.boxWidth = 12;
  Chart.defaults.maintainAspectRatio = false;
}

function desenhar(id, config) {
  if (graficos[id]) {
    graficos[id].data = config.data;
    graficos[id].update();
    return;
  }
  graficos[id] = new Chart(document.getElementById(id), config);
}

function graficoLinhaMensal(registros) {
  const serie = participacoesPorMes(registros);
  desenhar('grafico-mensal', {
    type: 'line',
    data: {
      labels: serie.map(([k]) => { const [a, m] = k.split('-'); return `${MESES[+m - 1]}/${a.slice(2)}`; }),
      datasets: [{
        label: 'Participações iniciadas',
        data: serie.map(([, v]) => v),
        borderColor: COR.principal,
        backgroundColor: COR.principalSuave,
        fill: true,
        tension: 0.3,
        pointRadius: 3,
      }],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: COR.grade } },
        x: { grid: { display: false } },
      },
    },
  });
}

function graficoUnidades(registros) {
  const dados = contarPor(registros, 'unidade');
  desenhar('grafico-unidades', {
    type: 'bar',
    data: {
      labels: dados.map(([k]) => k),
      datasets: [{ label: 'Participações', data: dados.map(([, v]) => v), backgroundColor: COR.principal, borderRadius: 4 }],
    },
    options: {
      indexAxis: 'y',
      plugins: { legend: { display: false } },
      scales: {
        x: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: COR.grade } },
        y: { grid: { display: false } },
      },
    },
  });
}

function graficoCategorias(registros) {
  const dados = contarPor(registros, 'categoria');
  desenhar('grafico-categorias', {
    type: 'doughnut',
    data: {
      labels: dados.map(([k]) => k),
      datasets: [{ data: dados.map(([, v]) => v), backgroundColor: COR.categorias, borderWidth: 2, borderColor: '#fff' }],
    },
    options: {
      cutout: '58%',
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const total = ctx.dataset.data.reduce((s, v) => s + v, 0);
              return ` ${ctx.label}: ${ctx.parsed} (${Math.round((ctx.parsed / total) * 100)}%)`;
            },
          },
        },
      },
    },
  });
}

function tabelaCursos(registros) {
  const corpo = document.querySelector('#tabela-cursos tbody');
  const linhas = rankingCursos(registros, 10).map((c) => {
    const tr = document.createElement('tr');
    const celulas = [
      c.curso,
      c.programa,
      c.categoria,
      `${c.carga} h`,
      c.valor != null ? fmtMoeda.format(c.valor) : '—',
      c.participantes,
      `${Math.round((c.concluidos / c.participantes) * 100)}%`,
    ];
    celulas.forEach((valor, i) => {
      const td = document.createElement('td');
      td.textContent = valor; // textContent evita injeção de HTML vindo da planilha
      if (i >= 3) td.className = 'num';
      tr.append(td);
    });
    return tr;
  });
  corpo.replaceChildren(...linhas);
}

let iniciado = false;
export function renderizarGraficos(registros) {
  if (!iniciado) { configurarPadroes(); iniciado = true; }
  graficoLinhaMensal(registros);
  graficoUnidades(registros);
  graficoCategorias(registros);
  tabelaCursos(registros);
}
