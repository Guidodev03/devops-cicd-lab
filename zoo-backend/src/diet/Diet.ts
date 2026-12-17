import type Animal from '../models/Animal.js';

export interface Razione { tipo: string; kg: number; }

export class Diet {
  razioneGiornaliera(animal: Animal): Razione {
    throw new Error('Implementami in una sottoclasse');
  }
}
export class Carnivoro extends Diet {
  razioneGiornaliera(animal: Animal): Razione { return { tipo: 'carne', kg: animal.age * 2 }; }
}
export class Erbivoro extends Diet {
  razioneGiornaliera(animal: Animal): Razione { return { tipo: 'fieno', kg: 5 }; }
}
export class Onnivoro extends Diet {
  razioneGiornaliera(animal: Animal): Razione { return { tipo: 'misto', kg: 3 }; }
}

// 'Record<string, Diet>' = mappa da nome-specie a una Dieta.
export const PER_SPECIE: Record<string, Diet> = {
  Leone: new Carnivoro(),
  Zebra: new Erbivoro(),
  Giraffa: new Erbivoro(),
  Gorilla: new Onnivoro(),
  Pappagallo: new Onnivoro(),
  Pinguino: new Carnivoro(),
};