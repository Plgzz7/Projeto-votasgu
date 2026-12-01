/*
 * Site da Assistência Técnica: barra de progresso de leitura, cabeçalho que encolhe ao rolar,
 * link do menu da seção atual e menu do celular.
 */
(function(){
  var barra = document.querySelector('.as-progresso');
  var topo = document.getElementById('asTopo');
  var links = document.querySelectorAll('.as-nav a[href^="#"]');
  var secoes = Array.prototype.map.call(links, function(a){ return document.querySelector(a.getAttribute('href')); });

  function aoRolar(){
    var y = window.pageYOffset;
    var total = document.documentElement.scrollHeight - window.innerHeight;
    if(barra) barra.style.width = (total > 0 ? y / total * 100 : 0) + '%';
    if(topo) topo.classList.toggle('rolou', y > 30);
    /* destaca no menu a seção que está na tela */
    var atual = -1;
    secoes.forEach(function(s, i){ if(s && s.getBoundingClientRect().top < window.innerHeight * 0.35) atual = i; });
    links.forEach(function(a, i){ a.classList.toggle('atual', i === atual); });
  }
  window.addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();

  /* menu do celular */
  var botao = document.getElementById('asMenuBtn');
  var menu = document.getElementById('asMenuMovel');
  if(botao && menu){
    botao.addEventListener('click', function(){
      var aberto = menu.classList.toggle('aberto');
      botao.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    });
    menu.querySelectorAll('a').forEach(function(a){
      a.addEventListener('click', function(){
        menu.classList.remove('aberto');
        botao.setAttribute('aria-expanded', 'false');
      });
    });
  }

  var ano = document.getElementById('asAno');
  if(ano) ano.textContent = new Date().getFullYear();
})();
