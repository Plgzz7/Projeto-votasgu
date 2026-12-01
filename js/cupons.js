/*
 * Cupons de desconto do carrinho.
 *
 * Para criar um cupom, adicione uma linha em LISTA (o código sempre em MAIÚSCULAS):
 *   tipo:      'percentual' (ex.: 5 = 5% de desconto) ou 'fixo' (ex.: 50 = R$ 50,00 de desconto)
 *   valor:     número do desconto
 *   minimo:    (opcional) valor mínimo em produtos para o cupom valer
 *   validade:  (opcional) último dia de uso, no formato 'AAAA-MM-DD'
 *   ativo:     false desliga o cupom sem apagar
 *
 * O desconto vale sobre os produtos (não sobre o frete).
 * Atenção: este arquivo é público (qualquer pessoa pode abrir no navegador), então não use
 * cupons secretos aqui. O pedido é conferido pela equipe no WhatsApp antes do pagamento.
 */
(function(window){
  var LISTA = {
    'SAUDE5': { tipo: 'percentual', valor: 5, minimo: 300, descricao: '5% de desconto em compras acima de R$ 300,00' }
    // 'BEMVINDO10': { tipo: 'percentual', valor: 10, descricao: '10% de desconto na primeira compra' },
    // 'FRETE50':    { tipo: 'fixo', valor: 50, minimo: 500, validade: '2026-12-31', descricao: 'R$ 50,00 de desconto' }
  };

  var CHAVE = 'votasguCupom';

  function normalizar(codigo){
    return (codigo || '').toUpperCase().replace(/\s+/g, '');
  }

  function moeda(valor){
    return 'R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function hojeIso(){
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* resultado: { ok, codigo, cupom, desconto, rotulo, erro } */
  function validar(codigo, subtotal){
    codigo = normalizar(codigo);
    if(!codigo) return { ok: false, erro: 'Digite o código do cupom.' };
    var cupom = LISTA[codigo];
    if(!cupom || cupom.ativo === false) return { ok: false, codigo: codigo, erro: 'Cupom inválido ou inexistente.' };
    if(cupom.validade && hojeIso() > cupom.validade) return { ok: false, codigo: codigo, cupom: cupom, erro: 'Este cupom expirou.' };
    if(cupom.minimo && subtotal < cupom.minimo){
      return { ok: false, codigo: codigo, cupom: cupom, abaixoDoMinimo: true,
        erro: 'O cupom ' + codigo + ' vale para compras acima de ' + moeda(cupom.minimo) + '. Faltam ' + moeda(cupom.minimo - subtotal) + '.' };
    }
    var desconto = cupom.tipo === 'percentual' ? subtotal * cupom.valor / 100 : cupom.valor;
    desconto = Math.min(Math.round(desconto * 100) / 100, subtotal);
    var rotulo = cupom.tipo === 'percentual' ? cupom.valor + '% de desconto' : moeda(cupom.valor) + ' de desconto';
    return { ok: true, codigo: codigo, cupom: cupom, desconto: desconto, rotulo: rotulo };
  }

  window.Cupons = {
    validar: validar,
    normalizar: normalizar,
    ler: function(){ return localStorage.getItem(CHAVE) || ''; },
    salvar: function(codigo){ localStorage.setItem(CHAVE, normalizar(codigo)); },
    limpar: function(){ localStorage.removeItem(CHAVE); }
  };
})(window);
