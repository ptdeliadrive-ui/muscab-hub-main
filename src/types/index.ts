export type FileType = 'pdf' | 'image' | 'ppt';
export type Category = string;
export type UserRole = 'admin' | 'member';

export interface MaterialFile {
  id: string;
  title: string;
  category: Category;
  fileType: FileType;
  uploadDate: string;
  fileUrl: string;
  thumbnailUrl?: string;
  views: number;
  size: string;
}

export interface User {
  name: string;
  role: UserRole;
  avatar?: string;
}
