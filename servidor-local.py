#!/usr/bin/env python3
"""
Servidor de TESTE para ver o site com o frete real do Melhor Envio no seu computador.

Uso (no Terminal, dentro da pasta votasgu-ecommerce):
    python3 servidor-local.py
e abra http://localhost:8000 no navegador (ou continue usando o Live Server do VS Code,
desde que este servidor esteja rodando). Para parar: Ctrl+C.

Ele serve os arquivos do site e responde em /api/frete.php com a mesma regra do
api/frete.php (que é o que roda na hospedagem de verdade), lendo o token de api/config.php.
Não precisa enviar este arquivo para a hospedagem.
"""
import json
import os
import re
import urllib.error
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PASTA = os.path.dirname(os.path.abspath(__file__))
PORTA = 8000


def ler_config():
    src = open(os.path.join(PASTA, 'api', 'config.php'), encoding='utf-8').read()

    def texto(chave, padrao=''):
        m = re.search(r"'%s'\s*=>\s*'([^']*)'" % chave, src)
        return m.group(1) if m else padrao

    def booleano(chave, padrao=False):
        m = re.search(r"'%s'\s*=>\s*(true|false)" % chave, src)
        return (m.group(1) == 'true') if m else padrao

    def numero(chave, padrao=0):
        m = re.search(r"'%s'\s*=>\s*(-?\d+)" % chave, src)
        return int(m.group(1)) if m else padrao

    m = re.search(r"'agrupar_transportadoras'\s*=>\s*\[([^\]]*)\]", src)
    agrupar = re.findall(r"'([^']+)'", m.group(1)) if m else ['Jadlog']
    return {
        'token': texto('token'),
        'ambiente': texto('ambiente', 'sandbox'),
        'cep_origem': re.sub(r'\D', '', texto('cep_origem')),
        'user_agent': texto('user_agent', 'Votasgu Loja'),
        'usar_valor_segurado': booleano('usar_valor_segurado'),
        'aviso_recebimento': booleano('aviso_recebimento'),
        'mao_propria': booleano('mao_propria'),
        'servicos': texto('servicos'),
        'dias_manuseio': numero('dias_manuseio'),
        'agrupar_transportadoras': agrupar,
        'somente_mais_barato': booleano('somente_mais_barato'),
    }


def cotar(entrada):
    config = ler_config()
    if not config['token'] or config['token'] == 'COLE_O_TOKEN_AQUI':
        return 500, {'erro': 'Cálculo de frete ainda não configurado.'}
    cep = re.sub(r'\D', '', str(entrada.get('cep', '')))
    itens = entrada.get('itens') or []
    if len(cep) != 8:
        return 400, {'erro': 'Digite um CEP válido com 8 números.'}
    produtos = []
    for i, item in enumerate(itens):
        produtos.append({
            'id': str(item.get('ref') or 'item%d' % i)[:40],
            'width': float(item['largura']), 'height': float(item['altura']),
            'length': float(item['comprimento']), 'weight': float(item['peso']),
            'insurance_value': round(float(item.get('preco', 0)), 2) if config['usar_valor_segurado'] else 0,
            'quantity': int(item['qtd']),
        })
    corpo = {
        'from': {'postal_code': config['cep_origem']}, 'to': {'postal_code': cep},
        'products': produtos,
        'options': {'receipt': config['aviso_recebimento'], 'own_hand': config['mao_propria']},
    }
    if config['servicos']:
        corpo['services'] = config['servicos']
    base = 'https://melhorenvio.com.br' if config['ambiente'] == 'producao' else 'https://sandbox.melhorenvio.com.br'
    req = urllib.request.Request(base + '/api/v2/me/shipment/calculate', data=json.dumps(corpo).encode(), method='POST', headers={
        'Accept': 'application/json', 'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + config['token'], 'User-Agent': config['user_agent'],
    })
    try:
        servicos = json.load(urllib.request.urlopen(req, timeout=20))
    except urllib.error.HTTPError as e:
        print('Melhor Envio respondeu HTTP', e.code, e.read()[:300])
        return 502, {'erro': 'Não foi possível calcular o frete agora.'}
    opcoes = []
    for s in servicos:
        if s.get('error') or 'price' not in s:
            continue
        prazo = (s.get('delivery_range') or {}).get('min') or s.get('delivery_time') or 0
        opcoes.append({'id': s['id'], 'nome': s.get('name', ''), 'empresa': (s.get('company') or {}).get('name', ''),
                       'valor': round(float(s['price']), 2), 'prazo': int(prazo) + config['dias_manuseio']})
    opcoes.sort(key=lambda o: (o['valor'], o['prazo']))
    vistas, filtradas = set(), []
    for o in opcoes:
        if o['empresa'] in config['agrupar_transportadoras']:
            if o['empresa'] in vistas:
                continue
            vistas.add(o['empresa'])
        filtradas.append(o)
    if config['somente_mais_barato'] and filtradas:
        filtradas = filtradas[:1]
    return 200, {'opcoes': filtradas}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=PASTA, **kwargs)

    def do_GET(self):
        if self.path.startswith('/api/config'):
            self.send_error(403)
            return
        super().do_GET()

    def _cors(self):
        # permite que o site aberto pelo Live Server (porta 5500) consulte este servidor
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_POST(self):
        if self.path.split('?')[0] != '/api/frete.php':
            self.send_error(404)
            return
        try:
            tamanho = int(self.headers.get('Content-Length', 0))
            status, dados = cotar(json.loads(self.rfile.read(tamanho) or b'{}'))
        except Exception as e:  # noqa: BLE001
            print('Erro:', e)
            status, dados = 400, {'erro': 'Não foi possível calcular o frete deste carrinho.'}
        corpo = json.dumps(dados, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(corpo)))
        self._cors()
        self.end_headers()
        self.wfile.write(corpo)


def ip_da_rede():
    import socket
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        return s.getsockname()[0]
    except OSError:
        return None


if __name__ == '__main__':
    print('Site com frete real em http://localhost:%d  (Ctrl+C para parar)' % PORTA)
    ip = ip_da_rede()
    if ip:
        print('No celular (mesmo Wi-Fi): http://%s:%d' % (ip, PORTA))
    # 0.0.0.0 = aceita acessos de outros aparelhos da mesma rede Wi-Fi (para testar no celular)
    ThreadingHTTPServer(('0.0.0.0', PORTA), Handler).serve_forever()
