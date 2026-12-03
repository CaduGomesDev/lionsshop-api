import { CreateProduct } from '../../src/modules/catalog/application/create-product';
import { AdjustStock } from '../../src/modules/catalog/application/adjust-stock';
import { RegisterCustomer } from '../../src/modules/customers/application/register-customer';
import { UpdateCustomer } from '../../src/modules/customers/application/update-customer';
import { CreateCoupon } from '../../src/modules/coupons/application/create-coupon';
import { ConflictError } from '../../src/shared/domain/errors';
import { InMemoryCoupons, InMemoryCustomers, InMemoryProducts, fakeClock } from '../fakes/in-memory';

describe('Catálogo', () => {
  it('cria produto e ajusta estoque sem deixar negativo', async () => {
    const products = new InMemoryProducts();
    const p = await new CreateProduct(products, fakeClock()).execute({ name: 'Boné', price: 59.9, stock: 2 });
    const adjust = new AdjustStock(products);

    expect((await adjust.execute(p.id, 3)).stock).toBe(5);
    await expect(adjust.execute(p.id, -6)).rejects.toThrow('Estoque não pode ficar negativo');
  });

  it('recusa produto sem nome ou com preço inválido', async () => {
    const create = new CreateProduct(new InMemoryProducts(), fakeClock());
    await expect(create.execute({ price: 10 })).rejects.toThrow('Nome é obrigatório');
    await expect(create.execute({ name: 'X', price: -1 })).rejects.toThrow('Preço inválido');
  });
});

describe('Clientes', () => {
  it('guarda e-mail em minúsculas e não aceita repetido', async () => {
    const register = new RegisterCustomer(new InMemoryCustomers(), fakeClock());
    const c = await register.execute({ name: 'Ana', email: 'ANA@Example.com' });
    expect(c.email).toBe('ana@example.com');
    await expect(register.execute({ name: 'Outra', email: 'ana@example.com' })).rejects.toThrow(ConflictError);
  });

  it('ao atualizar, também normaliza o e-mail e mantém a unicidade', async () => {
    const customers = new InMemoryCustomers();
    const register = new RegisterCustomer(customers, fakeClock());
    const ana = await register.execute({ name: 'Ana', email: 'ana@example.com' });
    await register.execute({ name: 'Bia', email: 'bia@example.com' });
    const update = new UpdateCustomer(customers);

    expect((await update.execute(ana.id, { email: 'ANA.S@Example.com' })).email).toBe('ana.s@example.com');
    await expect(update.execute(ana.id, { email: 'bia@example.com' })).rejects.toThrow(ConflictError);
  });
});

describe('CreateCoupon', () => {
  const setup = () => new CreateCoupon(new InMemoryCoupons(), fakeClock('2026-12-01T00:00:00Z'));

  it('cadastra com código em maiúsculas', async () => {
    const c = await setup().execute({ code: ' natal25 ', discountPercent: 25, expiresAt: '2026-12-25' });
    expect(c.code).toBe('NATAL25');
    expect(c.discountPercent).toBe(25);
  });

  it('não aceita código repetido', async () => {
    const create = setup();
    await create.execute({ code: 'NATAL', discountPercent: 5, expiresAt: '2026-12-25' });
    await expect(create.execute({ code: 'natal', discountPercent: 5, expiresAt: '2026-12-25' })).rejects.toThrow(ConflictError);
  });

  it.each([
    [{ discountPercent: 10, expiresAt: '2026-12-25' }, 'Código do cupom é obrigatório'],
    [{ code: 'X', discountPercent: 0, expiresAt: '2026-12-25' }, 'Percentual'],
    [{ code: 'X', discountPercent: 120, expiresAt: '2026-12-25' }, 'Percentual'],
    [{ code: 'X', discountPercent: 10, expiresAt: 'amanhã' }, 'Data de validade inválida'],
    [{ code: 'X', discountPercent: 10, expiresAt: '2026-01-01' }, 'data futura'],
  ])('valida os dados: %j', async (input, msg) => {
    await expect(setup().execute(input)).rejects.toThrow(msg);
  });
});
