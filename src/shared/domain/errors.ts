export class BusinessRuleError extends Error {
  readonly name = 'BusinessRuleError';
}

export class NotFoundError extends Error {
  readonly name = 'NotFoundError';
}

export class ConflictError extends Error {
  readonly name = 'ConflictError';
}
