import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const busca = searchParams.get('busca') || '';
    const localId = searchParams.get('localId');

    const where: any = {};
    if (busca) {
      where.OR = [
        { produto: { nome: { contains: busca } } },
        { produto: { codigo: { contains: busca } } },
        { codigo: { contains: busca } },
      ];
    }
    if (localId) where.localId = parseInt(localId);

    const lotes = await prisma.lote.findMany({
      where,
      include: { produto: true, local: true },
      orderBy: { dataVencimento: 'asc' },
    });

    return NextResponse.json(lotes);
  } catch (error) {
    console.error('Erro na API de estoque:', error);
    return NextResponse.json({ error: 'Erro ao buscar estoque' }, { status: 500 });
  }
}