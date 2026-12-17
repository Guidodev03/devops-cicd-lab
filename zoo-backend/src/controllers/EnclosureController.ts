// ============================================================================
//  EnclosureController.ts  —  Controller HTTP dei recinti
// ============================================================================

import { Request, Response } from 'express';
import EnclosureService from '../services/EnclosureService.js';

export default class EnclosureController {
  private enclosureService: EnclosureService;

  constructor(enclosureService: EnclosureService) {
    this.enclosureService = enclosureService;
  }

  // GET /api/enclosures
  getAll = async (req: Request, res: Response): Promise<void> => {
    const enclosures = await this.enclosureService.getAll();
    res.status(200).json(enclosures);
  };

  // GET /api/enclosures/:id
  getById = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const enclosure = await this.enclosureService.getById(id);
    res.status(200).json(enclosure);
  };

  // POST /api/enclosures
  create = async (req: Request, res: Response): Promise<void> => {
    const created = await this.enclosureService.create(req.body);
    res.status(201).json(created);
  };

  // PUT /api/enclosures/:id
  update = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const updated = await this.enclosureService.update(id, req.body);
    res.status(200).json(updated);
  };

  // DELETE /api/enclosures/:id
  delete = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    await this.enclosureService.delete(id);
    res.status(204).send();
  };
}