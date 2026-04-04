import { useApp } from '@/context/AppContext';

import { FileCard } from '@/components/FileCard';
import { FileViewer } from '@/components/FileViewer';
import { MaterialFile } from '@/types';
import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Files, Eye, FileText, Image as ImageIcon, Presentation, ArrowRight, Gavel, ClipboardList, Camera, BookOpen } from 'lucide-react';

const catIcons: Record<string, typeof Gavel> = {
  'Sidang Pleno': Gavel,
  'Laporan Pertanggungjawaban': BookOpen,
  'Program Kerja': ClipboardList,
  'Dokumentasi': Camera,
};

export default function Dashboard() {
  const { files, stats, categories } = useApp();
  const [viewingFile, setViewingFile] = useState<MaterialFile | null>(null);
  const [candidates, setCandidates] = useState<{ id: string; name: string; votes: number }[]>([]);
  const [newCandidateName, setNewCandidateName] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('muscab-vote-candidates');
      if (saved) {
        setCandidates(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Gagal memuat data calon dari localStorage', error);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('muscab-vote-candidates', JSON.stringify(candidates));
  }, [candidates]);

  const latestFiles = useMemo(
    () => [...files].sort((a, b) => b.uploadDate.localeCompare(a.uploadDate)).slice(0, 4),
    [files]
  );

  const mostViewed = useMemo(
    () => [...files].sort((a, b) => b.views - a.views).slice(0, 3),
    [files]
  );

  return (
    <div className="space-y-6">

      {/* Hero */}
      <div className="rounded-2xl bg-primary p-6 md:p-8 text-primary-foreground">
        <h1 className="text-2xl md:text-3xl font-extrabold mb-2">MUSCAB DPC BANTEN HISWANA MIGAS</h1>
        <p className="text-primary-foreground/80 text-sm md:text-base mb-1">Musyawarah Cabang • 23 April 2026</p>
        <p className="text-primary-foreground/60 text-sm max-w-xl">
          Portal digital untuk mengakses seluruh dokumen, presentasi, dan dokumentasi kegiatan Muscab Hiswana Migas.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total File', value: stats.total, icon: Files, color: 'text-primary' },
          { label: 'Total Dilihat', value: stats.totalViews.toLocaleString(), icon: Eye, color: 'text-accent' },
          { label: 'Dokumen PDF', value: stats.pdf, icon: FileText, color: 'text-destructive' },
          { label: 'Presentasi', value: stats.ppt, icon: Presentation, color: 'text-secondary' },
        ].map(s => (
          <div key={s.label} className="glass-card rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <s.icon className={`h-5 w-5 ${s.color}`} />
              <span className="text-xs text-muted-foreground font-medium">{s.label}</span>
            </div>
            <p className="text-2xl font-bold text-foreground">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Pemilihan Ketua */}
      <div>
        <h2 className="text-lg font-bold text-foreground mb-3">Hitung Suara Calon Ketua</h2>
        <div className="glass-card rounded-xl p-4 mb-4">
          <form
            onSubmit={e => {
              e.preventDefault();
              const name = newCandidateName.trim();
              if (!name) return;
              if (candidates.some(c => c.name.toLowerCase() === name.toLowerCase())) {
                setErrorMessage('Calon sudah ada.');
                return;
              }
              const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? (crypto as { randomUUID(): string }).randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
              setCandidates(prev => [...prev, { id, name, votes: 0 }]);
              setNewCandidateName('');
              setErrorMessage('');
            }}
            className="mb-3 grid grid-cols-1 md:grid-cols-3 gap-2"
          >
            <input
              value={newCandidateName}
              onChange={e => setNewCandidateName(e.target.value)}
              placeholder="Nama calon ketua"
              className="input input-bordered w-full"
            />
            <button type="submit" className="btn btn-primary w-full md:col-span-1">
              Tambah Calon
            </button>
            <button
              type="button"
              className="btn btn-secondary w-full md:col-span-1"
              onClick={() => setCandidates(prev => prev.map(c => ({ ...c, votes: 0 })))}
            >
              Reset Suara
            </button>
          </form>
          {errorMessage && <p className="text-sm text-destructive mb-2">{errorMessage}</p>}
          <div className="space-y-2">
            {candidates.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada calon terdaftar.</p>
            ) : (
              candidates.map(candidate => (
                <div key={candidate.id} className="flex items-center gap-2">
                  <div className="flex-1">
                    <p className="font-semibold">{candidate.name}</p>
                    <p className="text-xs text-muted-foreground">Suara: {candidate.votes}</p>
                  </div>
                  <button
                    className="btn btn-success btn-sm"
                    onClick={() => setCandidates(prev => prev.map(c => (c.id === candidate.id ? { ...c, votes: c.votes + 1 } : c)))}
                  >
                    Tambah Suara
                  </button>
                  <button
                    className="btn btn-error btn-sm"
                    onClick={() => setCandidates(prev => prev.filter(c => c.id !== candidate.id))}
                  >
                    Hapus
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Kategori */}
      <div>
        <h2 className="text-lg font-bold text-foreground mb-3">Kategori</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {categories.map(cat => {
            const Icon = catIcons[cat.name] || FileText;
            const count = files.filter(f => f.category === cat.name).length;
            return (
              <Link
                key={cat.name}
                to={`/materials?category=${encodeURIComponent(cat.name)}`}
                className="glass-card rounded-xl p-4 hover:shadow-md transition-all group"
              >
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/20 transition-colors">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-sm font-semibold text-foreground mb-0.5">{cat.name}</h3>
                <p className="text-xs text-muted-foreground">{count} file</p>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Latest Materials */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold text-foreground">Materi Terbaru</h2>
          <Link to="/materials" className="text-sm text-primary font-medium flex items-center gap-1 hover:underline">
            Lihat Semua <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {latestFiles.map(file => (
            <FileCard key={file.id} file={file} onView={setViewingFile} />
          ))}
        </div>
      </div>

      {/* Most Viewed */}
      <div>
        <h2 className="text-lg font-bold text-foreground mb-3">Paling Banyak Dilihat</h2>
        <div className="glass-card rounded-xl divide-y divide-border">
          {mostViewed.map((file, i) => (
            <button
              key={file.id}
              onClick={() => setViewingFile(file)}
              className="w-full flex items-center gap-3 p-3.5 hover:bg-muted/50 transition-colors text-left"
            >
              <span className="text-lg font-bold text-muted-foreground/40 w-6">#{i + 1}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{file.title}</p>
                <p className="text-xs text-muted-foreground">{file.category}</p>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Eye className="h-3.5 w-3.5" /> {file.views}
              </div>
            </button>
          ))}
        </div>
      </div>

      {viewingFile && <FileViewer file={viewingFile} onClose={() => setViewingFile(null)} />}
    </div>
  );
}
