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

async function produto(price = 100, stock = 10, name = 'Caneca Dev') {
  const res = await api.post('/products').send({ name, price, stock });
  return res.body.id as string;
}
async function cliente(vip = false, email = 'ana@example.com') {
  const res = await api.post('/customers').send({ name: 'Ana', email, vip });
  return res.body.id as string;
}

describe('produtos', () => {
  it('cadastra, lista e busca por nome', async () => {
    const res = await api.post('/products').send({ name: 'Caneca Dev', price: 39.9, stock: 5 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Caneca Dev', price: 39.9, stock: 5 });

    await api.post('/products').send({ name: 'Camiseta', price: 79.9 });
    const todos = await api.get('/products');
    expect(todos.body).toHaveLength(2);
    expect(todos.body.find((p: any) => p.name === 'Camiseta').stock).toBe(0);

    const busca = await api.get('/products?q=caNEca');
    expect(busca.body.map((p: any) => p.name)).toEqual(['Caneca Dev']);
  });

  it('recusa produto sem nome ou com preço inválido', async () => {
    expect((await api.post('/products').send({ price: 10 })).status).toBe(400);
    expect((await api.post('/products').send({ name: 'X', price: 0 })).status).toBe(400);
  });

  it('ajusta o estoque, mas nunca deixa negativo', async () => {
    const id = await produto(10, 3);
    const ok = await api.patch(`/products/${id}/stock`).send({ quantity: -2 });
    expect(ok.body.stock).toBe(1);
    const neg = await api.patch(`/products/${id}/stock`).send({ quantity: -5 });
    expect(neg.status).toBe(400);
    expect((await api.patch(`/products/${id}/stock`).send({ quantity: 'a' })).status).toBe(400);
  });
});

describe('clientes', () => {
  it('cadastra com e-mail em minúsculas e busca', async () => {
    const res = await api.post('/customers').send({ name: 'Ana', email: 'ANA@Example.com', vip: true });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ email: 'ana@example.com', vip: true });
    const get = await api.get(`/customers/${res.body.id}`);
    expect(get.body).toMatchObject({ name: 'Ana', email: 'ana@example.com', vip: true });
  });

  it('não aceita e-mail repetido nem inválido', async () => {
    await cliente();
    expect((await api.post('/customers').send({ name: 'B', email: 'ana@example.com' })).status).toBe(409);
    expect((await api.post('/customers').send({ name: 'B', email: 'nao-e-email' })).status).toBe(400);
    expect((await api.post('/customers').send({ email: 'b@b.com' })).status).toBe(400);
  });

  it('atualiza nome e e-mail', async () => {
    const id = await cliente();
    const res = await api.put(`/customers/${id}`).send({ name: 'Ana Souza' });
    expect(res.body).toEqual({ ok: true });
    expect((await api.get(`/customers/${id}`)).body.name).toBe('Ana Souza');
    expect((await api.put(`/customers/${id}`).send({ email: 'x' })).status).toBe(400);
  });

  it('responde 404 para cliente que não existe', async () => {
    expect((await api.get('/customers/000000000000000000000000')).status).toBe(404);
  });
});

describe('pedidos', () => {
  it('cria pedido pendente, baixa o estoque e calcula o total', async () => {
    const p = await produto(100, 10);
    const c = await cliente();
    const res = await api.post('/orders').send({ customerId: c, items: [{ productId: p, quantity: 2 }] });
    expect(res.status).toBe(201);
    expect(res.body.total).toBe(200);
    expect(res.body.status).toBe(1);

    const estoque = (await api.get('/products')).body[0].stock;
    expect(estoque).toBe(8);

    const det = await api.get(`/orders/${res.body.id}`);
    expect(det.body).toMatchObject({ subtotal: 200, total: 200, status: 'PENDENTE' });
    expect(det.body.items[0]).toMatchObject({ name: 'Caneca Dev', price: 100, quantity: 2 });
  });

  it('aplica desconto VIP de 5% sobre o total', async () => {
    const p = await produto(100, 10);
    const c = await cliente(true);
    const res = await api.post('/orders').send({ customerId: c, items: [{ productId: p, quantity: 1 }] });
    expect(res.body.total).toBe(95);
  });

  it('recusa pedido vazio, quantidade inválida e falta de estoque', async () => {
    const p = await produto(100, 1);
    const c = await cliente();
    expect((await api.post('/orders').send({ customerId: c, items: [] })).status).toBe(400);
    expect((await api.post('/orders').send({ items: [{ productId: p, quantity: 1 }] })).status).toBe(400);
    expect((await api.post('/orders').send({ customerId: c, items: [{ productId: p, quantity: 0 }] })).status).toBe(400);
    expect((await api.post('/orders').send({ customerId: c, items: [{ productId: p, quantity: 2 }] })).status).toBe(400);
  });

  it('lista os pedidos com status por extenso', async () => {
    const p = await produto();
    const c = await cliente();
    await api.post('/orders').send({ customerId: c, items: [{ productId: p, quantity: 1 }] });
    const res = await api.get('/orders');
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ total: 100, status: 'PENDENTE' });
  });

  it('envia só pedidos pendentes', async () => {
    const p = await produto();
    const c = await cliente();
    const { body } = await api.post('/orders').send({ customerId: c, items: [{ productId: p, quantity: 1 }] });
    const envio = await api.patch(`/orders/${body.id}/ship`);
    expect(envio.body).toMatchObject({ status: 'ENVIADO' });
    expect((await api.patch(`/orders/${body.id}/ship`)).status).toBe(400);
    expect((await api.get(`/orders/${body.id}`)).body.status).toBe('ENVIADO');
  });
});

describe('relatório de faturamento', () => {
  it('soma os pedidos válidos', async () => {
    const p = await produto(50, 10);
    const c = await cliente();
    await api.post('/orders').send({ customerId: c, items: [{ productId: p, quantity: 2 }] });
    await api.post('/orders').send({ customerId: c, items: [{ productId: p, quantity: 1 }] });
    const res = await api.get('/reports/revenue');
    expect(res.body).toEqual({ orders: 2, revenue: 150 });
  });
});
