
import React, { useMemo, useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ElectionService } from '../services/electionService';
import { CANDIDATES } from '../constants';
import { ElectionResult } from '../types';
import { Button } from './ui/Button';

export const AdminDashboard: React.FC<{ onUnlock: (password: string) => Promise<void>, onReset: (password: string) => Promise<void> }> = ({ onUnlock, onReset }) => {
  const [results, setResults] = useState<ElectionResult[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    const fetchResults = async () => {
      try {
        setIsLoading(true);
        const data = await ElectionService.getResults();
        setResults(data);
      } catch (error) {
        console.error('Failed to fetch results:', error);
        // Fallback to local cache
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchResults();
    // Refresh every 2 seconds for real-time updates
    const interval = setInterval(fetchResults, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleUnlock = async () => {
    const password = prompt("Masukkan password admin:");
    if (!password) return;

    try {
      setIsUnlocking(true);
      setError(null);
      await onUnlock(password);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal unlock sesi';
      setError(message);
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleReset = async () => {
    if (!confirm("Apakah Anda yakin ingin menghapus SEMUA data suara?")) return;

    const password = prompt("Masukkan password admin untuk konfirmasi:");
    if (!password) return;

    try {
      setIsResetting(true);
      setError(null);
      await onReset(password);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal reset pemilihan';
      setError(message);
    } finally {
      setIsResetting(false);
    }
  };
  
  const chartData = useMemo(() => {
    return results.map((r, idx) => ({
      name: `Calon ${r.candidateId.replace('cand_', '')}`,
      fullName: r.candidateName,
      votes: r.voteCount,
      percentage: r.percentage.toFixed(1)
    }));
  }, [results]);

  const totalVotes = results.reduce((acc, curr) => acc + curr.voteCount, 0);
  const leadingCandidate = useMemo(() => {
    if (totalVotes === 0) return null;
    return [...results].sort((a, b) => b.voteCount - a.voteCount)[0];
  }, [results, totalVotes]);

  const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444'];

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Admin Dashboard Pemilihan</h1>
          <p className="text-slate-500">Total Suara Masuk: <span className="font-bold text-blue-600">{totalVotes}</span></p>
          {isLoading && <p className="text-xs text-slate-400 mt-1">Memperbarui data...</p>}
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={handleUnlock} disabled={isUnlocking}>
            {isUnlocking ? 'Memproses...' : 'Unlock Sesi Berikutnya'}
          </Button>
          <Button variant="danger" onClick={handleReset} disabled={isResetting}>
            {isResetting ? 'Memproses...' : 'Reset Pemilihan'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h2 className="text-xl font-semibold mb-6">Tally Suara Real-time</h2>
          <div className="h-80 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" stroke="#64748b" />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                    formatter={(value: any) => [`${value} Suara`, 'Jumlah']}
                  />
                  <Bar dataKey="votes" radius={[0, 4, 4, 0]} barSize={40}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-400">
                <p className="italic">Belum ada data suara</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h2 className="text-xl font-semibold mb-6">Kandidat Unggul</h2>
          {leadingCandidate ? (
            <div className="text-center space-y-4">
              <div className="relative inline-block">
                <div className="w-32 h-32 rounded-full mx-auto ring-4 ring-yellow-400 bg-slate-100 flex items-center justify-center">
                  <div className="text-4xl font-bold text-slate-300">
                    {leadingCandidate.candidateId.replace('cand_', '')}
                  </div>
                </div>
                <span className="absolute -bottom-2 right-0 bg-yellow-400 text-yellow-900 text-xs font-bold px-3 py-1 rounded-full shadow-md uppercase">
                  Leading
                </span>
              </div>
              <div>
                <p className="text-lg font-bold text-slate-800">
                  {leadingCandidate.candidateName}
                </p>
                <p className="text-4xl font-black text-blue-600 mt-2">
                  {leadingCandidate.percentage.toFixed(1)}%
                </p>
                <p className="text-slate-500 text-sm mt-1">{leadingCandidate.voteCount} Suara</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-48 text-slate-400 text-center italic">
              Belum ada suara masuk
            </div>
          )}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {results.map((r, idx) => (
          <div key={r.candidateId} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white`} style={{ backgroundColor: COLORS[idx] }}>
              {r.candidateId.replace('cand_', '')}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium text-slate-500 truncate">{r.candidateName}</p>
              <p className="text-xl font-bold text-slate-800">{r.voteCount} <span className="text-xs font-normal text-slate-400">suara</span></p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
