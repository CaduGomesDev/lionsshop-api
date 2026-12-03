import express from 'express';
import type { Container } from './container';
import { productRoutes } from './modules/catalog/infra/product-routes';
import { customerRoutes } from './modules/customers/infra/customer-routes';
import { couponRoutes } from './modules/coupons/infra/coupon-routes';
import { orderRoutes } from './modules/orders/infra/order-routes';
import { errorHandler } from './shared/infra/http/error-handler';

export function createApp(container: Container) {
  const app = express();
  app.use(express.json());

  app.use(productRoutes(container.catalog));
  app.use(customerRoutes(container.customers));
  app.use(couponRoutes(container.coupons));
  app.use(orderRoutes(container.orders));

  app.use(errorHandler);
  return app;
}
