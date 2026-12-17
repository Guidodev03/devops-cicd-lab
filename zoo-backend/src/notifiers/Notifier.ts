// src/notifiers/Notifier.ts


export class Notifier {
  invia(messaggio: string): void {
    throw new Error('Metodo invia() non implementato in questa sottoclasse');
  }
}

export class ConsoleNotifier extends Notifier {
  invia(messaggio: string): void {
    console.log('[NOTIFICA]', messaggio);
  }
}

export class EmailNotifier extends Notifier {
  invia(messaggio: string): void {
    console.log('📧 email inviata con il testo:', messaggio);
  }
}