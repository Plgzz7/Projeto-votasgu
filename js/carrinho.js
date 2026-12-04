(function(){
  var CHAVE = 'votasguCarrinho';
  var WHATSAPP = '5521990434444';
  var badge = document.querySelector('.carrinho .badge');
  var toastTimer = null;
  var drawer, overlay, lista, rodape, freteInput, freteBtn, freteMsg, freteOpcoes;
  var freteCalculando = false, freteFalhou = false, ultimaTentativaFrete = '';

  function lerCarrinho(){
    try{
      return JSON.parse(localStorage.getItem(CHAVE)) || [];
    }catch(e){
      return [];
    }
  }

  function salvarCarrinho(itens){
    localStorage.setItem(CHAVE, JSON.stringify(itens));
  }

  function totalItens(itens){
    return itens.reduce(function(soma, item){ return soma + item.qtd; }, 0);
  }

  function formatarMoeda(valor){
    return 'R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function atualizarBadge(){
    var itens = lerCarrinho();
    badge.textContent = totalItens(itens);
    badge.classList.remove('pulso');
    void badge.offsetWidth;
    badge.classList.add('pulso');
  }

  /* ---- toast ---- */
  function obterToast(){
    var toast = document.querySelector('.carrinho-toast');
    if(toast) return toast;
    toast = document.createElement('div');
    toast.className = 'carrinho-toast';
    toast.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>' +
      '<div><b>Produto adicionado</b><span></span></div>';
    document.body.appendChild(toast);
    return toast;
  }

  function mostrarToast(nome){
    var toast = obterToast();
    toast.querySelector('span').textContent = nome + ' foi para o seu carrinho.';
    toast.classList.add('mostrar');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){
      toast.classList.remove('mostrar');
    }, 2600);
  }

  /* ---- drawer do carrinho ---- */
  function construirDrawer(){
    overlay = document.createElement('div');
    overlay.className = 'carrinho-overlay';

    drawer = document.createElement('div');
    drawer.className = 'carrinho-drawer';
    drawer.innerHTML =
      '<div class="carrinho-drawer-topo">' +
        '<h2>Meu Carrinho</h2>' +
        '<button type="button" class="carrinho-fechar" aria-label="Fechar carrinho">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
        '</button>' +
      '</div>' +
      /* itens e frete rolam juntos; só totais + botão ficam fixos embaixo */
      '<div class="carrinho-corpo">' +
        '<div class="carrinho-lista"></div>' +
        '<div class="carrinho-cupom">' +
          '<label for="carrinhoCupom">Cupom de desconto</label>' +
          '<div class="carrinho-cupom-linha">' +
            '<input type="text" id="carrinhoCupom" class="carrinho-cupom-input" placeholder="Digite seu cupom" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="30" aria-label="Código do cupom de desconto">' +
            '<button type="button" class="btn btn-azul carrinho-cupom-btn">Aplicar</button>' +
          '</div>' +
          '<div class="carrinho-cupom-aplicado" hidden>' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>' +
            '<span><b></b><small></small></span>' +
            '<button type="button" class="carrinho-cupom-remover">Remover</button>' +
          '</div>' +
          '<p class="carrinho-cupom-msg"></p>' +
        '</div>' +
        '<div class="carrinho-frete">' +
          '<label for="carrinhoCep">Calcular frete</label>' +
          '<div class="carrinho-frete-linha">' +
            '<input type="text" id="carrinhoCep" class="carrinho-frete-input" placeholder="00000-000" inputmode="numeric" maxlength="9" aria-label="CEP para calcular o frete">' +
            '<button type="button" class="btn btn-azul carrinho-frete-btn">Calcular</button>' +
          '</div>' +
          '<p class="carrinho-frete-msg"></p>' +
          '<div class="frete-opcoes carrinho-frete-opcoes" hidden></div>' +
        '</div>' +
      '</div>' +
      '<div class="carrinho-rodape">' +
        '<div class="carrinho-total carrinho-total-subtotal"><span>Subtotal</span><b>R$ 0,00</b></div>' +
        '<div class="carrinho-total carrinho-total-desconto" hidden><span>Desconto</span><b>- R$ 0,00</b></div>' +
        '<div class="carrinho-total carrinho-total-frete" hidden><span>Frete</span><b>R$ 0,00</b></div>' +
        '<div class="carrinho-total carrinho-total-geral"><span>Total</span><b>R$ 0,00</b></div>' +
        '<a class="btn btn-laranja" href="#" target="_blank" rel="noopener">Finalizar no WhatsApp</a>' +
      '</div>';

    document.body.appendChild(overlay);
    document.body.appendChild(drawer);

    lista = drawer.querySelector('.carrinho-lista');
    rodape = drawer.querySelector('.carrinho-rodape');
    freteInput = drawer.querySelector('.carrinho-frete-input');
    freteBtn = drawer.querySelector('.carrinho-frete-btn');
    freteMsg = drawer.querySelector('.carrinho-frete-msg');
    freteOpcoes = drawer.querySelector('.carrinho-frete-opcoes');

    var cupomInput = drawer.querySelector('.carrinho-cupom-input');
    cupomInput.addEventListener('input', function(){
      cupomInput.value = Cupons.normalizar(cupomInput.value);
    });
    cupomInput.addEventListener('keydown', function(e){
      if(e.key === 'Enter'){ e.preventDefault(); aplicarCupom(); }
    });
    drawer.querySelector('.carrinho-cupom-btn').addEventListener('click', aplicarCupom);
    drawer.querySelector('.carrinho-cupom-remover').addEventListener('click', function(){
      Cupons.limpar();
      cupomInput.value = '';
      drawer.querySelector('.carrinho-cupom-msg').textContent = '';
      sincronizarCupom();
      atualizarTotais();
    });

    freteInput.addEventListener('input', function(){
      freteInput.value = Frete.formatarCep(freteInput.value);
    });

    freteInput.addEventListener('keydown', function(e){
      if(e.key === 'Enter'){ e.preventDefault(); freteBtn.click(); }
    });

    freteBtn.addEventListener('click', function(){
      calcularFreteCarrinho(freteInput.value);
    });

    drawer.querySelector('.carrinho-fechar').addEventListener('click', fecharCarrinho);
    overlay.addEventListener('click', fecharCarrinho);
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape') fecharCarrinho();
    });

    lista.addEventListener('click', function(e){
      var item = e.target.closest('.carrinho-item');
      if(!item) return;
      var nome = item.dataset.nome;

      if(e.target.closest('.remover')){
        removerItem(nome);
      }else if(e.target.closest('.menos')){
        alterarQuantidade(nome, -1);
      }else if(e.target.closest('.mais')){
        alterarQuantidade(nome, 1);
      }
    });

    rodape.querySelector('a').addEventListener('click', function(e){
      var itens = lerCarrinho();
      if(!itens.length){ e.preventDefault(); return; }
      /* CEP é opcional: sem frete escolhido, a mensagem segue com "Frete: a calcular pela equipe" */
      e.currentTarget.href = montarLinkWhatsApp(itens);
    });
  }

  function abrirCarrinho(){
    renderizarCarrinho();
    overlay.classList.add('aberto');
    drawer.classList.add('aberto');
  }

  function fecharCarrinho(){
    overlay.classList.remove('aberto');
    drawer.classList.remove('aberto');
  }

  function renderizarCarrinho(){
    var itens = lerCarrinho();

    if(!itens.length){
      lista.innerHTML =
        '<div class="carrinho-vazio">' +
          '<svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 7H6"/></svg>' +
          '<p>Seu carrinho está vazio.<br>Adicione produtos para vê-los aqui.</p>' +
        '</div>';
    }else{
      lista.innerHTML = itens.map(function(item){
        var subtotalItem = item.preco * item.qtd;
        return (
          '<div class="carrinho-item" data-nome="' + escaparHtml(item.nome) + '">' +
            iconeItem(item.nome) +
            '<div class="dados">' +
              '<h4>' + escaparHtml(item.nome) + '</h4>' +
              '<span class="preco-unit">' + formatarMoeda(item.preco) + ' / un.' + (precoFicticio(item.nome) ? ' (preço fictício)' : '') + '</span>' +
              '<div class="carrinho-item-linha">' +
                '<div class="qtd-stepper">' +
                  '<button type="button" class="menos" aria-label="Diminuir quantidade">−</button>' +
                  '<input type="number" value="' + item.qtd + '" min="1" max="99" readonly aria-label="Quantidade">' +
                  '<button type="button" class="mais" aria-label="Aumentar quantidade">+</button>' +
                '</div>' +
                '<span class="subtotal-item">' + formatarMoeda(subtotalItem) + '</span>' +
                '<button type="button" class="remover" aria-label="Remover ' + escaparHtml(item.nome) + '"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6h16Z"/></svg></button>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }).join('');
    }

    drawer.querySelector('.carrinho-frete').hidden = !itens.length;
    drawer.querySelector('.carrinho-cupom').hidden = !itens.length;
    sincronizarCupom();
    sincronizarFrete();
    atualizarTotais();
  }

  /* frete só vale para o carrinho exatamente como estava quando foi calculado */
  function freteValido(itens){
    var frete = Frete.ler();
    if(!frete || !itens.length || frete.assinatura !== Frete.assinatura(itens)) return null;
    return frete;
  }

  function calcularFreteCarrinho(cep){
    var itens = lerCarrinho();
    var anterior = Frete.ler();
    ultimaTentativaFrete = Frete.somenteDigitos(cep) + '#' + Frete.assinatura(itens);
    freteCalculando = true;
    freteFalhou = false;
    freteMsg.classList.remove('erro');
    freteMsg.textContent = 'Calculando frete...';
    freteOpcoes.hidden = true;
    freteBtn.disabled = true;
    Frete.calcular(cep, itens).then(function(opcoes){
      var mantido = anterior && opcoes.some(function(o){ return String(o.id) === String(anterior.escolhido); });
      Frete.salvar({
        cep: Frete.formatarCep(cep),
        assinatura: Frete.assinatura(itens),
        opcoes: opcoes,
        escolhido: mantido ? anterior.escolhido : opcoes[0].id
      });
      freteCalculando = false;
      freteBtn.disabled = false;
      renderizarCarrinho();
    }).catch(function(erro){
      Frete.limpar();
      if(Frete.somenteDigitos(cep).length === 8) Frete.salvarCep(cep);
      freteCalculando = false;
      freteFalhou = true;
      freteBtn.disabled = false;
      freteMsg.classList.add('erro');
      freteMsg.textContent = erro.message;
      atualizarTotais();
    });
  }

  function sincronizarFrete(){
    if(freteCalculando) return;
    var itens = lerCarrinho();
    var frete = freteValido(itens);
    var cepSalvo = frete ? frete.cep : Frete.lerCep();

    if(document.activeElement !== freteInput){
      freteInput.value = cepSalvo;
    }

    /* carrinho mudou (ou CEP veio da página do produto): recalcula sozinho com o mesmo CEP */
    if(!frete && itens.length && Frete.somenteDigitos(cepSalvo).length === 8){
      var tentativa = Frete.somenteDigitos(cepSalvo) + '#' + Frete.assinatura(itens);
      if(tentativa !== ultimaTentativaFrete){
        calcularFreteCarrinho(cepSalvo);
        return;
      }
    }

    if(frete){
      freteMsg.classList.remove('erro');
      freteMsg.textContent = frete.opcoes.length > 1
        ? 'Escolha a forma de envio para o CEP ' + frete.cep + ':'
        : 'Envio para o CEP ' + frete.cep + ':';
      Frete.renderizarOpcoes(freteOpcoes, frete.opcoes, frete.escolhido, function(id){
        var atual = Frete.ler();
        if(!atual) return;
        atual.escolhido = id;
        Frete.salvar(atual);
        atualizarTotais();
      });
    }else{
      freteOpcoes.hidden = true;
      if(!freteMsg.classList.contains('erro')) freteMsg.textContent = '';
    }
  }

  /* ---- cupom de desconto (regras em js/cupons.js) ---- */
  function subtotalCarrinho(itens){
    return itens.reduce(function(soma, item){ return soma + item.preco * item.qtd; }, 0);
  }

  /* cupom salvo e válido para o carrinho atual (ou null) */
  function cupomAtual(itens){
    var codigo = Cupons.ler();
    if(!codigo || !itens.length) return null;
    var r = Cupons.validar(codigo, subtotalCarrinho(itens));
    return r.ok ? r : null;
  }

  function aplicarCupom(){
    var input = drawer.querySelector('.carrinho-cupom-input');
    var msg = drawer.querySelector('.carrinho-cupom-msg');
    var r = Cupons.validar(input.value, subtotalCarrinho(lerCarrinho()));
    msg.classList.remove('erro', 'ok');
    if(r.ok || r.abaixoDoMinimo){
      /* abaixo do mínimo: guarda o cupom e ele passa a valer quando o carrinho atingir o valor */
      Cupons.salvar(r.codigo);
      input.value = '';
    }
    if(!r.ok){
      msg.classList.add('erro');
      msg.textContent = r.erro;
    }else{
      msg.classList.add('ok');
      msg.textContent = 'Cupom aplicado! Você economizou ' + formatarMoeda(r.desconto) + '.';
    }
    sincronizarCupom();
    atualizarTotais();
  }

  function sincronizarCupom(){
    var bloco = drawer.querySelector('.carrinho-cupom');
    var linha = bloco.querySelector('.carrinho-cupom-linha');
    var aplicado = bloco.querySelector('.carrinho-cupom-aplicado');
    var msg = bloco.querySelector('.carrinho-cupom-msg');
    var codigo = Cupons.ler();
    if(!codigo){
      linha.hidden = false;
      aplicado.hidden = true;
      return;
    }
    var r = Cupons.validar(codigo, subtotalCarrinho(lerCarrinho()));
    linha.hidden = true;
    aplicado.hidden = false;
    aplicado.classList.toggle('pendente', !r.ok);
    aplicado.querySelector('b').textContent = codigo;
    aplicado.querySelector('small').textContent = r.ok ? r.rotulo + ' · - ' + formatarMoeda(r.desconto) : 'aguardando valor mínimo';
    if(!r.ok){
      msg.classList.remove('ok');
      msg.classList.add('erro');
      msg.textContent = r.erro;
    }else if(msg.classList.contains('erro')){
      msg.classList.remove('erro');
      msg.textContent = '';
    }
  }

  function atualizarTotais(){
    var itens = lerCarrinho();
    var opcao = Frete.opcaoEscolhida(freteValido(itens));
    var subtotal = subtotalCarrinho(itens);
    var valorFrete = opcao ? opcao.valor : 0;
    var cupom = cupomAtual(itens);
    var desconto = cupom ? cupom.desconto : 0;

    rodape.querySelector('.carrinho-total-subtotal b').textContent = formatarMoeda(subtotal);

    var linhaDesconto = rodape.querySelector('.carrinho-total-desconto');
    linhaDesconto.hidden = !desconto;
    if(desconto){
      linhaDesconto.querySelector('span').textContent = 'Desconto (' + cupom.codigo + ')';
      linhaDesconto.querySelector('b').textContent = '- ' + formatarMoeda(desconto);
    }

    var linhaFrete = rodape.querySelector('.carrinho-total-frete');
    if(valorFrete > 0){
      linhaFrete.hidden = false;
      linhaFrete.querySelector('b').textContent = formatarMoeda(valorFrete);
    }else{
      linhaFrete.hidden = true;
    }

    rodape.querySelector('.carrinho-total-geral b').textContent = formatarMoeda(subtotal - desconto + valorFrete);
  }

  /* foto do produto (js/catalogo.js); sem foto cadastrada, usa o ícone de caixa */
  var ICONE_PADRAO = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M20.5 7.3 12 12l-8.5-4.7M12 12v9M3.3 7.1 12 3l8.7 4.1a1 1 0 0 1 0 1.8L12 13l-8.7-4.1a1 1 0 0 1 0-1.8Z"/></svg>';
  function iconeItem(nome){
    var dados = window.Catalogo && window.Catalogo[nome];
    if(dados && dados.imagem){
      return '<div class="icone icone-foto"><img src="' + escaparHtml(window.CatalogoRaiz + dados.imagem) + '" alt="" loading="lazy"></div>';
    }
    return '<div class="icone">' + ICONE_PADRAO + '</div>';
  }

  function precoFicticio(nome){
    return !!(window.Catalogo && window.Catalogo[nome] && window.Catalogo[nome].precoFicticio);
  }

  function escaparHtml(texto){
    var div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
  }

  function montarLinkWhatsApp(itens){
    var linhas = itens.map(function(item){
      return '- ' + item.qtd + 'x ' + item.nome + ' (' + formatarMoeda(item.preco * item.qtd) + (precoFicticio(item.nome) ? ', preço fictício a confirmar' : '') + ')';
    });
    var subtotal = subtotalCarrinho(itens);
    var frete = freteValido(itens);
    var opcao = Frete.opcaoEscolhida(frete);
    var cupom = cupomAtual(itens);
    var desconto = cupom ? cupom.desconto : 0;
    var texto = 'Olá! Quero finalizar meu pedido:\n' + linhas.join('\n') + '\n\nSubtotal: ' + formatarMoeda(subtotal);
    if(cupom){
      texto += '\nCupom ' + cupom.codigo + ' (' + cupom.rotulo + '): - ' + formatarMoeda(desconto);
    }
    if(opcao){
      var envio = (opcao.empresa && opcao.empresa !== opcao.nome ? opcao.empresa + ' ' : '') + opcao.nome;
      texto += '\nFrete ' + envio + ' (CEP ' + frete.cep + ', ' + opcao.prazo + (opcao.prazo > 1 ? ' dias úteis' : ' dia útil') + '): ' + formatarMoeda(opcao.valor);
      texto += '\nTotal: ' + formatarMoeda(subtotal - desconto + opcao.valor);
    }else{
      texto += '\nFrete: a calcular pela equipe' + (Frete.lerCep() ? ' (CEP ' + Frete.lerCep() + ')' : '');
      texto += '\nTotal sem frete: ' + formatarMoeda(subtotal - desconto);
    }
    return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(texto);
  }

  function alterarQuantidade(nome, delta){
    var itens = lerCarrinho();
    var item = itens.find(function(i){ return i.nome === nome; });
    if(!item) return;
    item.qtd += delta;
    if(item.qtd < 1){
      itens = itens.filter(function(i){ return i.nome !== nome; });
    }
    salvarCarrinho(itens);
    atualizarBadge();
    renderizarCarrinho();
  }

  function removerItem(nome){
    var itens = lerCarrinho().filter(function(i){ return i.nome !== nome; });
    salvarCarrinho(itens);
    atualizarBadge();
    renderizarCarrinho();
  }

  function adicionarAoCarrinho(nome, preco, qtd){
    qtd = qtd || 1;
    var itens = lerCarrinho();
    var existente = itens.find(function(item){ return item.nome === nome; });
    if(existente){
      existente.qtd += qtd;
    }else{
      itens.push({ nome: nome, preco: preco, qtd: qtd });
    }
    salvarCarrinho(itens);
    atualizarBadge();
    mostrarToast(nome);
  }

  construirDrawer();

  /* CEP veio da localização do cliente (frete.js): atualiza o campo/frete do carrinho */
  document.addEventListener('votasgu:cep', function(){
    if(drawer.classList.contains('aberto')) renderizarCarrinho();
    else if(document.activeElement !== freteInput) freteInput.value = Frete.lerCep();
  });

  document.querySelectorAll('.btn-add-carrinho').forEach(function(btn){
    btn.addEventListener('click', function(){
      var nome = btn.dataset.produto;
      var preco = parseFloat(btn.dataset.preco);
      var qtdInput = document.querySelector('.compra-linha .qtd-stepper input');
      var qtd = qtdInput ? parseInt(qtdInput.value, 10) || 1 : 1;
      adicionarAoCarrinho(nome, preco, qtd);

      btn.classList.add('ok');
      setTimeout(function(){ btn.classList.remove('ok'); }, 700);
    });
  });

  document.querySelectorAll('.carrinho').forEach(function(link){
    link.addEventListener('click', function(e){
      e.preventDefault();
      abrirCarrinho();
    });
  });

  atualizarBadge();
})();
