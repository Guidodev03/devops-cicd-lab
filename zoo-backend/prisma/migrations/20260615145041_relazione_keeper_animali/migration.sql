-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Animal" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "species" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "weightKg" REAL,
    "keeperId" INTEGER,
    "enclosureId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Animal_keeperId_fkey" FOREIGN KEY ("keeperId") REFERENCES "Keeper" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Animal_enclosureId_fkey" FOREIGN KEY ("enclosureId") REFERENCES "Enclosure" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Animal" ("age", "createdAt", "enclosureId", "id", "name", "species", "updatedAt", "weightKg") SELECT "age", "createdAt", "enclosureId", "id", "name", "species", "updatedAt", "weightKg" FROM "Animal";
DROP TABLE "Animal";
ALTER TABLE "new_Animal" RENAME TO "Animal";
CREATE INDEX "Animal_enclosureId_idx" ON "Animal"("enclosureId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
