// 'Request' e 'Response' sono i tipi di Express: ci danno autocompletamento su
// req.params, req.body, res.status()... e ci avvisano se sbagliamo a usarli.
import type { Request, Response } from 'express';
import type AnimalService from '../services/AnimalService.js';
import AdoptionService from '../services/AdoptionService.js';

export default class AdoptionController {
  // Scorciatoia di TypeScript: scrivere "private animalService: AnimalService" nel
  // costruttore CREA da solo la proprietà e la assegna. In JS dovevamo scrivere
  // a mano "this.animalService = animalService": qui è automatico.
  constructor(private animalService: AdoptionService) {}

  // ": Promise<void>" = è una funzione async che non restituisce un valore
  // (risponde tramite res, non con un return).
  getAll = async (req: Request, res: Response): Promise<void> => {
    const animals = await this.animalService.getAll();
    res.status(200).json(animals);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id); // req.params è sempre stringa: convertiamo a numero
    const animal = await this.animalService.getById(id);
    res.status(200).json(animal);
  };

  // Endpoint aggiunto nello Step 2 (razione di cibo per specie).
  getRazione = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const razione = await this.animalService.getRazione(id);
    res.status(200).json(razione);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    // Nota: req.body è di tipo "any" (Express non sa cosa arriva). La validazione
    // vera la fa il model dentro il service: è lì che ci fidiamo dei dati.
    const created = await this.animalService.create(req.body);
    res.status(201).json(created); // 201 = Created
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    const updated = await this.animalService.update(id, req.body);
    res.status(200).json(updated);
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    await this.animalService.delete(id);
    res.status(204).send(); // 204 = No Content
  };
}