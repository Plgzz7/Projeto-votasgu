/* Página do link enviado pelo administrador: o cliente escolhe o dia e o horário da visita. */
(function(){
  var token = new URLSearchParams(window.location.search).get('c') || '';
  var titulo = document.getElementById('agTitulo'), texto = document.getElementById('agTexto');
  var form = document.getElementById('agForm'), whats = document.getElementById('agWhats');
  var erro = form.querySelector('.ag-erro'), botao = form.querySelector('button[type="submit"]');
  var caminho = '/agendar/' + encodeURIComponent(token);

  function finalizar(t, msg){
    titulo.textContent = t;
    texto.textContent = msg;
    form.hidden = true;
    whats.hidden = false;
  }
  function mostrar(v){
    if(v.status === 'marcado'){
      finalizar('Visita marcada', v.nome + ', esperamos você em ' + Agenda.comSemana(v.data) + ', às ' + v.hora + '. Orçamento ' + v.numero + '. Se precisar mudar o horário, fale com a nossa equipe.');
    }else if(v.status === 'cancelado'){
      finalizar('Visita cancelada', 'Fale com a nossa equipe para marcar um novo horário.');
    }else{
      texto.textContent = 'Olá, ' + v.nome + '! Escolha o melhor horário para trazer seu equipamento' + (v.equipamento ? ' (' + v.equipamento + ')' : '') + '.';
      form.hidden = false;
      seletor.recarregar();
    }
  }

  var seletor = Agenda.seletor(document.getElementById('agSeletor'), function(){ erro.hidden = true; });
  if(!token){ finalizar('Link incompleto', 'Abra o link exatamente como você recebeu ou fale com a nossa equipe.'); return; }
  Agenda.pedir(caminho).then(mostrar, function(e){ finalizar('Não foi possível abrir o agendamento', e.message); });

  form.addEventListener('submit', function(e){
    e.preventDefault();
    var v = seletor.valor();
    if(!v){ erro.textContent = 'Escolha um horário.'; erro.hidden = false; return; }
    botao.disabled = true;
    Agenda.pedir(caminho, v).then(mostrar, function(falha){
      return (falha.status === 409 ? seletor.recarregar() : Promise.resolve()).then(function(){
        erro.textContent = falha.message;
        erro.hidden = false;
      });
    }).then(function(){ botao.disabled = false; });
  });
})();
