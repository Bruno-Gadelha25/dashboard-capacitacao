// Módulo de filtros: monta as opções a partir dos dados e aplica a seleção.

const CAMPOS = ['ano', 'programa', 'unidade', 'modalidade'];

export function lerSelecao() {
  return Object.fromEntries(CAMPOS.map((c) => [c, document.getElementById(`filtro-${c}`).value]));
}

export function popularFiltros(registros) {
  for (const campo of CAMPOS) {
    const select = document.getElementById(`filtro-${campo}`);
    const anterior = select.value;
    const valores = [...new Set(registros.map((r) => r[campo]).filter((v) => v !== null && v !== undefined))]
      .sort((a, b) => String(a).localeCompare(String(b), 'pt-BR', { numeric: true }));

    select.replaceChildren(new Option('Todos', ''));
    for (const v of valores) select.add(new Option(String(v), String(v)));
    // Mantém a escolha do usuário após uma atualização, se o valor ainda existir.
    select.value = valores.map(String).includes(anterior) ? anterior : '';
  }
}

export function aplicarFiltros(registros, selecao) {
  return registros.filter((r) =>
    CAMPOS.every((c) => !selecao[c] || String(r[c]) === selecao[c]));
}

export function ligarFiltros(aoMudar) {
  for (const campo of CAMPOS) {
    document.getElementById(`filtro-${campo}`).addEventListener('change', aoMudar);
  }
  document.getElementById('limpar-filtros').addEventListener('click', () => {
    for (const campo of CAMPOS) document.getElementById(`filtro-${campo}`).value = '';
    aoMudar();
  });
}
