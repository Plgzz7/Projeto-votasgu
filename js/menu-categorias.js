(function(){
  var menu = document.getElementById('menuTodasCategorias');
  var btn = document.getElementById('btnTodasCategorias');

  function abrir(){
    menu.classList.add('aberto');
    btn.setAttribute('aria-expanded', 'true');
  }

  function fechar(){
    menu.classList.remove('aberto');
    btn.setAttribute('aria-expanded', 'false');
  }

  btn.addEventListener('click', function(e){
    e.stopPropagation();
    if(menu.classList.contains('aberto')){ fechar(); } else { abrir(); }
  });

  document.addEventListener('click', function(e){
    if(!menu.contains(e.target)){ fechar(); }
  });

  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape'){ fechar(); }
  });

  menu.querySelectorAll('.cats-drop-item').forEach(function(item){
    item.addEventListener('click', fechar);
  });
})();
