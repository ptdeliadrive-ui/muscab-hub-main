import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { X, Upload, FileText, Image, Presentation, Plus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { FileType, Category } from '@/types';

interface UploadModalProps {
  onClose: () => void;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB limit
const ACCEPTED_FILE_TYPES = '.pdf,.ppt,.pptx,image/png,image/jpeg,image/jpg';

const fileTypes: { value: FileType; label: string; icon: typeof FileText }[] = [
  { value: 'pdf', label: 'PDF', icon: FileText },
  { value: 'image', label: 'Gambar', icon: Image },
  { value: 'ppt', label: 'PowerPoint', icon: Presentation },
];

const getFileTypeFromFile = (file: File): FileType | null => {
  const lowerName = file.name.toLowerCase();
  if (file.type === 'application/pdf' || lowerName.endsWith('.pdf')) return 'pdf';
  if (file.type.startsWith('image/') || ['.jpg', '.jpeg', '.png'].some(ext => lowerName.endsWith(ext))) return 'image';
  if (lowerName.endsWith('.ppt') || lowerName.endsWith('.pptx') || file.type.includes('presentation') || file.type.includes('powerpoint')) return 'ppt';
  return null;
};

const formatFileSize = (size: number) => {
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const getTitleFromFilename = (filename: string) => filename.replace(/\.[^.]+$/, '');

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const getFilePath = (file: File, title: string) => {
  const extension = file.name.split('.').pop() ?? 'bin';
  const safeTitle = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `materials/${safeTitle || 'file'}-${Date.now()}.${extension}`;
};

const uploadToStorage = async (file: File, title: string) => {
  const path = getFilePath(file, title);
  const { error: uploadError } = await supabase.storage.from('materials').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });

  if (uploadError) {
    return null;
  }

  const { data } = supabase.storage.from('materials').getPublicUrl(path);
  return data?.publicUrl ?? null;
};

export function UploadModal({ onClose }: UploadModalProps) {
  const { addFile, categories, addCategory } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>(categories[0]?.name ?? '');
  const [fileType, setFileType] = useState<FileType | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleAddCategory = () => {
    const name = newCategoryName.trim();
    if (!name) return;
    addCategory({ name, description: newCategoryDesc.trim() || name, icon: 'FolderOpen' });
    setCategory(name);
    setNewCategoryName('');
    setNewCategoryDesc('');
    setShowNewCategory(false);
  };

  const handleFileSelection = (file: File | null) => {
    if (!file) return;
    const detectedType = getFileTypeFromFile(file);
    if (!detectedType) {
      setSelectedFile(null);
      setFileType(null);
      setUploadError('Format file belum didukung. Gunakan PDF, JPG, PNG, PPT, atau PPTX.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setSelectedFile(null);
      setFileType(null);
      setUploadError('Ukuran file maksimal 50MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setSelectedFile(file);
    setFileType(detectedType);
    setUploadError('');
    if (!title.trim()) setTitle(getTitleFromFilename(file.name));
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFileSelection(event.target.files?.[0] ?? null);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleFileSelection(event.dataTransfer.files?.[0] ?? null);
  };

  const handleSubmit = async () => {
    if (!title.trim()) { setUploadError('Judul materi wajib diisi.'); return; }
    if (!selectedFile || !fileType) { setUploadError('Pilih file terlebih dahulu.'); return; }

    setIsUploading(true);
    setUploadError('');

    try {
      const publicUrl = await uploadToStorage(selectedFile, title.trim());

      if (publicUrl) {
        await addFile({
          id: '',
          title: title.trim(),
          category,
          fileType,
          uploadDate: new Date().toISOString().split('T')[0],
          fileUrl: publicUrl,
          thumbnailUrl: fileType === 'image' ? publicUrl : undefined,
          views: 0,
          size: formatFileSize(selectedFile.size),
        });
      } else {
        const base64Data = await fileToBase64(selectedFile);
        await addFile({
          id: '',
          title: title.trim(),
          category,
          fileType,
          uploadDate: new Date().toISOString().split('T')[0],
          fileUrl: '',
          thumbnailUrl: fileType === 'image' ? '' : undefined,
          views: 0,
          size: formatFileSize(selectedFile.size),
        }, base64Data);
      }

      onClose();
    } catch (error) {
      console.error('Upload error', error);
      setUploadError('Gagal mengupload file. Silakan coba lagi.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/60 backdrop-blur-sm" onClick={onClose}>
      <div className="mx-4 w-full max-w-md overflow-hidden rounded-2xl bg-card shadow-2xl animate-fade-in" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-bold text-foreground">Upload Materi Baru</h2>
          <button type="button" onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted transition-colors hover:bg-muted/80">
            <X className="h-4 w-4 text-foreground" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <input ref={fileInputRef} type="file" accept={ACCEPTED_FILE_TYPES} className="hidden" onChange={handleInputChange} />

          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fileInputRef.current?.click(); } }}
            onDragOver={event => { event.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={cn(
              'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors',
              isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'
            )}
          >
            <Upload className={cn('mb-2 h-10 w-10', selectedFile ? 'text-primary' : 'text-muted-foreground')} />
            {selectedFile ? (
              <>
                <p className="max-w-full truncate text-sm font-semibold text-foreground">{selectedFile.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">{formatFileSize(selectedFile.size)} • {fileTypes.find(item => item.value === fileType)?.label}</p>
                <p className="mt-2 text-xs font-medium text-primary">Klik atau seret file lain untuk mengganti</p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-foreground">Klik atau seret file ke sini</p>
                <p className="mt-1 text-xs text-muted-foreground">PDF, JPG, PNG, PPT, PPTX (Maks. 50MB)</p>
              </>
            )}
          </div>

          {uploadError && <p className="text-sm font-medium text-destructive">{uploadError}</p>}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Judul</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Masukkan judul materi..."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Kategori</label>
            {!showNewCategory ? (
              <div className="flex gap-2">
                <select value={category} onChange={e => setCategory(e.target.value as Category)}
                  className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
                  {categories.map(item => <option key={item.name} value={item.name}>{item.name}</option>)}
                </select>
                <button type="button" onClick={() => setShowNewCategory(true)}
                  className="flex items-center gap-1 rounded-lg border border-dashed border-primary/40 px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10">
                  <Plus className="h-4 w-4" /> Baru
                </button>
              </div>
            ) : (
              <div className="space-y-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
                <input type="text" value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} placeholder="Nama kategori baru..." autoFocus
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
                <input type="text" value={newCategoryDesc} onChange={e => setNewCategoryDesc(e.target.value)} placeholder="Deskripsi (opsional)..."
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
                <div className="flex gap-2">
                  <button type="button" onClick={handleAddCategory} disabled={!newCategoryName.trim()}
                    className="flex-1 rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50">Tambah Kategori</button>
                  <button type="button" onClick={() => setShowNewCategory(false)}
                    className="rounded-lg border border-input px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted">Batal</button>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Tipe File</label>
            <div className="flex gap-2">
              {fileTypes.map(item => (
                <div key={item.value} className={cn('flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors',
                  fileType === item.value ? 'border-primary bg-primary/10 text-primary' : 'border-input text-muted-foreground')}>
                  <item.icon className="h-4 w-4" /> {item.label}
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {fileType ? 'Tipe file terdeteksi otomatis dari file yang dipilih.' : 'Pilih file terlebih dahulu untuk mendeteksi tipe file.'}
            </p>
          </div>

          <button type="button" onClick={handleSubmit} disabled={!title.trim() || !selectedFile || !fileType || isUploading}
            className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50">
            {isUploading ? 'Mengupload...' : 'Upload Materi'}
          </button>
        </div>
      </div>
    </div>
  );
}
