// ============================================================================
//  Enclosure.ts  —  Il MODELLO DI DOMINIO "Recinto"
// ============================================================================

import { Enclosure as PrismaEnclosure, Animal as PrismaAnimal } from "@prisma/client";

type EnclosureWithAnimals = PrismaEnclosure & { animals?: PrismaAnimal[] };

export interface EnclosureInput {
  id?: number | null;
  name: string;
  habitat: string;
  capacity: number;
  animals?: PrismaAnimal[];
}
// dsfsdfdsfsd
export default class Enclosure {
  id: number | null;
  name: string;
  habitat: string;
  capacity: number;
  animals: PrismaAnimal[];

  constructor({ id = null, name, habitat, capacity, animals = [] }: EnclosureInput) {
    this.id = id ?? null;
    this.name = name;
    this.habitat = habitat;
    this.capacity = capacity;
    this.animals = animals;
  }

  validate(): string[] {
    const errors: string[] = [];
    if (!this.name || typeof this.name !== 'string') {
      errors.push("Il campo 'name' e' obbligatorio e deve essere una stringa.");
    }
    if (!this.habitat || typeof this.habitat !== 'string') {
      errors.push("Il campo 'habitat' e' obbligatorio e deve essere una stringa.");
    }
    if (!Number.isInteger(this.capacity) || this.capacity <= 0) {
      errors.push("Il campo 'capacity' deve essere un intero > 0.");
    }
    return errors;
  }

  get occupancy(): number {
    return this.animals ? this.animals.length : 0;
  }

  get availableSpots(): number {
    return this.capacity - this.occupancy;
  }

  isFull(): boolean {
    return this.occupancy >= this.capacity;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      habitat: this.habitat,
      capacity: this.capacity,
      occupancy: this.occupancy,
      availableSpots: this.availableSpots,
      isFull: this.isFull(),
      animals: this.animals?.map((a) => ({
        id: a.id,
        name: a.name,
        species: a.species,
        age: a.age,
      })),
    };
  }

  static fromPrisma(record: EnclosureWithAnimals | null): Enclosure | null {
    if (!record) return null;
    return new Enclosure({
      id: record.id,
      name: record.name,
      habitat: record.habitat,
      capacity: record.capacity,
      animals: record.animals ?? [],
    });
  }
}