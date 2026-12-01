/*
 * Assistência Técnica 2 — efeitos 3D com o mouse:
 *  - vitrine do topo inclina acompanhando o cursor, com produtos e selos em profundidade
 *  - cards de serviço com inclinação leve e contorno iluminado (spotlight) seguindo o cursor
 * Só em aparelhos com mouse; desligado para quem pediu "reduzir movimento".
 */
(function(){
  var temMouse = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduzir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!temMouse || reduzir) return;

  /* liga a inclinação 3D num elemento; força = graus máximos */
  function inclinar(el, forca, comReflexo){
    var quadro = null;
    el.classList.add('at2-3d');
    if(comReflexo){
      var reflexo = document.createElement('span');
      reflexo.className = 'at2-reflexo';
      reflexo.setAttribute('aria-hidden', 'true');
      el.appendChild(reflexo);
    }
    el.addEventListener('mousemove', function(e){
      if(quadro) cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(function(){
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;   // 0..1
        var y = (e.clientY - r.top) / r.height;   // 0..1
        el.style.setProperty('--rx', ((0.5 - y) * forca * 2).toFixed(2) + 'deg');
        el.style.setProperty('--ry', ((x - 0.5) * forca * 2).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        el.classList.add('ativo3d');
      });
    });
    el.addEventListener('mouseleave', function(){
      if(quadro) cancelAnimationFrame(quadro);
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.classList.remove('ativo3d');
    });
  }

  var foto = document.querySelector('.at2 .at-hero-foto');
  if(foto) inclinar(foto, 9, false); // sem o reflexo branco por cima da vitrine

  document.querySelectorAll('.at2 .at-servico').forEach(function(card){
    inclinar(card, 4, false);
  });
})();
