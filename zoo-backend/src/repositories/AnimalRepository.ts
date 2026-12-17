import prisma from '../config/database.js';
import Animal, { AnimalData } from '../models/Animal.js';

export default class AnimalRepository {

  async findAll(): Promise<Animal[]> {
    const rows = await prisma.animal.findMany({
      include: { enclosure: true },
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => Animal.fromPrisma(row)!);
  }

  async findById(id: number): Promise<Animal | null> {
    const row = await prisma.animal.findUnique({
      where: { id },
      include: { enclosure: true },
    });
    return Animal.fromPrisma(row);
  }

  async create(data: AnimalData): Promise<Animal> {
    const row = await prisma.animal.create({
      data: {
        name: data.name,
        species: data.species,
        age: data.age,
        weightKg: data.weightKg ?? null,
        enclosureId: data.enclosureId ?? null,
      },
      include: { enclosure: true },
    });
    return Animal.fromPrisma(row)!;
  }

  async update(id: number, data: Partial<AnimalData>): Promise<Animal> {
    const row = await prisma.animal.update({ where: { id }, data, include: { enclosure: true } });
    return Animal.fromPrisma(row)!;
  }

  async delete(id: number): Promise<void> {
    await prisma.animal.delete({ where: { id } });
  }
}