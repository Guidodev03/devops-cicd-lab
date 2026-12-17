// ============================================================================
//  app.ts  —  Il "COMPOSITION ROOT"
// ============================================================================

import express, { Express, Request, Response } from "express";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

// Repositorios
import AnimalRepository from "./repositories/AnimalRepository.js";
import EnclosureRepository from "./repositories/EnclosureRepository.js";
import KeeperRepository from "./repositories/KeeperRepository.js";
import AdoptionRepository from "./repositories/AdoptionRepository.js";

// Servicios
import AnimalService from "./services/AnimalService.js";
import EnclosureService from "./services/EnclosureService.js";
import KeeperService from "./services/KeeperService.js";
import AdoptionService from "./services/AdoptionService.js";
import AuditLogger from "./services/AuditLogger.js";
import { ConsoleNotifier } from "./notifiers/Notifier.js";

// Controladores
import AnimalController from "./controllers/AnimalController.js";
import EnclosureController from "./controllers/EnclosureController.js";
import KeeperController from "./controllers/KeeperController.js";
import AdoptionController from "./controllers/AdoptionController.js";
// logsSystem
import { pinoHttp } from "pino-http";
import { register, httpRequests } from "./metrics.js";

// Routers (Factories)
import createAnimalRouter from "./routes/animalRoutes.js";
import createEnclosureRouter from "./routes/enclosureRoutes.js";
import createKeeperRouter from "./routes/keeperRoutes.js";
import createAdoptionRouter from "./routes/adoptionRoutes.js";
// import { from } from "node:stream/iter";

export default function createApp(): Express {
  const app: Express = express();

  // Middleware global para parsear JSON
  app.use(pinoHttp());
  app.use(express.json());

  // Conta ogni richiesta quando finisce. Va registrato PRIMA delle rotte,
  // altrimenti le richieste a /api/* non verrebbero contate.
  app.use((req, res, next) => {
    const route = req.path; // letto subito: i router annidati modificano req.path
    res.on("finish", () => {
      httpRequests.inc({
        method: req.method,
        route,
        status: res.statusCode,
        env: process.env.APP_ENV ?? "local", // staging / production / local
      });
    });
    next();
  });

  // 1. Instanciación de la capa de Datos (Repositories)
  const animalRepository = new AnimalRepository();
  const enclosureRepository = new EnclosureRepository();
  const keeperRepository = new KeeperRepository();
  const adoptionRepository = new AdoptionRepository();

  // 2. Instanciación de Servicios Transversales / Utilitarios
  const auditLogger = new AuditLogger();
  const notifier = new ConsoleNotifier();

  // 3. Instanciación de la capa de Negocio (Services)
  // -> Ajustado: Pasamos las dependencias exactas que sus constructores TS esperan
  const animalService = new AnimalService(
    animalRepository,
    enclosureRepository,
    auditLogger,
    notifier,
  );
  const enclosureService = new EnclosureService(enclosureRepository);
  const keeperService = new KeeperService(
    keeperRepository,
    enclosureRepository,
  ); // 💡 Corregido: agregada dependencia del recinto
  const adoptionService = new AdoptionService(
    adoptionRepository,
    animalRepository,
    notifier,
  );

  // 4. Instanciación de la capa de Entrada (Controllers)
  const animalController = new AnimalController(animalService);
  const enclosureController = new EnclosureController(enclosureService);
  const keeperController = new KeeperController(keeperService);
  const adoptionController = new AdoptionController(adoptionService);

  // --- HEALTHCHECK ---
  app.get("/health", (req: Request, res: Response) => {
    res.status(200).json({
      status: "ok",
      env: process.env.APP_ENV ?? "local", // 👈 staging / production / local
      timestamp: new Date().toISOString()
    });
  });

  // --- METRICS ----

  // --- MONTAGGIO ROTTE ---
  // Acoplamos los Routers pasando sus controladores tipados a través de las Factories
  app.use("/api/adoptions", createAdoptionRouter(adoptionController));
  app.use("/api/animals", createAnimalRouter(animalController));
  app.use("/api/keeper", createKeeperRouter(keeperController));
  app.use("/api/enclosures", createEnclosureRouter(enclosureController));
  // Endpoint che espone le metriche (lo leggerà Prometheus).
  app.get("/metrics", async (req, res) => {
    res.set("Content-Type", register.contentType);
    res.end(await register.metrics());
  });

  // --- GESTIONE ERRORI ---
  app.use(notFoundHandler);
  app.use(errorHandler);
  app.use(pinoHttp());

  return app;
}
