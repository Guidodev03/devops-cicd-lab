// ============================================================================
//  EnclosureService.ts  —  Logica di business dei recinti
// ============================================================================

import Enclosure from '../models/Enclosure.js';
import { NotFoundError, ValidationError, ConflictError } from '../errors/AppError.js';

// 1. Definición de la interfaz del repositorio
export interface IEnclosureRepository {
  findAll(): Promise<Enclosure[]>;
  findById(id: string | number): Promise<Enclosure | null>;
  findByName(name: string): Promise<Enclosure | null>;
  create(enclosure: Enclosure): Promise<Enclosure>;
  update(
    id: string | number, 
    data: { name: string; habitat: string; capacity: number }
  ): Promise<Enclosure>;
  delete(id: string | number): Promise<void>;
}

// 2. Clase de Servicio en TypeScript
export default class EnclosureService {
  private enclosureRepository: IEnclosureRepository;

  constructor(enclosureRepository: IEnclosureRepository) {
    this.enclosureRepository = enclosureRepository;
  }

  async getAll(): Promise<Enclosure[]> {
    return this.enclosureRepository.findAll();
  }

  async getById(id: string | number): Promise<Enclosure> {
    const enclosure = await this.enclosureRepository.findById(id);
    if (!enclosure) {
      throw new NotFoundError(`Recinto con id ${id} non trovato.`);
    }
    return enclosure;
  }

  async create(payload: any): Promise<Enclosure> {
    const enclosureInstance = new Enclosure(payload);
    const errors = enclosureInstance.validate(); // Se asume que devuelve string[]
    if (errors.length > 0) {
      throw new ValidationError(errors.join(' '));
    }

    // name e' @unique: controlliamo prima per dare un 409 chiaro.
    const duplicate = await this.enclosureRepository.findByName(enclosureInstance.name);
    if (duplicate) {
      throw new ConflictError(`Esiste gia' un recinto chiamato "${enclosureInstance.name}".`);
    }

    return this.enclosureRepository.create(enclosureInstance);
  }

  async update(id: string | number, payload: any): Promise<Enclosure> {
    const existing = await this.enclosureRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Recinto con id ${id} non trovato.`);
    }

    // Combinamos el estado actual guardado en la DB con las modificaciones del payload
    const merged = new Enclosure({ ...existing, ...payload, id });
    const errors = merged.validate();
    if (errors.length > 0) {
      throw new ValidationError(errors.join(' '));
    }

    // Non si puo' ridurre la capienza sotto il numero di animali presenti.
    // Nota: 'existing' debe contener la propiedad 'occupancy' según las reglas de negocio
    if (merged.capacity < (existing as any).occupancy) {
      throw new ConflictError(
        `Capienza (${merged.capacity}) inferiore agli animali gia' presenti (${(existing as any).occupancy}).`
      );
    }

    return this.enclosureRepository.update(id, {
      name: merged.name,
      habitat: (merged as any).habitat, // Tipado preventivo por si 'habitat' no está explícito en el modelo base
      capacity: merged.capacity,
    });
  }

  async delete(id: string | number): Promise<void> {
    const existing = await this.enclosureRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Recinto con id ${id} non trovato.`);
    }
    await this.enclosureRepository.delete(id);
  }
}