import { FileText, Image, Presentation, Star, Trash2, Eye } from 'lucide-react';
import { MaterialFile } from '@/types';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

const fileIcons: Record<string, { icon: typeof FileText; colorClass: string }> = {
  pdf: { icon: FileText, colorClass: 'bg-destructive/10 text-destructive' },
  image: { icon: Image, colorClass: 'bg-accent/10 text-accent' },
  ppt: { icon: Presentation, colorClass: 'bg-secondary/20 text-secondary-foreground' },
};

interface FileCardProps {
  file: MaterialFile;
  onView: (file: MaterialFile) => void;
}

export function FileCard({ file, onView }: FileCardProps) {
  const { user, bookmarks, toggleBookmark, deleteFile } = useApp();
  const { isAdmin } = useAuth();
  const isBookmarked = bookmarks.has(file.id);
  const { icon: Icon, colorClass } = fileIcons[file.fileType] || fileIcons.pdf;

  return (
    <div
      className="group glass-card rounded-xl overflow-hidden hover:shadow-md transition-all duration-200 cursor-pointer animate-fade-in"
      onClick={() => onView(file)}
    >
      {/* Thumbnail area */}
      <div className={cn('relative h-36 flex items-center justify-center', colorClass)}>
        {file.fileType === 'image' && file.thumbnailUrl ? (
          <img src={file.thumbnailUrl} alt={file.title} className="w-full h-full object-cover" />
        ) : (
          <Icon className="h-14 w-14 opacity-60" />
        )}

        {/* Actions overlay */}
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={e => { e.stopPropagation(); toggleBookmark(file.id); }}
            className={cn(
              'h-8 w-8 rounded-full flex items-center justify-center backdrop-blur-sm transition-colors',
              isBookmarked ? 'bg-secondary text-secondary-foreground' : 'bg-card/80 text-muted-foreground hover:text-foreground'
            )}
            aria-label={isBookmarked ? 'Hapus dari favorit' : 'Tambah ke favorit'}
          >
            <Star className={cn('h-4 w-4', isBookmarked && 'fill-current')} />
          </button>
          {isAdmin && (
            <button
              onClick={e => { e.stopPropagation(); deleteFile(file.id); }}
              className="h-8 w-8 rounded-full bg-card/80 text-muted-foreground hover:text-destructive flex items-center justify-center backdrop-blur-sm transition-colors"
              aria-label="Hapus file"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* File type badge */}
        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-card/90 backdrop-blur-sm text-xs font-semibold uppercase text-foreground">
          {file.fileType === 'ppt' ? 'PPT' : file.fileType.toUpperCase()}
        </span>
      </div>

      {/* Info */}
      <div className="p-3.5">
        <h3 className="text-sm font-semibold text-foreground line-clamp-2 leading-snug mb-2">{file.title}</h3>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="truncate">{file.category}</span>
          <span className="flex items-center gap-1 flex-shrink-0">
            <Eye className="h-3 w-3" /> {file.views}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
          <span>{new Date(file.uploadDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          <span>{file.size}</span>
        </div>
      </div>
    </div>
  );
}
