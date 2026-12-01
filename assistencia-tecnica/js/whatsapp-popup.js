/*
 * Pop-up "Levando você até a Central de Assistência Técnica Votasgu" exibido em todo clique que leva ao WhatsApp.
 * O WhatsApp abre normalmente no mesmo clique (sem atraso, para o navegador não bloquear);
 * o pop-up fica no site com um link de reserva caso o app não tenha aberto.
 * Para um link NÃO mostrar o pop-up, adicione o atributo data-sem-popup.
 */
(function(){
  var popup, linkReserva, timerFechar = null;

  function construir(){
    popup = document.createElement('div');
    popup.className = 'wa-popup';
    popup.hidden = true;
    popup.innerHTML =
      '<div class="wa-popup-caixa" role="dialog" aria-modal="true" aria-labelledby="waPopupTitulo">' +
        '<button type="button" class="wa-popup-fechar" aria-label="Fechar">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
        '</button>' +
        '<div class="wa-popup-icone" aria-hidden="true">' +
          '<svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.2 1.1-1.7 1.2-.4 0-.9.1-3-.6-2.5-1-4.1-3.5-4.2-3.7-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5s.7 1.7.8 1.8c.1.1.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1.2-.2.7-.8.9-1.1.2-.3.4-.2.6-.1l1.8.8c.3.1.4.2.5.3 0 .1 0 .7-.3 1.2z"/></svg>' +
        '</div>' +
        '<h3 id="waPopupTitulo">Levando você até a Central de Assistência Técnica Votasgu</h3>' +
        '<p>Nossa equipe vai continuar seu atendimento pelo WhatsApp.</p>' +
        '<div class="wa-popup-carregando" aria-hidden="true"><span></span><span></span><span></span></div>' +
        '<a class="wa-popup-reserva" href="#" target="_blank" rel="noopener" data-sem-popup>O WhatsApp não abriu? Toque aqui</a>' +
      '</div>';
    document.body.appendChild(popup);
    linkReserva = popup.querySelector('.wa-popup-reserva');

    popup.querySelector('.wa-popup-fechar').addEventListener('click', fechar);
    popup.addEventListener('click', function(e){ if(e.target === popup) fechar(); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && !popup.hidden) fechar(); });
  }

  function abrir(href){
    if(!popup) construir();
    linkReserva.href = href;
    popup.hidden = false;
    void popup.offsetWidth; // reinicia a animação de entrada
    popup.classList.add('aberto');
    clearTimeout(timerFechar);
    timerFechar = setTimeout(fechar, 12000);
  }

  function fechar(){
    if(!popup || popup.hidden) return;
    clearTimeout(timerFechar);
    popup.classList.remove('aberto');
    setTimeout(function(){ popup.hidden = true; }, 200);
  }

  /* fase de "bolha": roda depois dos scripts do carrinho/produto, que montam a mensagem no próprio clique */
  document.addEventListener('click', function(e){
    if(e.defaultPrevented) return;
    var link = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if(!link || link.hasAttribute('data-sem-popup')) return;
    abrir(link.href);
  });

  window.WhatsAppPopup = { abrir: abrir, fechar: fechar };
})();
