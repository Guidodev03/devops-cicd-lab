// ============================================================================
//  src/lab/capacita.ts — si esegue con: ts-node src/lab/capacita.ts
// ============================================================================

// Lo "stampo" base: un animale ha solo un nome, nessuna abilità speciale.
class Animale {
  public nome: string;
  constructor(nome: string) { 
    this.nome = nome; 
  }
}

// 1. Tipo helper per definire un costruttore generico (necessario per i Mixins in TS)
type Constructor<T = {}> = new (...args: any[]) => T;

// 2. Definizione dei MIXINS con tipizzazione forte
const Nuotatore = <TBase extends Constructor>(Base: TBase) => {
  return class extends Base {
    nuota() { 
      return `${(this as any).nome} nuota`; 
    }
  };
};

const Volatore = <TBase extends Constructor>(Base: TBase) => {
  return class extends Base {
    vola() { 
      return `${(this as any).nome} vola`; 
    }
  };
};

const Scalatore = <TBase extends Constructor>(Base: TBase) => {
  return class extends Base {
    scala() { 
      return `${(this as any).nome} sta a 3 archi`; 
    }
  };
};

// 3. Ora "componiamo" ogni animale con le capacità giuste:
class Pinguino extends Nuotatore(Animale) { }            // solo nuotare
class Pappagallo extends Volatore(Animale) { }            // solo volare
class Anatra extends Volatore(Nuotatore(Animale)) { }    // nuotare E volare
class Leone extends Animale { }                          // nessuna delle due
class Gorilla extends Scalatore(Animale) { }


// --- Proviamo: TypeScript ora conosce TUTTI i metodi composti a tempo di compilazione! ---

console.log(new Pinguino('Pingu').nuota());   // Pingu nuota
console.log(new Pappagallo('Rio').vola());     // Rio vola

const anatra = new Anatra('Duck');
console.log(anatra.nuota(), '+', anatra.vola()); // Duck nuota + Duck vola

const gorilla = new Gorilla('silvio');
console.log(gorilla.scala()); // silvio sta a 3 archi


// El leone NON ha il metodo vola(). 
// En TS, si intentás hacer `new Leone('Leo').vola`, el compilador te va a dar un ERROR 
// antes de ejecutar (lo cual es genial). Para mantener tu verificación dinámica:
const leone = new Leone('Leo') as any;
console.log('Il leone ha vola()?', typeof leone.vola); // undefined