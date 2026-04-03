import { useEffect, useState } from 'react';
import { VoteCounter } from '@/components/VoteCounter';

export default function Vote() {
  const [cleanMode, setCleanMode] = useState(false);
  const [theme, setTheme] = useState('default');

  useEffect(() => {
    const savedTheme = localStorage.getItem('muscab-theme') || 'default';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  const changeTheme = (newTheme: string) => {
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('muscab-theme', newTheme);
  };


  const toggleFullScreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      document.documentElement.requestFullscreen?.();
    }
  };

  return (
    <div className="space-y-6 transition-all duration-500">
      {!cleanMode && (
        <div className="transition-all duration-500" >
          <h1 className="text-2xl md:text-3xl font-extrabold">Perhitungan Suara Calon Ketua</h1>
          <p className="text-muted-foreground">Kelola calon dan tambah suara secara manual bagi setiap calon ketua.</p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className={`btn ${cleanMode ? 'btn-outline' : 'btn-primary'}`}
              onClick={() => setCleanMode(false)}
            >
              Mode Biasa
            </button>
            <button
              type="button"
              className={`btn ${cleanMode ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setCleanMode(true)}
            >
              Clean Mode
            </button>
            <select
              value={theme}
              onChange={(e) => changeTheme(e.target.value)}
              className="select select-bordered"
            >
              <option value="default">Tema Default</option>
              <option value="red">Tema Merah</option>
              <option value="blue">Tema Biru</option>
              <option value="green">Tema Hijau</option>
            </select>
            <p className="text-sm text-muted-foreground">
              {cleanMode
                ? 'Clean Mode aktif - tampilan minimal untuk perhitungan fokus.'
                : 'Mode biasa aktif.'}
            </p>
          </div>
        </div>
      )}

      <VoteCounter cleanMode={cleanMode} />
    </div>
  );
}
