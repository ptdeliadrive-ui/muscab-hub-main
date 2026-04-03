import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session, AuthError } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  isGuest: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isGuest, setIsGuest] = useState(true); // Default to guest

  useEffect(() => {
    let active = true;

    const checkAdminRole = async (userId: string | undefined, userEmail?: string | null) => {
      if (!userId) {
        return false;
      }

      const adminEmails = (import.meta.env.VITE_ADMIN_EMAILS || '')
        .split(',')
        .map(email => email.trim().toLowerCase())
        .filter(Boolean);

      const isEmailAdmin = userEmail ? adminEmails.includes(userEmail.toLowerCase()) : false;

      try {
        console.log('[AuthContext] checkAdminRole', { userId, userEmail, isEmailAdmin });

        // Jika email admin sudah dikonfigurasi, segera set admin tanpa query lewat RLS yang sedang bermasalah.
        if (isEmailAdmin) {
          return true;
        }

        // Jika RLS profile belum valid / query gagal karena policy recursion, determinasinya lewat email fallback.
        // Kita kena cut out query `profiles` untuk mencegah 500 error policy recursion.
        return false;
      } catch (err) {
        console.error('checkAdminRole failed', err);
        return isEmailAdmin;
      }
    };

    const initializeAuth = async () => {
      setLoading(true);
      try {
        const timeout = new Promise<{ data: { session: null }; error: Error }>((resolve) =>
          setTimeout(() => resolve({ data: { session: null }, error: new Error('getSession timed out') }), 5000)
        );

        const response = await Promise.race([supabase.auth.getSession(), timeout]);

        if (!active) return;

        // normalize response
        const session = 'data' in response ? response.data.session : null;
        const error = 'error' in response ? response.error : null;

        if (error) {
          console.error('Supabase getSession error', error);
          setSession(null);
          setUser(null);
          setIsGuest(true);
          setIsAdmin(false);
          return;
        }

        setSession(session);
        setUser(session?.user ?? null);
        setIsGuest(!session);
        console.log('[AuthContext] getSession', { session });

        if (session?.user?.id) {
          const isAdminResolved = await checkAdminRole(session.user.id, session.user.email);
          if (active) {
            // Fallback: if admin email explicitly configured, enforce admin role.
            const adminEmails = (import.meta.env.VITE_ADMIN_EMAILS || '')
              .split(',')
              .map(e => e.trim().toLowerCase())
              .filter(Boolean);
            const emailIsAdmin = session.user.email ? adminEmails.includes(session.user.email.toLowerCase()) : false;
            setIsAdmin(isAdminResolved || emailIsAdmin);
          }
        } else {
          setIsAdmin(false);
        }
      } catch (err) {
        console.error('Supabase getSession threw error', err);
        setSession(null);
        setUser(null);
        setIsGuest(true);
        setIsAdmin(false);
      } finally {
        if (active) setLoading(false);
      }
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsGuest(!session);
      if (session?.user?.id) {
        const adminResolved = await checkAdminRole(session.user.id, session.user.email);
        const adminEmails = (import.meta.env.VITE_ADMIN_EMAILS || '')
          .split(',')
          .map(e => e.trim().toLowerCase())
          .filter(Boolean);
        const emailIsAdmin = session.user.email ? adminEmails.includes(session.user.email.toLowerCase()) : false;
        setIsAdmin(adminResolved || emailIsAdmin);
      } else {
        setIsAdmin(false);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (!error && data.user) {
      // Ensure signup user has an admin role when using signUp flow
      await supabase.from('profiles').upsert({
        id: data.user.id,
        email: data.user.email,
        role: 'admin',
      });
    }

    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const value = {
    user,
    session,
    loading,
    signIn,
    signUp,
    signOut,
    isAdmin,
    isGuest,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};