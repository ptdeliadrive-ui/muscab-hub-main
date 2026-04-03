import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { MaterialFile, User, UserRole, Category, FileType } from '@/types';
import { defaultCategories } from '@/data/mockData';
import { supabase } from '@/integrations/supabase/client';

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

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>({ name: 'Admin User', role: 'admin' });
  const [files, setFiles] = useState<MaterialFile[]>([]);
  const [loading, setLoading] = useState(true);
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
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data) {
          setFiles(data.map(row => ({
            id: row.id,
            title: row.title,
            category: row.category,
            fileType: row.file_type as FileType,
            uploadDate: row.upload_date,
            fileUrl: row.file_data || row.file_url,
            thumbnailUrl: row.file_type === 'image' ? (row.file_data || row.thumbnail_url || undefined) : (row.thumbnail_url || undefined),
            views: row.views,
            size: row.size,
          })));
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
      setFiles(prev => [{
        id: data.id,
        title: data.title,
        category: data.category,
        fileType: data.file_type as FileType,
        uploadDate: data.upload_date,
        fileUrl: data.file_data || data.file_url,
        thumbnailUrl: data.file_type === 'image' ? (data.file_data || data.thumbnail_url || undefined) : (data.thumbnail_url || undefined),
        views: data.views,
        size: data.size,
      }, ...prev]);
    }
  }, []);

  const deleteFile = useCallback(async (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    await supabase.from('materials').delete().eq('id', id);
  }, []);

  const addCategory = useCallback((cat: CategoryItem) => {
    setCategories(prev => {
      if (prev.some(c => c.name === cat.name)) return prev;
      return [...prev, cat];
    });
  }, []);

  const filteredFiles = files.filter(f => {
    if (searchQuery && !f.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
    if (typeFilter !== 'all' && f.fileType !== typeFilter) return false;
    return true;
  });

  const bookmarkedFiles = files.filter(f => bookmarks.has(f.id));

  const stats = {
    total: files.length,
    pdf: files.filter(f => f.fileType === 'pdf').length,
    image: files.filter(f => f.fileType === 'image').length,
    ppt: files.filter(f => f.fileType === 'ppt').length,
    totalViews: files.reduce((s, f) => s + f.views, 0),
  };

  return (
    <AppContext.Provider value={{
      user, files, bookmarks, searchQuery, categoryFilter, typeFilter, categories, loading,
      setRole, toggleBookmark, setSearchQuery, setCategoryFilter, setTypeFilter,
      addFile, deleteFile, addCategory, filteredFiles, bookmarkedFiles, stats,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
