import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

type ProdutoJson = { id: number; codigo: string; nome: string; categoria: string; estoqueMinimo: number };
type LoteJson = { id: number; produtoId: number; lote: string; validade: string; local: string; quantidade: number };
type MovJson = { id: number; loteId: number; tipo: string; quantidade: number; data: string; observacao: string };

async function main() {
  const dadosPath = path.join(__dirname, '..', '..', 'dados');

  const produtos = JSON.parse(fs.readFileSync(path.join(dadosPath, 'produtos.json'), 'utf-8')) as ProdutoJson[];
  const lotes = JSON.parse(fs.readFileSync(path.join(dadosPath, 'lotes.json'), 'utf-8')) as LoteJson[];
  const movimentacoes = JSON.parse(fs.readFileSync(path.join(dadosPath, 'movimentacoes.json'), 'utf-8')) as MovJson[];

  const locaisNomes = Array.from(new Set(lotes.map((l: LoteJson) => l.local)));
  const locaisMap: Record<string, { id: number }> = {};

  for (const nome of locaisNomes) {
    const local = await prisma.local.upsert({ where: { nome }, update: {}, create: { nome } });
    locaisMap[nome] = local;
  }

  const produtosMap: Record<number, { id: number }> = {};
  for (const prod of produtos) {
    const produto = await prisma.produto.upsert({
      where: { codigo: prod.codigo },
      update: { nome: prod.nome, categoria: prod.categoria, estoqueMinimo: prod.estoqueMinimo },
      create: { nome: prod.nome, codigo: prod.codigo, categoria: prod.categoria, estoqueMinimo: prod.estoqueMinimo },
    });
    produtosMap[prod.id] = produto;
  }

  const lotesMap: Record<number, { id: number }> = {};
  for (const lote of lotes) {
    const novoLote = await prisma.lote.create({
      data: {
        codigo: lote.lote,
        dataVencimento: new Date(lote.validade),
        quantidade: lote.quantidade,
        produtoId: produtosMap[lote.produtoId].id,
        localId: locaisMap[lote.local].id,
      },
    });
    lotesMap[lote.id] = novoLote;
  }

  for (const mov of movimentacoes) {
    await prisma.movimentacao.create({
      data: {
        tipo: mov.tipo,
        quantidade: mov.quantidade,
        data: new Date(mov.data),
        observacao: mov.observacao,
        loteId: lotesMap[mov.loteId].id,
      },
    });
  }

  console.log('✅ Dados importados com sucesso dos arquivos JSON!');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });