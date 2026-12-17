// ============================================================================
//  animalRoutes.ts  —  Mappa gli URL agli handler del controller
// ============================================================================

import { Router, RequestHandler } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';

// 1. Definimos la interfaz del controlador para desacoplarnos de la clase concreta
export interface IAnimalController {
  getRazione: RequestHandler;
  getAll: RequestHandler;
  getById: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  delete: RequestHandler;
}

// 2. Factory que recibe el controlador tipado mediante la interfaz
export default function createAnimalRouter(animalController: IAnimalController): Router {
  const router = Router();

  // El orden de las rutas importa: '/:id/razione' debe ir ANTES de '/:id' 
  // para que Express no confunda la palabra 'razione' con un ID. (¡Esto ya lo tenías genial!)
  router.get('/:id/razione', asyncHandler(animalController.getRazione));
  router.get('/',            asyncHandler(animalController.getAll));
  router.get('/:id',        asyncHandler(animalController.getById));
  router.post('/',           asyncHandler(animalController.create));
  router.put('/:id',          asyncHandler(animalController.update));
  router.delete('/:id',       asyncHandler(animalController.delete));

  return router;
}