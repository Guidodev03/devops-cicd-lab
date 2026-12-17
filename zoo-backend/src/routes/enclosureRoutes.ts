// ============================================================================
//  enclosureRoutes.ts  —  Rotte CRUD per i recinti
// ============================================================================

import { Router, RequestHandler } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';

// 1. Definimos la interfaz del controlador para desacoplarnos de la clase concreta
export interface IEnclosureController {
  getAll: RequestHandler;
  getById: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  delete: RequestHandler;
}

// 2. Factory que recibe el controlador tipado mediante la interfaz
export default function createEnclosureRouter(enclosureController: IEnclosureController): Router {
  const router = Router();

  router.get('/',     asyncHandler(enclosureController.getAll));
  router.get('/:id',  asyncHandler(enclosureController.getById));
  router.post('/',    asyncHandler(enclosureController.create));
  router.put('/:id',   asyncHandler(enclosureController.update));
  router.delete('/:id', asyncHandler(enclosureController.delete));

  return router;
}