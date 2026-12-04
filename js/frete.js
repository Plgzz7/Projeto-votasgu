/*
 * Módulo compartilhado de frete (carrinho.js e produto.js usam este arquivo).
 *
 * Modo "melhorenvio": envia o CEP do cliente e o peso/medidas dos itens (js/catalogo.js)
 * para o nosso servidor (api/frete.php), que consulta o Melhor Envio com o token da loja
 * e devolve as transportadoras com valor e prazo reais.
 *
 * Modo "estimativa": valor provisório calculado só pelo CEP. Use apenas enquanto o
 * api/frete.php ainda não estiver publicado com o token.
 */
(function(window, document){
  var CONFIG = {
    modo: 'melhorenvio', // 'estimativa' = valor provisório sem consultar o Melhor Envio
    whatsapp: '5521990434444',
    /* Site no GitHub Pages (sem PHP): cole aqui o endereço do Worker da Cloudflare,
       ex.: 'https://votasgu-frete.SEU-USUARIO.workers.dev'. Vazio = usa api/frete.php (hospedagem com PHP). */
    endpointExterno: 'https://votasgu-frete.victor-ribeiro.workers.dev'
  };

  // api/frete.php fica um nível acima da pasta js/, funciona na home e nas páginas de produto
  var scriptAtual = document.currentScript;
  var ENDPOINT = new URL('../api/frete.php', scriptAtual ? scriptAtual.src : window.location.href).href;
  // testes no computador: Live Server do VS Code (porta 5500) ou arquivo aberto direto
  // não rodam o frete.php, então usamos o servidor-local.py (python3 servidor-local.py)
  var host = window.location.hostname;
  var noComputador = window.location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1';
  if(CONFIG.endpointExterno && !noComputador){
    ENDPOINT = CONFIG.endpointExterno;
  }else if(noComputador && window.location.port !== '8000'){
    ENDPOINT = 'http://localhost:8000/api/frete.php';
  }

  var CHAVE = 'votasguFrete';
  var CHAVE_CEP = 'votasguCep';

  function somenteDigitos(valor){
    return (valor || '').replace(/\D/g, '');
  }

  function formatarCep(valor){
    var digitos = somenteDigitos(valor).slice(0, 8);
    if(digitos.length > 5) return digitos.slice(0, 5) + '-' + digitos.slice(5);
    return digitos;
  }

  function formatarMoeda(valor){
    return 'R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function lerJson(chave){
    try{ return JSON.parse(localStorage.getItem(chave)) || null; }catch(e){ return null; }
  }

  /* frete escolhido no carrinho: { cep, assinatura, opcoes:[...], escolhido: id } */
  function ler(){ return lerJson(CHAVE); }
  function salvar(frete){
    localStorage.setItem(CHAVE, JSON.stringify(frete));
    if(frete && frete.cep) salvarCep(frete.cep);
  }
  function limpar(){ localStorage.removeItem(CHAVE); }

  /* último CEP digitado em qualquer lugar do site (preenche os campos automaticamente) */
  function lerCep(){ return localStorage.getItem(CHAVE_CEP) || ''; }
  function salvarCep(cep){ localStorage.setItem(CHAVE_CEP, formatarCep(cep)); }

  /* identifica o conteúdo do carrinho: se mudar, o frete precisa ser recalculado */
  function assinatura(itens){
    return itens.map(function(i){ return i.nome + '×' + i.qtd; }).sort().join('|');
  }

  function opcaoEscolhida(frete){
    if(!frete || !frete.opcoes) return null;
    return frete.opcoes.find(function(o){ return String(o.id) === String(frete.escolhido); }) || frete.opcoes[0] || null;
  }

  function montarPacotes(itens){
    var catalogo = window.Catalogo || {};
    var semDados = [];
    var pacotes = itens.map(function(item){
      var dados = catalogo[item.nome];
      var completo = dados && ['peso', 'altura', 'largura', 'comprimento'].every(function(c){ return dados[c] > 0; });
      if(!completo){ semDados.push(item.nome); return null; }
      return {
        ref: dados.ref,
        nome: item.nome,
        qtd: item.qtd,
        preco: item.preco,
        peso: dados.peso,
        altura: dados.altura,
        largura: dados.largura,
        comprimento: dados.comprimento
      };
    });
    return { pacotes: pacotes, semDados: semDados };
  }

  function estimar(digitos, itens){
    var qtd = itens.reduce(function(s, i){ return s + i.qtd; }, 0) || 1;
    var regiao = parseInt(digitos.charAt(0), 10);
    var base = 24.90 + regiao * 3.4;
    return new Promise(function(resolve){
      setTimeout(function(){
        resolve([{
          id: 'estimativa',
          nome: 'Frete estimado',
          empresa: '',
          valor: Math.round((base + (qtd - 1) * base * 0.12) * 100) / 100,
          prazo: 4 + (regiao % 5)
        }]);
      }, 600);
    });
  }

  /*
   * itens: [{ nome, preco, qtd }]
   * resolve: lista de opções [{ id, nome, empresa, valor, prazo }] ordenada do mais barato
   */
  function calcular(cep, itens){
    var digitos = somenteDigitos(cep);
    if(digitos.length !== 8){
      return Promise.reject(new Error('Digite um CEP válido com 8 números.'));
    }
    if(!itens || !itens.length){
      return Promise.reject(new Error('Adicione um produto para calcular o frete.'));
    }
    if(CONFIG.modo !== 'melhorenvio') return estimar(digitos, itens);

    var montagem = montarPacotes(itens);
    if(montagem.semDados.length){
      return Promise.reject(new Error('O frete de ' + montagem.semDados.join(', ') + ' é calculado pela nossa equipe. Fale com a gente no WhatsApp.'));
    }

    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cep: digitos, itens: montagem.pacotes })
    }).then(function(resp){
      return resp.json().catch(function(){ return {}; }).then(function(dados){
        if(!resp.ok || dados.erro) throw new Error(dados.erro || 'Não foi possível calcular o frete agora. Tente novamente ou fale com a gente no WhatsApp.');
        if(!dados.opcoes || !dados.opcoes.length) throw new Error('Nenhuma transportadora atende este CEP. Fale com a gente no WhatsApp.');
        return dados.opcoes;
      });
    }, function(){
      throw new Error('Não foi possível calcular o frete agora. Verifique sua conexão ou fale com a gente no WhatsApp.');
    });
  }

  /*
   * Desenha as opções de frete dentro de "container".
   * Se onEscolher for passado, cada opção vira um botão de rádio (carrinho);
   * sem ele, a lista é só informativa (página do produto).
   */
  function renderizarOpcoes(container, opcoes, escolhidoId, onEscolher){
    var grupo = 'frete-' + Math.random().toString(36).slice(2, 8);
    container.innerHTML = opcoes.map(function(o, i){
      var marcado = escolhidoId != null ? String(o.id) === String(escolhidoId) : i === 0;
      var titulo = (o.empresa && o.empresa !== o.nome ? o.empresa + ' ' : '') + o.nome;
      var prazo = o.prazo ? o.prazo + (o.prazo > 1 ? ' dias úteis' : ' dia útil') : '';
      var conteudo =
        '<span class="frete-opcao-nome">' + escapar(titulo) + (prazo ? '<small>' + prazo + '</small>' : '') + '</span>' +
        '<b class="frete-opcao-valor">' + (o.valor > 0 ? formatarMoeda(o.valor) : 'Grátis') + '</b>';
      if(!onEscolher || opcoes.length === 1) return '<div class="frete-opcao">' + conteudo + '</div>';
      return '<label class="frete-opcao frete-opcao-escolha">' +
        '<input type="radio" name="' + grupo + '" value="' + escapar(String(o.id)) + '"' + (marcado ? ' checked' : '') + '>' +
        conteudo + '</label>';
    }).join('');
    container.hidden = !opcoes.length;
    if(onEscolher){
      container.querySelectorAll('input[type="radio"]').forEach(function(radio){
        radio.addEventListener('change', function(){ onEscolher(radio.value); });
      });
    }
  }

  function escapar(texto){
    var div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
  }

  /*
   * CEP pela localização (GPS) do cliente.
   * Na primeira visita, se ainda não houver CEP salvo, o navegador pergunta "Permitir localização?".
   * Aceitou: converte as coordenadas em CEP (OpenStreetMap/Nominatim) e preenche os campos.
   * Negou ou não encontrou: o campo continua vazio, mostrando 00000-000.
   * Só funciona em https (ou localhost); pergunta uma vez só por aparelho.
   */
  var CHAVE_GEO = 'votasguGeoPerguntado';

  function cepPelaLocalizacao(){
    return new Promise(function(resolve, reject){
      if(!navigator.geolocation || !window.isSecureContext){
        reject(new Error('Localização indisponível neste navegador.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(function(pos){
        var url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=pt-BR' +
          '&lat=' + pos.coords.latitude.toFixed(6) + '&lon=' + pos.coords.longitude.toFixed(6);
        fetch(url, { headers: { 'Accept': 'application/json' } })
          .then(function(r){ return r.json(); })
          .then(function(dados){
            var cep = somenteDigitos(dados && dados.address && dados.address.postcode);
            if(cep.length === 8) resolve(formatarCep(cep));
            else reject(new Error('CEP não encontrado para esta localização.'));
          })
          .catch(function(){ reject(new Error('Não foi possível converter a localização em CEP.')); });
      }, function(){
        reject(new Error('Localização não permitida.'));
      }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    });
  }

  function preencherCepAutomatico(){
    if(lerCep() || localStorage.getItem(CHAVE_GEO)) return;
    localStorage.setItem(CHAVE_GEO, '1');
    cepPelaLocalizacao().then(function(cep){
      if(lerCep()) return; // cliente digitou um CEP enquanto esperava: o dele vale
      salvarCep(cep);
      document.dispatchEvent(new CustomEvent('votasgu:cep', { detail: { cep: cep } }));
    }).catch(function(){ /* sem localização: o campo fica com o 00000-000 de exemplo */ });
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preencherCepAutomatico);
  else preencherCepAutomatico();

  window.Frete = {
    CONFIG: CONFIG,
    cepPelaLocalizacao: cepPelaLocalizacao,
    somenteDigitos: somenteDigitos,
    formatarCep: formatarCep,
    formatarMoeda: formatarMoeda,
    ler: ler,
    salvar: salvar,
    limpar: limpar,
    lerCep: lerCep,
    salvarCep: salvarCep,
    assinatura: assinatura,
    opcaoEscolhida: opcaoEscolhida,
    calcular: calcular,
    renderizarOpcoes: renderizarOpcoes
  };
})(window, document);
