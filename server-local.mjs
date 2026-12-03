// Servidor de desenvolvimento local, sem dependências.
// Serve os arquivos estáticos e a rota /api/dados usando o mesmo código da
// função serverless do Vercel. Lê as variáveis de ambiente do arquivo .env.
//
// Uso: node server-local.mjs   (depois abra http://localhost:3000)

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { obterDados } from './api/dados.js';

const raiz = dirname(fileURLToPath(import.meta.url));
const porta = Number(process.env.PORT) || 3000;

function carregarEnv() {
  const arquivo = join(raiz, '.env');
  if (!existsSync(arquivo)) return;
  for (const linha of readFileSync(arquivo, 'utf8').split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
carregarEnv();

const tipos = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

createServer(async (req, res) => {
  const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);

  if (caminho === '/api/dados') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    try {
      res.end(JSON.stringify(await obterDados()));
    } catch (erro) {
      res.statusCode = erro.status || 500;
      res.end(JSON.stringify({ erro: true, tipo: erro.tipo || 'interno', mensagem: erro.message }));
    }
    return;
  }

  const relativo = normalize(caminho === '/' ? '/index.html' : caminho).replace(/^([/\\])+/, '');
  if (relativo.startsWith('..') || relativo.startsWith('.env') || relativo.startsWith('api')) {
    res.statusCode = 404;
    return res.end('Não encontrado');
  }
  try {
    const conteudo = await readFile(join(raiz, relativo));
    res.setHeader('Content-Type', tipos[extname(relativo)] || 'application/octet-stream');
    res.end(conteudo);
  } catch {
    res.statusCode = 404;
    res.end('Não encontrado');
  }
}).listen(porta, () => console.log(`Dashboard em http://localhost:${porta}`));
