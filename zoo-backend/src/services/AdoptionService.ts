// ============================================================================
//  AdoptionService.ts  —  La logica di business delle adozioni
// ============================================================================

import Adoption from '../models/Adoption.js';
import { NotFoundError, ValidationError } from '../errors/AppError.js';

// 1. Definición de interfaces para las dependencias e entidades
export interface Animal {
  id: string | number | null;
  name: string;
  [key: string]: any; 
}

export interface IAdoptionRepository {
  findAll(): Promise<Adoption[]>;
  findById(id: string | number): Promise<Adoption | null>;
  create(adoption: Adoption): Promise<Adoption>;
}

export interface IAnimalRepository {
  findById(id: string | number): Promise<Animal | null>;
}

export interface INotifier {
  invia(message: string): void;
}

// 2. Clase de Servicio tipada
export default class AdoptionService {
  getRazione(id: number) {
    throw new Error('Method not implemented.');
  }
  update(id: number, body: any) {
    throw new Error('Method not implemented.');
  }
  delete(id: number) {
    throw new Error('Method not implemented.');
  }
  // Tipado de las propiedades de la clase
  private adoptionRepository: IAdoptionRepository;
  private animalRepository: IAnimalRepository;
  private notifier: INotifier;

  constructor(
    adoptionRepository: IAdoptionRepository,
    animalRepository: IAnimalRepository,
    notifier: INotifier
  ) {
    this.adoptionRepository = adoptionRepository;
    this.animalRepository = animalRepository;
    this.notifier = notifier;
  }

  async getAll(): Promise<Adoption[]> {
    return this.adoptionRepository.findAll();
  }

  async getById(id: string | number): Promise<Adoption> {
    const adoption = await this.adoptionRepository.findById(id);
    if (!adoption) {
      throw new NotFoundError(`Adozione con id ${id} non trovata.`);
    }
    return adoption;
  }

  async create(payload: any): Promise<Adoption> {
    const adoption = new Adoption(payload);
    const errors = adoption.validate(); // Se asume que devuelve un array de strings (string[])
    if (errors.length > 0) {
      throw new ValidationError(errors.join(' '));
    }

    // L'animale deve esistere (altrimenti 404)
    const animal = await this.animalRepository.findById(adoption.animalId);
    if (!animal) {
      throw new NotFoundError(`Animale con id ${adoption.animalId} non trovato.`);
    }

    const creata = await this.adoptionRepository.create(adoption);

    // Messaggio di ringraziamento diverso per tipo
    if (adoption.type === 'premium') {
      this.notifier.invia(
        `🌟 Grazie mille, ${creata.sponsorName}! La tua adozione PREMIUM di "${animal.name}" fa una differenza enorme. Riceverai aggiornamenti esclusivi sul tuo animale!`
      );
    } else {
      this.notifier.invia(
        `🐾 Grazie, ${creata.sponsorName}! Hai adottato a distanza "${animal.name}". Il tuo supporto ci aiuta tanto!`
      );
    }

    return creata;
  }
}