import { Product } from '../../src/modules/catalog/domain/product';
import { Customer } from '../../src/modules/customers/domain/customer';
import { Coupon } from '../../src/modules/coupons/domain/coupon';
import { PlaceOrder } from '../../src/modules/orders/application/place-order';
import { CancelOrder } from '../../src/modules/orders/application/cancel-order';
import { ShipOrder } from '../../src/modules/orders/application/ship-order';
import { ListCustomerOrders } from '../../src/modules/orders/application/list-customer-orders';
import { GetRevenueReport } from '../../src/modules/orders/application/get-revenue-report';
import { BusinessRuleError, NotFoundError } from '../../src/shared/domain/errors';
import {
  FakeMailer, InMemoryCoupons, InMemoryCustomers, InMemoryOrders, InMemoryProducts, fakeClock,
} from '../fakes/in-memory';

function setup() {
  const products = new InMemoryProducts();
  const customers = new InMemoryCustomers();
  const coupons = new InMemoryCoupons();
  const orders = new InMemoryOrders();
  const mailer = new FakeMailer();
  const clock = fakeClock();

  const caneca = Product.create({ id: 'caneca', name: 'Caneca Dev', price: 100, stock: 10, createdAt: clock() });
  const ana = Customer.create({ id: 'ana', name: 'Ana', email: 'ana@example.com', createdAt: clock() });
  const bruno = Customer.create({ id: 'bruno', name: 'Bruno', email: 'bruno@example.com', vip: true, createdAt: clock() });
  const lions10 = Coupon.create({
    id: 'c1', code: 'LIONS10', discountPercent: 10, expiresAt: '2026-12-31T23:59:59Z', createdAt: clock(),
  });
  products.save(caneca);
  customers.save(ana);
  customers.save(bruno);
  coupons.save(lions10);

  return {
    products, orders, mailer, clock,
    placeOrder: new PlaceOrder(orders, customers, products, coupons, mailer, clock),
    cancelOrder: new CancelOrder(orders, products, customers, mailer, clock),
    shipOrder: new ShipOrder(orders, customers, mailer, clock),
    listCustomerOrders: new ListCustomerOrders(orders, customers),
    revenue: new GetRevenueReport(orders),
    stock: async () => (await products.findById('caneca'))!.stock,
  };
}

const umaCaneca = (customerId = 'ana', coupon?: string, quantity = 1) => ({
  customerId, coupon, items: [{ productId: 'caneca', quantity }],
});

describe('PlaceOrder', () => {
  it('cria pedido pendente, baixa o estoque e manda e-mail', async () => {
    const s = setup();
    const order = await s.placeOrder.execute(umaCaneca('ana', undefined, 3));
    expect(order.status).toBe('PENDENTE');
    expect(order.total).toBe(300);
    expect(await s.stock()).toBe(7);
    expect(s.mailer.sent[0]).toMatchObject({ to: 'ana@example.com', subject: 'Pedido recebido!' });
  });

  it('aplica o cupom e depois o desconto VIP', async () => {
    const s = setup();
    const order = await s.placeOrder.execute(umaCaneca('bruno', 'lions10'));
    expect(order.total).toBe(85.5);
    expect(order.coupon).toBe('LIONS10');
  });

  it('recusa cupom que não existe', async () => {
    const s = setup();
    await expect(s.placeOrder.execute(umaCaneca('ana', 'NAOEXISTE'))).rejects.toThrow('Cupom inválido');
  });

  it('recusa cupom fora da validade', async () => {
    const s = setup();
    s.clock.set('2027-01-01T00:00:00Z');
    await expect(s.placeOrder.execute(umaCaneca('ana', 'LIONS10'))).rejects.toThrow('Cupom fora da validade');
  });

  it('não deixa o mesmo cliente usar o cupom duas vezes', async () => {
    const s = setup();
    await s.placeOrder.execute(umaCaneca('ana', 'LIONS10'));
    await expect(s.placeOrder.execute(umaCaneca('ana', 'LIONS10'))).rejects.toThrow('já usou este cupom');
    await expect(s.placeOrder.execute(umaCaneca('bruno', 'LIONS10'))).resolves.toBeDefined();
  });

  it('libera o cupom de novo se o pedido que o usou for cancelado', async () => {
    const s = setup();
    const first = await s.placeOrder.execute(umaCaneca('ana', 'LIONS10'));
    await s.cancelOrder.execute(first.id);
    await expect(s.placeOrder.execute(umaCaneca('ana', 'LIONS10'))).resolves.toBeDefined();
  });

  it('não mexe no estoque quando o pedido é recusado', async () => {
    const s = setup();
    await expect(s.placeOrder.execute(umaCaneca('ana', 'NAOEXISTE', 2))).rejects.toThrow(BusinessRuleError);
    expect(await s.stock()).toBe(10);
  });

  it('soma o mesmo produto repetido no pedido antes de checar estoque', async () => {
    const s = setup();
    const input = { customerId: 'ana', items: [{ productId: 'caneca', quantity: 6 }, { productId: 'caneca', quantity: 6 }] };
    await expect(s.placeOrder.execute(input)).rejects.toThrow('Estoque insuficiente');
  });

  it('valida cliente, itens e quantidade', async () => {
    const s = setup();
    await expect(s.placeOrder.execute({ items: [] })).rejects.toThrow('customerId é obrigatório');
    await expect(s.placeOrder.execute({ customerId: 'ana', items: [] })).rejects.toThrow('Pedido vazio');
    await expect(s.placeOrder.execute(umaCaneca('ana', undefined, 0))).rejects.toThrow('Quantidade inválida');
    await expect(s.placeOrder.execute(umaCaneca('ninguem'))).rejects.toThrow(NotFoundError);
  });
});

