-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Keeper" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "shift" TEXT,
    "enclosureId" INTEGER,
    CONSTRAINT "Keeper_enclosureId_fkey" FOREIGN KEY ("enclosureId") REFERENCES "Enclosure" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Keeper" ("id", "name", "shift") SELECT "id", "name", "shift" FROM "Keeper";
DROP TABLE "Keeper";
ALTER TABLE "new_Keeper" RENAME TO "Keeper";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

