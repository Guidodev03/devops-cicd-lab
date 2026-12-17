// ============================================================================
//  KeeperService.ts  —  La LOGICA DI BUSINESS degli keeperi
// ============================================================================

import Keeper from "../models/Keeper.js"; // Cambiado a Mayúscula para evitar colisiones
import {
  NotFoundError,
  ValidationError,
  ConflictError,
} from "../errors/AppError.js";

// 1. Definición de interfaces para entidades y repositorios
export interface Enclosure {
  id: string | number | null;
  name: string;
  capacity: number;
  isFull(): boolean;
  [key: string]: any;
}

export interface IKeeperRepository {
  findAll(): Promise<Keeper[]>;
  findById(id: string | number): Promise<Keeper | null>;
  create(keeper: Keeper): Promise<Keeper>;

  // 🌟 MODIFICADO: 'enclosureId' ahora espera lo mismo que tu KeeperRepository real
  update(
    id: string | number,
    data: { name: string; enclosureId: number | undefined },
  ): Promise<Keeper>;

  delete(id: string | number): Promise<void>;
}

export interface IEnclosureRepository {
  findById(id: string | number): Promise<Enclosure | null>;
}

// 2. Clase de Servicio en TypeScript
export default class KeeperService {
  private keeperRepository: IKeeperRepository;
  private enclosureRepository: IEnclosureRepository;

  constructor(
    keeperRepository: IKeeperRepository,
    enclosureRepository: IEnclosureRepository,
  ) {
    this.keeperRepository = keeperRepository;
    this.enclosureRepository = enclosureRepository;
  }

  async getAll(): Promise<Keeper[]> {
    return this.keeperRepository.findAll();
  }

  async getById(id: string | number): Promise<Keeper> {
    const keeper = await this.keeperRepository.findById(id);
    if (!keeper) {
      throw new NotFoundError(`Il keeper con id ${id} non trovato.`);
    }
    return keeper;
  }

  async create(payload: any): Promise<Keeper> {
    const keeperInstance = new Keeper(payload);
    const errors = keeperInstance.validate(); // Se asume que devuelve string[]
    if (errors.length > 0) {
      throw new ValidationError(errors.join(" "));
    }

    if (keeperInstance.enclosureId != null) {
      await this.assertEnclosureHasRoom(keeperInstance.enclosureId);
    }

    return this.keeperRepository.create(keeperInstance);
  }

  async update(id: string | number | null, payload: any): Promise<Keeper> {
    // 🌟 SOLUCIÓN ERROR 66 y 82: Si el id no viene, frenamos acá. 
    // Esto limpia el tipo eliminando el 'null' para el resto del método.
    if (id == null) {
      throw new ValidationError("Impossibile aggiornare un keeper senza un ID valido.");
    }

    const existing = await this.keeperRepository.findById(id); // Ahora compila perfecto!
    if (!existing) {
      throw new NotFoundError(`Guardiano con id ${id} non trovato.`);
    }

    const merged = new Keeper({ ...existing, ...payload, id });
    const errors = merged.validate();
    if (errors.length > 0) {
      throw new ValidationError(errors.join(' '));
    }

    if (payload.enclosureId != null && payload.enclosureId !== existing.enclosureId) {
      await this.assertEnclosureHasRoom(payload.enclosureId);
    }

    // 🌟 SOLUCIÓN ERROR APP.TS: Mapeamos los datos adaptando null/string a lo que tu DB espera
    return this.keeperRepository.update(id, {
      name: merged.name,
      enclosureId: merged.enclosureId ? Number(merged.enclosureId) : undefined,
    });
  }

  async delete(id: string | number): Promise<void> {
    const existing = await this.keeperRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`keepere con id ${id} non trovato.`);
    }
    await this.keeperRepository.delete(id);
  }

  // Metodo privato: verifica che il recinto esista e non sia pieno.
  private async assertEnclosureHasRoom(
    enclosureId: string | number,
  ): Promise<void> {
    const enclosure = await this.enclosureRepository.findById(enclosureId);
    if (!enclosure) {
      throw new ValidationError(`Il recinto con id ${enclosureId} non esiste.`);
    }
    if (enclosure.isFull()) {
      throw new ConflictError(
        `Il recinto "${enclosure.name}" e' pieno (capienza ${enclosure.capacity}).`,
      );
    }
  }
}
