import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { addDays } from 'date-fns';

const prisma = new PrismaClient();

export async function GET() {
  try {
    const hoje = new Date();
    const alertaVencimento = addDays(hoje, 30);

    const lotesVencendo = await prisma.lote.findMany({
      where: { dataVencimento: { lte: alertaVencimento } },
      include: { produto: true },
    });

    const todosLotes = await prisma.lote.findMany({ include: { produto: true } });
    const estoqueBaixo = todosLotes.filter(l => l.quantidade <= l.produto.estoqueMinimo);

    return NextResponse.json({ lotesVencendo, estoqueBaixo });
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar alertas' }, { status: 500 });
  }
}