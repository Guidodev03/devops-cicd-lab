// ============================================================================
//  keeperRoutes.ts  —  Rotte CRUD per i keeperi
// ============================================================================

import { Router, RequestHandler } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';

// 1. Definimos la interfaz para asegurar el tipado estricto del controlador
export interface IKeeperController {
  getAll: RequestHandler;
  getById: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  delete: RequestHandler;
}

// 2. Factory que recibe el controlador tipado mediante la interfaz
export default function createKeeperRouter(keeperController: IKeeperController): Router {
  const router = Router();

  router.get('/',     asyncHandler(keeperController.getAll));
  router.get('/:id',  asyncHandler(keeperController.getById));
  router.post('/',    asyncHandler(keeperController.create));
  router.put('/:id',   asyncHandler(keeperController.update));
  router.delete('/:id', asyncHandler(keeperController.delete));

  return router;
}