import { BusinessRuleError } from '../../../shared/domain/errors';

export interface ProductProps {
  id: string;
  name: string;
  price: number;
  stock: number;
  createdAt: Date;
}

export class Product {
  private constructor(private readonly props: ProductProps) {}

  static create(input: { id: string; name?: unknown; price?: unknown; stock?: unknown; createdAt: Date }) {
    if (typeof input.name !== 'string' || !input.name.trim()) {
      throw new BusinessRuleError('Nome é obrigatório');
    }
    if (typeof input.price !== 'number' || !(input.price > 0)) {
      throw new BusinessRuleError('Preço inválido');
    }
    const stock = input.stock ?? 0;
    if (!Number.isInteger(stock) || (stock as number) < 0) {
      throw new BusinessRuleError('Estoque inválido');
    }
    return new Product({ ...input, name: input.name.trim(), price: input.price, stock: stock as number });
  }

  static restore(props: ProductProps) {
    return new Product({ ...props });
  }

  get id() { return this.props.id; }
  get name() { return this.props.name; }
  get price() { return this.props.price; }
  get stock() { return this.props.stock; }
  get createdAt() { return this.props.createdAt; }

  hasStock(quantity: number) {
    return this.props.stock >= quantity;
  }

  adjustStock(quantity: number) {
    if (this.props.stock + quantity < 0) {
      throw new BusinessRuleError('Estoque não pode ficar negativo');
    }
    this.props.stock += quantity;
  }

  reserve(quantity: number) {
    if (!this.hasStock(quantity)) {
      throw new BusinessRuleError(`Estoque insuficiente para ${this.name}`);
    }
    this.props.stock -= quantity;
  }

  restock(quantity: number) {
    this.props.stock += quantity;
  }
}
