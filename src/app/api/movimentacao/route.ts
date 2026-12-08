import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

// Validação isolada (SOLID)
const movimentacaoSchema = z.object({
  loteId: z.number(),
  tipo: z.enum(['ENTRADA', 'SAIDA']),
  quantidade: z.number().min(1, 'A quantidade deve ser maior que zero'),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = movimentacaoSchema.parse(body);

    const lote = await prisma.lote.findUnique({ where: { id: validated.loteId } });
    if (!lote) return NextResponse.json({ error: 'Lote não encontrado' }, { status: 404 });

    // Regra de negócio: Impedir estoque negativo
    if (validated.tipo === 'SAIDA' && (lote.quantidade - validated.quantidade) < 0) {
      return NextResponse.json({ error: 'Estoque insuficiente para esta saída.' }, { status: 400 });
    }

    const novaQuantidade = validated.tipo === 'ENTRADA' 
      ? lote.quantidade + validated.quantidade 
      : lote.quantidade - validated.quantidade;

    // Transação para garantir integridade (SOLID)
    await prisma.$transaction([
      prisma.lote.update({ where: { id: validated.loteId }, data: { quantidade: novaQuantidade } }),
      prisma.movimentacao.create({
        data: { loteId: validated.loteId, tipo: validated.tipo, quantidade: validated.quantidade },
      }),
    ]);

    return NextResponse.json({ success: true, message: 'Movimentação registrada com sucesso' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: 'Erro interno no servidor' }, { status: 500 });
  }
}