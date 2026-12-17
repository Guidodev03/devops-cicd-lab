
// ============================================================================
//  AdoptionRepository.ts  —  L'unico posto che parla col DB per le adozioni
// ============================================================================

import prisma from '../config/database.js';
import Adoption, { AdoptionInput, AdoptionType } from '../models/Adoption.js';

export interface AdoptionData {
  sponsorName: string;
  type: AdoptionType;
  animalId: number;
}

export default class AdoptionRepository {

  async findAll(): Promise<Adoption[]> {
    const rows = await prisma.adoption.findMany({
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => Adoption.fromPrisma(row)!);
  }

  async findById(id: number): Promise<Adoption | null> {
    const row = await prisma.adoption.findUnique({ where: { id } });
    return Adoption.fromPrisma(row);
  }

  async create(data: AdoptionData): Promise<Adoption> {
    const row = await prisma.adoption.create({
      data: {
        sponsorName: data.sponsorName,
        type: data.type,
        animalId: data.animalId,
      },
    });
    return Adoption.fromPrisma(row)!;
  }
}