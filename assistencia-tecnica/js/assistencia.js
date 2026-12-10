/*
 * Página de Assistência Técnica:
 *  - revela as seções ao rolar e anima o contador "25 anos"
 *  - abas de equipamentos atendidos
 *  - cards de serviço que preenchem o formulário
 *  - formulário com prévia ao vivo da mensagem e envio pelo WhatsApp
 *  - visita ao laboratório com horário marcado (agenda.js)
 *  - no envio: pop-up de CPF/CNPJ (../js/dados-cliente.js), número de orçamento gerado pelo servidor
 *    e só então o botão do WhatsApp (o pop-up "Levando você até a Central de Vendas" do whatsapp-popup.js aparece no envio)
 */
(function(){
  var WHATSAPP = '5521990434444';
  var reduzirMovimento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- revelar ao rolar + contador ---------- */
  /* data-alvo = número final; data-decimais = casas decimais (ex.: 99,4) */
  function formatarNumero(valor, casas){
    return valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  }
  function animarContador(el){
    var alvo = parseFloat(el.dataset.alvo) || 0;
    var casas = parseInt(el.dataset.decimais || '0', 10);
    if(reduzirMovimento){ el.textContent = formatarNumero(alvo, casas); return; }
    var inicio = performance.now(), duracao = 1800;
    (function passo(agora){
      var p = Math.min((agora - inicio) / duracao, 1);
      var v = alvo * (1 - Math.pow(1 - p, 3));
      el.textContent = formatarNumero(casas ? v : Math.round(v), casas);
      if(p < 1) requestAnimationFrame(passo);
    })(inicio);
  }

  var revelar = document.querySelectorAll('.at-revelar');
  if('IntersectionObserver' in window && !reduzirMovimento){
    var obs = new IntersectionObserver(function(entradas){
      entradas.forEach(function(e){
        if(!e.isIntersecting) return;
        e.target.classList.add('visivel');
        e.target.querySelectorAll('.at-contador').forEach(function(c){
          if(!c.dataset.feito){ c.dataset.feito = '1'; animarContador(c); }
        });
        obs.unobserve(e.target);
      });
    }, { threshold: 0.12 });
    revelar.forEach(function(el){ obs.observe(el); });
  }else{
    revelar.forEach(function(el){ el.classList.add('visivel'); });
  }

  /* ---------- abas de equipamentos ---------- */
  var abas = document.querySelectorAll('.at-aba');
  abas.forEach(function(aba){
    aba.addEventListener('click', function(){
      abas.forEach(function(a){
        var ativa = a === aba;
        a.classList.toggle('ativa', ativa);
        a.setAttribute('aria-selected', ativa ? 'true' : 'false');
        var painel = document.getElementById(a.getAttribute('aria-controls'));
        painel.hidden = !ativa;
        painel.classList.remove('entrando');
        if(ativa){ void painel.offsetWidth; painel.classList.add('entrando'); }
      });
    });
  });

  /* ---------- formulário ---------- */
  var form = document.getElementById('atForm');
  if(!form) return;
  var campos = {
    tipo: document.getElementById('atTipo'),
    modelo: document.getElementById('atModelo'),
    serie: document.getElementById('atSerie'),
    defeito: document.getElementById('atDefeito'),
    nome: document.getElementById('atNome'),
    empresa: document.getElementById('atEmpresa'),
    cep: document.getElementById('atCep'),
    cidade: document.getElementById('atCidade'),
    telefone: document.getElementById('atTelefone'),
    data: document.getElementById('atData')
  };
  var previa = document.getElementById('atPrevia');
  var bolha = document.getElementById('atBolha');
  var enviar = document.getElementById('atEnviar');
  var erro = form.querySelector('.at-erro');
  var avisoUrgente = form.querySelector('.at-aviso-urgente');

  /* data mínima = hoje; hora da bolha */
  var hoje = new Date();
  function iso(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  campos.data.min = iso(hoje);
  document.getElementById('atHora').textContent = hoje.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  function radio(nome){
    var el = form.querySelector('input[name="' + nome + '"]:checked');
    return el ? el.value : '';
  }
  function dataBR(v){
    if(!v) return '';
    var p = v.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }
  function ou(valor, padrao){ return valor.trim() || padrao; }

  /* ---------- visita ao laboratório ---------- */
  var blocoContato = document.getElementById('atContato');
  var blocoVisita = document.getElementById('atVisita');
  var agenda = Agenda.seletor(blocoVisita, function(){ erro.hidden = true; atualizar(false); });
  var agendaCarregada = false;
  function querVisita(){ return radio('atendimento') === 'laboratorio'; }
  function alternarAtendimento(){
    blocoContato.hidden = querVisita();
    blocoVisita.hidden = !querVisita();
    if(querVisita() && !agendaCarregada){ agendaCarregada = true; agenda.recarregar(); }
  }

  /* ---------- CEP preenche a cidade (o mesmo CEP usado na loja) ---------- */
  function preencherCidade(){
    campos.cep.value = DadosCliente.formatarCep(campos.cep.value);
    var cep = campos.cep.value;
    if(cep.length !== 9) return;
    DadosCliente.salvarCep(cep);
    DadosCliente.buscarEndereco(cep).then(function(e){
      if(!e || campos.cep.value !== cep) return;
      campos.cidade.value = e.cidade + (e.bairro ? ' - ' + e.bairro : '');
      campos.cidade.classList.remove('invalido');
      atualizar(false);
    }).catch(function(){ /* sem internet para o CEP: o cliente digita a cidade */ });
  }
  campos.cep.addEventListener('input', preencherCidade);

  /* envio = { numero, dados, confirmada } só depois que o orçamento foi gerado; antes disso é a prévia */
  function montarMensagem(envio){
    var urgente = radio('urgencia').indexOf('URGENTE') === 0;
    var modelo = campos.modelo.value.trim();
    var contato = campos.data.value ? dataBR(campos.data.value) + ' (' + radio('turno') + ')' : 'A combinar (' + radio('turno') + ')';
    var linhas = [
      '*SOLICITAÇÃO DE ASSISTÊNCIA TÉCNICA — VOTASGU*',
      '*Orçamento:* ' + (envio ? envio.numero : '[gerado ao enviar]'),
      '',
      '*Serviço:* ' + radio('servico'),
      '*Prioridade:* ' + (urgente ? '🔴 ' : '') + radio('urgencia'),
      '*Equipamento:* ' + campos.tipo.value + (modelo ? ' — ' + modelo : ' — [marca e modelo]'),
      '*Número de série:* ' + ou(campos.serie.value, 'não informado'),
      '*Defeito / necessidade:* ' + ou(campos.defeito.value, '[descreva o que está acontecendo]'),
      '',
      '*Nome:* ' + ou(campos.nome.value, '[seu nome]')
    ];
    if(campos.empresa.value.trim()) linhas.push('*Clínica / empresa:* ' + campos.empresa.value.trim());
    linhas.push('*Cidade / bairro:* ' + ou(campos.cidade.value, '[cidade / bairro]'));
    if(campos.telefone.value.trim()) linhas.push('*WhatsApp:* ' + campos.telefone.value.trim());
    if(querVisita()){
      var v = agenda.valor();
      linhas.push('*Visita ao laboratório:* ' + (v ? Agenda.comSemana(v.data) + ', às ' + v.hora + (envio && !envio.confirmada ? ' (a confirmar)' : '') : 'horário a combinar'));
    }else{
      linhas.push('*Melhor dia para contato:* ' + contato);
    }
    if(envio) linhas.push('', DadosCliente.texto(envio.dados).replace(/^([^:\n]+:)/gm, '*$1*'));
    return linhas.join('\n');
  }

  /* prévia: *negrito* do WhatsApp vira <strong>, com o resto escapado */
  function escapar(t){ var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
  function atualizar(animar){
    previa.innerHTML = escapar(montarMensagem()).replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>');
    avisoUrgente.hidden = radio('urgencia').indexOf('URGENTE') !== 0;
    var servico = radio('servico');
    document.querySelectorAll('.at-servico').forEach(function(card){
      card.classList.toggle('escolhido', card.dataset.servico === servico);
    });
    if(animar && !reduzirMovimento){
      bolha.classList.remove('atualizada'); void bolha.offsetWidth; bolha.classList.add('atualizada');
    }
  }

  form.addEventListener('input', function(e){
    if(e.target.classList) e.target.classList.remove('invalido');
    erro.hidden = true;
    atualizar(false);
  });
  form.addEventListener('change', function(){ alternarAtendimento(); atualizar(true); });

  /* validação no envio: se faltar algo, não abre o WhatsApp */
  var obrigatorios = [
    [campos.modelo, 'Informe a marca e o modelo do equipamento.'],
    [campos.defeito, 'Conte o que está acontecendo com o equipamento.'],
    [campos.nome, 'Informe seu nome.'],
    [campos.cidade, 'Informe a cidade e o bairro.']
  ];
  enviar.addEventListener('click', function(e){
    e.preventDefault();
    for(var i = 0; i < obrigatorios.length; i++){
      var campo = obrigatorios[i][0];
      if(!campo.value.trim()){
        campo.classList.add('invalido');
        erro.textContent = obrigatorios[i][1];
        erro.hidden = false;
        campo.scrollIntoView({ behavior: reduzirMovimento ? 'auto' : 'smooth', block: 'center' });
        campo.focus({ preventScroll: true });
        return;
      }
    }
    if(querVisita() && !agenda.valor() && !agenda.foraDoAr()){
      erro.textContent = 'Escolha o dia e o horário da visita ao laboratório.';
      erro.hidden = false;
      blocoVisita.scrollIntoView({ behavior: reduzirMovimento ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    DadosCliente.abrir({ cep: campos.cep.value, botao: 'Gerar orçamento', aoConfirmar: gerarOrcamento });
  });

  /* ---------- gera o número e mostra o botão do WhatsApp ---------- */
  function gerarOrcamento(dados){
    var visita = querVisita() ? agenda.valor() : null;
    var pedido = {
      nome: campos.nome.value, telefone: campos.telefone.value, empresa: campos.empresa.value, cidade: campos.cidade.value,
      servico: radio('servico'), urgencia: radio('urgencia'), equipamento: campos.tipo.value + ' — ' + campos.modelo.value.trim(),
      serie: campos.serie.value, defeito: campos.defeito.value,
      documento: dados.documento, ie: dados.ie, email: dados.email, endereco: dados.endereco
    };
    if(visita){ pedido.data = visita.data; pedido.hora = visita.hora; }
    return Agenda.pedir('/solicitacoes', pedido).then(function(r){
      mostrarPronto({ numero: r.numero, dados: dados, confirmada: true }, visita);
      if(visita) agenda.recarregar();
    }, function(falha){
      if(falha.status && falha.status < 500){
        if(falha.status === 409) agenda.recarregar();
        throw falha;
      }
      /* servidor fora do ar: o cliente não fica sem atendimento; o número sai daqui e a equipe confirma a visita */
      var d = new Date();
      var sufixo = Math.random().toString(36).slice(2, 6).toUpperCase();
      mostrarPronto({ numero: 'AT-' + iso(d).replace(/-/g, '') + '-' + sufixo, dados: dados, confirmada: false }, visita);
    });
  }

  var pronto;
  function mostrarPronto(envio, visita){
    if(!pronto){
      pronto = document.createElement('div');
      pronto.className = 'ag-fundo';
      pronto.innerHTML = '<div class="ag-cartao ag-pronto" role="dialog" aria-modal="true" aria-labelledby="agProntoTitulo">' +
        '<h2 id="agProntoTitulo">Orçamento gerado</h2><span class="ag-numero"></span><p></p>' +
        '<a class="btn" target="_blank" rel="noopener">Enviar pelo WhatsApp</a><button type="button">Fechar</button></div>';
      document.body.appendChild(pronto);
      pronto.querySelector('button').addEventListener('click', function(){ pronto.hidden = true; });
      pronto.querySelector('a').addEventListener('click', function(){ pronto.hidden = true; });
      document.addEventListener('keydown', function(e){ if(e.key === 'Escape') pronto.hidden = true; });
    }
    pronto.querySelector('.ag-numero').textContent = envio.numero;
    pronto.querySelector('p').textContent = !visita ? 'Envie a mensagem para a nossa equipe continuar o atendimento.'
      : envio.confirmada ? 'Visita marcada para ' + Agenda.comSemana(visita.data) + ', às ' + visita.hora + '. Envie a mensagem para avisar a nossa equipe.'
      : 'A nossa equipe vai confirmar o horário da visita pelo WhatsApp.';
    var link = pronto.querySelector('a');
    link.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(montarMensagem(envio));
    pronto.hidden = false;
    setTimeout(function(){ link.focus(); }, 0); // depois que o pop-up de dados devolver o foco
  }

  /* ---------- cards de serviço: marcam no formulário e rolam até ele ---------- */
  var toast = document.createElement('div');
  toast.className = 'at-toast';
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  var timerToast;
  function mostrarToast(html){
    toast.innerHTML = html;
    toast.classList.add('mostrar');
    clearTimeout(timerToast);
    timerToast = setTimeout(function(){ toast.classList.remove('mostrar'); }, 3200);
  }

  document.querySelectorAll('[data-escolher]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var valor = btn.dataset.escolher;
      form.querySelectorAll('input[name="servico"]').forEach(function(r){ r.checked = r.value === valor; });
      atualizar(true);
      mostrarToast('<b>' + escapar(valor) + '</b> selecionado no pedido abaixo.');
      document.getElementById('agendamento').scrollIntoView({ behavior: reduzirMovimento ? 'auto' : 'smooth', block: 'start' });
      setTimeout(function(){ campos.modelo.focus({ preventScroll: true }); }, 700);
    });
  });

  campos.cep.value = DadosCliente.lerCep();
  alternarAtendimento(); // o navegador pode restaurar a opção marcada ao voltar para a página
  atualizar(false);
  preencherCidade();
})();
