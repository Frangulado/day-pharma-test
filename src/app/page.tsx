// src/app/page.tsx
'use client';
import { useState, useEffect } from 'react';
import { Hospital, Search, AlertTriangle, TrendingDown, Package, ClipboardList, AlertCircle } from 'lucide-react';

type Lote = {
  id: number;
  codigo: string;
  dataVencimento: string;
  quantidade: number;
  produto: { nome: string; codigo: string; estoqueMinimo: number };
  local: { id: number; nome: string };
};

type Movimentacao = {
  id: number;
  tipo: string;
  quantidade: number;
  data: string;
  lote: {
    codigo: string;
    produto: { nome: string };
    local: { nome: string };
  };
};

export default function Home() {
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [alertas, setAlertas] = useState<{ lotesVencendo: Lote[]; estoqueBaixo: Lote[] }>({ lotesVencendo: [], estoqueBaixo: [] });
  const [historico, setHistorico] = useState<Movimentacao[]>([]);
  
  const [busca, setBusca] = useState('');
  const [localFiltro, setLocalFiltro] = useState('');
  const [abaAtiva, setAbaAtiva] = useState<'estoque' | 'historico' | 'alertas'>('estoque');
  
  const [showMovimentacao, setShowMovimentacao] = useState(false);
  const [movimentacao, setMovimentacao] = useState({ loteId: '', tipo: 'ENTRADA', quantidade: 1 });
  const [msg, setMsg] = useState('');

  const fetchEstoque = async () => {
    try {
      const params = new URLSearchParams({ busca });
      const res = await fetch(`/api/estoque?${params}`);
      const data = await res.json();
      setLotes(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Erro ao buscar estoque:', error);
      setLotes([]);
    }
  };

  const fetchAlertas = async () => {
    const res = await fetch('/api/alertas');
    const data = await res.json();
    setAlertas(data);
  };

  const fetchHistorico = async () => {
    const res = await fetch('/api/historico');
    const data = await res.json();
    setHistorico(data);
  };

  useEffect(() => {
    fetchEstoque();
    fetchAlertas();
    fetchHistorico();
  }, [busca]);

  const handleMovimentacao = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    
    const res = await fetch('/api/movimentacao', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        loteId: Number(movimentacao.loteId),
        tipo: movimentacao.tipo,
        quantidade: Number(movimentacao.quantidade)
      }),
    });
    
    const data = await res.json();
    if (res.ok) {
      setMsg('Movimentação registrada!');
      setShowMovimentacao(false);
      setMovimentacao({ loteId: '', tipo: 'ENTRADA', quantidade: 1 });
      fetchEstoque();
      fetchAlertas();
      fetchHistorico();
    } else {
      setMsg(data.error);
    }
  };

  const locais = Array.from(new Map((lotes || []).map((l: Lote) => [l.local.id, l.local])).values());
  
  const lotesFiltrados = localFiltro 
    ? lotes.filter(l => l.local.id === Number(localFiltro))
    : lotes;

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <header className="bg-white p-6 rounded-lg shadow-sm">
          <h1 className="text-2xl md:text-3xl font-bold text-blue-800 flex items-center gap-3">
            <Hospital className="text-blue-600 w-8 h-8" /> Day Pharma - Controle de Estoque
          </h1>
          <p className="text-gray-600 text-sm mt-1">Sistema de gerenciamento de produtos farmacêuticos</p>
        </header>

        {/* Cards de Alertas Rápidos */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-red-50 p-4 rounded-lg border-l-4 border-red-500">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-red-700 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" /> Lotes Vencendo (30 dias)
                </h3>
                <p className="text-3xl font-bold text-red-900 mt-1">{alertas.lotesVencendo.length}</p>
              </div>
              <button 
                onClick={() => setAbaAtiva('alertas')}
                className="text-red-600 text-sm underline hover:text-red-800"
              >
                Ver todos
              </button>
            </div>
          </div>
          
          <div className="bg-yellow-50 p-4 rounded-lg border-l-4 border-yellow-500">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-yellow-700 flex items-center gap-2">
                  <TrendingDown className="w-5 h-5" /> Estoque Baixo
                </h3>
                <p className="text-3xl font-bold text-yellow-900 mt-1">{alertas.estoqueBaixo.length}</p>
              </div>
              <button 
                onClick={() => setAbaAtiva('alertas')}
                className="text-yellow-600 text-sm underline hover:text-yellow-800"
              >
                Ver todos
              </button>
            </div>
          </div>
        </div>

        {/* Ações */}
        <div className="bg-white p-4 rounded-lg shadow-sm flex flex-col md:flex-row gap-4 items-stretch md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Buscar por nome, código ou lote..." 
              className="w-full p-3 pl-10 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-gray-900"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          
          <select 
            className="p-3 border rounded-lg bg-white md:w-1/4 text-gray-900"
            value={localFiltro}
            onChange={(e) => setLocalFiltro(e.target.value)}
          >
            <option value="">Todos os locais</option>
            {locais.map(loc => (
              <option key={loc.id} value={loc.id}>{loc.nome}</option>
            ))}
          </select>
          
          <button 
            onClick={() => setShowMovimentacao(true)}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-semibold whitespace-nowrap"
          >
            + Movimentar
          </button>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="flex border-b">
            <button
              onClick={() => setAbaAtiva('estoque')}
              className={`flex-1 px-6 py-4 font-semibold transition-colors flex items-center justify-center gap-2 ${abaAtiva === 'estoque' ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <Package className="w-5 h-5" /> Estoque
            </button>
            <button
              onClick={() => setAbaAtiva('historico')}
              className={`flex-1 px-6 py-4 font-semibold transition-colors flex items-center justify-center gap-2 ${abaAtiva === 'historico' ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <ClipboardList className="w-5 h-5" /> Histórico
            </button>
            <button
              onClick={() => setAbaAtiva('alertas')}
              className={`flex-1 px-6 py-4 font-semibold transition-colors flex items-center justify-center gap-2 ${abaAtiva === 'alertas' ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:bg-gray-50'}`}
            >
              <AlertCircle className="w-5 h-5" /> Alertas
            </button>
          </div>

          <div className="p-6">
            {/* Aba Estoque */}
            {abaAtiva === 'estoque' && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-100 text-gray-700 uppercase text-xs">
                    <tr>
                      <th className="p-3 text-left">Produto</th>
                      <th className="p-3 text-left">Código</th>
                      <th className="p-3 text-left">Lote</th>
                      <th className="p-3 text-left">Local</th>
                      <th className="p-3 text-left">Quantidade</th>
                      <th className="p-3 text-left">Vencimento</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lotesFiltrados.map((lote) => {
                      const vencendo = new Date(lote.dataVencimento) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
                      const estoqueBaixo = lote.quantidade <= lote.produto.estoqueMinimo;
                      
                      return (
                        <tr key={lote.id} className="border-b hover:bg-gray-50">
                          <td className="p-3 font-medium text-gray-900">{lote.produto.nome}</td>
                          <td className="p-3 font-mono text-gray-900">{lote.produto.codigo}</td>
                          <td className="p-3 font-mono text-gray-900">{lote.codigo}</td>
                          <td className="p-3 text-gray-900">{lote.local.nome}</td>
                          <td className={`p-3 font-bold ${estoqueBaixo ? 'text-red-600' : 'text-green-600'}`}>
                            {lote.quantidade}
                          </td>
                          <td className={`p-3 ${vencendo ? 'text-red-600 font-bold' : 'text-gray-900'}`}>
                            {new Date(lote.dataVencimento).toLocaleDateString('pt-BR')}
                          </td>
                        </tr>
                      );
                    })}
                    {lotesFiltrados.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-gray-500">Nenhum produto encontrado</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Aba Histórico */}
            {abaAtiva === 'historico' && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-100 text-gray-700 uppercase text-xs">
                    <tr>
                      <th className="p-3 text-left">Data</th>
                      <th className="p-3 text-left">Tipo</th>
                      <th className="p-3 text-left">Produto</th>
                      <th className="p-3 text-left">Lote</th>
                      <th className="p-3 text-left">Local</th>
                      <th className="p-3 text-left">Quantidade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historico.map((mov) => (
                      <tr key={mov.id} className="border-b hover:bg-gray-50">
                        <td className="p-3 text-gray-900">{new Date(mov.data).toLocaleString('pt-BR')}</td>
                        <td className="p-3">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold ${mov.tipo === 'ENTRADA' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {mov.tipo}
                          </span>
                        </td>
                        <td className="p-3 font-medium text-gray-900">{mov.lote.produto.nome}</td>
                        <td className="p-3 font-mono text-gray-900">{mov.lote.codigo}</td>
                        <td className="p-3 text-gray-900">{mov.lote.local.nome}</td>
                        <td className={`p-3 font-bold ${mov.tipo === 'ENTRADA' ? 'text-green-600' : 'text-red-600'}`}>
                          {mov.tipo === 'ENTRADA' ? '+' : '-'}{mov.quantidade}
                        </td>
                      </tr>
                    ))}
                    {historico.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-gray-500">Nenhuma movimentação registrada</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Aba Alertas */}
            {abaAtiva === 'alertas' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-bold text-red-700 mb-3 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" /> Lotes Próximos do Vencimento
                  </h3>
                  {alertas.lotesVencendo.length === 0 ? (
                    <p className="text-gray-700 text-center py-4 bg-gray-50 rounded-lg">Nenhum lote vencendo em breve</p>
                  ) : (
                    <div className="space-y-2">
                      {alertas.lotesVencendo.map(l => (
                        <div key={l.id} className="bg-red-50 p-3 rounded border border-red-200">
                          <span className="font-semibold text-gray-900">{l.produto.nome}</span>
                          <span className="text-gray-800"> - Lote: {l.codigo} - Vence: {new Date(l.dataVencimento).toLocaleDateString('pt-BR')}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                <div>
                  <h3 className="text-lg font-bold text-yellow-700 mb-3 flex items-center gap-2">
                    <TrendingDown className="w-5 h-5" /> Estoque Abaixo do Mínimo
                  </h3>
                  {alertas.estoqueBaixo.length === 0 ? (
                    <p className="text-gray-700 text-center py-4 bg-gray-50 rounded-lg">Todos os produtos estão acima do mínimo</p>
                  ) : (
                    <div className="space-y-2">
                      {alertas.estoqueBaixo.map(l => (
                        <div key={l.id} className="bg-yellow-50 p-3 rounded border border-yellow-300">
                          <span className="font-semibold text-gray-900">{l.produto.nome}</span>
                          <span className="text-gray-800"> - Lote: {l.codigo} - Qtd: <strong>{l.quantidade}</strong> / Mín: {l.produto.estoqueMinimo}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Modal de Movimentação */}
      {showMovimentacao && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Registrar Movimentação</h2>
            
            {msg && (
              <div className={`p-3 rounded mb-4 ${msg.includes('registrada') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {msg}
              </div>
            )}
            
            <form onSubmit={handleMovimentacao} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-900">Lote</label>
                <select 
                  required
                  className="w-full p-3 border rounded-lg text-gray-900"
                  value={movimentacao.loteId}
                  onChange={(e) => setMovimentacao({...movimentacao, loteId: e.target.value})}
                >
                  <option value="">Selecione o lote</option>
                  {lotes.map(l => (
                    <option key={l.id} value={l.id}>
                      {l.produto.nome} - {l.codigo} (Atual: {l.quantidade})
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-900">Tipo</label>
                <select 
                  className="w-full p-3 border rounded-lg text-gray-900"
                  value={movimentacao.tipo}
                  onChange={(e) => setMovimentacao({...movimentacao, tipo: e.target.value})}
                >
                  <option value="ENTRADA">ENTRADA</option>
                  <option value="SAIDA">SAÍDA</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1 text-gray-900">Quantidade</label>
                <input 
                  type="number" 
                  min="1"
                  required
                  className="w-full p-3 border rounded-lg text-gray-900"
                  value={movimentacao.quantidade}
                  onChange={(e) => setMovimentacao({...movimentacao, quantidade: Number(e.target.value)})}
                />
              </div>
              
              <div className="flex gap-3">
                <button 
                  type="button"
                  onClick={() => { setShowMovimentacao(false); setMsg(''); }}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 text-gray-900"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 font-semibold"
                >
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </main>
  );
}