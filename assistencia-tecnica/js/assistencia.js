/*
 * Página de Assistência Técnica:
 *  - revela as seções ao rolar e anima o contador "25 anos"
 *  - abas de equipamentos atendidos
 *  - cards de serviço que preenchem o formulário
 *  - formulário com prévia ao vivo da mensagem e envio pelo WhatsApp
 *    (o pop-up "Levando você até a Central de Vendas" do whatsapp-popup.js aparece no envio)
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
    defeito: document.getElementById('atDefeito'),
    nome: document.getElementById('atNome'),
    empresa: document.getElementById('atEmpresa'),
    cidade: document.getElementById('atCidade'),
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

  function montarMensagem(){
    var urgente = radio('urgencia').indexOf('URGENTE') === 0;
    var modelo = campos.modelo.value.trim();
    var contato = campos.data.value ? dataBR(campos.data.value) + ' (' + radio('turno') + ')' : 'A combinar (' + radio('turno') + ')';
    var linhas = [
      '*SOLICITAÇÃO DE ASSISTÊNCIA TÉCNICA — VOTASGU*',
      '',
      '*Serviço:* ' + radio('servico'),
      '*Prioridade:* ' + (urgente ? '🔴 ' : '') + radio('urgencia'),
      '*Equipamento:* ' + campos.tipo.value + (modelo ? ' — ' + modelo : ' — [marca e modelo]'),
      '*Defeito / necessidade:* ' + ou(campos.defeito.value, '[descreva o que está acontecendo]'),
      '',
      '*Nome:* ' + ou(campos.nome.value, '[seu nome]')
    ];
    if(campos.empresa.value.trim()) linhas.push('*Clínica / empresa:* ' + campos.empresa.value.trim());
    linhas.push('*Cidade / bairro:* ' + ou(campos.cidade.value, '[cidade / bairro]'));
    linhas.push('*Melhor dia para contato:* ' + contato);
    return linhas.join('\n');
  }

  /* prévia: *negrito* do WhatsApp vira <strong>, com o resto escapado */
  function escapar(t){ var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
  function atualizar(animar){
    previa.innerHTML = escapar(montarMensagem()).replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>');
    enviar.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(montarMensagem());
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
  form.addEventListener('change', function(){ atualizar(true); });

  /* validação no envio: se faltar algo, não abre o WhatsApp */
  var obrigatorios = [
    [campos.modelo, 'Informe a marca e o modelo do equipamento.'],
    [campos.defeito, 'Conte o que está acontecendo com o equipamento.'],
    [campos.nome, 'Informe seu nome.'],
    [campos.cidade, 'Informe a cidade e o bairro.']
  ];
  enviar.addEventListener('click', function(e){
    for(var i = 0; i < obrigatorios.length; i++){
      var campo = obrigatorios[i][0];
      if(!campo.value.trim()){
        e.preventDefault();
        campo.classList.add('invalido');
        erro.textContent = obrigatorios[i][1];
        erro.hidden = false;
        campo.scrollIntoView({ behavior: reduzirMovimento ? 'auto' : 'smooth', block: 'center' });
        campo.focus({ preventScroll: true });
        return;
      }
    }
    enviar.href = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(montarMensagem());
  });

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

  atualizar(false);
})();
