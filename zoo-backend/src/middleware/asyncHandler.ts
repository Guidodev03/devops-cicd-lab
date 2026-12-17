// 'RequestHandler' è il tipo di un handler Express (req, res, next). Usandolo come
// tipo del parametro E del ritorno, diciamo: "ricevo un handler, restituisco un handler".
import type { RequestHandler } from 'express';

export default function asyncHandler(fn: RequestHandler): RequestHandler {
  // Avvolgiamo l'handler: se la Promise va in errore, lo passiamo a next()
  // così finisce nell'errorHandler centralizzato. (Identico a prima, ma ora tipizzato.)
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}