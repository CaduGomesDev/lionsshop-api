import type { Db } from 'mongodb';
import { systemClock, type Clock, type Mailer } from './shared/application/ports';
import { ConsoleMailer } from './shared/infra/console-mailer';

import { MongoProductRepository } from './modules/catalog/infra/mongo-product-repository';
import { CreateProduct } from './modules/catalog/application/create-product';
import { ListProducts } from './modules/catalog/application/list-products';
import { AdjustStock } from './modules/catalog/application/adjust-stock';

import { MongoCustomerRepository } from './modules/customers/infra/mongo-customer-repository';
import { RegisterCustomer } from './modules/customers/application/register-customer';
import { GetCustomer } from './modules/customers/application/get-customer';
import { UpdateCustomer } from './modules/customers/application/update-customer';

import { MongoCouponRepository } from './modules/coupons/infra/mongo-coupon-repository';
import { CreateCoupon } from './modules/coupons/application/create-coupon';

import { MongoOrderRepository } from './modules/orders/infra/mongo-order-repository';
import { PlaceOrder } from './modules/orders/application/place-order';
import { ListOrders } from './modules/orders/application/list-orders';
import { GetOrder } from './modules/orders/application/get-order';
import { ShipOrder } from './modules/orders/application/ship-order';
import { CancelOrder } from './modules/orders/application/cancel-order';
import { ListCustomerOrders } from './modules/orders/application/list-customer-orders';
import { GetRevenueReport } from './modules/orders/application/get-revenue-report';

export function buildContainer(db: Db, opts: { mailer?: Mailer; clock?: Clock } = {}) {
  const mailer = opts.mailer ?? new ConsoleMailer();
  const clock = opts.clock ?? systemClock;

  const products = new MongoProductRepository(db);
  const customers = new MongoCustomerRepository(db);
  const coupons = new MongoCouponRepository(db);
  const orders = new MongoOrderRepository(db);

  return {
    catalog: {
      createProduct: new CreateProduct(products, clock),
      listProducts: new ListProducts(products),
      adjustStock: new AdjustStock(products),
    },
    customers: {
      registerCustomer: new RegisterCustomer(customers, clock),
      getCustomer: new GetCustomer(customers),
      updateCustomer: new UpdateCustomer(customers),
    },
    coupons: {
      createCoupon: new CreateCoupon(coupons, clock),
    },
    orders: {
      placeOrder: new PlaceOrder(orders, customers, products, coupons, mailer, clock),
      listOrders: new ListOrders(orders),
      getOrder: new GetOrder(orders),
      shipOrder: new ShipOrder(orders, customers, mailer, clock),
      cancelOrder: new CancelOrder(orders, products, customers, mailer, clock),
      listCustomerOrders: new ListCustomerOrders(orders, customers),
      getRevenueReport: new GetRevenueReport(orders),
    },
  };
}

export type Container = ReturnType<typeof buildContainer>;
