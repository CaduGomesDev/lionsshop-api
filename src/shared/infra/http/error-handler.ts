import type { ErrorRequestHandler } from 'express';
import { BusinessRuleError, ConflictError, NotFoundError } from '../../domain/errors';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof BusinessRuleError) return void res.status(400).json({ error: err.message });
  if (err instanceof NotFoundError) return void res.status(404).json({ error: err.message });
  if (err instanceof ConflictError) return void res.status(409).json({ error: err.message });
  if (err?.type === 'entity.parse.failed') return void res.status(400).json({ error: 'JSON inválido' });

  console.error(err);
  res.status(500).json({ error: 'Erro interno' });
};
