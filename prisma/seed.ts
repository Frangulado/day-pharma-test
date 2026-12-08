import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function main() {
  // Caminho para os arquivos JSON
  const dadosPath = path.join(__dirname, '..', '..', 'dados');
  
  // Ler os arquivos JSON
  const produtos = JSON.parse(fs.readFileSync(path.join(dadosPath, 'produtos.json'), 'utf-8'));
  const lotes = JSON.parse(fs.readFileSync(path.join(dadosPath, 'lotes.json'), 'utf-8'));
  const movimentacoes = JSON.parse(fs.readFileSync(path.join(dadosPath, 'movimentacoes.json'), 'utf-8'));

  // Criar locais únicos
  const locaisNomes = Array.from(new Set(lotes.map(l => l.local)));
  const locaisMap: { [key: string]: any } = {};
  
  for (const nome of locaisNomes) {
    const local = await prisma.local.upsert({
      where: { nome },
      update: {},
      create: { nome },
    });
    locaisMap[nome] = local;
  }

  // Criar produtos
  const produtosMap: { [key: number]: any } = {};
  for (const prod of produtos) {
    const produto = await prisma.produto.upsert({
      where: { codigo: prod.codigo },
      update: {
        nome: prod.nome,
        categoria: prod.categoria,
        estoqueMinimo: prod.estoqueMinimo,
      },
      create: {
        nome: prod.nome,
        codigo: prod.codigo,
        categoria: prod.categoria,
        estoqueMinimo: prod.estoqueMinimo,
      },
    });
    produtosMap[prod.id] = produto;
  }

  // Criar lotes
  const lotesMap: { [key: number]: any } = {};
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

  // Criar movimentações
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

main()
