/*
 * Servidor de TESTE da assistência técnica no seu computador (roda o mesmo assistencia-worker.js).
 *
 *   node cloudflare-worker/assistencia-local.mjs      (Node 22.5 ou mais novo)
 *
 * Deixe rodando junto com o servidor-local.py. Login de teste: admin / teste
 * Os dados ficam em cloudflare-worker/assistencia-local.sqlite (não vai para o GitHub).
 */
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const aqui = new URL('.', import.meta.url);
const codigo = readFileSync(new URL('assistencia-worker.js', aqui), 'utf8');
const worker = (await import('data:text/javascript;base64,' + Buffer.from(codigo).toString('base64'))).default;
const banco = new DatabaseSync(process.env.BANCO || new URL('assistencia-local.sqlite', aqui));

/* imita a parte do D1 que o Worker usa */
const consulta = (sql, valores = []) => ({
  bind: (...v) => consulta(sql, v),
  first: async () => banco.prepare(sql).get(...valores) ?? null,
  all: async () => ({ results: banco.prepare(sql).all(...valores) }),
  run: async () => banco.prepare(sql).run(...valores)
});
const env = {
  DB: { prepare: consulta, batch: lista => Promise.all(lista.map(c => c.run())) },
  ADMIN_USUARIO: process.env.ADMIN_USUARIO || 'admin',
  ADMIN_SENHA: process.env.ADMIN_SENHA || 'teste',
  DIAS_FECHADOS: process.env.DIAS_FECHADOS || ''
};

const PORTA = Number(process.env.PORTA) || 8787;
http.createServer(async (req, res) => {
  const partes = [];
  for await (const p of req) partes.push(p);
  const resposta = await worker.fetch(new Request('http://localhost:' + PORTA + req.url, {
    method: req.method, headers: req.headers, body: partes.length ? Buffer.concat(partes) : undefined
  }), env);
  res.writeHead(resposta.status, Object.fromEntries(resposta.headers));
  res.end(Buffer.from(await resposta.arrayBuffer()));
}).listen(PORTA, '127.0.0.1', () => console.log('Assistência (teste) em http://localhost:' + PORTA + '  — login admin / teste'));