describe('CancelOrder', () => {
  it('cancela pedido pendente, devolve o estoque e avisa o cliente', async () => {
    const s = setup();
    const order = await s.placeOrder.execute(umaCaneca('ana', undefined, 4));
    expect(await s.stock()).toBe(6);

    const cancelled = await s.cancelOrder.execute(order.id);

    expect(cancelled.status).toBe('CANCELADO');
    expect(await s.stock()).toBe(10);
    expect(s.mailer.sent.at(-1)).toMatchObject({ to: 'ana@example.com', subject: 'Pedido cancelado' });
  });

  it('não cancela pedido enviado', async () => {
    const s = setup();
    const order = await s.placeOrder.execute(umaCaneca());
    await s.shipOrder.execute(order.id);
    await expect(s.cancelOrder.execute(order.id)).rejects.toThrow('Só pedidos pendentes podem ser cancelados');
    expect(await s.stock()).toBe(9);
  });

  it('não cancela duas vezes (estoque não é devolvido em dobro)', async () => {
    const s = setup();
    const order = await s.placeOrder.execute(umaCaneca());
    await s.cancelOrder.execute(order.id);
    await expect(s.cancelOrder.execute(order.id)).rejects.toThrow(BusinessRuleError);
    expect(await s.stock()).toBe(10);
  });

  it('avisa quando o pedido não existe', async () => {
    await expect(setup().cancelOrder.execute('nada')).rejects.toThrow(NotFoundError);
  });
});

describe('ListCustomerOrders', () => {
  it('lista os pedidos do cliente do mais recente para o mais antigo, com status e total', async () => {
    const s = setup();
    s.clock.set('2026-12-01T10:00:00Z');
    const antigo = await s.placeOrder.execute(umaCaneca('ana', undefined, 1));
    s.clock.set('2026-12-02T10:00:00Z');
    const novo = await s.placeOrder.execute(umaCaneca('ana', undefined, 2));
    await s.placeOrder.execute(umaCaneca('bruno'));
    await s.cancelOrder.execute(antigo.id);

    const list = await s.listCustomerOrders.execute('ana');

    expect(list.map((o) => [o.id, o.status, o.total])).toEqual([
      [novo.id, 'PENDENTE', 200],
      [antigo.id, 'CANCELADO', 100],
    ]);
  });

  it('cliente sem pedidos recebe lista vazia; cliente inexistente, 404', async () => {
    const s = setup();
    expect(await s.listCustomerOrders.execute('bruno')).toEqual([]);
    await expect(s.listCustomerOrders.execute('ninguem')).rejects.toThrow(NotFoundError);
  });
});

describe('ShipOrder e relatório de faturamento', () => {
  it('só envia pedido pendente', async () => {
    const s = setup();
    const order = await s.placeOrder.execute(umaCaneca());
    expect((await s.shipOrder.execute(order.id)).status).toBe('ENVIADO');
    await expect(s.shipOrder.execute(order.id)).rejects.toThrow('Só pedidos pendentes podem ser enviados');
  });

  it('fatura o total pago e ignora cancelados', async () => {
    const s = setup();
    await s.placeOrder.execute(umaCaneca('bruno', 'LIONS10'));
    await s.placeOrder.execute(umaCaneca('ana'));
    const cancelado = await s.placeOrder.execute(umaCaneca('ana', undefined, 5));
    await s.cancelOrder.execute(cancelado.id);

    expect(await s.revenue.execute()).toEqual({ orders: 2, revenue: 185.5 });
  });
});
