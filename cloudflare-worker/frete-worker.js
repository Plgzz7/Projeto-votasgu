/*
 * Cotação de frete no Melhor Envio — versão Cloudflare Worker (mesma regra do api/frete.php).
 * Usado quando o site está hospedado no GitHub Pages, que não roda PHP.
 *
 * Recebe do site (POST JSON): { "cep": "00000000", "itens": [ { ref, nome, qtd, preco, peso, altura, largura, comprimento } ] }
 * Devolve: { "opcoes": [ { id, nome, empresa, valor, prazo } ] }  ou  { "erro": "mensagem" }
 *
 * Configuração no painel da Cloudflare (Worker > Settings > Variables and Secrets):
 *   MELHOR_ENVIO_TOKEN   (Secret, obrigatório)  token do Melhor Envio — NUNCA coloque no código
 *   ORIGENS_PERMITIDAS   (Text) endereços do site separados por vírgula, ex.: https://seuusuario.github.io
 *   Opcionais (já têm padrão): AMBIENTE=producao | CEP_ORIGEM=21330680 | SERVICOS=1,2,3,4 |
 *   USAR_VALOR_SEGURADO=false | DIAS_MANUSEIO=0 | AGRUPAR_TRANSPORTADORAS=Jadlog |
 *   USER_AGENT="Votasgu Loja (service@votasgu.com.br)"
 */

function cfg(env, chave, padrao) {
  const v = env[chave];
  return v === undefined || v === null || v === '' ? padrao : String(v);
}

function cabecalhosCors(request, env) {
  const origem = request.headers.get('Origin') || '';
  const permitidas = cfg(env, 'ORIGENS_PERMITIDAS', '').split(',').map(s => s.trim()).filter(Boolean);
  const liberada = permitidas.length === 0 || permitidas.includes(origem) ||
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origem); // testes no computador
  return {
    'Access-Control-Allow-Origin': liberada ? (origem || '*') : 'null',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function responder(dados, status, cors) {
  return new Response(JSON.stringify(dados), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors }
  });
}

export default {
  async fetch(request, env) {
    const cors = cabecalhosCors(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return responder({ erro: 'Método não permitido.' }, 405, cors);
    if (cors['Access-Control-Allow-Origin'] === 'null') return responder({ erro: 'Origem não autorizada.' }, 403, cors);

    const token = cfg(env, 'MELHOR_ENVIO_TOKEN', '');
    if (!token) return responder({ erro: 'Cálculo de frete ainda não configurado. Fale com a gente no WhatsApp.' }, 500, cors);

    let entrada;
    try { entrada = await request.json(); } catch { return responder({ erro: 'Pedido inválido.' }, 400, cors); }
    const cep = String(entrada.cep || '').replace(/\D/g, '');
    const itens = Array.isArray(entrada.itens) ? entrada.itens : [];
    if (cep.length !== 8) return responder({ erro: 'Digite um CEP válido com 8 números.' }, 400, cors);
    if (!itens.length || itens.length > 50) return responder({ erro: 'Carrinho inválido.' }, 400, cors);

    const usarSeguro = cfg(env, 'USAR_VALOR_SEGURADO', 'false') === 'true';
    const produtos = [];
    for (const [i, item] of itens.entries()) {
      const peso = Number(item.peso), altura = Number(item.altura), largura = Number(item.largura), comprimento = Number(item.comprimento);
      const qtd = parseInt(item.qtd, 10), preco = Number(item.preco) || 0;
      if (!(peso > 0 && peso <= 1000 && altura > 0 && largura > 0 && comprimento > 0 && qtd >= 1 && qtd <= 99)) {
        return responder({ erro: 'Não foi possível calcular o frete deste produto. Fale com a gente no WhatsApp.' }, 400, cors);
      }
      produtos.push({
        id: String(item.ref || 'item' + i).slice(0, 40),
        width: largura, height: altura, length: comprimento, weight: peso,
        insurance_value: usarSeguro ? Math.round(preco * 100) / 100 : 0,
        quantity: qtd
      });
    }

    const corpo = {
      from: { postal_code: cfg(env, 'CEP_ORIGEM', '21330680').replace(/\D/g, '') },
      to: { postal_code: cep },
      products: produtos,
      options: { receipt: false, own_hand: false }
    };
    const servicos = cfg(env, 'SERVICOS', '1,2,3,4');
    if (servicos) corpo.services = servicos;

    const base = cfg(env, 'AMBIENTE', 'producao') === 'producao' ? 'https://melhorenvio.com.br' : 'https://sandbox.melhorenvio.com.br';
    let servicosME;
    try {
      const resp = await fetch(base + '/api/v2/me/shipment/calculate', {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token,
          'User-Agent': cfg(env, 'USER_AGENT', 'Votasgu Loja (service@votasgu.com.br)')
        },
        body: JSON.stringify(corpo)
      });
      if (!resp.ok) {
        console.log('Melhor Envio HTTP ' + resp.status + ': ' + (await resp.text()).slice(0, 300));
        return responder({ erro: 'Não foi possível calcular o frete agora. Tente novamente ou fale com a gente no WhatsApp.' }, 502, cors);
      }
      servicosME = await resp.json();
    } catch (e) {
      return responder({ erro: 'Não foi possível calcular o frete agora. Tente novamente ou fale com a gente no WhatsApp.' }, 502, cors);
    }

    const diasManuseio = parseInt(cfg(env, 'DIAS_MANUSEIO', '0'), 10) || 0;
    let opcoes = (Array.isArray(servicosME) ? servicosME : [])
      .filter(s => !s.error && s.price !== undefined)
      .map(s => ({
        id: s.id,
        nome: s.name || '',
        empresa: (s.company && s.company.name) || '',
        valor: Math.round(Number(s.price) * 100) / 100,
        // mesmo prazo que a calculadora do Melhor Envio exibe (início da faixa)
        prazo: (parseInt((s.delivery_range && s.delivery_range.min) || s.delivery_time, 10) || 0) + diasManuseio
      }))
      .sort((a, b) => a.valor - b.valor || a.prazo - b.prazo);

    // transportadoras com vários serviços aparecem uma vez só, pelo menor preço
    const agrupar = cfg(env, 'AGRUPAR_TRANSPORTADORAS', 'Jadlog').split(',').map(s => s.trim());
    const vistas = new Set();
    opcoes = opcoes.filter(o => {
      if (!agrupar.includes(o.empresa)) return true;
      if (vistas.has(o.empresa)) return false;
      vistas.add(o.empresa);
      return true;
    });

    return responder({ opcoes }, 200, cors);
  }
};
