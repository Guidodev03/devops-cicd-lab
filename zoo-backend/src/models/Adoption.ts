// ============================================================================
//  Adoption.ts  —  Il MODELLO DI DOMINIO "Adozione"
// ============================================================================

import { Adoption as PrismaAdoption } from "@prisma/client";

export type AdoptionType = 'base' | 'premium';

export interface AdoptionInput {
  id?: number | null;
  sponsorName: string;
  type: AdoptionType;
  animalId: number;
  createdAt?: Date | null;
}

export default class Adoption {
  id: number | null;
  sponsorName: string;
  type: AdoptionType;
  animalId: number;
  createdAt: Date | null;

  constructor({ id = null, sponsorName, type, animalId, createdAt = null }: AdoptionInput) {
    this.id = id ?? null;
    this.sponsorName = sponsorName;
    this.type = type;
    this.animalId = animalId;
    this.createdAt = createdAt ?? null;
  }

  // --- VALIDAZIONE ---
  validate(): string[] {
    const errors: string[] = [];
    if (!this.sponsorName || typeof this.sponsorName !== 'string') {
      errors.push("Il campo 'sponsorName' è obbligatorio e deve essere una stringa si o si.");
    }
    if (!['base', 'premium'].includes(this.type)) {
      errors.push("Il campo 'type' deve essere 'base' oppure 'premium'.");
    }
    if (!Number.isInteger(this.animalId) || this.animalId <= 0) {
      errors.push("Il campo 'animalId' deve essere un intero positivo.");
    }
    return errors;
  }

  // --- RAPPRESENTAZIONE PUBBLICA ---
  toJSON(): AdoptionInput {
    return {
      id: this.id,
      sponsorName: this.sponsorName,
      type: this.type,
      animalId: this.animalId,
      createdAt: this.createdAt,
    };
  }

  // --- FACTORY: da riga del DB a istanza Adoption ---
  static fromPrisma(record: PrismaAdoption | null): Adoption | null {
    if (!record) return null;
    return new Adoption({
      id: record.id,
      sponsorName: record.sponsorName,
      type: record.type as AdoptionType,
      animalId: record.animalId,
      createdAt: record.createdAt,
    });
  }
}