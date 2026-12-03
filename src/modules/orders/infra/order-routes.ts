import { Router } from 'express';
import type { CancelOrder } from '../application/cancel-order';
import type { GetOrder } from '../application/get-order';
import type { GetRevenueReport } from '../application/get-revenue-report';
import type { ListCustomerOrders } from '../application/list-customer-orders';
import type { ListOrders } from '../application/list-orders';
import type { PlaceOrder } from '../application/place-order';
import type { ShipOrder } from '../application/ship-order';
import type { Order } from '../domain/order';

const summary = (o: Order) => ({
  id: o.id,
  customerId: o.customerId,
  total: o.total,
  status: o.status,
  createdAt: o.createdAt,
});

export function orderRoutes(uc: {
  placeOrder: PlaceOrder;
  listOrders: ListOrders;
  getOrder: GetOrder;
  shipOrder: ShipOrder;
  cancelOrder: CancelOrder;
  listCustomerOrders: ListCustomerOrders;
  getRevenueReport: GetRevenueReport;
}) {
  const router = Router();

  router.post('/orders', async (req, res) => {
    const order = await uc.placeOrder.execute(req.body ?? {});
    res.status(201).json({ id: order.id, total: order.total, status: 1 });
  });

  router.get('/orders', async (_req, res) => {
    res.json((await uc.listOrders.execute()).map(summary));
  });

  router.get('/orders/:id', async (req, res) => {
    const o = await uc.getOrder.execute(req.params.id);
    res.json({ ...summary(o), items: o.items, coupon: o.coupon, subtotal: o.subtotal });
  });

  router.patch('/orders/:id/ship', async (req, res) => {
    const o = await uc.shipOrder.execute(req.params.id);
    res.json({ id: o.id, status: o.status });
  });

  router.patch('/orders/:id/cancel', async (req, res) => {
    const o = await uc.cancelOrder.execute(req.params.id);
    res.json({ id: o.id, status: o.status });
  });

  router.get('/customers/:id/orders', async (req, res) => {
    const orders = await uc.listCustomerOrders.execute(req.params.id);
    res.json(orders.map((o) => ({ id: o.id, status: o.status, total: o.total, createdAt: o.createdAt })));
  });

  router.get('/reports/revenue', async (_req, res) => {
    res.json(await uc.getRevenueReport.execute());
  });

  return router;
}
