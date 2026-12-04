/*
 * Filtros da vitrine (home, seção #produtos).
 * Os links do menu apontam para index.html?filtro=<nome>#produtos.
 * Na própria home o clique filtra na hora, sem recarregar; vindo de outra página, o filtro vem pela URL.
 *
 * Como cada produto é classificado:
 *   promocoes        -> card com "Economize" (preço antigo riscado)
 *   residencial...   -> pasta do link do produto (residencial/, hospitalar/, clinica/, esterilizacao/)
 *   nevoni/microdent  -> marca identificada no atributo data-marca do card
 *   grupo/categoria  -> classificação do catálogo Nevoni, cadastrada em js/catalogo.js
 *                       (Produtos Hospitalares / Farmacêuticos e suas subcategorias)
 */
(function(){
  var grade = document.querySelector('#produtos .prods');
  if(!grade) return;

  var FILTROS = {
    promocoes:     { titulo: 'Promoções',         teste: function(c){ return !!c.querySelector('.economize'); } },
    residencial:   { titulo: 'Linha Residencial', teste: pasta('residencial') },
    hospitalar:    { titulo: 'Linha Hospitalar',  teste: pasta('hospitalar') },
    clinica:       { titulo: 'Linha Clínica',     teste: pasta('clinica') },
    esterilizacao: { titulo: 'Esterilização',     teste: pasta('esterilizacao') },
    nevoni:        { titulo: 'Nevoni',           teste: marca('nevoni') },
    microdent:     { titulo: 'Microdent',         teste: marca('microdent') },
    /* catálogo Nevoni */
    hospitalares:             { titulo: 'Produtos Hospitalares',          teste: grupo('hospitalares') },
    farmaceuticos:            { titulo: 'Produtos Farmacêuticos',         teste: grupo('farmaceuticos') },
    aspiradores:              { titulo: 'Aspiradores',                    teste: categoria('aspiradores-cirurgicos', 'aspirador-lipo', 'aspirador-home-care') },
    'aspiradores-cirurgicos': { titulo: 'Aspiradores cirúrgicos',         teste: categoria('aspiradores-cirurgicos') },
    'aspirador-lipo':         { titulo: 'Aspirador de lipoaspiração',     teste: categoria('aspirador-lipo') },
    'aspirador-home-care':    { titulo: 'Aspirador home care',            teste: categoria('aspirador-home-care') },
    'acessorios-aspiracao':   { titulo: 'Acessórios para aspiradores',    teste: categoria('acessorios-aspiracao') },
    serras:                   { titulo: 'Serras de gesso',                teste: categoria('serras') },
    nebulizadores:            { titulo: 'Inaladores e nebulizadores',     teste: categoria('nebulizadores') },
    espacadores:              { titulo: 'Espaçadores',                    teste: categoria('espacadores') }
  };
  FILTROS.inaladores = FILTROS.nebulizadores; // links antigos ?filtro=inaladores continuam funcionando

  function pasta(p){
    return function(card){
      var link = card.querySelector('a.card-link[href]');
      return !!link && link.getAttribute('href').indexOf(p + '/') === 0;
    };
  }
  function marca(nome){
    return function(card){ return card.dataset.marca === nome; };
  }
  /* dados do catálogo pelo nome do produto (o mesmo do botão de carrinho do card) */
  function dadosCatalogo(card){
    var btn = card.querySelector('[data-produto]');
    return (btn && window.Catalogo && window.Catalogo[btn.dataset.produto]) || {};
  }
  function grupo(g){
    return function(card){ return dadosCatalogo(card).grupo === g; };
  }
  function categoria(){
    var lista = Array.prototype.slice.call(arguments);
    return function(card){ return lista.indexOf(dadosCatalogo(card).categoria) !== -1; };
  }

  var cards = Array.prototype.slice.call(grade.querySelectorAll('.card'));
  var secao = document.getElementById('produtos');
  var tituloH2 = secao.querySelector('.sec-title h2');
  var subtitulo = secao.querySelector('.sec-title p');
  var tituloOriginal = tituloH2.textContent;
  var subtituloOriginal = subtitulo ? subtitulo.textContent : '';

  /* barra "Mostrando: X · N produtos  [Ver todos]" */
  var barra = document.createElement('div');
  barra.className = 'filtro-barra';
  barra.hidden = true;
  barra.innerHTML = '<span class="filtro-ativo"></span><a class="filtro-limpar" href="index.html#produtos">Ver todos os produtos</a>';
  grade.parentNode.insertBefore(barra, grade);

  /* faixa de filtros rápidos: fica presa no topo da tela enquanto o cliente rola os produtos */
  var CHIPS = [
    [null, 'Todos'],
    ['nevoni', 'Nevoni', 'img/nevoni-logo.png', 'img/nevoni-logo-branca.webp'],
    ['microdent', 'Microdent', 'img/microdent-logo.webp'],
    ['promocoes', 'Promoções'],
    ['hospitalares', 'Hospitalares'],
    ['farmaceuticos', 'Farmacêuticos'],
    ['aspiradores', 'Aspiradores'],
    ['nebulizadores', 'Inaladores'],
    ['espacadores', 'Espaçadores'],
    ['serras', 'Serras de gesso'],
    ['acessorios-aspiracao', 'Acessórios']
  ];
  var faixa = document.createElement('div');
  faixa.className = 'filtro-chips';
  faixa.setAttribute('role', 'toolbar');
  faixa.setAttribute('aria-label', 'Filtrar produtos');
  faixa.innerHTML = '<div class="filtro-chips-trilho"></div>';
  var trilho = faixa.firstChild;
  CHIPS.forEach(function(c){
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'filtro-chip';
    b.dataset.chip = c[0] || '';
    if(c[2]){
      var img = document.createElement('img');
      img.src = c[2];
      img.alt = '';
      if(c[3]) img.className = 'logo-clara';
      b.appendChild(img);
      if(c[3]){
        var imgEscura = document.createElement('img');
        imgEscura.src = c[3];
        imgEscura.alt = '';
        imgEscura.className = 'logo-escura';
        b.appendChild(imgEscura);
      }
    }
    b.appendChild(document.createTextNode(c[1]));
    trilho.appendChild(b);
  });
  /* chip extra para filtros que vêm do menu e não estão na faixa (ex.: Linha Clínica) */
  var chipExtra = document.createElement('button');
  chipExtra.type = 'button';
  chipExtra.className = 'filtro-chip filtro-chip-extra ativo';
  chipExtra.hidden = true;
  trilho.insertBefore(chipExtra, trilho.children[1]);
  barra.parentNode.insertBefore(faixa, barra);

  /* sombra quando a faixa está presa no topo */
  function marcarPresa(){
    faixa.classList.toggle('presa', faixa.getBoundingClientRect().top <= 1 && secao.getBoundingClientRect().bottom > faixa.offsetHeight + 40);
  }
  window.addEventListener('scroll', marcarPresa, { passive: true });

  trilho.addEventListener('click', function(e){
    var b = e.target.closest('.filtro-chip');
    if(!b) return;
    var chave = b === chipExtra ? null : (b.dataset.chip || null); // tocar no chip extra (com ✕) limpa o filtro
    history.pushState(null, '', chave ? 'index.html?filtro=' + chave + '#produtos' : 'index.html#produtos');
    /* resposta imediata no botão tocado, antes da animação terminar */
    trilho.querySelectorAll('.filtro-chip').forEach(function(x){ x.classList.toggle('ativo', x === b && b !== chipExtra); });
    trocarFiltro(chave, function(){
      /* se o início da lista ficou acima da tela (cliente estava no meio dela), volta para o primeiro produto */
      var inicioLista = (barra.hidden ? grade : barra).getBoundingClientRect().top;
      if(inicioLista < faixa.offsetHeight){
        window.scrollTo({ top: inicioLista + window.pageYOffset - faixa.offsetHeight - 8, behavior: 'smooth' });
      }
    });
  });

  /* ---- animação de troca de filtro: some (fade) -> troca -> cards entram em cascata ---- */
  var reduzirMovimento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var timerTroca = null;
  var titulos = [tituloH2, subtitulo, barra].filter(Boolean);

  function trocarFiltro(chave, depois){
    if(reduzirMovimento){
      aplicar(chave);
      if(depois) depois();
      return;
    }
    clearTimeout(timerTroca);
    grade.classList.add('filtro-saindo');
    titulos.forEach(function(el){ el.classList.add('filtro-saindo-texto'); });
    timerTroca = setTimeout(function(){
      aplicar(chave);
      grade.classList.remove('filtro-saindo');
      titulos.forEach(function(el){ el.classList.remove('filtro-saindo-texto'); });
      var ordem = 0;
      cards.forEach(function(card){
        card.classList.remove('filtro-entrando');
        if(card.hidden) return;
        card.style.setProperty('--ordem', Math.min(ordem++, 8));
        void card.offsetWidth; // reinicia a animação
        card.classList.add('filtro-entrando');
      });
      if(depois) depois();
    }, 200);
  }

  /* ao terminar a entrada, tira a classe para o efeito de hover do card voltar a funcionar */
  grade.addEventListener('animationend', function(e){
    if(e.target.classList && e.target.classList.contains('filtro-entrando')) e.target.classList.remove('filtro-entrando');
  });

  var vazio = document.createElement('p');
  vazio.className = 'filtro-vazio';
  vazio.hidden = true;
  vazio.textContent = 'Nenhum produto encontrado nesta categoria no momento. Fale com a gente no WhatsApp que encontramos para você.';
  grade.parentNode.insertBefore(vazio, grade.nextSibling);

  function aplicar(chave){
    var filtro = FILTROS[chave];
    var total = 0;
    cards.forEach(function(card){
      var mostra = !filtro || filtro.teste(card);
      card.hidden = !mostra;
      if(mostra) total++;
    });

    if(filtro){
      tituloH2.textContent = filtro.titulo;
      if(subtitulo) subtitulo.textContent = chave === 'promocoes' ? 'Produtos com desconto especial por tempo limitado' : subtituloOriginal;
      barra.querySelector('.filtro-ativo').innerHTML = 'Mostrando: <b></b> · ' + total + (total === 1 ? ' produto' : ' produtos');
      barra.querySelector('.filtro-ativo b').textContent = filtro.titulo;
      barra.hidden = false;
    }else{
      tituloH2.textContent = tituloOriginal;
      if(subtitulo) subtitulo.textContent = subtituloOriginal;
      barra.hidden = true;
    }
    vazio.hidden = !(filtro && total === 0);

    /* faixa de chips: marca o ativo e mostra o chip extra quando o filtro não está na faixa */
    var noTrilho = false;
    trilho.querySelectorAll('.filtro-chip:not(.filtro-chip-extra)').forEach(function(b){
      var ativo = (b.dataset.chip || null) === (filtro ? chave : null);
      b.classList.toggle('ativo', ativo);
      b.setAttribute('aria-pressed', ativo ? 'true' : 'false');
      if(ativo) noTrilho = true;
    });
    chipExtra.hidden = noTrilho || !filtro;
    if(!chipExtra.hidden){
      chipExtra.textContent = filtro.titulo + ' ✕';
      chipExtra.setAttribute('aria-label', 'Remover filtro ' + filtro.titulo);
    }
    var ativoEl = trilho.querySelector('.filtro-chip.ativo:not([hidden])');
    if(ativoEl && ativoEl.scrollIntoView && trilho.scrollWidth > trilho.clientWidth){
      trilho.scrollTo({ left: ativoEl.offsetLeft - 16, behavior: 'smooth' });
    }

    /* destaca o link ativo no menu */
    document.querySelectorAll('a[data-filtro]').forEach(function(a){
      a.classList.toggle('filtro-link-ativo', !!filtro && a.dataset.filtro === chave);
    });
  }

  function filtroDaUrl(){
    var f = new URLSearchParams(window.location.search).get('filtro');
    return FILTROS[f] ? f : null;
  }

  function irParaProdutos(){
    var y = secao.getBoundingClientRect().top + window.pageYOffset - 10;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

  /* cliques nos links de filtro (ou "ver todos") dentro da home: filtra sem recarregar */
  document.addEventListener('click', function(e){
    var link = e.target.closest && e.target.closest('a[data-filtro], a.filtro-limpar');
    if(!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    var chave = link.classList.contains('filtro-limpar') ? null : link.dataset.filtro;
    history.pushState(null, '', chave ? 'index.html?filtro=' + chave + '#produtos' : 'index.html#produtos');
    trocarFiltro(chave);
    /* fecha o menu "Todas as categorias" se estiver aberto */
    var painel = document.getElementById('menuTodasCategorias');
    if(painel) painel.classList.remove('aberto');
    var btn = document.getElementById('btnTodasCategorias');
    if(btn) btn.setAttribute('aria-expanded', 'false');
    irParaProdutos();
  });

  window.addEventListener('popstate', function(){ trocarFiltro(filtroDaUrl()); });

  aplicar(filtroDaUrl());
})();
