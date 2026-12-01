<?php
/*
 * Copie este arquivo para "config.php" (na mesma pasta) e preencha o token.
 * NUNCA coloque o token em arquivos .js ou .html: eles são públicos.
 */
return [
    // Token gerado no painel do Melhor Envio:
    // Integrações > Permissões de acesso > Gerar novo token (marque "shipping-calculate").
    // Gere o token no MESMO ambiente escolhido abaixo (sandbox e produção têm tokens diferentes).
    'token' => 'COLE_O_TOKEN_AQUI',

    // 'sandbox' para testes (sandbox.melhorenvio.com.br) ou 'producao' para valores reais.
    'ambiente' => 'sandbox',

    // Origem dos envios: R. das Rosas, 227 - Sl 305 - Vila Valqueire, Rio de Janeiro - RJ
    'cep_origem' => '21330680',

    // Contato exigido pelo Melhor Envio no cabeçalho User-Agent: "Nome da aplicação (email)".
    'user_agent' => 'Votasgu Loja (service@votasgu.com.br)',

    // Declarar o valor dos produtos no seguro? Muda o preço do frete.
    // Deixe igual ao que você usa no painel do Melhor Envio ao gerar a etiqueta.
    'usar_valor_segurado' => false,

    // Serviços adicionais (também mudam o preço). Deixe igual ao que você usa no painel.
    'aviso_recebimento' => false,
    'mao_propria' => false,

    // IDs dos serviços a oferecer, separados por vírgula (ex.: '1,2' = Correios PAC e SEDEX).
    // Vazio = todas as transportadoras habilitadas na sua conta.
    // 1 = Correios PAC, 2 = Correios SEDEX, 3 = Jadlog .Package, 4 = Jadlog .Com
    'servicos' => '1,2,3,4',

    // Dias úteis somados ao prazo da transportadora (tempo para separar e postar).
    'dias_manuseio' => 0,

    // Transportadoras que aparecem uma vez só (o serviço mais barato delas).
    'agrupar_transportadoras' => ['Jadlog'],

    // true = mostra só a opção mais barata. false = mostra todas para o cliente escolher.
    'somente_mais_barato' => false,
];
