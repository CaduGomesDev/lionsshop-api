import request from 'supertest';
import { startTestApp } from '../helpers/test-app';

let ctx: Awaited<ReturnType<typeof startTestApp>>;
let api: ReturnType<typeof request>;

beforeAll(async () => {
  ctx = await startTestApp();
  api = request(ctx.app);
});
afterAll(async () => ctx.stop());
beforeEach(async () => ctx.reset());

async function cenario() {
  const p = (await api.post('/products').send({ name: 'Moletom', price: 200, stock: 5 })).body.id;
  const c = (await api.post('/customers').send({ name: 'Bruno', email: 'bruno@example.com', vip: true })).body.id;
  const proximoAno = new Date(Date.now() + 365 * 864e5).toISOString();
  await api.post('/coupons').send({ code: 'BLACKFRIDAY', discountPercent: 30, expiresAt: proximoAno });
  return { p, c };
}

it('POST /coupons cadastra e recusa duplicado ou inválido', async () => {
  const futuro = new Date(Date.now() + 864e5).toISOString();
  const res = await api.post('/coupons').send({ code: 'lions10', discountPercent: 10, expiresAt: futuro });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ code: 'LIONS10', discountPercent: 10 });
  expect((await api.post('/coupons').send({ code: 'LIONS10', discountPercent: 10, expiresAt: futuro })).status).toBe(409);
  expect((await api.post('/coupons').send({ code: 'X', discountPercent: 10 })).status).toBe(400);
});

it('pedido com cupom cadastrado + VIP, uso único por cliente', async () => {
  const { p, c } = await cenario();
  const pedido = { customerId: c, coupon: 'BLACKFRIDAY', items: [{ productId: p, quantity: 1 }] };

  const res = await api.post('/orders').send(pedido);
  expect(res.status).toBe(201);
  expect(res.body.total).toBe(133);

  const again = await api.post('/orders').send(pedido);
  expect(again.status).toBe(400);
  expect(again.body.error).toMatch(/já usou/);
});

it('PATCH /orders/:id/cancel devolve estoque e tira o pedido do faturamento', async () => {
  const { p, c } = await cenario();
  const { body: order } = await api.post('/orders').send({ customerId: c, items: [{ productId: p, quantity: 2 }] });

  const res = await api.patch(`/orders/${order.id}/cancel`);
  expect(res.body).toEqual({ id: order.id, status: 'CANCELADO' });
  expect((await api.get('/products')).body[0].stock).toBe(5);
  expect(await api.get('/reports/revenue').then((r) => r.body)).toEqual({ orders: 0, revenue: 0 });
  expect(ctx.emails.map((e) => e.subject)).toContain('Pedido cancelado');

  expect((await api.patch(`/orders/${order.id}/cancel`)).status).toBe(400);
});

it('não cancela pedido enviado', async () => {
  const { p, c } = await cenario();
  const { body: order } = await api.post('/orders').send({ customerId: c, items: [{ productId: p, quantity: 1 }] });
  await api.patch(`/orders/${order.id}/ship`);
  const res = await api.patch(`/orders/${order.id}/cancel`);
  expect(res.status).toBe(400);
  expect(res.body.error).toBe('Só pedidos pendentes podem ser cancelados');
});

it('GET /customers/:id/orders traz status e total, do mais recente para o mais antigo', async () => {
  const { p, c } = await cenario();
  const primeiro = (await api.post('/orders').send({ customerId: c, items: [{ productId: p, quantity: 1 }] })).body;
  const segundo = (await api.post('/orders').send({ customerId: c, items: [{ productId: p, quantity: 2 }] })).body;
  await api.patch(`/orders/${primeiro.id}/ship`);

  const res = await api.get(`/customers/${c}/orders`);
  expect(res.status).toBe(200);
  expect(res.body.map((o: any) => [o.id, o.status, o.total])).toEqual([
    [segundo.id, 'PENDENTE', 380],
    [primeiro.id, 'ENVIADO', 190],
  ]);
  expect((await api.get('/customers/000000000000000000000000/orders')).status).toBe(404);
});

it('id malformado responde 404 em vez de derrubar a API', async () => {
  expect((await api.get('/orders/abc')).status).toBe(404);
  expect((await api.patch('/orders/abc/cancel')).status).toBe(404);
});
