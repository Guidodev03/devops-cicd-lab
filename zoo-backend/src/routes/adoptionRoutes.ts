import { Router } from 'express';
import asyncHandler from '../middleware/asyncHandler.js';
// Importamos RequestHandler de express para tipar las funciones del controlador
import { RequestHandler } from 'express'; 

// 1. Definimos qué forma tiene que tener el controlador que recibe este router
export interface IAdoptionController {
  getAll: RequestHandler;
  getById: RequestHandler;
  create: RequestHandler;
}

// 2. Cambié el nombre a 'adoptionRouter' (corrigiendo la 'l' extra) 
// y ahora recibe el controlador como dependencia.
export default function adoptionRouter(adoptionController: IAdoptionController): Router {
  const router = Router();

  router.get('/',    asyncHandler(adoptionController.getAll));
  router.get('/:id', asyncHandler(adoptionController.getById));
  router.post('/',   asyncHandler(adoptionController.create));

  return router;
}