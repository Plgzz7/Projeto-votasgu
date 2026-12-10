/*
 * Pop-up de identificação do cliente, usado na loja (ao finalizar a compra) e na assistência técnica.
 *  - um campo só para CPF ou CNPJ: o tipo é identificado e validado pelos dígitos (aceita o CNPJ novo, com letras)
 *  - CNPJ: Inscrição Estadual obrigatória (ou marcar "Isento") | CPF e CNPJ: e-mail obrigatório
 *  - endereço preenchido pelo CEP que o cliente já informou (ViaCEP; se falhar, BrasilAPI)
 * Nada é guardado no aparelho além do CEP: os dados seguem só na mensagem/solicitação.
 *
 * Na loja funciona sozinho: intercepta "Finalizar no WhatsApp" e "Comprar" e acrescenta os dados à mensagem.
 * Precisa ser carregado ANTES do whatsapp-popup.js.
 *
 * Em outras páginas:  DadosCliente.abrir({ cep, botao, aoConfirmar: function(dados){ ... } })
 *   aoConfirmar pode devolver uma Promise; se ela falhar, o erro aparece no pop-up.
 */
(function(){
  var CHAVE_CEP = 'votasguCep';
  var script = document.currentScript;
  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = new URL('../css/dados-cliente.css', script.src).href;
  document.head.appendChild(css);

  /* ---------- CPF / CNPJ ---------- */
  function limparDoc(v){ return (v || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14); }

  function digito(base, pesoMax){
    var peso = 2, soma = 0;
    for(var i = base.length - 1; i >= 0; i--){
      soma += (base.charCodeAt(i) - 48) * peso;
      peso = peso === pesoMax ? 2 : peso + 1;
    }
    var resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  }
  function identificar(doc){
    if(/^(.)\1*$/.test(doc)) return '';
    var tipo = /^\d{11}$/.test(doc) ? 'CPF' : /^[0-9A-Z]{12}\d{2}$/.test(doc) ? 'CNPJ' : '';
    if(!tipo) return '';
    var pesoMax = tipo === 'CPF' ? 11 : 9, base = doc.slice(0, -2);
    var d1 = digito(base, pesoMax), d2 = digito(base + d1, pesoMax);
    return doc.slice(-2) === '' + d1 + d2 ? tipo : '';
  }
  function formatarDoc(doc){
    var cnpj = doc.length > 11 || /[A-Z]/.test(doc);
    var partes = cnpj ? [[0, 2, ''], [2, 5, '.'], [5, 8, '.'], [8, 12, '/'], [12, 14, '-']] : [[0, 3, ''], [3, 6, '.'], [6, 9, '.'], [9, 11, '-']];
    return partes.map(function(p){ var t = doc.slice(p[0], p[1]); return t ? p[2] + t : ''; }).join('');
  }

  /* ---------- CEP -> endereço ---------- */
  function digitosCep(v){ return (v || '').replace(/\D/g, '').slice(0, 8); }
  function formatarCep(v){ var d = digitosCep(v); return d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d; }
  function lerCep(){ try{ return localStorage.getItem(CHAVE_CEP) || ''; }catch(e){ return ''; } }
  function salvarCep(cep){ try{ localStorage.setItem(CHAVE_CEP, formatarCep(cep)); }catch(e){ /* navegação privada */ } }

  function pedirJson(url){
    var corte = window.AbortController ? new AbortController() : null;
    var timer = corte && setTimeout(function(){ corte.abort(); }, 7000);
    return fetch(url, corte ? { signal: corte.signal } : {}).then(function(r){
      if(!r.ok && r.status !== 404) throw new Error('HTTP ' + r.status);
      return r.json().then(function(d){ return r.status === 404 ? { erro: true } : d; });
    }).finally(function(){ clearTimeout(timer); });
  }
  /* devolve { logradouro, bairro, cidade, uf } ou null quando o CEP não existe */
  function buscarEndereco(cep){
    var d = digitosCep(cep);
    return pedirJson('https://viacep.com.br/ws/' + d + '/json/').then(function(r){
      return r.erro ? null : { logradouro: r.logradouro || '', bairro: r.bairro || '', cidade: r.localidade || '', uf: r.uf || '' };
    }).catch(function(){
      return pedirJson('https://brasilapi.com.br/api/cep/v1/' + d).then(function(r){
        return r.erro ? null : { logradouro: r.street || '', bairro: r.neighborhood || '', cidade: r.city || '', uf: r.state || '' };
      });
    });
  }

  /* ---------- pop-up ---------- */
  var caixa, form, opcoes = {}, tipo = '', buscaAtual = 0, cepBuscado = '', focoAnterior = null;
  function campo(nome){ return form.elements[nome]; }
  function parte(nome){ return form.querySelector('[data-parte="' + nome + '"]'); }

  function construir(){
    caixa = document.createElement('div');
    caixa.className = 'dc-fundo';
    caixa.hidden = true;
    caixa.innerHTML =
      '<form class="dc-caixa" role="dialog" aria-modal="true" aria-labelledby="dcTitulo" novalidate>' +
        '<button type="button" class="dc-fechar" aria-label="Fechar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
        '<h3 id="dcTitulo">Identifique-se para continuar</h3>' +
        '<label class="dc-campo">CPF ou CNPJ <span class="dc-tipo" aria-live="polite"></span>' +
          '<input name="documento" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="18" placeholder="Digite o CPF ou o CNPJ"></label>' +
        '<div data-parte="resto" hidden>' +
          '<div data-parte="ie">' +
            '<label class="dc-campo">Inscrição Estadual (I.E.)<input name="ie" autocomplete="off" inputmode="numeric" maxlength="18"></label>' +
            '<label class="dc-marcar"><input type="checkbox" name="isento"> Empresa isenta de Inscrição Estadual</label>' +
          '</div>' +
          '<label class="dc-campo">E-mail<input name="email" type="email" autocomplete="email" maxlength="200" placeholder="voce@exemplo.com.br"></label>' +
          '<label class="dc-campo">CEP<input name="cep" inputmode="numeric" autocomplete="postal-code" maxlength="9" placeholder="00000-000"></label>' +
          '<p class="dc-endereco" aria-live="polite" hidden></p>' +
          '<div data-parte="manual" hidden>' +
            '<label class="dc-campo" data-campo="logradouro">Rua / avenida<input name="logradouro" autocomplete="address-line1" maxlength="120"></label>' +
            '<label class="dc-campo" data-campo="bairro">Bairro<input name="bairro" maxlength="80"></label>' +
            '<div class="dc-linha dc-linha-cidade">' +
              '<label class="dc-campo" data-campo="cidade">Cidade<input name="cidade" autocomplete="address-level2" maxlength="80"></label>' +
              '<label class="dc-campo" data-campo="uf">UF<input name="uf" autocomplete="address-level1" maxlength="2"></label>' +
            '</div>' +
          '</div>' +
          '<div class="dc-linha" data-parte="numero" hidden>' +
            '<label class="dc-campo">Número<input name="numero" autocomplete="off" maxlength="10" placeholder="Ex.: 227 ou S/N"></label>' +
            '<label class="dc-campo"><span>Complemento <small>(opcional)</small></span><input name="complemento" autocomplete="address-line2" maxlength="60"></label>' +
          '</div>' +
        '</div>' +
        '<p class="dc-erro" role="alert" hidden></p>' +
        '<button type="submit" class="btn btn-laranja dc-enviar"></button>' +
      '</form>';
    document.body.appendChild(caixa);
    form = caixa.querySelector('form');

    form.addEventListener('submit', confirmar);
    caixa.querySelector('.dc-fechar').addEventListener('click', fechar);
    caixa.addEventListener('mousedown', function(e){ if(e.target === caixa) fechar(); });
    document.addEventListener('keydown', function(e){
      if(caixa.hidden) return;
      if(e.key === 'Escape'){ e.stopPropagation(); fechar(); }
      if(e.key === 'Tab'){ /* mantém o foco dentro do pop-up */
        var f = Array.prototype.filter.call(caixa.querySelectorAll('button,input,a[href]'), function(el){ return el.offsetParent && !el.disabled; });
        if(!f.length) return;
        var ponta = e.shiftKey ? f[0] : f[f.length - 1];
        if(document.activeElement === ponta || !caixa.contains(document.activeElement)){ e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
      }
    }, true);

    form.addEventListener('input', function(e){
      e.target.classList.remove('dc-invalido');
      mostrarErro('');
      if(e.target.name === 'documento') aoDigitarDocumento();
      if(e.target.name === 'cep'){ campo('cep').value = formatarCep(campo('cep').value); atualizarEndereco(); }
      if(e.target.name === 'uf') e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
    });
    campo('isento').addEventListener('change', function(){
      campo('ie').disabled = this.checked;
      if(this.checked) campo('ie').value = '';
    });
  }

  function mostrarErro(msg, nome){
    var p = form.querySelector('.dc-erro');
    p.textContent = msg;
    p.hidden = !msg;
    if(nome){ campo(nome).classList.add('dc-invalido'); campo(nome).focus(); }
  }

  function aoDigitarDocumento(){
    var doc = limparDoc(campo('documento').value);
    campo('documento').value = formatarDoc(doc);
    tipo = identificar(doc);
    form.querySelector('.dc-tipo').textContent = tipo;
    if(doc.length === 14 && !tipo) mostrarErro('CNPJ inválido. Confira os números.');
    if(!tipo) return;
    parte('ie').hidden = tipo !== 'CNPJ';
    parte('resto').hidden = false;
    atualizarEndereco();
  }

  function mostrarCampos(nomes){
    parte('manual').hidden = !nomes.length;
    form.querySelectorAll('[data-campo]').forEach(function(el){ el.hidden = nomes.indexOf(el.dataset.campo) < 0; });
  }

  function atualizarEndereco(){
    var cep = digitosCep(campo('cep').value);
    if(cep === cepBuscado) return;
    cepBuscado = cep;
    var vez = ++buscaAtual;
    var aviso = form.querySelector('.dc-endereco');
    var nomes = ['logradouro', 'bairro', 'cidade', 'uf'];
    nomes.forEach(function(n){ campo(n).value = ''; });
    mostrarCampos([]);
    parte('numero').hidden = true;
    aviso.hidden = cep.length !== 8;
    if(cep.length !== 8) return;
    aviso.textContent = 'Buscando o endereço…';

    buscarEndereco(cep).then(function(e){
      if(vez !== buscaAtual) return;
      if(!e){
        aviso.textContent = 'CEP não encontrado. Confira os números.';
        return;
      }
      nomes.forEach(function(n){ campo(n).value = e[n]; });
      /* CEP único de cidade pequena não traz rua nem bairro: o cliente completa */
      mostrarCampos(nomes.filter(function(n){ return !e[n]; }));
      aviso.textContent = [e.logradouro, e.bairro, [e.cidade, e.uf].filter(Boolean).join(' - ')].filter(Boolean).join(', ');
      parte('numero').hidden = false;
      if(!campo('cep').readOnly) salvarCep(cep);
    }).catch(function(){
      if(vez !== buscaAtual) return;
      aviso.textContent = 'Não foi possível buscar o endereço agora. Preencha abaixo:';
      mostrarCampos(nomes);
      parte('numero').hidden = false;
    });
  }

  function valor(nome){ return campo(nome).value.trim(); }

  function confirmar(e){
    e.preventDefault();
    var doc = limparDoc(valor('documento'));
    if(!tipo) return mostrarErro(doc ? 'CPF ou CNPJ inválido. Confira os números.' : 'Digite o CPF ou o CNPJ.', 'documento');
    if(tipo === 'CNPJ' && !campo('isento').checked && valor('ie').replace(/\D/g, '').length < 8){
      return mostrarErro('Informe a Inscrição Estadual ou marque a opção de empresa isenta.', 'ie');
    }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor('email'))) return mostrarErro('Informe um e-mail válido.', 'email');
    if(digitosCep(valor('cep')).length !== 8) return mostrarErro('Informe o CEP com 8 números.', 'cep');
    if(parte('numero').hidden) return mostrarErro(form.querySelector('.dc-endereco').textContent, 'cep');
    var falta = ['logradouro', 'bairro', 'cidade', 'uf'].find(function(n){ return !valor(n); });
    if(falta) return mostrarErro('Complete o endereço.', falta);
    if(!valor('numero')) return mostrarErro('Informe o número do endereço (ou S/N).', 'numero');

    var dados = {
      tipo: tipo, documento: formatarDoc(doc),
      ie: tipo === 'CNPJ' ? (campo('isento').checked ? 'ISENTO' : valor('ie')) : '',
      email: valor('email'), cep: formatarCep(valor('cep')), cidade: valor('cidade'), uf: valor('uf')
    };
    dados.endereco = valor('logradouro') + ', ' + valor('numero') + (valor('complemento') ? ' - ' + valor('complemento') : '') +
      ', ' + valor('bairro') + ', ' + dados.cidade + ' - ' + dados.uf + ', CEP ' + dados.cep;

    var r = opcoes.aoConfirmar(dados);
    if(!r || !r.then) return fechar();
    var botao = form.querySelector('.dc-enviar');
    botao.disabled = true;
    botao.textContent = 'Enviando…';
    r.then(fechar, function(erro){ mostrarErro(erro.message); }).then(function(){
      botao.disabled = false;
      botao.textContent = opcoes.botao;
    });
  }

  function abrir(o){
    if(!caixa) construir();
    opcoes = o;
    opcoes.botao = o.botao || 'Continuar no WhatsApp';
    focoAnterior = document.activeElement;
    form.querySelector('.dc-enviar').textContent = opcoes.botao;
    mostrarErro('');
    campo('cep').readOnly = !!o.cepTravado;
    campo('cep').title = o.cepTravado ? 'O frete foi calculado para este CEP. Para trocar, calcule o frete de novo.' : '';
    campo('cep').value = formatarCep(o.cep || lerCep());
    if(tipo) atualizarEndereco();
    caixa.hidden = false;
    campo('documento').focus();
  }
  function fechar(){
    if(!caixa || caixa.hidden) return;
    caixa.hidden = true;
    if(focoAnterior && focoAnterior.focus) focoAnterior.focus();
  }

  function texto(d){
    return d.tipo + ': ' + d.documento + (d.ie ? '\nInscrição Estadual: ' + d.ie : '') + '\nE-mail: ' + d.email + '\nEndereço: ' + d.endereco;
  }

  window.DadosCliente = { abrir: abrir, fechar: fechar, texto: texto, lerCep: lerCep, salvarCep: salvarCep, formatarCep: formatarCep, buscarEndereco: buscarEndereco };

  /* ---------- loja: todo link de compra passa pelo pop-up ----------
     Roda depois do carrinho.js/produto.js, que montam a mensagem no próprio clique. */
  document.addEventListener('click', function(e){
    if(e.defaultPrevented || !e.target.closest) return;
    var link = e.target.closest('.carrinho-rodape a, .compra-linha a, .acoes a');
    if(!link || link.href.indexOf('https://wa.me/') !== 0) return;
    e.preventDefault();
    var url = new URL(link.href);
    var mensagem = url.searchParams.get('text') || '';
    var comFrete = mensagem.match(/\nFrete .*\(CEP (\d{5}-\d{3}), /); // frete já calculado: o CEP não pode mudar aqui
    abrir({
      cep: comFrete && comFrete[1],
      cepTravado: !!comFrete,
      aoConfirmar: function(d){
        var final = mensagem.replace(/(Frete: a calcular pela equipe)( \(CEP [^)]*\))?/, '$1 (CEP ' + d.cep + ')');
        var destino = url.origin + url.pathname + '?text=' + encodeURIComponent(final + '\n\nDados do cliente:\n' + texto(d));
        window.open(destino, '_blank', 'noopener');
        if(window.WhatsAppPopup) window.WhatsAppPopup.abrir(destino);
      }
    });
  });
})();
