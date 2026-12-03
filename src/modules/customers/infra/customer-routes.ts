import { Router } from 'express';
import type { GetCustomer } from '../application/get-customer';
import type { RegisterCustomer } from '../application/register-customer';
import type { UpdateCustomer } from '../application/update-customer';
import type { Customer } from '../domain/customer';

const present = (c: Customer) => ({ id: c.id, name: c.name, email: c.email, vip: c.vip });

export function customerRoutes(uc: {
  registerCustomer: RegisterCustomer;
  getCustomer: GetCustomer;
  updateCustomer: UpdateCustomer;
}) {
  const router = Router();

  router.post('/customers', async (req, res) => {
    res.status(201).json(present(await uc.registerCustomer.execute(req.body ?? {})));
  });

  router.get('/customers/:id', async (req, res) => {
    res.json(present(await uc.getCustomer.execute(req.params.id)));
  });

  router.put('/customers/:id', async (req, res) => {
    await uc.updateCustomer.execute(req.params.id, req.body ?? {});
    res.json({ ok: true });
  });

  return router;
}
