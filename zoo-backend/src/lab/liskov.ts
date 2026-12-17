// ============================================================================
//  src/lab/capacita.ts — Versión Pro sin "as any" 🚀
// ============================================================================

class Animale {
  public nome: string;
  constructor(nome: string) { 
    this.nome = nome; 
  }
}

// 1. Definimos un tipo que representa cualquier constructor que tenga la propiedad 'nome'
type AnimaleConstructor = new (...args: any[]) => { nome: string };

// 2. Ahora restringimos el genérico <TBase extends AnimaleConstructor>
// De esta forma, TypeScript sabe que 'this.nome' existe de verdad y es seguro usarlo.
const Nuotatore = <TBase extends AnimaleConstructor>(Base: TBase) => {
  return class extends Base {
    nuota() { 
      return `${this.nome} nuota`; // ¡Chau 'as any'!
    }
  };
};

const Volatore = <TBase extends AnimaleConstructor>(Base: TBase) => {
  return class extends Base {
    vola() { 
      return `${this.nome} vola`;   // ¡Chau 'as any'!
    }
  };
};

const Scalatore = <TBase extends AnimaleConstructor>(Base: TBase) => {
  return class extends Base {
    scala() { 
      return `${this.nome} sta a 3 archi`; // ¡Chau 'as any'!
    }
  };
};

// 3. La composición se mantiene idéntica y ultra segura
class Pinguino extends Nuotatore(Animale) { }
class Pappagallo extends Volatore(Animale) { }
class Anatra extends Volatore(Nuotatore(Animale)) { }
class Leone extends Animale { }
class Gorilla extends Scalatore(Animale) { }

// --- Todo lo demás funciona exactamente igual, pero con esteroides de tipado ---
const anatra = new Anatra('Duck');
console.log(anatra.nuota(), '+', anatra.vola());