/*
 * Área do administrador: login, visitas marcadas, troca de data e criação de links.
 * Os textos vêm de clientes: entram sempre por textContent, nunca como HTML.
 */
(function(){
  var CHAVE = 'votasguAdmin';
  var $ = function(id){ return document.getElementById(id); };
  var login = $('adLogin'), painel = $('adPainel'), novo = $('adNovo');

  function sessao(){ return sessionStorage.getItem(CHAVE) || ''; }
  function criar(tag, classe, texto){
    var el = document.createElement(tag);
    if(classe) el.className = classe;
    if(texto) el.textContent = texto;
    return el;
  }
  function botao(texto, aoClicar){
    var b = criar('button', 'ag-acao', texto);
    b.type = 'button';
    b.addEventListener('click', aoClicar);
    return b;
  }
  function erroEm(el, msg){ el.textContent = msg; el.hidden = !msg; }

  function mostrarLogin(msg){
    sessionStorage.removeItem(CHAVE);
    login.hidden = false;
    painel.hidden = true;
    $('adSair').hidden = true;
    erroEm(login.querySelector('.ag-erro'), msg || '');
  }
  function pedir(caminho, corpo){
    return Agenda.pedir(caminho, corpo, sessao()).catch(function(e){
      if(e.status === 401) mostrarLogin(e.message);
      throw e;
    });
  }
  function falhou(e){ erroEm($('adErro'), e.message); }

  /* ---------- links e WhatsApp ---------- */
  function linkDe(v){ return new URL('agendar.html?c=' + v.token, window.location.href).href; }
  function whatsDe(v, mensagem){
    var tel = (v.telefone || '').replace(/\D/g, '');
    if(tel && tel.length <= 11) tel = '55' + tel;
    var a = criar('a', 'ag-acao', tel ? 'Enviar no WhatsApp' : 'Escolher contato no WhatsApp');
    a.href = 'https://wa.me/' + tel + '?text=' + encodeURIComponent(mensagem);
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  }
  function convite(v){ return 'Olá, ' + v.nome + '! Escolha aqui o melhor horário para trazer seu equipamento ao laboratório da Votasgu: ' + linkDe(v); }
  function copiar(v){
    return botao('Copiar link', function(){
      var b = this;
      navigator.clipboard.writeText(linkDe(v)).then(function(){
        b.textContent = 'Link copiado';
        setTimeout(function(){ b.textContent = 'Copiar link'; }, 2000);
      }, function(){ window.prompt('Copie o link:', linkDe(v)); });
    });
  }

  /* ---------- lista ---------- */
  function cartao(v){
    var el = criar('article', 'ag-visita');
    var quando = criar('div', 'ag-quando');
    if(v.data){
      quando.appendChild(criar('b', '', v.hora));
      quando.appendChild(criar('span', '', Agenda.comSemana(v.data)));
    }else quando.appendChild(criar('span', '', 'Sem horário'));
    if(v.status === 'cancelado') quando.appendChild(criar('div', 'ag-erro', 'Cancelada'));
    el.appendChild(quando);

    var dados = criar('div', 'ag-dados');
    dados.appendChild(criar('strong', '', v.nome));
    [
      'Orçamento ' + v.numero,
      [v.equipamento, v.serie && 'Nº de série ' + v.serie].filter(Boolean).join(' · '),
      [v.servico, v.urgencia && v.urgencia !== 'Normal' && v.urgencia].filter(Boolean).join(' · '),
      v.defeito,
      [v.empresa, v.documento && 'CPF/CNPJ ' + v.documento, v.ie && 'I.E. ' + v.ie].filter(Boolean).join(' · '),
      [v.telefone, v.email].filter(Boolean).join(' · '),
      v.endereco
    ].filter(Boolean).forEach(function(t){ dados.appendChild(criar('div', '', t)); });
    el.appendChild(dados);

    var acoes = criar('div', 'ag-botoes');
    if(v.status === 'aguardando'){
      acoes.appendChild(copiar(v));
      acoes.appendChild(whatsDe(v, convite(v)));
    }else if(v.status === 'marcado' && v.telefone){
      acoes.appendChild(whatsDe(v, 'Olá, ' + v.nome + '! Sua visita ao laboratório da Votasgu está marcada para ' + Agenda.comSemana(v.data) + ', às ' + v.hora + '. Orçamento ' + v.numero + '.'));
    }
    acoes.appendChild(botao(v.status === 'marcado' ? 'Alterar data' : 'Marcar data', function(){ editar(el, v); }));
    if(v.status !== 'cancelado') acoes.appendChild(botao('Cancelar', function(){
      if(!window.confirm('Cancelar ' + (v.status === 'marcado' ? 'a visita' : 'o link') + ' de ' + v.nome + '?')) return;
      pedir('/admin/visitas/' + v.id, { cancelar: true }).then(carregar, falhou);
    }));
    el.appendChild(acoes);
    return el;
  }

  function editar(el, v){
    var aberto = el.querySelector('.ag-editar');
    if(aberto){ aberto.remove(); return; }
    var caixa = criar('div', 'ag-editar');
    var area = criar('div');
    var erro = criar('p', 'ag-erro');
    erro.hidden = true;
    var salvar = criar('button', 'btn btn-azul', 'Salvar nova data');
    salvar.type = 'button';
    caixa.append(area, erro, salvar);
    el.appendChild(caixa);
    var seletor = Agenda.seletor(area, function(){ erro.hidden = true; });
    seletor.recarregar();
    salvar.addEventListener('click', function(){
      var novaData = seletor.valor();
      if(!novaData) return erroEm(erro, 'Escolha um horário.');
      salvar.disabled = true;
      pedir('/admin/visitas/' + v.id, novaData).then(carregar, function(e){
        salvar.disabled = false;
        if(e.status === 409) seletor.recarregar();
        erroEm(erro, e.message);
      });
    });
  }

  function preencher(id, lista, vazio){
    var el = $(id);
    el.textContent = '';
    if(!lista.length) el.appendChild(criar('p', 'ag-vazio', vazio));
    lista.forEach(function(v){ el.appendChild(cartao(v)); });
  }

  function carregar(){
    return pedir('/admin/visitas').then(function(r){
      login.hidden = true;
      painel.hidden = false;
      $('adSair').hidden = false;
      erroEm($('adErro'), '');
      var proximas = r.visitas.filter(function(v){ return v.status === 'marcado' && v.data >= r.hoje; });
      $('adTotal').textContent = proximas.length ? '(' + proximas.length + ')' : '';
      preencher('adProximas', proximas, 'Nenhuma visita marcada.');
      preencher('adAguardando', r.visitas.filter(function(v){ return v.status === 'aguardando'; }), 'Nenhum link em aberto.');
      preencher('adAnteriores', r.visitas.filter(function(v){ return v.status === 'cancelado' || (v.status === 'marcado' && v.data < r.hoje); }).reverse(), 'Nada por aqui ainda.');
    });
  }

  /* ---------- formulários ---------- */
  login.addEventListener('submit', function(e){
    e.preventDefault();
    var b = login.querySelector('button');
    b.disabled = true;
    Agenda.pedir('/admin/login', { usuario: login.elements.usuario.value, senha: login.elements.senha.value }).then(function(r){
      sessionStorage.setItem(CHAVE, r.sessao);
      login.reset();
      return carregar();
    }).catch(function(erro){ erroEm(login.querySelector('.ag-erro'), erro.message); }).then(function(){ b.disabled = false; });
  });

  novo.addEventListener('submit', function(e){
    e.preventDefault();
    var c = novo.elements;
    pedir('/admin/links', { nome: c.nome.value, telefone: c.telefone.value, equipamento: c.equipamento.value }).then(function(v){
      novo.reset();
      var box = $('adLink');
      box.textContent = '';
      var campo = criar('input');
      campo.readOnly = true;
      campo.value = linkDe(v);
      campo.setAttribute('aria-label', 'Link de agendamento de ' + v.nome);
      box.append(campo, copiar(v), whatsDe(v, convite(v)));
      box.hidden = false;
      return carregar();
    }).catch(falhou);
  });

  $('adSair').addEventListener('click', function(){ mostrarLogin(); });

  if(sessao()) carregar().catch(function(e){ if(e.status !== 401) mostrarLogin(e.message); });
  else mostrarLogin();
})();
