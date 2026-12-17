// ============================================================================
//  src/services/AuditLogger.ts
// ============================================================================

// Definimos una interfaz para estructurar cómo se va a ver la línea final del log
export interface LogEntry {
  DATE: string;
  azione: string;
  [key: string]: any; // Permite fusionar dinámicamente cualquier propiedad de 'dettagli'
}

export default class AuditLogger {
  /**
   * Scrive una voce di registro (log) nel sistema.
   * @param azione Il nome dell'operazione (es: 'create_animal', 'delete_enclosure')
   * @param dettagli Oggetto contenente dati extra variabili
   */
  public log(azione: string, dettagli: Record<string, any>): void {
    const voce: LogEntry = { 
      DATE: new Date().toUTCString(), 
      azione, 
      ...dettagli 
    };
    
    console.log('[ZOO]', JSON.stringify(voce));
  }
}