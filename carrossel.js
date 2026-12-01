(function(){
  var c = document.getElementById('carrossel');
  var slides = c.querySelectorAll('.slide');
  var pontos = c.querySelectorAll('.ponto');
  var atual = 0;
  var timer = null;
  var INTERVALO = 3500;
  var reduzMov = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mostrar(n){
    slides[atual].classList.remove('ativo');
    pontos[atual].classList.remove('ativo');
    pontos[atual].removeAttribute('aria-current');
    atual = (n + slides.length) % slides.length;
    slides[atual].classList.add('ativo');
    pontos[atual].classList.add('ativo');
    pontos[atual].setAttribute('aria-current', 'true');
  }

  function parar(){
    if(timer !== null){ clearInterval(timer); timer = null; }
  }

  function iniciar(){
    parar(); // garante que nunca existam dois timers ao mesmo tempo
    if(!reduzMov && !c.contains(document.activeElement)){
      timer = setInterval(function(){ mostrar(atual + 1); }, INTERVALO);
    }
  }

  c.querySelector('.seta.prox').addEventListener('click', function(){ mostrar(atual + 1); iniciar(); });
  c.querySelector('.seta.ant').addEventListener('click', function(){ mostrar(atual - 1); iniciar(); });
  pontos.forEach(function(p, i){
    p.addEventListener('click', function(){ mostrar(i); iniciar(); });
  });

  // pausa no hover (desktop)
  c.addEventListener('mouseenter', parar);
  c.addEventListener('mouseleave', iniciar);
  c.addEventListener('focusin', parar);
  c.addEventListener('focusout', function(e){
    if(!c.contains(e.relatedTarget)){ iniciar(); }
  });

  // pausa quando a aba fica em segundo plano (evita acumular trocas)
  document.addEventListener('visibilitychange', function(){
    if(document.hidden){ parar(); } else { iniciar(); }
  });

  // swipe no mobile
  var x0 = null;
  c.addEventListener('touchstart', function(e){ x0 = e.touches[0].clientX; parar(); }, {passive:true});
  c.addEventListener('touchend', function(e){
    if(x0 !== null){
      var dx = e.changedTouches[0].clientX - x0;
      if(Math.abs(dx) > 40){ mostrar(atual + (dx < 0 ? 1 : -1)); }
      x0 = null;
    }
    iniciar();
  }, {passive:true});

  iniciar();
})();
