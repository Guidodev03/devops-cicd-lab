import Animal, { type AnimalInput } from '../models/Animal.js';
import type AnimalRepository from '../repositories/AnimalRepository.js';
import type EnclosureRepository from '../repositories/EnclosureRepository.js';
import type AuditLogger from './AuditLogger.js';
import type { Notifier } from '../notifiers/Notifier.js';
import { PER_SPECIE } from '../diet/Diet.js';
import { NotFoundError, ValidationError, ConflictError } from '../errors/AppError.js';

export default class AnimalService {
  constructor(
    private animalRepository: AnimalRepository,
    private enclosureRepository: EnclosureRepository,
    private auditLogger: AuditLogger,
    private notifier: Notifier,
  ) {}

  async getAll(): Promise<Animal[]> {
    return this.animalRepository.findAll();
  }

  async getById(id: number): Promise<Animal> {
    const animal = await this.animalRepository.findById(id);
    if (!animal) throw new NotFoundError(`Animale con id ${id} non trovato.`);
    return animal;
  }

  async getRazione(id: number) {
    const animal = await this.getById(id);
    const dieta = PER_SPECIE[animal.species]
    return { animale: animal.name, specie: animal.species, razione: dieta.razioneGiornaliera(animal) };
  }

  async create(payload: AnimalInput): Promise<Animal> {
    const animal = new Animal(payload);
    const errors = animal.validate();
    if (errors.length > 0) throw new ValidationError(errors.join(' '));
    if (animal.enclosureId != null) await this.#assertEnclosureHasRoom(animal.enclosureId);

    const creato = await this.animalRepository.create(animal);
    this.auditLogger.log('ANIMALE_CREATO', { id: creato.id, nome: creato.name });

    if (creato.enclosureId != null) {
      const recinto = await this.enclosureRepository.findById(creato.enclosureId);
      if (recinto && recinto.isFull()) {
        this.notifier.invia(`Il recinto "${recinto.name}" è ora pieno!`);
      }
    }
    return creato;
  }

  async update(id: number, payload: AnimalInput): Promise<Animal> {
    const existing = await this.animalRepository.findById(id);
    if (!existing) throw new NotFoundError(`Animale con id ${id} non trovato.`);

    const merged = new Animal({ ...existing, ...payload, id });
    const errors = merged.validate();
    if (errors.length > 0) throw new ValidationError(errors.join(' '));

    if (payload.enclosureId != null && payload.enclosureId !== existing.enclosureId) {
      await this.#assertEnclosureHasRoom(payload.enclosureId);
    }

    return this.animalRepository.update(id, {
      name: merged.name,
      species: merged.species,
      age: merged.age,
      weightKg: merged.weightKg, // 👈 il peso passa anche negli update
      enclosureId: merged.enclosureId,
    });
  }

  async delete(id: number): Promise<void> {
    const existing = await this.animalRepository.findById(id);
    if (!existing) throw new NotFoundError(`Animale con id ${id} non trovato.`);
    await this.animalRepository.delete(id);
  }

  async #assertEnclosureHasRoom(enclosureId: number): Promise<void> {
    const enclosure = await this.enclosureRepository.findById(enclosureId);
    if (!enclosure) throw new ValidationError(`Il recinto con id ${enclosureId} non esiste.`);
    if (enclosure.isFull()) {
      throw new ConflictError(`Il recinto "${enclosure.name}" e' pieno (capienza ${enclosure.capacity}).`);
    }
  }
}