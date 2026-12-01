(function(){
  var slider = document.getElementById('depoSlider');
  var janela = slider.querySelector('.depo-janela');
  var trilho = slider.querySelector('.depo-trilho');
  var cards = trilho.querySelectorAll('.depo');
  var pontosBox = document.querySelector('.depo-pontos');
  var pagina = 0;
  var timer = null;
  var INTERVALO = 4500;
  var reduzMov = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function porPagina(){
    var w = window.innerWidth;
    if(w <= 760) return 1;
    if(w <= 1000) return 2;
    return 3;
  }

  function totalPaginas(){
    return Math.ceil(cards.length / porPagina());
  }

  function desenharPontos(){
    pontosBox.innerHTML = '';
    for(var i = 0; i < totalPaginas(); i++){
      var b = document.createElement('button');
      b.className = 'dp' + (i === pagina ? ' ativo' : '');
      b.setAttribute('aria-label','Página ' + (i+1) + ' de comentários');
      (function(idx){ b.addEventListener('click', function(){ ir(idx); iniciar(); }); })(i);
      pontosBox.appendChild(b);
    }
  }

  function ir(n){
    var tp = totalPaginas();
    pagina = ((n % tp) + tp) % tp;
    var gap = 18;
    var pp = porPagina();
    var cardW = (janela.clientWidth - gap * (pp - 1)) / pp;
    var deslocamento = pagina * pp * (cardW + gap);
    var max = trilho.scrollWidth - janela.clientWidth;
    trilho.style.transform = 'translateX(-' + Math.min(deslocamento, max) + 'px)';
    desenharPontos();
  }

  function parar(){ if(timer !== null){ clearInterval(timer); timer = null; } }
  function iniciar(){
    parar();
    if(!reduzMov){ timer = setInterval(function(){ ir(pagina + 1); }, INTERVALO); }
  }

  slider.querySelector('.dseta.prox').addEventListener('click', function(){ ir(pagina + 1); iniciar(); });
  slider.querySelector('.dseta.ant').addEventListener('click', function(){ ir(pagina - 1); iniciar(); });
  slider.addEventListener('mouseenter', parar);
  slider.addEventListener('mouseleave', iniciar);
  document.addEventListener('visibilitychange', function(){ document.hidden ? parar() : iniciar(); });

  var x0 = null;
  janela.addEventListener('touchstart', function(e){ x0 = e.touches[0].clientX; parar(); }, {passive:true});
  janela.addEventListener('touchend', function(e){
    if(x0 !== null){
      var dx = e.changedTouches[0].clientX - x0;
      if(Math.abs(dx) > 40){ ir(pagina + (dx < 0 ? 1 : -1)); }
      x0 = null;
    }
    iniciar();
  }, {passive:true});

  var t;
  window.addEventListener('resize', function(){ clearTimeout(t); t = setTimeout(function(){ ir(pagina); }, 150); });

  ir(0);
  iniciar();
})();
