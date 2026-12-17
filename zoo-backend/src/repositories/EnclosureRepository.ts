import prisma from '../config/database.js';
import Enclosure from '../models/Enclosure.js';

export interface EnclosureData {
  name: string;
  habitat: string;
  capacity: number;
}

export default class EnclosureRepository {

  async findAll(): Promise<Enclosure[]> {
    const rows = await prisma.enclosure.findMany({
      include: { animals: true },
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => Enclosure.fromPrisma(row)!);
  }

  async findById(id: number): Promise<Enclosure | null> {
    const row = await prisma.enclosure.findUnique({
      where: { id },
      include: { animals: true },
    });
    return Enclosure.fromPrisma(row);
  }

  async findByName(name: string): Promise<Enclosure | null> {
    const row = await prisma.enclosure.findUnique({ where: { name } });
    return Enclosure.fromPrisma(row);
  }

  async create(data: EnclosureData): Promise<Enclosure> {
    const row = await prisma.enclosure.create({
      data: {
        name: data.name,
        habitat: data.habitat,
        capacity: data.capacity,
      },
      include: { animals: true },
    });
    return Enclosure.fromPrisma(row)!;
  }

  async update(id: number, data: Partial<EnclosureData>): Promise<Enclosure> {
    const row = await prisma.enclosure.update({
      where: { id },
      data,
      include: { animals: true },
    });
    return Enclosure.fromPrisma(row)!;
  }

  async delete(id: number): Promise<void> {
    await prisma.enclosure.delete({ where: { id } });
  }
}