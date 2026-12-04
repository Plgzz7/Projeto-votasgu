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
    if(typeof posicionarSombra === 'function') posicionarSombra();
  }

  /* ---------- sombra no "chão" logo abaixo da base de cada produto ----------
     Mede, em cada PNG, até onde vai a parte visível (sem o fundo transparente)
     e posiciona a sombra ali, com largura proporcional ao produto. */
  var sombra = vitrine.querySelector('.as-vitrine-sombra');
  var palco = vitrine.querySelector('.as-vitrine-palco');
  var medidas = [];
  /* a sombra fica no mesmo plano 3D dos produtos (dentro do palco), atrás deles;
     fora dele a perspectiva deslocava a sombra para o meio do produto */
  if(sombra && palco) palco.insertBefore(sombra, palco.firstChild);

  function medir(img){
    try{
      var L = 120, esc = L / Math.max(img.naturalWidth, img.naturalHeight);
      var w = Math.max(1, Math.round(img.naturalWidth * esc)), h = Math.max(1, Math.round(img.naturalHeight * esc));
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var g = cv.getContext('2d'); g.drawImage(img, 0, 0, w, h);
      var d = g.getImageData(0, 0, w, h).data, base = -1, esq = w, dir = -1, x, y;
      for(y = 0; y < h; y++) for(x = 0; x < w; x++){
        if(d[(y * w + x) * 4 + 3] > 40){ if(y > base) base = y; if(x < esq) esq = x; if(x > dir) dir = x; }
      }
      if(base < 0) return null;
      /* largura considera só a faixa de baixo do produto (o que "toca o chão") */
      var e2 = w, d2 = -1, ini = Math.max(0, base - Math.round(h * .18));
      for(y = ini; y <= base; y++) for(x = 0; x < w; x++){
        if(d[(y * w + x) * 4 + 3] > 40){ if(x < e2) e2 = x; if(x > d2) d2 = x; }
      }
      return { base: (base + 1) / h, esq: e2 / w, dir: (d2 + 1) / w };
    }catch(e){ return null; }
  }

  function posicionarSombra(){
    if(!sombra || !palco) return;
    var img = produtos[atual].querySelector('img');
    if(!img.complete || !img.naturalWidth) return;
    var m = medidas[atual] || (medidas[atual] = medir(img));
    if(!m) return;
    var pw = palco.offsetWidth, ph = palco.offsetHeight;
    var s = Math.min(pw / img.naturalWidth, ph / img.naturalHeight);
    var cw = img.naturalWidth * s, ch = img.naturalHeight * s;
    var x0 = (pw - cw) / 2, y0 = (ph - ch) / 2;
    var larg = Math.max(cw * .3, (m.dir - m.esq) * cw * .85);
    var centro = x0 + (m.esq + m.dir) / 2 * cw;
    sombra.style.setProperty('--sombra-x', (centro - larg / 2) + 'px');
    sombra.style.setProperty('--sombra-l', larg + 'px');
    sombra.style.setProperty('--sombra-y', (y0 + m.base * ch + 4) + 'px');
    sombra.classList.add('posicionada');
  }

  produtos.forEach(function(f, n){
    var im = f.querySelector('img');
    im.addEventListener('load', function(){ if(n === atual) posicionarSombra(); });
  });
  window.addEventListener('resize', posicionarSombra);
  posicionarSombra();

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
