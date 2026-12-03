# LionsShop API

API de pedidos da LionsShop, a loja on-line de produtos para devs. Ela começou com tudo num único `app.ts` e eu reorganizei o projeto com DDD, separando os contextos de negócio, as camadas e os testes.

## Como rodar

Precisa de **Node.js 20+** e **Docker** (ou de um MongoDB no Atlas, com a URL em `MONGO_URL`).

```bash
npm install
cp .env.example .env
docker compose up -d   # MongoDB na porta 27017
npm run seed           # produtos, clientes e os cupons LIONS10 e BLACKFRIDAY
npm run dev            # http://localhost:3000
```

Para os testes não é preciso Docker, porque eles sobem um Mongo em memória:

```bash
npm test
```

O `requests.http` tem exemplos de todas as rotas.

## Estrutura

```
src/
├── modules/
│   ├── catalog/     produtos e estoque
│   ├── customers/   clientes (e-mail único, VIP)
│   ├── coupons/     cupons cadastrados
│   └── orders/      pedidos, cancelamento, faturamento
│       ├── domain/        entidades e regras (sem Express e sem Mongo)
│       ├── application/   casos de uso
│       └── infra/         repositório Mongo e rotas HTTP
├── shared/          erros do domínio, portas (Mailer, Clock), Mongo, tratamento de erro
├── container.ts     monta as dependências e injeta cada uma pelo construtor
├── app.ts           Express
└── main.ts          ponto de entrada
```

Todos os módulos seguem as mesmas três pastas. O domínio só conhece interfaces (`OrderRepository`, `Mailer`...), e as implementações concretas são ligadas em um único lugar, o `container.ts`. Por isso os testes unitários trocam o banco por repositórios em memória sem precisar mudar nenhuma linha dos casos de uso.

## Linguagem do domínio

| Termo | Significado |
| --- | --- |
| **Produto** | nome, preço e estoque; o estoque nunca fica negativo |
| **Cliente** | nome e e-mail único (sempre em minúsculas); pode ser **VIP** |
| **Cupom** | código, % de desconto e validade; cada cliente usa cada cupom uma vez |
| **Pedido** | pelo menos um item; nasce **PENDENTE** e vai para **ENVIADO** ou **CANCELADO** |
| **Total** | subtotal, depois o desconto do cupom, depois mais 5% se o cliente for VIP |
| **Faturamento** | soma do total dos pedidos que não foram cancelados |

## O que mudou

**Rotas novas**
- `PATCH /orders/:id/cancel` cancela um pedido. Só funciona se ele estiver pendente; os itens voltam ao estoque e o cliente recebe um e-mail.
- `POST /coupons` cadastra um cupom: `{ "code": "NATAL25", "discountPercent": 25, "expiresAt": "2026-12-25" }`.
- `GET /customers/:id/orders` lista os pedidos do cliente, do mais novo ao mais antigo, com status e total.

**Decisões que tomei pelo caminho**
- Escrevi os testes de integração (supertest) **antes** de mexer no código, em cima do `app.ts` original. Eles continuaram passando depois da refatoração, sem alterar nenhuma asserção.
- O relatório de faturamento recalculava o valor pelos itens e ignorava o BLACKFRIDAY e o desconto VIP. Passei a somar o total que o cliente realmente pagou.
- Se o pedido que usou um cupom for cancelado, o cliente pode usar o cupom de novo.
- Ao editar um cliente, o e-mail também é salvo em minúsculas e continua único (era um TODO no código antigo).
- Um id malformado na URL agora devolve 404, em vez de erro 500.
- Todas as mensagens de erro usam a chave `error` (antes havia `erro` e `error` misturados).
- No banco, o status continua numérico (1, 2, 3), então os dados que já existiam continuam valendo.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | API com recarga automática |
| `npm run build` / `npm start` | compila para `dist/` e roda |
| `npm run seed` | limpa o banco e cria os dados de exemplo |
| `npm test` | testes unitários e de integração |
