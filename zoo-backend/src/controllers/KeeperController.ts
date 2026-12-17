// ============================================================================
//  KeeperController.ts  —  Il "traduttore" tra HTTP e logica di business
// ============================================================================

import { Request, Response } from 'express';
import KeeperService from '../services/KeeperService.js';

export default class KeeperController {
  private keeperService: KeeperService;

  constructor(keeperService: KeeperService) {
    this.keeperService = keeperService;
  }

  // GET /api/keepers
  getAll = async (req: Request, res: Response): Promise<void> => {
    const keeper = await this.keeperService.getAll();
    res.status(200).json(keeper);
  };

  // GET /api/keepers/:id
  getById = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const keeper = await this.keeperService.getById(id);
    res.status(200).json(keeper);
  };

  // POST /api/keepers
  create = async (req: Request, res: Response): Promise<void> => {
    const created = await this.keeperService.create(req.body);
    res.status(201).json(created);
  };

  // PUT /api/keepers/:id
  update = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const updated = await this.keeperService.update(id, req.body);
    res.status(200).json(updated);
  };

  // DELETE /api/keepers/:id
  delete = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    await this.keeperService.delete(id);
    res.status(204).send();
  };
}