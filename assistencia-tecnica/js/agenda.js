/*
 * Conversa com o servidor da assistência (cloudflare-worker/assistencia-worker.js)
 * e desenha o seletor de dia + horário usado no formulário, no link do cliente e na área do administrador.
 */
(function(){
  /* endereço do Worker da Cloudflare (PUBLICAR.md, parte D) */
  var SERVIDOR = 'https://votasgu-assistencia.victor-ribeiro.workers.dev';
  var host = window.location.hostname;
  if(window.location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1') SERVIDOR = 'http://localhost:8787';

  /* erro.status existe quando o servidor respondeu; sem ele (ou 5xx), o servidor está fora do ar */
  function pedir(caminho, corpo, sessao){
    var corte = new AbortController();
    var timer = setTimeout(function(){ corte.abort(); }, 12000);
    var cabecalhos = {};
    if(corpo) cabecalhos['Content-Type'] = 'application/json';
    if(sessao) cabecalhos.Authorization = 'Bearer ' + sessao;
    return fetch(SERVIDOR + caminho, { method: corpo ? 'POST' : 'GET', headers: cabecalhos, body: corpo ? JSON.stringify(corpo) : undefined, signal: corte.signal })
      .then(function(r){
        return r.json().catch(function(){ return {}; }).then(function(d){
          if(r.ok) return d;
          var e = new Error(d.erro || 'Não foi possível concluir agora. Tente novamente.');
          e.status = r.status;
          throw e;
        });
      }, function(){ throw new Error('Sem conexão com o servidor de agendamento. Tente novamente.'); })
      .finally(function(){ clearTimeout(timer); });
  }

  function dataBR(iso){ return iso ? iso.split('-').reverse().join('/') : ''; }
  function comSemana(iso){
    var t = new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long' });
    return t.charAt(0).toUpperCase() + t.slice(1) + ', ' + dataBR(iso);
  }

  /* seletor: devolve { valor() -> {data, hora} | null, recarregar() } */
  function seletor(container, aoMudar){
    var dias = [], escolha = null;
    container.classList.add('ag-seletor');
    container.innerHTML = '<label class="at-campo">Dia da visita<select></select></label>' +
      '<div class="ag-horas" role="group" aria-label="Horário da visita"></div><p class="ag-aviso" role="status"></p>';
    var select = container.querySelector('select'), horas = container.querySelector('.ag-horas'), aviso = container.querySelector('.ag-aviso');

    function escolher(hora){
      escolha = hora ? { data: select.value, hora: hora } : null;
      horas.querySelectorAll('button').forEach(function(b){ b.setAttribute('aria-pressed', b.textContent === hora ? 'true' : 'false'); });
      if(aoMudar) aoMudar(escolha);
    }
    function desenharHoras(){
      horas.textContent = '';
      var dia = dias.find(function(d){ return d.data === select.value; });
      (dia ? dia.horarios : []).forEach(function(h){
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = h;
        b.addEventListener('click', function(){ escolher(h); });
        horas.appendChild(b);
      });
      escolher(null);
    }
    select.addEventListener('change', desenharHoras);

    function recarregar(){
      aviso.textContent = 'Carregando horários…';
      var anterior = select.value;
      return pedir('/horarios').then(function(r){
        dias = r.dias;
        select.textContent = '';
        dias.forEach(function(d){ select.add(new Option(comSemana(d.data), d.data)); });
        if(dias.some(function(d){ return d.data === anterior; })) select.value = anterior;
        aviso.textContent = dias.length ? '' : 'Não há horários livres no momento.';
        container.classList.remove('ag-fora');
        desenharHoras();
      }, function(){
        dias = [];
        container.classList.add('ag-fora');
        aviso.textContent = 'A agenda on-line não carregou. Você pode enviar o pedido mesmo assim: combinamos o horário pelo WhatsApp.';
        desenharHoras();
      });
    }
    return { valor: function(){ return escolha; }, foraDoAr: function(){ return container.classList.contains('ag-fora'); }, recarregar: recarregar };
  }

  window.Agenda = { pedir: pedir, seletor: seletor, dataBR: dataBR, comSemana: comSemana };
})();
