import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const historico = await prisma.movimentacao.findMany({
      include: {
        lote: {
          include: { produto: true, local: true }
        }
      },
      orderBy: { data: 'desc' },
      take: 50 // Limita aos últimos 50 para performance
    });
    return NextResponse.json(historico);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar histórico' }, { status: 500 });
  }
}