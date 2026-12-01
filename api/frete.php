<?php
/*
 * Cotação de frete no Melhor Envio.
 * Recebe do site: { "cep": "00000000", "itens": [ { ref, nome, qtd, preco, peso, altura, largura, comprimento } ] }
 * Devolve:        { "opcoes": [ { id, nome, empresa, valor, prazo } ] }  ou  { "erro": "mensagem" }
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function responder($dados, $status = 200) {
    http_response_code($status);
    echo json_encode($dados, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responder(['erro' => 'Método não permitido.'], 405);
}

$arquivoConfig = __DIR__ . '/config.php';
if (!is_file($arquivoConfig)) {
    responder(['erro' => 'Cálculo de frete ainda não configurado. Fale com a gente no WhatsApp.'], 500);
}
$config = require $arquivoConfig;
if (empty($config['token']) || $config['token'] === 'COLE_O_TOKEN_AQUI') {
    responder(['erro' => 'Cálculo de frete ainda não configurado. Fale com a gente no WhatsApp.'], 500);
}

$entrada = json_decode(file_get_contents('php://input'), true);
$cep = preg_replace('/\D/', '', $entrada['cep'] ?? '');
$itens = $entrada['itens'] ?? [];

if (strlen($cep) !== 8) {
    responder(['erro' => 'Digite um CEP válido com 8 números.'], 400);
}
if (!is_array($itens) || count($itens) === 0 || count($itens) > 50) {
    responder(['erro' => 'Carrinho inválido.'], 400);
}

$produtos = [];
foreach ($itens as $i => $item) {
    $peso = (float)($item['peso'] ?? 0);
    $altura = (float)($item['altura'] ?? 0);
    $largura = (float)($item['largura'] ?? 0);
    $comprimento = (float)($item['comprimento'] ?? 0);
    $qtd = (int)($item['qtd'] ?? 0);
    $preco = (float)($item['preco'] ?? 0);
    if ($peso <= 0 || $peso > 1000 || $altura <= 0 || $largura <= 0 || $comprimento <= 0 || $qtd < 1 || $qtd > 99) {
        responder(['erro' => 'Não foi possível calcular o frete deste produto. Fale com a gente no WhatsApp.'], 400);
    }
    $produtos[] = [
        'id' => substr((string)($item['ref'] ?? ('item' . $i)), 0, 40),
        'width' => $largura,
        'height' => $altura,
        'length' => $comprimento,
        'weight' => $peso,
        'insurance_value' => !empty($config['usar_valor_segurado']) ? round($preco, 2) : 0,
        'quantity' => $qtd,
    ];
}

$corpo = [
    'from' => ['postal_code' => preg_replace('/\D/', '', $config['cep_origem'])],
    'to' => ['postal_code' => $cep],
    'products' => $produtos,
    'options' => [
        'receipt' => !empty($config['aviso_recebimento']),
        'own_hand' => !empty($config['mao_propria']),
    ],
];
if (!empty($config['servicos'])) {
    $corpo['services'] = $config['servicos'];
}

$base = ($config['ambiente'] ?? 'sandbox') === 'producao'
    ? 'https://melhorenvio.com.br'
    : 'https://sandbox.melhorenvio.com.br';

$ch = curl_init($base . '/api/v2/me/shipment/calculate');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 20,
    CURLOPT_HTTPHEADER => [
        'Accept: application/json',
        'Content-Type: application/json',
        'Authorization: Bearer ' . $config['token'],
        'User-Agent: ' . ($config['user_agent'] ?? 'Votasgu Loja'),
    ],
    CURLOPT_POSTFIELDS => json_encode($corpo),
]);
$resposta = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($resposta === false || $status < 200 || $status >= 300) {
    error_log('Melhor Envio: HTTP ' . $status . ' - ' . substr((string)$resposta, 0, 500));
    responder(['erro' => 'Não foi possível calcular o frete agora. Tente novamente ou fale com a gente no WhatsApp.'], 502);
}

$servicos = json_decode($resposta, true);
if (!is_array($servicos)) {
    responder(['erro' => 'Não foi possível calcular o frete agora. Tente novamente ou fale com a gente no WhatsApp.'], 502);
}

$diasManuseio = (int)($config['dias_manuseio'] ?? 0);
$opcoes = [];
foreach ($servicos as $s) {
    // serviços que não atendem o CEP/medidas vêm com "error" e sem preço
    if (!empty($s['error']) || !isset($s['price'])) continue;
    $opcoes[] = [
        'id' => $s['id'],
        'nome' => $s['name'] ?? '',
        'empresa' => $s['company']['name'] ?? '',
        'valor' => round((float)$s['price'], 2),
        // mesmo prazo que a calculadora do Melhor Envio exibe (início da faixa de entrega)
        'prazo' => (int)($s['delivery_range']['min'] ?? $s['delivery_time'] ?? 0) + $diasManuseio,
    ];
}
// mais barato primeiro; empate no preço -> menor prazo
usort($opcoes, function ($a, $b) {
    return [$a['valor'], $a['prazo']] <=> [$b['valor'], $b['prazo']];
});

// transportadoras com vários serviços (ex.: Jadlog .Package e .Com) aparecem uma vez só, pelo menor preço
$agrupar = $config['agrupar_transportadoras'] ?? ['Jadlog'];
$vistas = [];
$opcoes = array_values(array_filter($opcoes, function ($o) use ($agrupar, &$vistas) {
    if (!in_array($o['empresa'], $agrupar, true)) return true;
    if (isset($vistas[$o['empresa']])) return false;
    $vistas[$o['empresa']] = true;
    return true;
}));

// opcional: mostrar só a opção mais barata
if (!empty($config['somente_mais_barato']) && count($opcoes) > 1) {
    $opcoes = [$opcoes[0]];
}

responder(['opcoes' => $opcoes]);
