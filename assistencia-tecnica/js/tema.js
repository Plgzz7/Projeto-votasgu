/*
 * Tema automático por horário (horário do aparelho do cliente):
 *   07h00 às 17h59 -> claro | 18h00 às 06h59 -> escuro
 * O cliente pode trocar pelo botão; a escolha vale até a próxima virada de horário
 * (às 7h ou às 18h) e depois volta ao automático.
 */
(function(){
  var CHAVE = 'votasgu-tema-escolha'; // { tema: 'claro'|'escuro', periodo: 'AAAA-MM-DD-dia'|'AAAA-MM-DD-noite' }
  var INICIO_DIA = 7, INICIO_NOITE = 18;

  localStorage.removeItem('votasgu-tema'); // escolha permanente da versão antiga

  function dois(n){ return (n < 10 ? '0' : '') + n; }

  /* identifica o período atual; a noite que passa da meia-noite pertence ao dia anterior */
  function periodoAtual(agora){
    agora = agora || new Date();
    var h = agora.getHours();
    var data = new Date(agora);
    if(h < INICIO_DIA) data.setDate(data.getDate() - 1);
    var chave = data.getFullYear() + '-' + dois(data.getMonth() + 1) + '-' + dois(data.getDate());
    var dia = h >= INICIO_DIA && h < INICIO_NOITE;
    return { id: chave + (dia ? '-dia' : '-noite'), tema: dia ? 'claro' : 'escuro' };
  }

  function lerEscolha(){
    try{ return JSON.parse(localStorage.getItem(CHAVE)); }catch(e){ return null; }
  }

  function temaDesejado(){
    var periodo = periodoAtual();
    var escolha = lerEscolha();
    if(escolha && escolha.periodo === periodo.id) return escolha.tema;
    return periodo.tema;
  }

  function aplicar(tema){
    if(tema === 'escuro') document.documentElement.setAttribute('data-tema', 'escuro');
    else document.documentElement.removeAttribute('data-tema');
  }

  aplicar(temaDesejado());

  /* página aberta na virada das 7h/18h: troca sozinho (respeitando a escolha do período) */
  setInterval(function(){ aplicar(temaDesejado()); }, 60000);

  document.addEventListener('DOMContentLoaded', function(){
    var btn = document.getElementById('btnTema');
    if(!btn) return;

    btn.addEventListener('click', function(){
      var novo = document.documentElement.getAttribute('data-tema') === 'escuro' ? 'claro' : 'escuro';
      aplicar(novo);
      localStorage.setItem(CHAVE, JSON.stringify({ tema: novo, periodo: periodoAtual().id }));
    });
  });
})();
