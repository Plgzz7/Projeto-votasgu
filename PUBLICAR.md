# Como publicar o site da Votasgu (GitHub Pages + Cloudflare)

São quatro etapas: **(A)** colocar o site no GitHub, **(B)** ligar o frete na Cloudflare, **(C)** conectar os dois
e **(D)** ligar a agenda da assistência técnica.
Tudo é gratuito.

> ⚠️ **Nunca envie o arquivo `api/config.php`** para o GitHub: ele tem o token do Melhor Envio.
> O arquivo `.gitignore` já impede isso; mesmo assim, confira no passo A4.

---

## A. Colocar o site no GitHub

1. Crie uma conta em **github.com** (se ainda não tiver).
2. Instale o **GitHub Desktop** (desktop.github.com) e entre com a sua conta.
3. No GitHub Desktop: **File › Add Local Repository…** › escolha a pasta **`votasgu-ecommerce`**.
   Ele vai dizer que a pasta ainda não é um repositório: clique em **create a repository**,
   dê o nome **`votasgu`** e clique em **Create Repository**.
4. **Confira a lista de arquivos** à esquerda: **`api/config.php` NÃO pode aparecer.**
   (Se aparecer, pare e não continue.)
5. Embaixo, à esquerda, escreva `Primeira versão do site` e clique em **Commit to main**.
6. Clique em **Publish repository**. **Desmarque "Keep this code private"** (o GitHub Pages
   gratuito exige repositório público) e clique em **Publish Repository**.
7. No site do GitHub, abra o repositório › **Settings › Pages**:
   - **Source:** *Deploy from a branch*
   - **Branch:** `main` e pasta `/ (root)` › **Save**
8. Em 1 a 2 minutos o site fica no ar em:
   - Loja: `https://SEU-USUARIO.github.io/votasgu/`
   - Assistência técnica: `https://SEU-USUARIO.github.io/votasgu/assistencia-tecnica/`

Neste ponto tudo funciona, **menos o cálculo de frete** (o GitHub não roda PHP). A compra pelo
WhatsApp funciona normalmente, com "frete a calcular pela equipe".

---

## B. Ligar o frete na Cloudflare

1. Crie uma conta em **dash.cloudflare.com**.
2. Menu **Workers & Pages › Create › Create Worker**. Nome: **`votasgu-frete`** › **Deploy**.
3. Clique em **Edit code**, apague o código de exemplo, cole **todo** o conteúdo do arquivo
   `cloudflare-worker/frete-worker.js` e clique em **Deploy**.
4. Volte ao Worker › **Settings › Variables and Secrets › Add**:
   | Nome | Tipo | Valor |
   |---|---|---|
   | `MELHOR_ENVIO_TOKEN` | **Secret** | o token do Melhor Envio (o mesmo do `api/config.php`) |
   | `ORIGENS_PERMITIDAS` | Text | `https://SEU-USUARIO.github.io` |

   Clique em **Deploy** para salvar.
5. Copie o endereço do Worker, que aparece no topo da página
   (algo como `https://votasgu-frete.SEU-USUARIO.workers.dev`).

---

## C. Conectar o site ao frete

1. Abra `js/frete.js` e cole o endereço do Worker em `endpointExterno`:
   ```js
   endpointExterno: 'https://votasgu-frete.SEU-USUARIO.workers.dev'
   ```
2. No GitHub Desktop: escreva `Liga o frete pela Cloudflare` › **Commit to main** › **Push origin**.
3. Em 1 a 2 minutos o frete real aparece no site publicado.

---

## D. Ligar a agenda da assistência técnica na Cloudflare

Enquanto esta parte não for feita, o site funciona, mas o número do orçamento é provisório,
os horários do laboratório não aparecem e a **Área restrita** não abre.

1. Em **dash.cloudflare.com**, abra **Storage & Databases › D1 SQL Database › Create**.
   Nome: **`votasgu-assistencia`** › **Create**. (Não precisa criar tabelas: elas são criadas sozinhas.)
2. **Workers & Pages › Create › Create Worker**. Nome: **`votasgu-assistencia`** › **Deploy**.
3. **Edit code** › apague o exemplo, cole **todo** o conteúdo de `cloudflare-worker/assistencia-worker.js` › **Deploy**.
4. No Worker › **Bindings › Add › D1 database**: nome da variável **`DB`**, banco **`votasgu-assistencia`**.
5. No Worker › **Settings › Variables and Secrets › Add**:
   | Nome | Tipo | Valor |
   |---|---|---|
   | `ADMIN_USUARIO` | **Secret** | o usuário do administrador |
   | `ADMIN_SENHA` | **Secret** | uma senha longa, que não seja usada em outro lugar |
   | `ORIGENS_PERMITIDAS` | Text | `https://plgzz7.github.io` |
   | `DIAS_FECHADOS` | Text (opcional) | dias sem laboratório, ex.: `2026-12-24,2026-12-31` |
6. Confira se o endereço do Worker é o mesmo que está em `assistencia-tecnica/js/agenda.js` (`SERVIDOR`).

A área do administrador fica em `.../assistencia-tecnica/admin.html` (link "Área restrita" no rodapé).
Horários: segunda a sexta, das 8h às 11h30 e das 13h às 17h30, de 30 em 30 minutos, um cliente por horário.
Para mudar, edite `TURNOS` no começo de `assistencia-worker.js` e publique o Worker de novo.

**Testar no computador:** rode `python3 servidor-local.py` e, em outro Terminal,
`node cloudflare-worker/assistencia-local.mjs` (login de teste: `admin` / `teste`).

---

## Para atualizar o site depois

Edite os arquivos normalmente › GitHub Desktop › escreva o que mudou › **Commit to main** › **Push origin**.

Os preços da linha Microdent em `js/microdent.js` são fictícios e estão identificados como tal.
Antes de publicar, cadastre os valores reais por produto, atualize os avisos de preço fictício
e revise as informações e disponibilidade com o fornecedor. Os produtos podem ser adicionados
ao carrinho; o frete exige peso e medidas reais das embalagens cadastrados no catálogo.

## Quando for para uma hospedagem com PHP (ex.: Hostinger)

Envie a pasta inteira (incluindo o `api/config.php`, direto pela hospedagem, nunca pelo GitHub)
e deixe `endpointExterno: ''` em `js/frete.js` — o site volta a usar o `api/frete.php`.
