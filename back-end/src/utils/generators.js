import { randomBytes } from 'crypto';

export const generateInvoiceNumber = () => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const randomStr = randomBytes(3).toString('hex').toUpperCase();
  return `INV-${dateStr}-${randomStr}`;
};

export const generateReturnNumber = () => {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const randomStr = randomBytes(3).toString('hex').toUpperCase();
  return `RET-${dateStr}-${randomStr}`;
};

