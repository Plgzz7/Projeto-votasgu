<?php
/*
 * Copie este arquivo para "config.php" (na mesma pasta) e preencha o token.
 * NUNCA coloque o token em arquivos .js ou .html: eles são públicos.
 */
return [
    // Token gerado no painel do Melhor Envio:
    // Integrações > Permissões de acesso > Gerar novo token (marque "shipping-calculate").
    // Gere o token no MESMO ambiente escolhido abaixo (sandbox e produção têm tokens diferentes).
    'token' => 'eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJhdWQiOiIxIiwianRpIjoiYzUxYTExMjY5ZGQ1ZjRmNWE0MTg0NzE3NDY0OWEzMDk2OTcyODNkMDI1Yzc5OGYyOGRlMTJiZjQwOTI5YjEzMTdkM2FmODhkOGViNWZmYzUiLCJpYXQiOjE3OTYwNDgxNzAuMDI0MTY4LCJuYmYiOjE3OTYwNDgxNzAuMDI0MTcxLCJleHAiOjE4Mjc1ODQxNzAuMDA0OTgsInN1YiI6ImEzNTk3ZmM3LWMxMmMtNGJjOC1iY2VmLTg5MzFhYzVjOTM2YyIsInNjb3BlcyI6WyJjYXJ0LXJlYWQiLCJjYXJ0LXdyaXRlIiwiY29tcGFuaWVzLXJlYWQiLCJjb21wYW5pZXMtd3JpdGUiLCJjb3Vwb25zLXJlYWQiLCJjb3Vwb25zLXdyaXRlIiwibm90aWZpY2F0aW9ucy1yZWFkIiwib3JkZXJzLXJlYWQiLCJwcm9kdWN0cy1yZWFkIiwicHJvZHVjdHMtZGVzdHJveSIsInByb2R1Y3RzLXdyaXRlIiwicHVyY2hhc2VzLXJlYWQiLCJzaGlwcGluZy1jYWxjdWxhdGUiLCJzaGlwcGluZy1jYW5jZWwiLCJzaGlwcGluZy1jaGVja291dCIsInNoaXBwaW5nLWNvbXBhbmllcyIsInNoaXBwaW5nLWdlbmVyYXRlIiwic2hpcHBpbmctcHJldmlldyIsInNoaXBwaW5nLXByaW50Iiwic2hpcHBpbmctc2hhcmUiLCJzaGlwcGluZy10cmFja2luZyIsImVjb21tZXJjZS1zaGlwcGluZyIsInRyYW5zYWN0aW9ucy1yZWFkIiwidXNlcnMtcmVhZCIsInVzZXJzLXdyaXRlIiwid2ViaG9va3MtcmVhZCIsIndlYmhvb2tzLXdyaXRlIiwid2ViaG9va3MtZGVsZXRlIiwidGRlYWxlci13ZWJob29rIiwibWNwOnVzZSJdfQ.0Syz63hL1BqncSHRByyn4nfCQP2zDCQWbhep-m9hui09rZxK2tYctbQ6kADvjRmKsZZxa6RehA-oMoPJtwmKC8NnmGFhptIIyV-Yy2MWsO3TbAUTzVVjtZDpzdjOA3n2O962tgZ4yE8D0buZRLLMX1lV1VMGR3ho37yGE7MoSZ6uTBbpNq-0qBkmkDY2--Fb3wdr0ZPpHW9u9mc3O0ZFdV1sHY5MHom29pDMMwHjAuxx4jJdtKNuZaKNGu5Hya_tK4jS-78TkeTfnbBC3BWRGZnMuaK1tCoNn0bkIZDmPFk6yNr3EJrTr-VWFpfWaKEZ6CqPbkbIlKbeJp20ASvc3qhuM74Yrh9PqlrCYySlrGY14yOSHvTcJj8cbMBT6i4PHAHXTzEau5wnJ7_dUwPZJzFDi_ZmbqhiTfgqOPssYpcdtWLBo4TziYTcvTe1C4h7xig2DAOLPkzphbvjL8xubWEDihx_43l3rsd1HDOsKbgx4cBJmInbzgEiuvKXtSON-FpK35iZjhcxLYRIOU1guDYWUC-8uu6dPl9aJDYUH9-yzJd-OCcwotUUN1j2Ge3BDCNlb1WscG5J9XzViI3HynFLjrdeqJwrxM2rrTyZuh6-jybplx3U3oucTu0hJlzuHhlX8SX96lBlJaAbxhQtMZ2UJmQHsH4pO7iWttZ1MuY',

    // 'sandbox' para testes (sandbox.melhorenvio.com.br) ou 'producao' para valores reais.
    'ambiente' => 'producao',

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
    'servicos' => '1,2,3,4',

    // Dias úteis somados ao prazo da transportadora (tempo para separar e postar).
    'dias_manuseio' => 0,
];
