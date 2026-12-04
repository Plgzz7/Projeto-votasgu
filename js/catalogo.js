/*
 * Catálogo de envio: peso e medidas de cada produto JÁ EMBALADO (como sai para a transportadora).
 *
 * A chave é exatamente o nome usado no botão de carrinho (atributo data-produto).
 * Unidades: peso em kg, medidas em cm (altura, largura, comprimento da caixa).
 *
 * grupo e categoria seguem o catálogo Nevoni (usados nos filtros da home):
 *   grupo:     'hospitalares' | 'farmaceuticos' | 'outros' (produtos que não estão no catálogo Nevoni)
 *   imagem:    foto do produto (caminho a partir da raiz do site), usada no carrinho
 *   categoria: 'aspiradores-cirurgicos' | 'aspirador-lipo' | 'aspirador-home-care' | 'serras' |
 *              'acessorios-aspiracao' | 'nebulizadores' | 'espacadores' | 'outros'
 *
 * IMPORTANTE: o frete só bate com o Melhor Envio se estes números forem os mesmos
 * que você digita no painel do Melhor Envio na hora de gerar a etiqueta.
 * Enquanto um produto tiver algum campo null, o site não calcula o frete dele e
 * orienta o cliente a pedir o valor pelo WhatsApp.
 *
 * Valores APROXIMADOS, pesquisados em lojas na internet (fonte ao lado de cada item).
 * Se puder, confira pesando e medindo a caixa real. Itens com null não foram encontrados.
 */
(function(window){
  /* raiz do site (pasta acima de js/), para montar o caminho das fotos em qualquer página */
  var script = document.currentScript;
  window.CatalogoRaiz = new URL('../', script ? script.src : window.location.href).href;

  window.Catalogo = {
    'Aspirador Cirúrgico a Vácuo 1001-PO':           { imagem: 'img/produtos/1001-po/1001-po.png', grupo: 'hospitalares', categoria: 'aspiradores-cirurgicos', ref: '1001PO',   peso: 6.8, altura: 30, largura: 36, comprimento: 46 }, // caixa 46x36x30 cm, 6,76 kg (Saúde Quickshop)
    'Aspirador Cirúrgico a Vácuo 3003POL':           { imagem: 'img/produtos/aspirador-3003pol/aspirador-3003pol-capa.png', grupo: 'hospitalares', categoria: 'aspirador-lipo', ref: '3003POL',  peso: 7.5, altura: 24, largura: 40, comprimento: 53 }, // caixa 53x40x24 cm (Amazon); aparelho 7,05 kg
    'Micro Aspirador Nevoni':                        { imagem: 'img/produtos/micro-aspirador-nevoni/micro-aspirador-nevoni.png', grupo: 'hospitalares', categoria: 'aspirador-home-care', ref: '5005BR',   peso: 2.4, altura: 23, largura: 30, comprimento: 40 }, // caixa 40x30x23 cm, 2,36 kg (Saúde Quickshop)
    'Serra de Gesso Nevoni':                         { imagem: 'img/produtos/serra-de-gesso/serra-de-gesso-capa.png', grupo: 'hospitalares', categoria: 'serras', ref: 'SER-5017', peso: 2.0, altura: 21, largura: 16, comprimento: 39 }, // caixa 21x16x39 cm, 2 kg bruto (Magazine Médica)
    'Inalador Nevoni Inalex Mini':                   { imagem: 'img/produtos/inalador-inalex-mini/inalador-inalex-mini-capa.png', grupo: 'farmaceuticos', categoria: 'nebulizadores', ref: 'IN103',    peso: 0.5, altura: 9, largura: 14, comprimento: 14 }, // caixa 14,3x13,7x8,9 cm (Amazon); peso aproximado com acessórios
    'Espaçador Valvulado Nevoni':                    { imagem: 'img/produtos/espacador-nevoni/espacador-nevoni-capa.png', grupo: 'farmaceuticos', categoria: 'espacadores', ref: 'ES101',    peso: null, altura: null, largura: null, comprimento: null },
    'Termômetro Digital Nevoni':                     { imagem: 'img/produtos/termometro-digital/termometro-digital-capa.png', grupo: 'outros', categoria: 'outros', ref: 'TD101',    peso: null, altura: null, largura: null, comprimento: null },
    'Pedal de Pé Preto Nevoni':                      { imagem: 'img/produtos/pedal-nevoni/pedal-nevoni.png', grupo: 'hospitalares', categoria: 'acessorios-aspiracao', ref: 'PED-1001', peso: 0.5, altura: 7, largura: 11, comprimento: 28 }, // pedal Nevoni 5x7x28 cm, 0,5 kg (OnlineHarmony); largura ajustada ao mínimo dos Correios
    'Frasco Coletor Nevoni 2500ml':                  { imagem: 'img/produtos/frasco-coletor-nevoni/frasco-coletor-nevoni-capa.png', grupo: 'hospitalares', categoria: 'acessorios-aspiracao', ref: 'FRC-6001', peso: 0.5, altura: 15, largura: 15, comprimento: 30 }, // aproximado pelo frasco Nevoni 3,25 L: 15x15x30 cm, 0,5 kg (OnlineHarmony)
    'Politriz de Bancada Nevoni':                    { imagem: 'img/produtos/politriz-nevoni/politriz-nevoni-capa.png', grupo: 'outros', categoria: 'outros', ref: 'PZ101',    peso: 9.5, altura: 17, largura: 24, comprimento: 39 }, // caixa 39x24x17 cm (Amazon); aparelho 8,9 kg (loja Nevoni)
    'Inalador Nevoni — linha clínica de alto fluxo': { grupo: 'farmaceuticos', categoria: 'nebulizadores', ref: 'INA-4090', peso: null, altura: null, largura: null, comprimento: null },
    'Maca Hospitalar Ecoline':                       { grupo: 'outros', categoria: 'outros', ref: 'MAC-3010', peso: null, altura: null, largura: null, comprimento: null },
    'Autoclave de Bancada MM Capellaro':             { grupo: 'outros', categoria: 'outros', ref: 'AUT-6021', peso: 22.0, altura: 40, largura: 44.5, comprimento: 57.3 }, // considerando o modelo 12 L analógico: caixa 57,3x44,5x40 cm, 22 kg (Saúde Quickshop)
    'Seladora MM Capellaro':                         { grupo: 'outros', categoria: 'outros', ref: 'SEL-7008', peso: null, altura: null, largura: null, comprimento: null }
  };
  (window.MicrodentProdutos || []).forEach(function(produto){
    window.Catalogo[produto.nomeCarrinho] = {
      imagem: produto.imagem, grupo: 'microdent', categoria: 'microdent', ref: produto.codigo,
      peso: null, altura: null, largura: null, comprimento: null, precoFicticio: true
    };
  });
})(window);
