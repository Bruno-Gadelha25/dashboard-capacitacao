// Orquestração: busca os dados no carregamento da página, liga os filtros,
// redesenha a tela e repete a busca periodicamente.

import { buscarDados, ErroDados } from './api-sheets.js';
import { transformar } from './transformacao.js';
import { popularFiltros, aplicarFiltros, lerSelecao, ligarFiltros } from './filtros.js';
import { calcularIndicadores, renderizarIndicadores } from './indicadores.js';
import { renderizarGraficos } from './graficos.js';

const estado = { registros: [], problemas: null, timer: null, carregando: false };
const el = (id) => document.getElementById(id);

function mostrar(secao) {
  for (const id of ['estado-carregando', 'estado-erro', 'estado-vazio', 'painel']) {
    el(id).hidden = id !== secao;
  }
}

function mostrarErro(erro) {
  const titulos = {
    rede: 'Falha de conexão',
    permissao: 'Sem permissão para ler a planilha',
    nao_encontrada: 'Planilha não encontrada',
    configuracao: 'Configuração incompleta',
  };
  el('erro-titulo').textContent = titulos[erro.tipo] || 'Não foi possível carregar os dados';
  el('erro-mensagem').textContent = erro.message;
  el('atualizado-em').textContent = 'Dados indisponíveis';
  mostrar('estado-erro');
}

function redesenhar() {
  const filtrados = aplicarFiltros(estado.registros, lerSelecao());
  el('contagem-filtro').textContent =
    `${filtrados.length} de ${estado.registros.length} participações`;
  renderizarIndicadores(calcularIndicadores(filtrados));
  renderizarGraficos(filtrados);
}

function mostrarQualidade(p) {
  const partes = [];
  if (p.semServidor) partes.push(`${p.semServidor} sem nome do servidor`);
  if (p.semEvento) partes.push(`${p.semEvento} sem nome do curso (completado pelo cadastro)`);
  if (p.campoInvalido) partes.push(`${p.campoInvalido} com "É gestor?" inválido`);
  if (p.dataInvalida) partes.push(`${p.dataInvalida} com data inválida (desconsiderada)`);
  if (p.semCursoCadastrado) partes.push(`${p.semCursoCadastrado} sem curso cadastrado`);
  el('qualidade').textContent = partes.length
    ? `Qualidade dos dados: ${partes.join(' · ')}.`
    : '';
}

async function carregar({ silencioso = false } = {}) {
  if (estado.carregando) return;
  estado.carregando = true;
  el('botao-atualizar').disabled = true;
  if (!silencioso) mostrar('estado-carregando');

  try {
    const bruto = await buscarDados();
    const { registros, problemas } = transformar(bruto);

    if (!registros.length) {
      el('atualizado-em').textContent = 'Planilha sem dados';
      mostrar('estado-vazio');
      return;
    }

    estado.registros = registros;
    estado.problemas = problemas;
    popularFiltros(registros);
    mostrar('painel');
    redesenhar();
    mostrarQualidade(problemas);
    el('atualizado-em').textContent =
      `Atualizado às ${bruto.atualizadoEm.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;

    agendar(bruto.refreshMinutes);
  } catch (erro) {
    // Numa atualização periódica com dados já na tela, mantém o painel e só avisa.
    if (silencioso && estado.registros.length) {
      el('atualizado-em').textContent = 'Falha na última atualização; mostrando dados anteriores.';
    } else {
      mostrarErro(erro instanceof ErroDados ? erro : new ErroDados('interno', 'Erro inesperado ao processar os dados.'));
      console.error(erro);
    }
  } finally {
    estado.carregando = false;
    el('botao-atualizar').disabled = false;
  }
}

function agendar(minutos) {
  const intervalo = Math.max(1, Number(minutos) || 5);
  if (estado.timer && estado.intervalo === intervalo) return;
  clearInterval(estado.timer);
  estado.intervalo = intervalo;
  estado.timer = setInterval(() => {
    if (document.visibilityState === 'visible') carregar({ silencioso: true });
  }, intervalo * 60 * 1000);
  el('intervalo').textContent = `Atualização automática a cada ${intervalo} min`;
}

ligarFiltros(redesenhar);
el('botao-atualizar').addEventListener('click', () => carregar({ silencioso: estado.registros.length > 0 }));
el('botao-tentar').addEventListener('click', () => carregar());

// Regra 1: busca os dados assim que a página carrega.
carregar();
