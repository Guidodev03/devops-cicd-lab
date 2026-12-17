// ============================================================================
//  KeeperRepository.ts  —  L'unico posto che parla col DB per i keeper
// ============================================================================

import prisma from "../config/database.js";
import Keeper from "../models/Keeper.js";

export interface KeeperData {
  name: string;
  shift?: string | null;
  enclosureId?: number | undefined;
}

export default class KeeperRepository {
  async findAll(): Promise<Keeper[]> {
    const rows = await prisma.keeper.findMany({
      orderBy: { id: "asc" },
    });
    return rows.map((row) => Keeper.fromPrisma(row)!);
  }

  async findById(id: number): Promise<Keeper | null> {
    const row = await prisma.keeper.findUnique({
      where: { id },
    });
    return Keeper.fromPrisma(row);
  }

  async create(data: KeeperData): Promise<Keeper> {
    const row = await prisma.keeper.create({
      data: {
        name: data.name,
        shift: data.shift ?? null,
        enclosureId: data.enclosureId ?? null,
      },
      // sin include
    });
    return Keeper.fromPrisma(row)!;
  }

  async update(id: number, data: Partial<KeeperData>): Promise<Keeper> {
    const row = await prisma.keeper.update({
      where: { id },
      data,

    });
    return Keeper.fromPrisma(row)!;
  }

  

  async delete(id: number): Promise<void> {
    await prisma.keeper.delete({ where: { id } });
  }

  async countByEnclosure(enclosureId: number): Promise<number> {
    return prisma.keeper.count({ where: { enclosureId } });
  }
}
