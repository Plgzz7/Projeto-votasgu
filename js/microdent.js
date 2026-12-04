(function(window){
  var produtos = [];
  function adicionar(nome, codigo, imagem, pagina, descricao, anvisa, semCodigo){
    produtos.push({
      nome: nome + ' Microdent',
      nomeCarrinho: nome + ' Microdent' + (!semCodigo ? ' — REF: ' + codigo : ''),
      codigo: semCodigo ? '' : codigo,
      id: codigo,
      imagem: 'img/produtos/microdent/sem-fundo/item_' + imagem + '_pagina_' + pagina + '.png',
      descricao: descricao,
      anvisa: anvisa,
      preco: 100,
      link: 'microdent.html?produto=' + encodeURIComponent(codigo)
    });
  }

  adicionar('Serra Óssea Sagital Fixação Rápida', 'HM040010', '071', '04', 'Serra para cortes em tecidos ósseos e cartilaginosos; cabeçote com oito posições e autoclavável a 135 °C.', '10309310013');
  adicionar('Perfurador Ósseo Canulado Standard', 'H10001', '098', '05', 'Perfurador canulado com rotação de 0 a 1.000 rpm, autoclavável a 135 °C.', '10309310010');
  adicionar('Perfurador Ósseo Canulado Line', 'H10002', '108', '05', 'Modelo Line do perfurador ósseo canulado.', '10309310010');
  adicionar('Perfurador Ósseo Canulado Master', 'H10003', '113', '05', 'Modelo Master do perfurador ósseo canulado.', '10309310010');
  adicionar('Perfurador Ósseo Canulado Duplo Standard', 'H10004', '172', '05', 'Perfurador canulado duplo com rotação de 0 a 1.000 rpm, autoclavável a 135 °C.', '10309310010');
  adicionar('Perfurador Ósseo Canulado Duplo Line', 'H10005', '123', '05', 'Modelo Line do perfurador ósseo canulado duplo.', '10309310010');
  adicionar('Perfurador Ósseo Canulado Duplo Master', 'H10006', '128', '05', 'Modelo Master do perfurador ósseo canulado duplo.', '10309310010');
  adicionar('Cabeçote Simples', 'H12000', '145', '05', 'Cabeçote opcional para perfuradores, abertura de 0 a 6,5 mm.');
  adicionar('Cabeçote Redutor com Mandril', 'H19000', '152', '05', 'Cabeçote opcional para perfuradores, abertura de 0 a 10 mm.');
  adicionar('Passador de Fios', 'H16000', '160', '05', 'Passador de fios opcional para perfuradores, abertura da pinça de 0,5 a 2 mm. Foto ilustrativa da família.', '');
  adicionar('Passador de Fios', 'H31000', '160', '05', 'Passador de fios opcional para perfuradores, abertura da pinça de 2 a 4 mm. Foto ilustrativa da família.', '');
  adicionar('Acople Rápido', 'H13000', '167', '05', 'Adaptador para brocas com engate rápido, opcional para perfuradores.');
  adicionar('Kit para Neurocirurgias', 'kit-neurocirurgias', '231', '06', 'Kit para procedimentos ósseos. A composição pode variar conforme o Drill escolhido; confirme os componentes no atendimento.', '10309310012 e 10309310014 (conforme componente)', true);
  adicionar('Kit para Cirurgias Buco-maxilo-faciais', 'kit-buco-maxilo-facial', '275', '06', 'Conjunto de micro serras para cirurgias buco-maxilo-faciais. Confirme a composição no atendimento.', '10309310012 e 10309310014 (conforme componente)', true);
  adicionar('Kit para Cirurgias de Coluna, Pés e Mãos', 'kit-coluna-pes-maos', '353', '07', 'Conjunto de pontas e equipamentos para procedimentos ortopédicos; a composição pode ser adaptada.', '10309310012 e 10309310014 (conforme componente)', true);
  adicionar('Kit Médico-Cirúrgico Completo', 'kit-medico-cirurgico-completo', '425', '09', 'Conjunto de equipamentos para cirurgias que envolvem cortes e perfurações ósseas. Confirme a composição no atendimento.', '10309310012 e 10309310014 (conforme componente)', true);
  adicionar('Drill Trépano Evolution', 'HM010000', '183', '06', 'Drill Trépano para kits médico-cirúrgicos, com acionamento progressivo por pedal.', '10309310012');
  adicionar('Drill Trépano Evolution Touch', 'HM020000', '188', '06', 'Drill Trépano para kits médico-cirúrgicos, com acionamento progressivo manual.', '10309310012');
  adicionar('Trépano', 'HM010200', '195', '06', 'Componente dos kits médico-cirúrgicos Microdent.', '10309310014');
  adicionar('Ponta Drill Média', 'HM011200', '202', '06', 'Ponta para os kits médico-cirúrgicos Microdent.', '10309310014');
  adicionar('Craniótomo com Protetor Pediátrico', 'HM010300', '211', '06', 'Craniótomo apresentado no catálogo com protetor pediátrico; confirme a composição no atendimento.', '10309310014');
  adicionar('Protetor Adulto para Craniótomo', 'HM010300-110', '218', '06', 'Protetor adulto para craniótomo.', '10309310014');
  adicionar('Refrigeração Pontas Drill', 'HM010400-140', '225', '06', 'Componente de refrigeração para pontas Drill.', '10309310014');
  adicionar('Micro Serra Buco Sagital Refrigeração', 'HM010501', '247', '06', 'Micro serra para o conjunto buco-maxilo-facial; velocidade de 25.000 cpm.', '10309310014');
  adicionar('Micro Serra Buco Reciprocante Refrigeração', 'HM010401', '255', '06', 'Micro serra para o conjunto buco-maxilo-facial; velocidade de 18.000 cpm.', '10309310014');
  adicionar('Micro Serra Buco Oscilatória Refrigeração', 'HM010601', '263', '06', 'Micro serra para o conjunto buco-maxilo-facial; velocidade de 25.000 cpm.', '10309310014');
  adicionar('Chave Micro Serra', 'HM010400-130', '270', '06', 'Chave para micro serra do conjunto buco-maxilo-facial.', '10309310014');
  adicionar('Ponta Drill Angular Multiplicadora', 'HM011500', '300', '07', 'Ponta angular multiplicadora para kits médico-cirúrgicos.', '10309310014');
  adicionar('Ponta Drill Multiplicadora Média', 'HM011400', '295', '07', 'Ponta multiplicadora média para kits médico-cirúrgicos.', '10309310014');
  adicionar('Ponta Drill', 'HM011100', '308', '07', 'Ponta Drill para kits médico-cirúrgicos.', '10309310014');
  adicionar('Ponta Drill Longa', 'HM011300', '315', '07', 'Ponta Drill longa para kits médico-cirúrgicos.', '10309310014');
  adicionar('Passador de Fio Drill', 'HM011900', '320', '07', 'Passador de fio para kits médico-cirúrgicos.', '10309310014');
  adicionar('Chave Mandril 04', 'HM010900-100', '327', '07', 'Chave de mandril para kits médico-cirúrgicos.', '10309310014');
  adicionar('Perfurador Drill', 'HM011000', '334', '07', 'Perfurador com mandril de abertura de 0 a 4 mm.', '10309310014');
  adicionar('Perfurador Drill Redução', 'HM010900', '339', '07', 'Perfurador redutor com mandril de abertura de 0 a 4 mm.', '10309310014');
  adicionar('Serra Sagital Média', 'HM010800', '348', '07', 'Serra sagital para kits médico-cirúrgicos.', '10309310014');
  adicionar('Pedal Pneumático', 'HM010700', '359', '07', 'Pedal para o Drill Trépano Evolution; não acompanha o modelo Evolution Touch.', '10309310014');

  [
    ['03013000009', 'Hudson 14 x 11-3 mm', '582'],
    ['03013000010', 'Hudson 13 x 9-3 mm', '587'],
    ['03013000001', 'Hudson 11 x 7-1 mm', '602'],
    ['03013000005', 'Smith 14 x 11-3 mm', '592'],
    ['03013000007', 'Smith 13 x 9-3 mm', '597'],
    ['03013000003', 'Smith 11 x 7-1 mm', '607']
  ].forEach(function(item){
    adicionar('Broca de Trepanação ' + item[1], item[0], item[2], '19', 'Fresa autobloqueável para perfuração e trepanação.', '10309310063');
  });

  [
    ['01', 'MCS1', '724', '4,3 x 4 x 0,6 mm', '26'],
    ['02', 'MCS1L', '728', '4,3 x 4 x 0,5 mm', '26'],
    ['03', 'MCS1R', '732', '4,3 x 4 x 0,5 mm', '26'],
    ['04', 'MCS2', '715', '4 x 4,5 a 10 x 0,6 mm', '26'],
    ['05', 'MCS3', '719', '2,7 x 4,5 x 0,6 mm', '26'],
    ['06', 'MCS4', '736', '4,5 x 7,4 x 0,8 mm', '26'],
    ['07', 'MCS5', '740', '2,6 x 7,5 x 0,6 mm', '26'],
    ['08', 'MCS6', '744', '2,2 x 7 a 10 x 0,6 mm', '26'],
    ['09', 'MCS6L', '771', '2,2 x 19 x 0,6 mm', '27'],
    ['10', 'MCS6R', '787', '2,2 x 19 x 0,6 mm', '27'],
    ['11', 'MCC1', '775', '1,4 x 16,8 x 0,6 mm', '27'],
    ['12', 'MCC1L', '779', '1,4 x 10 x 0,6 mm', '27'],
    ['13', 'MCC1R', '783', '1,4 x 10 x 0,6 mm', '27'],
    ['14', 'MCC2', '749', '1,4 x 10 x 0,6 mm', '27'],
    ['15', 'MCC2L', '753', '1,4 x 10 x 0,6 mm', '27'],
    ['16', 'MCC2R', '757', '1,4 x 10 x 0,6 mm', '27'],
    ['17', 'MCI1', '761', '1,6 x 3 x 9 mm', '27'],
    ['18', 'MCI2', '767', '2 x 3 x 9 mm', '27']
  ].forEach(function(item){
    adicionar('Ponta Ultrassônica Ultramax ' + item[1], '320150000' + item[0], item[2], item[4], 'Ponta ultrassônica estéril para uso com equipamento médico de ultrassom. Dimensões: ' + item[3] + '.', '10309310066');
  });
  adicionar('Equipo de Irrigação Descartável Irrigamax MT1', '32016000001', '793', '28', 'Equipo para irrigação em procedimentos cirúrgicos. Dimensões: Ø 4,20 x 230 mm. Uso único; proibido reprocessar.', '10309319002');
  adicionar('Conjunto Instrumental ATM Arthromaxx MI-32011-2', '32011000002', '822', '29', 'Conjunto estéril para cirurgia de ATM, com guias de passagem de 1,5 mm. A foto mostra um dos instrumentos do conjunto. Os componentes são de uso único.', '10309310055');
  produtos[produtos.length - 1].avisoImagem = 'Foto de um dos instrumentos do conjunto.';

  window.MicrodentProdutos = produtos;
  var grupos = [];
  produtos.forEach(function(produto){
    var grupo = grupos.find(function(g){ return g.nome === produto.nome; });
    if(!grupo){
      grupo = { nome: produto.nome, variantes: [] };
      grupos.push(grupo);
    }
    grupo.variantes.push(produto);
  });
  window.MicrodentGrupos = grupos;

  function moeda(valor){
    return 'R$ ' + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function criar(tag, classe, texto){
    var el = document.createElement(tag);
    if(classe) el.className = classe;
    if(texto) el.textContent = texto;
    return el;
  }
  function whatsapp(produto){
    return 'https://wa.me/5521990434444?text=' + encodeURIComponent('Olá! Gostaria de comprar ' + produto.nomeCarrinho + '. O preço exibido é fictício; solicito confirmação do valor e da disponibilidade.');
  }
  function linkWhats(produto){
    var link = criar('a', 'btn btn-azul', 'Comprar');
    link.href = whatsapp(produto);
    link.target = '_blank';
    link.rel = 'noopener';
    return link;
  }
  function botaoCarrinho(produto){
    var botao = criar('button', 'btn btn-add-carrinho');
    botao.type = 'button';
    botao.dataset.produto = produto.nomeCarrinho;
    botao.dataset.preco = produto.preco;
    botao.setAttribute('aria-label', 'Adicionar ' + produto.nomeCarrinho + ' ao carrinho');
    botao.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 7H6"/></svg>';
    return botao;
  }
  var grade = document.querySelector('#produtos .prods');
  if(grade){
    grupos.forEach(function(grupo){
      var p = grupo.variantes[0];
      var card = criar('div', 'card');
      card.dataset.microdent = 'true';
      card.dataset.marca = 'microdent';
      var fotoLink = criar('a', 'card-link');
      fotoLink.href = p.link;
      var fotoBox = criar('div', 'img');
      var foto = criar('img');
      foto.src = p.imagem;
      foto.alt = p.nome;
      foto.loading = 'lazy';
      fotoBox.appendChild(foto);
      fotoLink.appendChild(fotoBox);
      card.appendChild(fotoLink);
      var info = criar('div', 'info');
      var titulo = criar('h3');
      var tituloLink = criar('a', 'card-link', p.nome);
      tituloLink.href = p.link;
      titulo.appendChild(tituloLink);
      info.appendChild(titulo);
      if(grupo.variantes.length > 1){
        info.appendChild(criar('span', 'parc', 'Escolha a referência na página do produto'));
      }else if(p.codigo){
        info.appendChild(criar('span', 'parc', 'REF: ' + p.codigo));
      }
      if(p.avisoImagem) info.appendChild(criar('span', 'parc', p.avisoImagem));
      var menorPreco = Math.min.apply(null, grupo.variantes.map(function(v){ return v.preco; }));
      info.appendChild(criar('span', 'por', (grupo.variantes.length > 1 ? 'A partir de ' : '') + moeda(menorPreco)));
      info.appendChild(criar('span', 'parc', 'Preço fictício para demonstração; consulte o valor real.'));
      var acoes = criar('div', 'acoes');
      if(grupo.variantes.length > 1){
        var opcoes = criar('a', 'btn btn-azul', 'Escolher referência');
        opcoes.href = p.link;
        acoes.appendChild(opcoes);
      }else{
        acoes.appendChild(linkWhats(p));
        acoes.appendChild(botaoCarrinho(p));
      }
      info.appendChild(acoes);
      card.appendChild(info);
      grade.appendChild(card);
    });
  }
  var detalhe = document.getElementById('microdentDetalhe');
  if(detalhe){
    var codigo = new URLSearchParams(window.location.search).get('produto');
    var produto = produtos.find(function(p){ return p.id === codigo; });
    if(!produto){
      var erro = document.getElementById('microdentErro');
      erro.hidden = false;
      return;
    }
    var acoesDetalhe = detalhe.querySelector('.compra-linha');
    var comprar = linkWhats(produto);
    var botao = botaoCarrinho(produto);
    acoesDetalhe.appendChild(comprar);
    acoesDetalhe.appendChild(botao);
    var grupo = grupos.find(function(g){ return g.variantes.indexOf(produto) !== -1; });
    var seletor = document.getElementById('microdentVariantes');
    if(grupo.variantes.length > 1){
      grupo.variantes.forEach(function(variante){
        var opcao = criar('option', '', variante.codigo + ' — ' + variante.descricao);
        opcao.value = variante.id;
        seletor.appendChild(opcao);
      });
      seletor.value = produto.id;
      document.getElementById('microdentVariantesCampo').hidden = false;
      seletor.addEventListener('change', function(){
        var selecionado = grupo.variantes.find(function(v){ return v.id === seletor.value; });
        if(!selecionado) return;
        preencher(selecionado);
        history.replaceState(null, '', selecionado.link);
        document.dispatchEvent(new CustomEvent('votasgu:produto-variante'));
      });
    }
    function preencher(p){
      document.title = p.nome + ' | Votasgu';
      document.getElementById('microdentNome').textContent = p.nome;
      document.getElementById('microdentBreadcrumb').textContent = p.nome;
      document.getElementById('microdentRef').textContent = p.codigo ? 'REF: ' + p.codigo : '';
      document.getElementById('microdentPreco').textContent = moeda(p.preco);
      document.getElementById('microdentParcela').textContent = moeda(p.preco / 5);
      document.getElementById('microdentDescricao').textContent = p.descricao;
      document.getElementById('microdentFichaRef').textContent = p.codigo ? 'Referência: ' + p.codigo : 'Linha Microdent';
      document.getElementById('microdentAnvisa').textContent = p.anvisa ? 'Registro ANVISA informado no catálogo: ' + p.anvisa : '';
      document.getElementById('microdentAvisoImagem').textContent = p.avisoImagem || '';
      var miniatura = detalhe.querySelector('.miniatura img');
      miniatura.src = p.imagem;
      miniatura.alt = p.nome;
      var zoom = detalhe.querySelector('.galeria-zoom');
      zoom.style.backgroundImage = 'url("' + p.imagem + '")';
      zoom.setAttribute('aria-label', p.nome);
      comprar.href = whatsapp(p);
      botao.dataset.produto = p.nomeCarrinho;
      botao.dataset.preco = p.preco;
      botao.setAttribute('aria-label', 'Adicionar ' + p.nomeCarrinho + ' ao carrinho');
    }
    preencher(produto);
    detalhe.hidden = false;
    document.getElementById('microdentAbas').hidden = false;
  }
})(window);
