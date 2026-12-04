(function(){
  var WHATSAPP = '5521990434444';

  function limitar(valor){
    valor = parseInt(valor, 10);
    if(isNaN(valor) || valor < 1) valor = 1;
    if(valor > 99) valor = 99;
    return valor;
  }

  function moeda(valor){
    return 'R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  var stepper = document.querySelector('.compra-linha .qtd-stepper');
  var input = stepper ? stepper.querySelector('input') : null;
  var comprarLink = document.querySelector('.compra-linha a.btn');
  var botaoProduto = document.querySelector('.compra-linha .btn-add-carrinho');
  var freteBox = document.querySelector('.produto-frete');
  var temFrete = !!(freteBox && window.Frete && botaoProduto);

  function qtdSelecionada(){
    return input ? limitar(input.value) : 1;
  }

  /* ---- estado do frete escolhido nesta página ---- */
  var freteProduto = null;   // { cep, opcoes, escolhido }
  var freteFalhou = false;   // cálculo deu erro (ex.: produto sem medidas): compra segue com "frete a calcular"
  var freteCalculando = false;
  var sequenciaFrete = 0;

  function opcaoEscolhida(){
    if(!freteProduto) return null;
    return freteProduto.opcoes.find(function(o){ return String(o.id) === String(freteProduto.escolhido); }) || freteProduto.opcoes[0];
  }

  /* ---- mensagem do botão Comprar (WhatsApp) ---- */
  function montarMensagem(){
    var qtd = qtdSelecionada();
    if(!botaoProduto){
      var base = comprarLink.dataset.mensagem || 'Quero comprar este produto.';
      return base + (qtd > 1 ? ' (quantidade: ' + qtd + ')' : '');
    }
    var nome = botaoProduto.dataset.produto;
    var subtotal = parseFloat(botaoProduto.dataset.preco) * qtd;
    var texto = 'Olá! Quero comprar:\n- ' + qtd + 'x ' + nome + ' (' + moeda(subtotal) + ')';
    if(window.Catalogo && window.Catalogo[nome] && window.Catalogo[nome].precoFicticio){
      texto += '\nPreço fictício para demonstração; confirmar o valor real.';
    }
    var opcao = opcaoEscolhida();
    if(opcao){
      var envio = (opcao.empresa && opcao.empresa !== opcao.nome ? opcao.empresa + ' ' : '') + opcao.nome;
      var prazo = opcao.prazo + (opcao.prazo > 1 ? ' dias úteis' : ' dia útil');
      texto += '\n\nFrete ' + envio + ' (CEP ' + freteProduto.cep + ', ' + prazo + '): ' + moeda(opcao.valor);
      texto += '\nTotal: ' + moeda(subtotal + opcao.valor);
    }else{
      var cep = temFrete ? Frete.lerCep() : '';
      texto += '\n\nFrete: a calcular pela equipe' + (cep ? ' (CEP ' + cep + ')' : '');
      texto += '\nTotal sem frete: ' + moeda(subtotal);
    }
    return texto;
  }

  function atualizarLinkComprar(){
    if(!comprarLink) return;
    comprarLink.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(montarMensagem());
  }

  /* ---- seletor de quantidade ---- */
  if(stepper){
    stepper.querySelector('.menos').addEventListener('click', function(){
      input.value = limitar(parseInt(input.value, 10) - 1);
      quantidadeMudou();
    });
    stepper.querySelector('.mais').addEventListener('click', function(){
      input.value = limitar(parseInt(input.value, 10) + 1);
      quantidadeMudou();
    });
    input.addEventListener('change', function(){
      input.value = limitar(input.value);
      quantidadeMudou();
    });
  }

  function quantidadeMudou(){
    atualizarLinkComprar();
    /* frete depende da quantidade: recalcula com o mesmo CEP, mantendo a transportadora escolhida */
    if(temFrete && freteProduto) calcularEExibirFrete(freteProduto.cep);
  }

  /* ---- frete do produto: CEP -> opções -> cliente escolhe ---- */
  if(temFrete){
    var freteCepInput = freteBox.querySelector('.produto-frete-input');
    var freteCalcBtn = freteBox.querySelector('.produto-frete-btn');
    var freteMensagem = freteBox.querySelector('.produto-frete-msg');
    var freteLista = document.createElement('div');
    freteLista.className = 'frete-opcoes produto-frete-opcoes';
    freteLista.hidden = true;
    freteMensagem.insertAdjacentElement('afterend', freteLista);

    var calcularEExibirFrete = function(cep){
      var itens = [{ nome: botaoProduto.dataset.produto, preco: parseFloat(botaoProduto.dataset.preco), qtd: qtdSelecionada() }];
      var sequencia = ++sequenciaFrete;
      var anterior = freteProduto;
      freteCalculando = true;
      freteFalhou = false;
      freteMensagem.classList.remove('erro');
      freteMensagem.textContent = 'Calculando frete...';
      freteLista.hidden = true;
      freteCalcBtn.disabled = true;
      Frete.calcular(cep, itens).then(function(opcoes){
        if(sequencia !== sequenciaFrete) return;
        Frete.salvarCep(cep);
        var mantido = anterior && opcoes.some(function(o){ return String(o.id) === String(anterior.escolhido); });
        freteProduto = { cep: Frete.formatarCep(cep), opcoes: opcoes, escolhido: mantido ? anterior.escolhido : opcoes[0].id };
        freteCalculando = false;
        freteCalcBtn.disabled = false;
        var qtd = itens[0].qtd;
        freteMensagem.textContent = (opcoes.length > 1 ? 'Escolha a entrega para o CEP ' : 'Entrega para o CEP ') +
          freteProduto.cep + (qtd > 1 ? ' (' + qtd + ' unidades)' : '') + ':';
        Frete.renderizarOpcoes(freteLista, opcoes, freteProduto.escolhido, function(id){
          freteProduto.escolhido = id;
          atualizarLinkComprar();
        });
        atualizarLinkComprar();
      }).catch(function(erro){
        if(sequencia !== sequenciaFrete) return;
        freteProduto = null;
        freteFalhou = Frete.somenteDigitos(cep).length === 8;
        if(freteFalhou) Frete.salvarCep(cep);
        freteCalculando = false;
        freteCalcBtn.disabled = false;
        freteMensagem.classList.add('erro');
        freteMensagem.textContent = erro.message;
        atualizarLinkComprar();
      });
    };

    freteCepInput.value = Frete.lerCep();

    /* CEP veio da localização do cliente (frete.js): preenche e já mostra o frete */
    document.addEventListener('votasgu:cep', function(e){
      if(Frete.somenteDigitos(freteCepInput.value).length === 8 && document.activeElement === freteCepInput) return;
      freteCepInput.value = e.detail.cep;
      calcularEExibirFrete(e.detail.cep);
    });
    freteCepInput.addEventListener('input', function(){
      freteCepInput.value = Frete.formatarCep(freteCepInput.value);
    });
    freteCepInput.addEventListener('keydown', function(e){
      if(e.key === 'Enter'){ e.preventDefault(); freteCalcBtn.click(); }
    });
    freteCalcBtn.addEventListener('click', function(){
      calcularEExibirFrete(freteCepInput.value);
    });

    /* CEP já salvo de outra visita: mostra as opções logo ao abrir a página */
    if(Frete.somenteDigitos(freteCepInput.value).length === 8) calcularEExibirFrete(freteCepInput.value);
  }

  document.addEventListener('votasgu:produto-variante', function(){
    sequenciaFrete++;
    freteProduto = null;
    freteFalhou = false;
    freteCalculando = false;
    if(temFrete){
      freteBtnParaVariante();
    }
    atualizarLinkComprar();
    if(painelParcelas) atualizarParcelas();
  });

  function freteBtnParaVariante(){
    freteCalcBtn.disabled = false;
    freteMensagem.classList.remove('erro');
    freteMensagem.textContent = '';
    freteLista.hidden = true;
  }

  /* ---- Comprar: vai para o WhatsApp com a entrega escolhida; sem CEP, segue com "frete a calcular" ---- */
  if(comprarLink){
    comprarLink.addEventListener('click', function(){
      comprarLink.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(montarMensagem());
    });
    atualizarLinkComprar();
  }

  /* ---- galeria de miniaturas + carrossel ---- */
  var miniaturas = document.querySelectorAll('.miniatura');
  var principal = document.querySelector('.galeria-principal');
  var palco = document.querySelector('.galeria-stage');
  if(miniaturas.length && principal){
    var indiceAtual = 0;
    miniaturas.forEach(function(m, i){ if(m.classList.contains('ativa')) indiceAtual = i; });

    function mostrarImagem(indice){
      indiceAtual = (indice + miniaturas.length) % miniaturas.length;
      miniaturas.forEach(function(m){ m.classList.remove('ativa'); });
      var atual = miniaturas[indiceAtual];
      atual.classList.add('ativa');
      principal.classList.add('galeria-fade');
      setTimeout(function(){
        if(atual.dataset.video){
          var poster = atual.querySelector('img').src;
          principal.innerHTML = '<video class="galeria-video" controls autoplay playsinline poster="' + poster + '"><source src="' + atual.dataset.video + '" type="video/mp4">Seu navegador não suporta a reprodução de vídeo.</video>';
        } else {
          var src = atual.querySelector('img').src;
          principal.innerHTML = '<div class="galeria-zoom" style="background-image:url(\'' + src + '\')" aria-label="Imagem do produto"></div>';
        }
        principal.classList.remove('galeria-fade');
      }, 200);
    }

    function proximoIndiceSemVideo(indice){
      var proximo = indice;
      for(var tentativas = 0; tentativas < miniaturas.length; tentativas++){
        proximo = (proximo + 1) % miniaturas.length;
        if(!miniaturas[proximo].dataset.video) break;
      }
      return proximo;
    }

    principal.addEventListener('mousemove', function(e){
      var zoom = principal.querySelector('.galeria-zoom');
      if(!zoom) return;
      var rect = principal.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;
      zoom.style.transformOrigin = (x / rect.width * 100) + '% ' + (y / rect.height * 100) + '%';
    });

    principal.addEventListener('mouseleave', function(){
      var zoom = principal.querySelector('.galeria-zoom');
      if(zoom) zoom.style.transformOrigin = '50% 50%';
    });

    var AUTOPLAY_INTERVALO = 30000;
    var timerAutoplay = null;

    function pararAutoplay(){
      if(timerAutoplay !== null){ clearInterval(timerAutoplay); timerAutoplay = null; }
    }

    function iniciarAutoplay(){
      pararAutoplay();
      if(miniaturas.length > 1){
        timerAutoplay = setInterval(function(){ mostrarImagem(proximoIndiceSemVideo(indiceAtual)); }, AUTOPLAY_INTERVALO);
      }
    }

    miniaturas.forEach(function(mini, i){
      mini.addEventListener('click', function(){ mostrarImagem(i); iniciarAutoplay(); });
    });

    if(miniaturas.length > 1 && palco){
      palco.insertAdjacentHTML('beforeend',
        '<button type="button" class="galeria-seta ant" aria-label="Imagem anterior"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 6l-6 6 6 6"/></svg></button>' +
        '<button type="button" class="galeria-seta prox" aria-label="Próxima imagem"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M9 6l6 6-6 6"/></svg></button>'
      );
      palco.querySelector('.galeria-seta.ant').addEventListener('click', function(){ mostrarImagem(indiceAtual - 1); iniciarAutoplay(); });
      palco.querySelector('.galeria-seta.prox').addEventListener('click', function(){ mostrarImagem(indiceAtual + 1); iniciarAutoplay(); });
      palco.addEventListener('mouseenter', pararAutoplay);
      palco.addEventListener('mouseleave', iniciarAutoplay);
    }

    iniciarAutoplay();
  }

  /* ---- abas: formas de pagamento / avaliações ---- */
  var abaBotoes = document.querySelectorAll('.abas-nav button');
  var abaPaineis = document.querySelectorAll('.aba-painel');
  abaBotoes.forEach(function(btn){
    btn.addEventListener('click', function(){
      abaBotoes.forEach(function(b){ b.classList.remove('ativa'); });
      abaPaineis.forEach(function(p){ p.classList.remove('ativa'); });
      btn.classList.add('ativa');
      document.getElementById(btn.dataset.aba).classList.add('ativa');
    });
  });

  /* ---- parcelas: cartão sem juros + boleto sem acréscimo ---- */
  var painelParcelas = document.querySelector('.produto-parcelas');
  if(painelParcelas){
    var toggleParcelas = painelParcelas.querySelector('.parcelas-toggle');
    var listaParcelas = painelParcelas.querySelector('.parcelas-lista');
    var atualizarParcelas = function(){
      var botaoCarrinho = document.querySelector('.btn-add-carrinho[data-preco]');
      var precoProduto = botaoCarrinho ? parseFloat(botaoCarrinho.dataset.preco) : 0;
      var htmlParcelas = '';
      for(var n = 1; n <= 5; n++){
        var valorParcela = (precoProduto / n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        htmlParcelas += '<div class="parcela-item" style="transition-delay:' + (n * 0.03) + 's"><span>' + n + 'x de <b>R$ ' + valorParcela + '</b></span><span>sem juros</span></div>';
      }
      htmlParcelas += '<p class="parcelas-boleto">Boleto bancário: à vista, sem acréscimo no valor.</p>';
      listaParcelas.innerHTML = htmlParcelas;
    };
    atualizarParcelas();

    toggleParcelas.addEventListener('click', function(){
      var aberto = listaParcelas.classList.toggle('mostrar');
      toggleParcelas.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    });

    document.addEventListener('click', function(e){
      if(!listaParcelas.classList.contains('mostrar')) return;
      if(painelParcelas.contains(e.target)) return;
      listaParcelas.classList.remove('mostrar');
      toggleParcelas.setAttribute('aria-expanded', 'false');
    });

    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape' && listaParcelas.classList.contains('mostrar')){
        listaParcelas.classList.remove('mostrar');
        toggleParcelas.setAttribute('aria-expanded', 'false');
      }
    });
  }

})();
