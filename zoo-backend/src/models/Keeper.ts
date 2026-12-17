// ============================================================================
//  Keeper.ts  —  Il MODELLO DI DOMINIO "Guardiano"
// ============================================================================

import { Keeper as PrismaKeeper } from "@prisma/client";

export interface KeeperInput {
  id?: number | null;
  name: string;
  shift?: string | null;
}

export default class Keeper {
  id: number | null;
  name: string;
  shift: string | null;
  enclosureId: null | any;

  constructor({ id = null, name, shift = null }: KeeperInput) {
    this.id = id ?? null;
    this.name = name;
    this.shift = shift ?? null;
  }

  validate(): string[] {
    const errors: string[] = [];
    if (!this.name || typeof this.name !== 'string') {
      errors.push("Il campo 'name' e' obbligatorio e deve essere una stringa.");
    }
    return errors;
  }

  toJSON(): KeeperInput {
    return {
      id: this.id,
      name: this.name,
      shift: this.shift,
    };
  }

  static fromPrisma(record: PrismaKeeper | null): Keeper | null {
    if (!record) return null;
    return new Keeper({
      id: record.id,
      name: record.name,
      shift: record.shift,
    });
  }
}