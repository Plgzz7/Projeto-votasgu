/*
 * Servidor da Assistência Técnica — Cloudflare Worker + banco D1.
 * Gera o número de orçamento, controla os horários do laboratório e atende a área do administrador.
 *
 * Rotas públicas:
 *   GET  /horarios              dias e horários livres para visita ao laboratório
 *   POST /solicitacoes          registra uma solicitação e devolve { numero }
 *   GET  /agendar/:token        dados do link enviado pelo administrador
 *   POST /agendar/:token        cliente escolhe { data, hora }
 * Rotas do administrador (Authorization: Bearer <sessão>):
 *   POST /admin/login           { usuario, senha } -> { sessao }
 *   GET  /admin/visitas         todas as visitas e links
 *   POST /admin/visitas/:id     { data, hora } altera a visita | { cancelar: true } cancela
 *   POST /admin/links           { nome, telefone, equipamento } -> cria link de agendamento
 *
 * Configuração no painel da Cloudflare (passo a passo em PUBLICAR.md, parte D):
 *   Bindings > D1 database:  DB
 *   ADMIN_USUARIO, ADMIN_SENHA  (Secret, obrigatórios) — NUNCA coloque a senha no código
 *   ORIGENS_PERMITIDAS          (Text) ex.: https://plgzz7.github.io
 *   DIAS_FECHADOS               (Text, opcional) dias sem laboratório, ex.: 2026-12-24,2026-12-31
 * As tabelas são criadas sozinhas no primeiro acesso.
 */

/* ---------- agenda do laboratório: um cliente a cada 30 minutos ---------- */
const INTERVALO_MIN = 30;
const TURNOS = [['08:00', '12:00'], ['13:00', '18:00']]; // último horário: 30 min antes do fim do turno
const DIAS_A_FRENTE = 45;
const FERIADOS_FIXOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'];
const SESSAO_HORAS = 12;

const minutos = h => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
const HORARIOS = TURNOS.flatMap(([ini, fim]) => {
  const lista = [];
  for (let m = minutos(ini); m + INTERVALO_MIN <= minutos(fim); m += INTERVALO_MIN) {
    lista.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));
  }
  return lista;
});

class Erro extends Error {
  constructor(status, mensagem) { super(mensagem); this.status = status; }
}

/* data e hora de agora no Rio de Janeiro */
function agora() {
  const [data, hora] = new Date().toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).split(' ');
  return { data, hora: hora.slice(0, 5) };
}

function diasAbertos(env) {
  const fechados = String(env.DIAS_FECHADOS || '').split(',').map(s => s.trim());
  const dia = new Date(agora().data + 'T12:00:00Z');
  const dias = [];
  for (let i = 0; i <= DIAS_A_FRENTE; i++) {
    const iso = dia.toISOString().slice(0, 10);
    const semana = dia.getUTCDay();
    if (semana > 0 && semana < 6 && !FERIADOS_FIXOS.includes(iso.slice(5)) && !fechados.includes(iso)) dias.push(iso);
    dia.setUTCDate(dia.getUTCDate() + 1);
  }
  return dias;
}

async function horariosLivres(env) {
  const hoje = agora();
  const { results } = await env.DB.prepare("SELECT data, hora FROM solicitacoes WHERE status = 'marcado' AND data >= ?").bind(hoje.data).all();
  const ocupados = new Set(results.map(r => r.data + ' ' + r.hora));
  return diasAbertos(env).map(data => ({
    data,
    horarios: HORARIOS.filter(h => !ocupados.has(data + ' ' + h) && (data !== hoje.data || h > hoje.hora))
  })).filter(d => d.horarios.length);
}

function conferirHorario(env, data, hora) {
  const hoje = agora();
  if (!diasAbertos(env).includes(data) || !HORARIOS.includes(hora) || (data === hoje.data && hora <= hoje.hora)) {
    throw new Erro(400, 'Escolha um dos horários disponíveis.');
  }
}

