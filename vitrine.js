/*
 * Vitrine do topo: troca o produto Nevoni a cada 3,2 s (o produto sai subindo e o próximo entra flutuando).
 * Os pontinhos levam direto a um produto. Pausa quando a aba não está visível.
 */
(function(){
  var vitrine = document.querySelector('.as-vitrine');
  if(!vitrine) return;
  var produtos = vitrine.querySelectorAll('.as-produto');
  var pontos = vitrine.querySelectorAll('.as-vitrine-pontos button');
  var legenda = vitrine.querySelector('.as-vitrine-legenda');
  var nome = legenda.querySelector('.as-vitrine-nome');
  var modelo = legenda.querySelector('.as-vitrine-modelo');
  var atual = 0, timer = null, INTERVALO = 3200;

  function mostrar(i){
    i = (i + produtos.length) % produtos.length;
    if(i === atual) return;
    var anterior = produtos[atual];
    anterior.classList.remove('ativo');
    anterior.classList.add('saindo');
    setTimeout(function(){ anterior.classList.remove('saindo'); }, 650);

    var proximo = produtos[i];
    var img = proximo.querySelector('img');
    if(img.loading === 'lazy') img.loading = 'eager';
    proximo.classList.add('ativo');

    legenda.classList.add('trocando');
    setTimeout(function(){
      nome.textContent = proximo.dataset.nome;
      modelo.textContent = proximo.dataset.modelo;
      legenda.classList.remove('trocando');
    }, 300);

    pontos.forEach(function(p, n){ p.classList.toggle('ativo', n === i); });
    atual = i;
  }

  function iniciar(){
    parar();
    timer = setInterval(function(){ mostrar(atual + 1); }, INTERVALO);
  }
  function parar(){ if(timer){ clearInterval(timer); timer = null; } }

  pontos.forEach(function(p, n){
    p.addEventListener('click', function(){ mostrar(n); iniciar(); });
  });
  document.addEventListener('visibilitychange', function(){ document.hidden ? parar() : iniciar(); });

  /* carrega as próximas imagens em segundo plano depois que a página abrir */
  window.addEventListener('load', function(){
    produtos.forEach(function(f){ var im = f.querySelector('img'); if(im.loading === 'lazy') im.loading = 'eager'; });
  });

  iniciar();
})();
