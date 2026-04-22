import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { MaterialFile, User, UserRole, Category, FileType } from '@/types';
import { defaultCategories } from '@/data/mockData';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface CategoryItem {
  name: string;
  description: string;
  icon: string;
}

interface AppState {
  user: User;
  files: MaterialFile[];
  bookmarks: Set<string>;
  searchQuery: string;
  categoryFilter: Category | 'all';
  typeFilter: FileType | 'all';
  categories: CategoryItem[];
  loading: boolean;
}

interface AppContextValue extends AppState {
  setRole: (role: UserRole) => void;
  toggleBookmark: (id: string) => void;
  setSearchQuery: (q: string) => void;
  setCategoryFilter: (c: Category | 'all') => void;
  setTypeFilter: (t: FileType | 'all') => void;
  addFile: (file: MaterialFile, fileData?: string) => Promise<void>;
  deleteFile: (id: string) => void;
  addCategory: (cat: CategoryItem) => void;
  filteredFiles: MaterialFile[];
  bookmarkedFiles: MaterialFile[];
  stats: { total: number; pdf: number; image: number; ppt: number; totalViews: number };
}

const AppContext = createContext<AppContextValue | null>(null);

const MATERIALS_CACHE_KEY = 'materials_cache';
const MATERIALS_CACHE_TTL = 30 * 1000; // 30 seconds

const getCachedMaterials = (): MaterialFile[] => {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(MATERIALS_CACHE_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.files) || typeof parsed.time !== 'number') return [];
    if (Date.now() - parsed.time > MATERIALS_CACHE_TTL) return [];
    return parsed.files as MaterialFile[];
  } catch {
    return [];
  }
};

const saveMaterialsCache = (files: MaterialFile[]) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(MATERIALS_CACHE_KEY, JSON.stringify({ time: Date.now(), files }));
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const initialCachedFiles = getCachedMaterials();
  const [user, setUser] = useState<User>({ name: 'Admin User', role: 'admin' });
  const [files, setFiles] = useState<MaterialFile[]>(initialCachedFiles);
  const [loading, setLoading] = useState(initialCachedFiles.length === 0);
  const [bookmarks, setBookmarks] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('bookmarks');
    return saved ? new Set(JSON.parse(saved)) : new Set<string>();
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<FileType | 'all'>('all');
  const [categories, setCategories] = useState<CategoryItem[]>(defaultCategories);

  // Load files from Supabase
  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const { data, error } = await supabase
          .from('materials')
          .select('id,title,category,file_type,upload_date,file_url,file_data,thumbnail_url,views,size')
          .order('created_at', { ascending: false });

        if (!error && data) {
          const formatted = data.map(row => ({
            id: row.id,
            title: row.title,
            category: row.category,
            fileType: row.file_type as FileType,
            uploadDate: row.upload_date,
            // Fallback to file_data (base64) for older/local-only uploads.
            fileUrl: row.file_data || row.file_url,
            thumbnailUrl: row.file_type === 'image'
              ? (row.file_data || row.file_url || row.thumbnail_url || undefined)
              : (row.thumbnail_url || undefined),
            views: row.views,
            size: row.size,
          }));

          setFiles(formatted);
          saveMaterialsCache(formatted);
        } else if (error) {
          console.error('Supabase fetch materials error', error);
        }
      } catch (error) {
        console.error('Exception fetching materials', error);
      } finally {
        setLoading(false);
      }
    };

    void fetchFiles();
  }, []);

  // Persist bookmarks
  useEffect(() => {
    localStorage.setItem('bookmarks', JSON.stringify([...bookmarks]));
  }, [bookmarks]);

  const setRole = useCallback((role: UserRole) => {
    setUser(prev => ({ ...prev, role, name: role === 'admin' ? 'Admin User' : 'Member User' }));
  }, []);

  const toggleBookmark = useCallback((id: string) => {
    setBookmarks(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const addFile = useCallback(async (file: MaterialFile, fileData?: string) => {
    const { data, error } = await supabase.from('materials').insert({
      title: file.title,
      category: file.category,
      file_type: file.fileType,
      upload_date: file.uploadDate,
      file_url: file.fileUrl || '',
      thumbnail_url: file.thumbnailUrl || null,
      views: file.views,
      size: file.size,
      file_data: fileData || null,
    }).select().single();

    if (!error && data) {
      setFiles(prev => {
        const next = [{
          id: data.id,
          title: data.title,
          category: data.category,
          fileType: data.file_type as FileType,
          uploadDate: data.upload_date,
          fileUrl: data.file_data || data.file_url,
          thumbnailUrl: data.file_type === 'image' ? (data.file_data || data.thumbnail_url || undefined) : (data.thumbnail_url || undefined),
          views: data.views,
          size: data.size,
        }, ...prev];
        saveMaterialsCache(next);
        return next;
      });
    } else if (error) {
      console.error('Add file failed:', error);
      // TODO: Add toast notification: "Gagal menambah file"
    }
  }, []);

  const deleteFile = useCallback(async (id: string) => {
    const originalFiles = files;
    setFiles(prev => {
      const next = prev.filter(f => f.id !== id);
      saveMaterialsCache(next);
      return next;
    });

    const { error } = await supabase.from('materials').delete().eq('id', id);

    if (error) {
      console.error('Delete file failed:', error);
      setFiles(originalFiles); // Rollback on failure
      saveMaterialsCache(originalFiles);
      // TODO: Add toast notification: "Gagal menghapus file"
    }
  }, [files]);

  const addCategory = useCallback((cat: CategoryItem) => {
    setCategories(prev => {
      if (prev.some(c => c.name === cat.name)) return prev;
      return [...prev, cat];
    });
  }, []);

  const filteredFiles = useMemo(() => files.filter(f => {
    if (searchQuery && !f.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
    if (typeFilter !== 'all' && f.fileType !== typeFilter) return false;
    return true;
  }), [files, searchQuery, categoryFilter, typeFilter]);

  const bookmarkedFiles = useMemo(() => files.filter(f => bookmarks.has(f.id)), [files, bookmarks]);

  const stats = useMemo(() => ({
    total: files.length,
    pdf: files.filter(f => f.fileType === 'pdf').length,
    image: files.filter(f => f.fileType === 'image').length,
    ppt: files.filter(f => f.fileType === 'ppt').length,
    totalViews: files.reduce((s, f) => s + f.views, 0),
  }), [files]);

  const contextValue = useMemo(() => ({
    user, files, bookmarks, searchQuery, categoryFilter, typeFilter, categories, loading,
    setRole, toggleBookmark, setSearchQuery, setCategoryFilter, setTypeFilter,
    addFile, deleteFile, addCategory, filteredFiles, bookmarkedFiles, stats,
  }), [user, files, bookmarks, searchQuery, categoryFilter, typeFilter, categories, loading, setRole, toggleBookmark, setSearchQuery, setCategoryFilter, setTypeFilter, addFile, deleteFile, addCategory, filteredFiles, bookmarkedFiles, stats]);

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
