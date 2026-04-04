import { createContext, useContext, useEffect, useState, ReactNode, useRef } from 'react';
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
  const [isGuest, setIsGuest] = useState(true);

  const isInitializedRef = useRef(false);
  const isUpdatingRef = useRef(false);

  const checkAdminRole = async (userId: string | undefined, userEmail?: string | null) => {
    if (!userId) return false;

    const adminEmails = (import.meta.env.VITE_ADMIN_EMAILS || '')
      .split(',')
      .map(email => email.trim().toLowerCase())
      .filter(Boolean);

    const isEmailAdmin = userEmail ? adminEmails.includes(userEmail.toLowerCase()) : false;

    try {
      if (isEmailAdmin) return true;
      return false;
    } catch (err) {
      console.error('checkAdminRole failed', err);
      return isEmailAdmin;
    }
  };

  const updateAuthState = async (session: Session | null, skipLoading = false) => {
    if (isUpdatingRef.current) return;
    isUpdatingRef.current = true;

    try {
      if (!skipLoading) setLoading(true);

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
    } catch (error) {
      console.error('Error updating auth state:', error);
      setSession(null);
      setUser(null);
      setIsGuest(true);
      setIsAdmin(false);
    } finally {
      setLoading(false);
      isUpdatingRef.current = false;
    }
  };

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      if (isInitializedRef.current) return;

      try {
        const timeout = new Promise<{ data: { session: null }; error: Error }>((resolve) =>
          setTimeout(() => resolve({ data: { session: null }, error: new Error('getSession timed out') }), 5000)
        );

        const response = await Promise.race([supabase.auth.getSession(), timeout]);

        if (!mounted) return;

        const session = 'data' in response ? response.data.session : null;
        const error = 'error' in response ? response.error : null;

        if (error) {
          console.error('Supabase getSession error', error);
          await updateAuthState(null);
          return;
        }

        await updateAuthState(session);
        isInitializedRef.current = true;
      } catch (err) {
        console.error('Supabase getSession threw error', err);
        if (mounted) await updateAuthState(null);
      }
    };

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      await updateAuthState(session, true);
    });

    return () => {
      mounted = false;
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
      await supabase.from('profiles').upsert({
        id: data.user.id,
        role: 'admin',
      });
    }

    return { data, error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const value: AuthContextType = {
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