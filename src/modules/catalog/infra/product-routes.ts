import { Router } from 'express';
import type { AdjustStock } from '../application/adjust-stock';
import type { CreateProduct } from '../application/create-product';
import type { ListProducts } from '../application/list-products';
import type { Product } from '../domain/product';

const present = (p: Product) => ({ id: p.id, name: p.name, price: p.price, stock: p.stock });

export function productRoutes(uc: { createProduct: CreateProduct; listProducts: ListProducts; adjustStock: AdjustStock }) {
  const router = Router();

  router.post('/products', async (req, res) => {
    const product = await uc.createProduct.execute(req.body ?? {});
    res.status(201).json(present(product));
  });

  router.get('/products', async (req, res) => {
    const q = req.query.q ? String(req.query.q) : undefined;
    res.json((await uc.listProducts.execute(q)).map(present));
  });

  router.patch('/products/:id/stock', async (req, res) => {
    const product = await uc.adjustStock.execute(req.params.id, req.body?.quantity);
    res.json({ id: product.id, stock: product.stock });
  });

  return router;
}