/* o índice único do banco impede dois clientes no mesmo horário, mesmo em cliques simultâneos */
async function gravarHorario(consulta) {
  try {
    return await consulta.first();
  } catch (e) {
    if (/UNIQUE/i.test(String(e && e.message))) throw new Erro(409, 'Este horário acabou de ser reservado. Escolha outro.');
    throw e;
  }
}

/* ---------- banco ---------- */
let bancoPronto = false;
async function prepararBanco(env) {
  if (bancoPronto) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS solicitacoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT NOT NULL UNIQUE, origem TEXT NOT NULL, status TEXT NOT NULL,
      data TEXT, hora TEXT, nome TEXT, telefone TEXT, email TEXT, documento TEXT, ie TEXT, endereco TEXT,
      empresa TEXT, cidade TEXT, servico TEXT, urgencia TEXT, equipamento TEXT, serie TEXT, defeito TEXT, criado_em TEXT NOT NULL)`),
    env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS horario_unico ON solicitacoes (data, hora) WHERE status = 'marcado'"),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS limites (chave TEXT PRIMARY KEY, total INTEGER NOT NULL, expira INTEGER NOT NULL)')
  ]);
  bancoPronto = true;
}

async function limitar(env, request, acao, maximo, janelaMin) {
  const t = Math.floor(Date.now() / 1000);
  const chave = acao + ':' + (request.headers.get('CF-Connecting-IP') || 'local');
  await env.DB.prepare('DELETE FROM limites WHERE expira <= ?').bind(t).run();
  const r = await env.DB.prepare('INSERT INTO limites (chave, total, expira) VALUES (?, 1, ?) ON CONFLICT (chave) DO UPDATE SET total = total + 1 RETURNING total')
    .bind(chave, t + janelaMin * 60).first();
  if (r.total > maximo) throw new Erro(429, 'Muitas tentativas. Aguarde alguns minutos e tente de novo.');
}

const numero = r => 'AT-' + r.criado_em.slice(0, 4) + '-' + String(r.id).padStart(4, '0');

/* ---------- validação ---------- */
const texto = (v, max = 200) => String(v ?? '').trim().slice(0, max);

function digitoVerificador(base, pesoMax) {
  let peso = 2, soma = 0;
  for (let i = base.length - 1; i >= 0; i--) {
    soma += (base.charCodeAt(i) - 48) * peso;
    peso = peso === pesoMax ? 2 : peso + 1;
  }
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}
/* 'CPF', 'CNPJ' (inclusive o novo, com letras) ou '' */
function tipoDocumento(doc) {
  if (/^(.)\1*$/.test(doc)) return '';
  const tipo = /^\d{11}$/.test(doc) ? 'CPF' : /^[0-9A-Z]{12}\d{2}$/.test(doc) ? 'CNPJ' : '';
  if (!tipo) return '';
  const pesoMax = tipo === 'CPF' ? 11 : 9;
  const base = doc.slice(0, -2);
  const d1 = digitoVerificador(base, pesoMax);
  return doc.endsWith('' + d1 + digitoVerificador(base + d1, pesoMax)) ? tipo : '';
}

/* ---------- sessão do administrador: validade assinada com a senha (trocar a senha derruba as sessões) ---------- */
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const novoToken = () => hex(crypto.getRandomValues(new Uint8Array(16)));

async function assinar(env, valor) {
  const enc = new TextEncoder();
  const chave = await crypto.subtle.importKey('raw', enc.encode('votasgu|' + env.ADMIN_USUARIO + '|' + env.ADMIN_SENHA), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', chave, enc.encode(valor)));
}
/* compara as assinaturas (e não os textos) para o tempo de resposta não revelar nada */
async function iguais(env, a, b) {
  return (await assinar(env, 'cmp|' + a)) === (await assinar(env, 'cmp|' + b));
}
async function exigirAdmin(env, request) {
  const [expira, assinatura] = (request.headers.get('Authorization') || '').replace(/^Bearer /, '').split('.');
  const valida = Number(expira) > Date.now() && await iguais(env, assinatura || '', await assinar(env, 'sessao|' + expira));
  if (!valida) throw new Erro(401, 'Entre novamente para continuar.');
}

/* ---------- rotas ---------- */
async function criarSolicitacao(env, request, c) {
  await limitar(env, request, 'solicitacao', 10, 60);
  const documento = texto(c.documento).toUpperCase().replace(/[^0-9A-Z]/g, '');
  const tipo = tipoDocumento(documento);
  if (!tipo) throw new Erro(400, 'CPF ou CNPJ inválido.');
  if (tipo === 'CNPJ' && !texto(c.ie)) throw new Erro(400, 'Informe a Inscrição Estadual.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto(c.email))) throw new Erro(400, 'E-mail inválido.');
  if (!texto(c.nome) || !texto(c.equipamento) || !texto(c.defeito)) throw new Erro(400, 'Preencha nome, equipamento e defeito.');
  const visita = !!(c.data || c.hora);
  if (visita) conferirHorario(env, c.data, c.hora);

  const r = await gravarHorario(env.DB.prepare(`INSERT INTO solicitacoes
    (token, origem, status, data, hora, nome, telefone, email, documento, ie, endereco, empresa, cidade, servico, urgencia, equipamento, serie, defeito, criado_em)
    VALUES (?, 'site', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`).bind(
    novoToken(), visita ? 'marcado' : 'contato', visita ? c.data : null, visita ? c.hora : null,
    texto(c.nome), texto(c.telefone, 30), texto(c.email), documento, tipo === 'CNPJ' ? texto(c.ie, 30) : '', texto(c.endereco, 400),
    texto(c.empresa), texto(c.cidade), texto(c.servico), texto(c.urgencia), texto(c.equipamento), texto(c.serie, 60), texto(c.defeito, 1500), agora().data));
  return { numero: numero(r), data: r.data, hora: r.hora };
}

async function buscarLink(env, token) {
  const r = await env.DB.prepare('SELECT * FROM solicitacoes WHERE token = ?').bind(token).first();
  if (!r) throw new Erro(404, 'Link não encontrado. Confira o endereço ou fale com a nossa equipe.');
  return r;
}
/* quem tem o link vê só o necessário (sem documento, e-mail ou endereço) */
const visaoDoCliente = r => ({
  numero: numero(r), nome: (r.nome || '').split(' ')[0], equipamento: r.equipamento, status: r.status, data: r.data, hora: r.hora
});

async function agendarPeloLink(env, request, token, c) {
  await limitar(env, request, 'agendar', 20, 60);
  const atual = await buscarLink(env, token);
  if (atual.status !== 'aguardando') throw new Erro(409, 'Este link já foi usado. Para mudar o horário, fale com a nossa equipe.');
  conferirHorario(env, c.data, c.hora);
  const r = await gravarHorario(env.DB.prepare("UPDATE solicitacoes SET status = 'marcado', data = ?, hora = ? WHERE id = ? AND status = 'aguardando' RETURNING *").bind(c.data, c.hora, atual.id));
  if (!r) throw new Erro(409, 'Este link já foi usado.');
  return visaoDoCliente(r);
}

async function login(env, request, c) {
  await limitar(env, request, 'login', 10, 15);
  const usuarioOk = await iguais(env, texto(c.usuario).toLowerCase(), String(env.ADMIN_USUARIO).toLowerCase());
  const senhaOk = await iguais(env, String(c.senha ?? ''), env.ADMIN_SENHA);
  if (!usuarioOk || !senhaOk) throw new Erro(401, 'Usuário ou senha incorretos.');
  const expira = Date.now() + SESSAO_HORAS * 3600 * 1000;
  return { sessao: expira + '.' + await assinar(env, 'sessao|' + expira) };
}

const visaoDoAdmin = r => ({ ...r, numero: numero(r) });

async function alterarVisita(env, id, c) {
  let consulta;
  if (c.cancelar) {
    consulta = env.DB.prepare("UPDATE solicitacoes SET status = 'cancelado' WHERE id = ? RETURNING *").bind(id);
  } else {
    conferirHorario(env, c.data, c.hora);
    consulta = env.DB.prepare("UPDATE solicitacoes SET status = 'marcado', data = ?, hora = ? WHERE id = ? RETURNING *").bind(c.data, c.hora, id);
  }
  const r = await gravarHorario(consulta);
  if (!r) throw new Erro(404, 'Visita não encontrada.');
  return visaoDoAdmin(r);
}

async function criarLink(env, c) {
  if (!texto(c.nome)) throw new Erro(400, 'Informe o nome do cliente.');
  const r = await env.DB.prepare(`INSERT INTO solicitacoes (token, origem, status, nome, telefone, equipamento, criado_em)
    VALUES (?, 'link', 'aguardando', ?, ?, ?, ?) RETURNING *`).bind(novoToken(), texto(c.nome), texto(c.telefone, 30), texto(c.equipamento), agora().data).first();
  return visaoDoAdmin(r);
}

async function rotear(env, request) {
  const caminho = new URL(request.url).pathname.replace(/\/+$/, '');
  const post = request.method === 'POST';
  let corpo = {};
  if (post) {
    try { corpo = await request.json(); } catch { throw new Erro(400, 'Pedido inválido.'); }
    if (!corpo || typeof corpo !== 'object') throw new Erro(400, 'Pedido inválido.');
  }
  let m;
  if (!post && caminho === '/horarios') return { dias: await horariosLivres(env) };
  if (post && caminho === '/solicitacoes') return criarSolicitacao(env, request, corpo);
  if ((m = caminho.match(/^\/agendar\/([0-9a-f]{32})$/))) {
    return post ? agendarPeloLink(env, request, m[1], corpo) : visaoDoCliente(await buscarLink(env, m[1]));
  }
  if (post && caminho === '/admin/login') return login(env, request, corpo);
  if (caminho.startsWith('/admin/')) {
    await exigirAdmin(env, request);
    if (!post && caminho === '/admin/visitas') {
      const { results } = await env.DB.prepare("SELECT * FROM solicitacoes WHERE status <> 'contato' ORDER BY data, hora, id").all();
      return { hoje: agora().data, visitas: results.map(visaoDoAdmin) };
    }
    if (post && caminho === '/admin/links') return criarLink(env, corpo);
    if (post && (m = caminho.match(/^\/admin\/visitas\/(\d+)$/))) return alterarVisita(env, Number(m[1]), corpo);
  }
  throw new Erro(404, 'Endereço não encontrado.');
}

function cabecalhosCors(request, env) {
  const origem = request.headers.get('Origin') || '';
  const permitidas = String(env.ORIGENS_PERMITIDAS || '').split(',').map(s => s.trim()).filter(Boolean);
  const liberada = permitidas.length === 0 || permitidas.includes(origem) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origem);
  return {
    'Access-Control-Allow-Origin': liberada ? (origem || '*') : 'null',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

export default {
  async fetch(request, env) {
    const cors = cabecalhosCors(request, env);
    const responder = (dados, status = 200) => new Response(JSON.stringify(dados), {
      status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors }
    });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (cors['Access-Control-Allow-Origin'] === 'null') return responder({ erro: 'Origem não autorizada.' }, 403);
    if (!env.DB || !env.ADMIN_USUARIO || !env.ADMIN_SENHA) return responder({ erro: 'Servidor da assistência ainda não configurado.' }, 500);
    try {
      await prepararBanco(env);
      return responder(await rotear(env, request));
    } catch (e) {
      if (e instanceof Erro) return responder({ erro: e.message }, e.status);
      console.log('Erro: ' + (e && e.stack || e));
      return responder({ erro: 'Não foi possível concluir agora. Tente novamente.' }, 500);
    }
  }
};
