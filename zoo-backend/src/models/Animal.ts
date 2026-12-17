// 'import type' importa SOLO il tipo (sparisce a runtime): qui prendiamo da
// Prisma il tipo della riga del DB, così non dobbiamo descriverlo a mano.
import type { Animal as PrismaAnimal } from '@prisma/client';

// Un'INTERFACCIA descrive la "forma" dei dati in ingresso (body HTTP o riga DB).
// Il "?" rende un campo opzionale; "number | null" significa "numero oppure null".
export interface AnimalInput {
  id?: number | null;
  name: string;
  species: string;
  age: number;
  weightKg?: number | null;   // campo aggiunto nell'esercizio della GUIDA (opzionale)
  enclosureId?: number | null;
}
export interface AnimalData {
  name: string;
  species: string;
  age: number;
  weightKg?: number | null;
  enclosureId?: number | null;
}

export default class Animal {
  // In strict ogni proprietà va DICHIARATA con il suo tipo. Nota: qui i campi NON
  // sono opzionali (niente "?"): dopo il costruttore un Animal ha sempre questi valori.
  id: number | null;
  name: string;
  species: string;
  age: number;
  weightKg: number | null;
  enclosureId: number | null;

  // Annotiamo il parametro con l'interfaccia: TS controlla che gli passino i campi giusti.
  constructor({ id = null, name, species, age, weightKg = null, enclosureId = null }: AnimalInput) {
    this.id = id;
    this.name = name;
    this.species = species;
    this.age = age;
    this.weightKg = weightKg;
    this.enclosureId = enclosureId;
  }

  // ": string[]" dichiara che il metodo restituisce un array di stringhe (gli errori).
  validate(): string[] {
    const errors: string[] = [];
    if (!this.name || typeof this.name !== 'string') {
      errors.push("Il campo 'name' e' obbligatorio e deve essere una stringa.");
    }
    if (!this.species || typeof this.species !== 'string') {
      errors.push("Il campo 'species' e' obbligatorio e deve essere una stringa.");
    }
    if (!Number.isInteger(this.age) || this.age < 0) {
      errors.push("Il campo 'age' deve essere un intero >= 0.");
    }
    // weightKg è opzionale: lo controlliamo solo se è stato fornito.
    if (this.weightKg != null && (typeof this.weightKg !== 'number' || this.weightKg <= 0)) {
      errors.push("Il campo 'weightKg', se presente, deve essere un numero > 0.");
    }
    return errors;
  }

  // ": boolean" = restituisce vero/falso.
  isAdult(): boolean {
    return this.age >= 2;
  }

  // toJSON decide la "forma pubblica" dell'animale (la chiama res.json automaticamente).
  // Non annotiamo il tipo di ritorno: lo lasciamo dedurre a TS dall'oggetto restituito.
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      species: this.species,
      age: this.age,
      weightKg: this.weightKg,
      enclosureId: this.enclosureId,
      isAdult: this.isAdult(),
    };
  }

  // Metodo STATICO (si chiama su Animal, non su un'istanza): trasforma una riga
  // del DB nell'oggetto di dominio. Riceve un PrismaAnimal o null, e
  // restituisce un Animal o null (è quello che dice "Animal | null").
  static fromPrisma(record: PrismaAnimal | null): Animal | null {
    if (!record) return null;
    return new Animal({
      id: record.id,
      name: record.name,
      species: record.species,
      age: record.age,
      weightKg: record.weightKg,   // Prisma sa già che è "number | null": zero lavoro per noi
      enclosureId: record.enclosureId,
    });
  }
}