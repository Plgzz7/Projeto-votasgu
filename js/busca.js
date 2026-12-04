(function(){

  /* catálogo de produtos usado pela busca em tempo real (caminhos relativos à raiz do site) */
  var PRODUTOS = [
    { nome: 'Inalador Nevoni Inalex Mini — silencioso e compacto', categoria: 'Linha Residencial Inaladores', codigo: 'IN103', preco: 299.00, link: 'residencial/inalador-nevoni-inalex-mini.html', imagem: 'img/produtos/inalador-inalex-mini/inalador-inalex-mini-capa.png' },
    { nome: 'Micro Aspirador Nevoni — portátil para home care', categoria: 'Linha Residencial Aspiradores', codigo: '5005BR', preco: 1090.00, link: 'residencial/micro-aspirador-nevoni.html', imagem: 'img/produtos/micro-aspirador-nevoni/micro-aspirador-nevoni.png' },
    { nome: 'Espaçador Valvulado Nevoni', categoria: 'Linha Residencial Inaladores', codigo: 'ES101', preco: 120.00, link: 'residencial/espacador-nevoni.html', imagem: 'img/produtos/espacador-nevoni/espacador-nevoni-capa.png' },
    { nome: 'Aspirador Cirúrgico a Vácuo 1001-PO', categoria: 'Linha Hospitalar Aspiradores', codigo: '1001PO', preco: 3000.00, link: 'hospitalar/aspirador-cirurgico-vacuo-1001po.html', imagem: 'img/produtos/1001-po/1001-po.png' },
    { nome: 'Pedal de Pé Preto Nevoni — acessório para aspiração', categoria: 'Linha Hospitalar Acessórios', codigo: 'PED-1001', preco: 250.00, link: 'hospitalar/pedal-de-pe-nevoni.html', imagem: 'img/produtos/pedal-nevoni/pedal-nevoni.png' },
    { nome: 'Frasco Coletor Nevoni 2500ml', categoria: 'Linha Hospitalar Acessórios', codigo: 'FRC-6001', preco: 150.00, link: 'hospitalar/frasco-coletor-nevoni.html', imagem: 'img/produtos/frasco-coletor-nevoni/frasco-coletor-nevoni-capa.png' },
    { nome: 'Serra de Gesso Nevoni — baixo ruído', categoria: 'Linha Clínica Serras de gesso', codigo: 'SER-5017', preco: 1549.00, link: 'clinica/serra-de-gesso-nevoni.html', imagem: 'img/produtos/serra-de-gesso/serra-de-gesso-capa.png' },
    { nome: 'Politriz de Bancada Nevoni', categoria: 'Linha Clínica', codigo: 'PZ101', preco: 750.00, link: 'clinica/politriz-de-bancada-nevoni.html', imagem: 'img/produtos/politriz-nevoni/politriz-nevoni-capa.png' },
    { nome: 'Termômetro Digital Nevoni', categoria: 'Linha Residencial', codigo: 'TD101', preco: 35.00, link: 'residencial/termometro-digital-nevoni.html', imagem: 'img/produtos/termometro-digital/termometro-digital-capa.png' },
    { nome: 'Aspirador Cirúrgico a Vácuo 3003POL', categoria: 'Linha Hospitalar Aspiradores', codigo: '3003POL', preco: 620.00, link: 'hospitalar/aspirador-cirurgico-vacuo-3003pol.html', imagem: 'img/produtos/aspirador-3003pol/aspirador-3003pol-capa.png' }
  ];

  if(window.MicrodentGrupos){
    window.MicrodentGrupos.forEach(function(grupo){
      var p = grupo.variantes[0];
      PRODUTOS.push({
        nome: p.nome, categoria: 'Microdent odontologia hospitalar',
        codigo: grupo.variantes.map(function(v){ return v.codigo; }).filter(Boolean).join(' '),
        preco: Math.min.apply(null, grupo.variantes.map(function(v){ return v.preco; })),
        link: p.link, imagem: p.imagem, precoFicticio: true, variantes: grupo.variantes
      });
    });
  }

  function normalizar(txt){
    return (txt || '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }

  PRODUTOS.forEach(function(p){
    var codigoSemSeparadores = (p.codigo || '').replace(/[\s-]/g, '');
    p._busca = normalizar(p.nome + ' ' + p.categoria + ' ' + (p.codigo || '') + ' ' + codigoSemSeparadores);
  });

  function escaparHtml(texto){
    var div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
  }

  function formatarMoeda(valor){
    return 'R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  var form = document.querySelector('.busca');
  if(!form) return;
  var input = form.querySelector('input');
  if(!input) return;

  /* descobre se a página atual está dentro de uma pasta de categoria, para montar os links/imagens corretamente */
  var segmentos = decodeURIComponent(window.location.pathname).split('/');
  var pastaAtual = segmentos.length > 1 ? segmentos[segmentos.length - 2] : '';
  var pastasDeCategoria = ['residencial', 'hospitalar', 'clinica', 'esterilizacao'];
  var prefixo = pastasDeCategoria.indexOf(pastaAtual) !== -1 ? '../' : '';

  var resultados = document.createElement('div');
  resultados.className = 'busca-resultados';
  resultados.id = 'buscaResultadosLista';
  resultados.setAttribute('role', 'listbox');
  resultados.hidden = true;
  form.appendChild(resultados);

  input.setAttribute('autocomplete', 'off');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', resultados.id);

  var indiceAtivo = -1;

  function fechar(){
    resultados.hidden = true;
    resultados.innerHTML = '';
    indiceAtivo = -1;
    input.removeAttribute('aria-activedescendant');
    input.setAttribute('aria-expanded', 'false');
  }

  function marcarAtivo(opcoes){
    opcoes.forEach(function(op, i){
      op.classList.toggle('ativo', i === indiceAtivo);
    });
    if(indiceAtivo > -1){
      input.setAttribute('aria-activedescendant', opcoes[indiceAtivo].id);
      opcoes[indiceAtivo].scrollIntoView({ block: 'nearest' });
    }else{
      input.removeAttribute('aria-activedescendant');
    }
  }

  function renderizar(lista, consulta){
    indiceAtivo = -1;

    if(!lista.length){
      resultados.innerHTML =
        '<div class="busca-vazio">' +
          '<p>Nenhum produto encontrado para "<b>' + escaparHtml(consulta) + '</b>".</p>' +
          '<a class="busca-whats" href="https://wa.me/5521990434444?text=' + encodeURIComponent('Olá! Estou procurando: ' + consulta) + '" target="_blank" rel="noopener">Perguntar no WhatsApp</a>' +
        '</div>';
      resultados.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      return;
    }

    var visiveis = lista.slice(0, 6);
    var html = visiveis.map(function(p, i){
      var variante = p.variantes && p.variantes.find(function(v){
        return v.codigo && normalizar(consulta) === normalizar(v.codigo);
      });
      var codigo = variante ? variante.codigo : p.codigo;
      var link = variante ? variante.link : p.link;
      var imagem = variante ? variante.imagem : p.imagem;
      var preco = variante ? variante.preco : p.preco;
      var imgHtml = imagem
        ? '<img src="' + prefixo + imagem + '" alt="">'
        : '<span class="busca-item-sem-foto"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg></span>';
      return (
        '<a class="busca-item" id="busca-item-' + i + '" role="option" href="' + prefixo + link + '">' +
          '<span class="busca-item-img">' + imgHtml + '</span>' +
          '<span class="busca-item-info">' +
            '<span class="busca-item-nome">' + escaparHtml(p.nome) + '</span>' +
            '<span class="busca-item-linha2">' +
              '<span class="busca-item-preco">' + (p.variantes && p.variantes.length > 1 && !variante ? 'A partir de ' : '') + formatarMoeda(preco) + (p.precoFicticio ? ' (fictício)' : '') + '</span>' +
              (codigo ? '<span class="busca-item-ref">REF: ' + escaparHtml(codigo) + '</span>' : '') +
            '</span>' +
          '</span>' +
        '</a>'
      );
    }).join('');

    if(lista.length > visiveis.length){
      html += '<div class="busca-mais">Mostrando ' + visiveis.length + ' de ' + lista.length + ' resultados — refine sua busca</div>';
    }

    resultados.innerHTML = html;
    resultados.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function atualizar(){
    var consulta = input.value;
    if(!consulta.trim()){
      fechar();
      return;
    }
    var q = normalizar(consulta);
    var encontrados = PRODUTOS.filter(function(p){ return p._busca.indexOf(q) !== -1; });
    renderizar(encontrados, consulta);
  }

  input.addEventListener('input', atualizar);
  input.addEventListener('focus', function(){
    if(input.value.trim()) atualizar();
  });

  input.addEventListener('keydown', function(e){
    var opcoes = resultados.querySelectorAll('.busca-item');
    if(!opcoes.length) return;

    if(e.key === 'ArrowDown'){
      e.preventDefault();
      indiceAtivo = (indiceAtivo + 1) % opcoes.length;
      marcarAtivo(opcoes);
    }else if(e.key === 'ArrowUp'){
      e.preventDefault();
      indiceAtivo = (indiceAtivo - 1 + opcoes.length) % opcoes.length;
      marcarAtivo(opcoes);
    }else if(e.key === 'Enter'){
      e.preventDefault();
      var alvo = indiceAtivo > -1 ? opcoes[indiceAtivo] : opcoes[0];
      if(alvo) window.location.href = alvo.getAttribute('href');
    }else if(e.key === 'Escape'){
      fechar();
      input.blur();
    }
  });

  form.addEventListener('submit', function(e){
    e.preventDefault();
    var primeira = resultados.querySelector('.busca-item');
    if(primeira) window.location.href = primeira.getAttribute('href');
  });

  document.addEventListener('click', function(e){
    if(!form.contains(e.target)) fechar();
  });

})();
