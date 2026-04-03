import { useState } from 'react';
import { Star } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { FileCard } from '@/components/FileCard';
import { FileViewer } from '@/components/FileViewer';
import { MaterialFile } from '@/types';

export default function Favorites() {
  const { bookmarkedFiles } = useApp();
  const [viewingFile, setViewingFile] = useState<MaterialFile | null>(null);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Favorit</h1>
        <p className="text-sm text-muted-foreground">{bookmarkedFiles.length} materi disimpan</p>
      </div>

      {bookmarkedFiles.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {bookmarkedFiles.map(file => (
            <FileCard key={file.id} file={file} onView={setViewingFile} />
          ))}
        </div>
      ) : (
        <div className="glass-card rounded-xl p-12 flex flex-col items-center justify-center text-center">
          <Star className="h-12 w-12 text-muted-foreground/40 mb-3" />
          <h3 className="text-base font-semibold text-foreground mb-1">Belum ada favorit</h3>
          <p className="text-sm text-muted-foreground">Tandai materi sebagai favorit untuk menyimpannya di sini</p>
        </div>
      )}

      {viewingFile && <FileViewer file={viewingFile} onClose={() => setViewingFile(null)} />}
    </div>
  );
}
