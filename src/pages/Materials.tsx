import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Plus, LayoutGrid, List, FileText, Image, Presentation, Star, Eye, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { FileCard } from '@/components/FileCard';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { FileViewer } from '@/components/FileViewer';
import { UploadModal } from '@/components/UploadModal';

import { MaterialFile, Category, FileType } from '@/types';

export default function Materials() {
  const { user, filteredFiles, searchQuery, setSearchQuery, categoryFilter, setCategoryFilter, typeFilter, setTypeFilter, categories, bookmarks, toggleBookmark, deleteFile, loading } = useApp();
  const { isAdmin } = useAuth();
  const [viewingFile, setViewingFile] = useState<MaterialFile | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchParams] = useSearchParams();

  // Apply URL category filter
  useEffect(() => {
    const cat = searchParams.get('category');
    if (cat && categories.some(c => c.name === cat)) {
      setCategoryFilter(cat as Category);
    }
  }, [searchParams, setCategoryFilter, categories]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Materi</h1>
          <p className="text-sm text-muted-foreground">{filteredFiles.length} file ditemukan</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-input bg-card p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              className={cn('flex h-8 w-8 items-center justify-center rounded-md transition-colors', viewMode === 'grid' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn('flex h-8 w-8 items-center justify-center rounded-md transition-colors', viewMode === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
          <button
            onClick={() => isAdmin ? setShowUpload(true) : null}
            disabled={!isAdmin}
            title={!isAdmin ? 'Hanya admin yang bisa upload' : 'Upload materi baru'}
            className="flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="h-4 w-4" /> Upload
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Cari materi..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-input bg-card pl-9 pr-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value as Category | 'all')}
          className="rounded-lg border border-input bg-card px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">Semua Kategori</option>
          {categories.map(c => (
            <option key={c.name} value={c.name}>{c.name}</option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={e => setTypeFilter(e.target.value as FileType | 'all')}
          className="rounded-lg border border-input bg-card px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">Semua Tipe</option>
          <option value="pdf">PDF</option>
          <option value="image">Gambar</option>
          <option value="ppt">PowerPoint</option>
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="glass-card rounded-xl p-4 space-y-4 animate-fade-in">
              <Skeleton className="h-40 rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="h-4 rounded-md" />
                <Skeleton className="h-3 rounded-md w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredFiles.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredFiles.map(file => (
              <FileCard key={file.id} file={file} onView={setViewingFile} />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filteredFiles.map(file => {
              const fileIcons: Record<string, { icon: typeof FileText; colorClass: string }> = {
                pdf: { icon: FileText, colorClass: 'bg-destructive/10 text-destructive' },
                image: { icon: Image, colorClass: 'bg-accent/10 text-accent' },
                ppt: { icon: Presentation, colorClass: 'bg-secondary/20 text-secondary-foreground' },
              };
              const { icon: Icon, colorClass } = fileIcons[file.fileType] || fileIcons.pdf;
              const isBookmarked = bookmarks.has(file.id);

              return (
                <div
                  key={file.id}
                  onClick={() => setViewingFile(file)}
                  className="group glass-card flex items-center gap-4 rounded-xl p-3 hover:shadow-md transition-all cursor-pointer animate-fade-in"
                >
                  <div className={cn('flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg', colorClass)}>
                    <Icon className="h-6 w-6 opacity-70" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-foreground truncate">{file.title}</h3>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                      <span>{file.category}</span>
                      <span>{file.fileType.toUpperCase()}</span>
                      <span>{file.size}</span>
                      <span>{new Date(file.uploadDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Eye className="h-3.5 w-3.5" /> {file.views}
                    </span>
                    <button
                      onClick={e => { e.stopPropagation(); toggleBookmark(file.id); }}
                      className={cn('h-8 w-8 rounded-full flex items-center justify-center transition-colors', isBookmarked ? 'text-secondary' : 'text-muted-foreground/50 opacity-0 group-hover:opacity-100 hover:text-foreground')}
                    >
                      <Star className={cn('h-4 w-4', isBookmarked && 'fill-current')} />
                    </button>
                    {isAdmin && (
                      <button
                        onClick={e => { e.stopPropagation(); deleteFile(file.id); }}
                        className="h-8 w-8 rounded-full text-muted-foreground/50 opacity-0 group-hover:opacity-100 hover:text-destructive flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="glass-card rounded-xl p-12 flex flex-col items-center justify-center text-center">
          <SlidersHorizontal className="h-12 w-12 text-muted-foreground/40 mb-3" />
          <h3 className="text-base font-semibold text-foreground mb-1">Tidak ada materi ditemukan</h3>
          <p className="text-sm text-muted-foreground">Coba ubah filter atau kata kunci pencarian</p>
        </div>
      )}
      {viewingFile && <FileViewer file={viewingFile} onClose={() => setViewingFile(null)} />}
      {showUpload && <UploadModal onClose={() => setShowUpload(false)} />}
    </div>
  );
}
