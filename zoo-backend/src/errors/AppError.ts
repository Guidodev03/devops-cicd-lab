// ============================================================================
//  AppError.js  —  Errori "parlanti" che conoscono il proprio status HTTP
// ============================================================================
//  Se lanciamo "throw new Error('non trovato')", chi gestisce l'errore non sa
//  se rispondere 404, 400 o 500. Soluzione (OOP!): una classe di errore che
//  ESTENDE Error e porta con se' il codice HTTP, piu' sottoclassi specifiche.
//  Ottimo esempio di EREDITARIETA' applicata a qualcosa di utile.
// ============================================================================

export class AppError extends Error {
  statusCode:number
  isOperational: boolean
  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.isOperational = true; // errore "previsto", non un bug
    Error.captureStackTrace(this, this.constructor);
  }
}

// 404 — la risorsa richiesta non esiste.
export class NotFoundError extends AppError {
  constructor(message = 'Risorsa non trovata') {
    super(message, 404);
  }
}

// 400 — l'utente ha mandato dati non validi.
export class ValidationError extends AppError {
  constructor(message = 'Dati non validi') {
    super(message, 400);
  }
}

// 409 — conflitto (es. nome gia' esistente o regola di business violata).
export class ConflictError extends AppError {
  constructor(message = 'Conflitto con lo stato attuale della risorsa') {
    super(message, 409);
  }
}
