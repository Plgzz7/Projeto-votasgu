(function(){
  var DURACAO = 220;

  window.addEventListener('pageshow', function(){
    document.body.classList.remove('pagina-saindo');
  });

  document.querySelectorAll('.card-link').forEach(function(link){
    link.addEventListener('click', function(e){
      var href = link.getAttribute('href');
      if(!href || link.target === '_blank') return;

      e.preventDefault();
      document.body.classList.add('pagina-saindo');
      setTimeout(function(){
        window.location.href = href;
      }, DURACAO);
    });
  });
})();
