import { useEffect, useState, useCallback, useRef } from 'react';
import jsPDF from 'jspdf';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/integrations/supabase/client';




type Candidate = { id: string; name: string; votes: number; photoUrl?: string };

interface VoteCounterProps {
  presentationMode?: boolean;
  autoRotate?: boolean;
  fullScreenMode?: boolean;
  cleanMode?: boolean;
}

export function VoteCounter({ presentationMode = false, autoRotate = false, fullScreenMode = false, cleanMode = false }: VoteCounterProps) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [newCandidateName, setNewCandidateName] = useState('');
  const [newCandidatePhoto, setNewCandidatePhoto] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const { toast } = useToast();
  const { isAdmin, isGuest, user } = useAuth();
  const configuredAdminEmails = (import.meta.env.VITE_ADMIN_EMAILS || '')
    .split(',')
    .map((email: string) => email.trim().toLowerCase())
    .filter(Boolean);
  const voteOperatorEmail = configuredAdminEmails[0] || '';
  const canManageVotes = Boolean(
    isAdmin &&
    user?.email &&
    voteOperatorEmail &&
    user.email.toLowerCase() === voteOperatorEmail
  );

  // console.log('VoteCounter auth status', { isAdmin, isGuest, userEmail: user?.email });

  // Load candidates with caching
  useEffect(() => {
    const loadCandidates = async () => {
      try {
        // console.log('Loading candidates, isAdmin:', isAdmin);

        // Check cache first
        const cached = localStorage.getItem('candidates_cache');
        const cacheTime = localStorage.getItem('candidates_cache_time');
        const now = Date.now();

        if (cached && cacheTime && (now - parseInt(cacheTime)) < 30000) { // 30s cache
          setCandidates(JSON.parse(cached));
          return;
        }

        const { data, error } = await supabase
          .from('candidates')
          .select('*')
          .order('votes', { ascending: false });

        // console.log('Candidates query result:', { data, error });

        if (error) {
          console.error('Supabase fetch candidates error', error);
          return;
        }

        if (data) {
          const formatted = data.map(c => ({
            id: c.id,
            name: c.name,
            votes: c.votes,
            photoUrl: c.photo_url || '',
          }));
          setCandidates(formatted);
          // Cache for 30 seconds
          localStorage.setItem('candidates_cache', JSON.stringify(formatted));
          localStorage.setItem('candidates_cache_time', now.toString());
        }
      } catch (err) {
        console.error('Exception fetching candidates', err);
      }
    };

    void loadCandidates();
  }, [isAdmin]);

  const [focusedCandidateId, setFocusedCandidateId] = useState<string | null>(null);
  const [lastVotedCandidateId, setLastVotedCandidateId] = useState<string | null>(null);
  const [lastVotedCandidate, setLastVotedCandidate] = useState<Candidate | null>(null);
  const [lastClickTime, setLastClickTime] = useState<number>(0);
  const [connectionStatus, setConnectionStatus] = useState<'online' | 'offline' | 'reconnecting'>('online');
  const [lastSyncTime, setLastSyncTime] = useState<number>(Date.now());
  const heartbeatInterval = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttempts = useRef<number>(0);
  const offlineVoteQueue = useRef<Array<{id: string, isIncrement: boolean, timestamp: number}>>([]);

  const announceCandidate = useCallback((name: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // Cancel any ongoing speech

      // Split name into parts and handle special cases
      const nameParts = name.trim().split(/\s+/);

      // Keep intro concise so announcements complete faster.
      let speechText = 'SUARA UNTUK ';

      for (let i = 0; i < nameParts.length; i++) {
        const part = nameParts[i];

        // Handle titles like "HAJI", "HJ", "DR", etc.
        if (part.toUpperCase() === 'HAJI' || part.toUpperCase() === 'HJ') {
          speechText += 'Haji ';
        } else if (part.toUpperCase() === 'DR' || part.toUpperCase() === 'DOKTER') {
          speechText += 'Dokter ';
        } else if (part.toUpperCase() === 'PROF' || part.toUpperCase() === 'PROFESOR') {
          speechText += 'Profesor ';
        } else if (part.toUpperCase() === 'IR' || part.toUpperCase() === 'INGENIR') {
          speechText += 'Ingenir ';
        } else {
          // For regular names, ensure they're pronounced as words, not spelled
          // Add phonetic hints for common Indonesian names
          const phoneticName = part
            .replace(/([A-Z]{2,})/g, (match) => match.toLowerCase()) // Convert all caps to lowercase
            .replace(/^([a-z])/g, (match) => match.toUpperCase()); // Capitalize first letter

          speechText += phoneticName + ' ';
        }
      }

      speechText = speechText.trim();

      const utterance = new SpeechSynthesisUtterance(speechText);

      // Force Indonesian language
      utterance.lang = 'id-ID'; // Force Indonesian

      // Try to find Indonesian voice, fallback to any available voice
      const setVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        const indonesianVoice = voices.find(voice =>
          voice.lang.includes('id') || voice.lang.includes('in') || voice.lang.includes('ms')
        );

        if (indonesianVoice) {
          utterance.voice = indonesianVoice;
          console.log('Using Indonesian voice:', indonesianVoice.name);
        } else {
          // Fallback to any voice that might work for Indonesian
          const fallbackVoice = voices.find(voice =>
            voice.lang.includes('en') && voice.name.toLowerCase().includes('female')
          ) || voices.find(voice => voice.lang.includes('en')) || voices[0];

          if (fallbackVoice) {
            utterance.voice = fallbackVoice;
            console.log('Using fallback voice:', fallbackVoice.name);
          }
        }
      };

      // Voices might not be loaded yet, wait for them
      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.addEventListener('voiceschanged', setVoice, { once: true });
        // Also try immediately in case voices are already loaded
        setTimeout(setVoice, 100);
      } else {
        setVoice();
      }

      // Tune for faster, still clear Indonesian announcement.
      utterance.rate = 1.2;
      utterance.pitch = 1.0;
      utterance.volume = 0.9; // Louder volume

      // Add error handling
      utterance.onerror = (event) => {
        console.warn('Speech synthesis error:', event.error);
      };

      // Keep this short so announcement starts quickly.
      setTimeout(() => {
        window.speechSynthesis.speak(utterance);
      }, 20);
    }
  }, []);

  const debouncedUpdateVote = useCallback(async (id: string, isIncrement: boolean) => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(async () => {
      const candidate = candidates.find(c => c.id === id);
      if (!candidate) return;

      const newVotes = isIncrement ? candidate.votes + 1 : Math.max(0, candidate.votes - 1);

      try {
        const { error } = await supabase
          .from('candidates')
          .update({ votes: newVotes })
          .eq('id', id);

        if (error) throw error;

        // Success - update sync time
        setLastSyncTime(Date.now());
        setConnectionStatus('online');

        // Process any queued offline votes
        if (offlineVoteQueue.current.length > 0) {
          console.log(`Processing ${offlineVoteQueue.current.length} queued votes`);
          // Process queue in background
          processOfflineQueue();
        }

      } catch (error) {
        console.error('Vote update failed, queuing for retry:', error);

        // Add to offline queue
        offlineVoteQueue.current.push({
          id,
          isIncrement,
          timestamp: Date.now()
        });

        setConnectionStatus('offline');

        // Show user feedback
        toast({
          title: 'Koneksi Terputus',
          description: 'Vote disimpan offline, akan dikirim ulang saat koneksi kembali.',
          variant: 'destructive',
        });

        // Auto-retry every 5 seconds if offline
        if (connectionStatus === 'offline') {
          setTimeout(() => debouncedUpdateVote(id, isIncrement), 5000);
        }
      }
    }, 500);
  }, [candidates, connectionStatus, toast]);

  // Process offline vote queue
  const processOfflineQueue = useCallback(async () => {
    if (offlineVoteQueue.current.length === 0 || connectionStatus !== 'online') return;

    const queueCopy = [...offlineVoteQueue.current];
    offlineVoteQueue.current = [];

    for (const vote of queueCopy) {
      try {
        const candidate = candidates.find(c => c.id === vote.id);
        if (!candidate) continue;

        const newVotes = vote.isIncrement ? candidate.votes + 1 : Math.max(0, candidate.votes - 1);

        const { error } = await supabase
          .from('candidates')
          .update({ votes: newVotes })
          .eq('id', vote.id);

        if (error) throw error;

        console.log(`Successfully synced offline vote for candidate ${vote.id}`);
      } catch (error) {
        console.error('Failed to sync offline vote:', error);
        // Re-queue failed votes
        offlineVoteQueue.current.push(vote);
      }
    }

    if (offlineVoteQueue.current.length === 0) {
      toast({
        title: 'Sinkronisasi Berhasil',
        description: 'Semua vote offline telah dikirim ulang.',
      });
    }
  }, [candidates, connectionStatus, toast]);



  useEffect(() => {
    // Auto-rotate disabled to prevent UI movement
    // if (!presentationMode || !autoRotate || fullScreenMode || candidates.length === 0) return;

    // const interval = window.setInterval(() => {
    //   setFocusedCandidateId(prev => {
    //     const nextIndex =
    //       prev === null
    //         ? 0
    //       : (candidates.findIndex(c => c.id === prev) + 1) % candidates.length;
    //     return candidates[nextIndex]?.id ?? null;
    //   });
    // }, 3000);

    // return () => window.clearInterval(interval);
  }, [presentationMode, autoRotate, fullScreenMode, candidates]);

  useEffect(() => {
    // Scroll into view disabled to prevent UI movement
    // if (!presentationMode || !focusedCandidateId) return;
    // const element = document.getElementById(`candidate-card-${focusedCandidateId}`);
    // if (element) {
    //   element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    // }
  }, [presentationMode, focusedCandidateId]);

  useEffect(() => {
    if (!lastVotedCandidate) return;
    // Notifikasi toast dinonaktifkan agar tidak menghalangi tombol
    // Gunakan TTS untuk mengumumkan nama kandidat yang mendapat suara
    announceCandidate(lastVotedCandidate.name);
  }, [lastVotedCandidate, announceCandidate]);

  // Connection monitoring for long voting sessions
  useEffect(() => {
    const checkConnection = async () => {
      try {
        // Simple health check - try to fetch candidates
        const { error } = await supabase.from('candidates').select('id').limit(1);
        if (error) throw error;

        setConnectionStatus('online');
        setLastSyncTime(Date.now());
        reconnectAttempts.current = 0;
      } catch (err) {
        console.warn('Connection check failed:', err);
        setConnectionStatus('reconnecting');

        // Auto-retry with exponential backoff
        if (reconnectAttempts.current < 5) {
          reconnectAttempts.current++;
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
          setTimeout(checkConnection, delay);
        } else {
          setConnectionStatus('offline');
        }
      }
    };

    // Start heartbeat every 30 seconds
    heartbeatInterval.current = setInterval(checkConnection, 30000);

    // Initial check
    checkConnection();

    return () => {
      if (heartbeatInterval.current) {
        clearInterval(heartbeatInterval.current);
      }
    };
  }, []);

  // Session persistence for long voting sessions
  useEffect(() => {
    const saveSessionState = () => {
      const sessionData = {
        candidates,
        lastSyncTime,
        offlineQueue: offlineVoteQueue.current,
        timestamp: Date.now()
      };
      localStorage.setItem('voting_session_backup', JSON.stringify(sessionData));
    };

    // Save state every 10 seconds
    const saveInterval = setInterval(saveSessionState, 10000);

    // Save on page unload
    const handleBeforeUnload = () => saveSessionState();
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(saveInterval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [candidates, lastSyncTime]);

  // Restore session on mount
  useEffect(() => {
    const restoreSession = () => {
      try {
        const backup = localStorage.getItem('voting_session_backup');
        if (backup) {
          const sessionData = JSON.parse(backup);
          const age = Date.now() - sessionData.timestamp;

          // Only restore if backup is less than 1 hour old
          if (age < 3600000) {
            console.log('Restoring voting session from backup');
            if (sessionData.offlineQueue) {
              offlineVoteQueue.current = sessionData.offlineQueue;
            }
            if (sessionData.lastSyncTime) {
              setLastSyncTime(sessionData.lastSyncTime);
            }
          } else {
            localStorage.removeItem('voting_session_backup');
          }
        }
      } catch (error) {
        console.warn('Failed to restore session:', error);
        localStorage.removeItem('voting_session_backup');
      }
    };

    restoreSession();
  }, []);

  const addCandidate = async (name: string, photoUrl?: string) => {
    if (!canManageVotes) {
      setErrorMessage('Hanya operator utama yang dapat mengelola perhitungan suara.');
      toast({
        title: 'Akses Ditolak',
        description: 'Perhitungan suara hanya dapat dilakukan oleh 1 user operator.',
        variant: 'destructive',
      });
      return;
    }

    const trimmed = name.trim();
    if (!trimmed) {
      setErrorMessage('Nama calon tidak boleh kosong.');
      return;
    }
    if (candidates.some(c => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setErrorMessage('Calon sudah terdaftar.');
      return;
    }

    const { data, error } = await supabase.from('candidates').insert({
      name: trimmed,
      photo_url: photoUrl?.trim() || null,
      votes: 0,
    }).select().single();

    if (error) {
      console.error('Supabase add candidate error', error);
      setErrorMessage('Gagal menambahkan calon. Coba lagi.');
      return;
    }

    if (data) {
      setCandidates(prev => [{
        id: data.id,
        name: data.name,
        votes: data.votes,
        photoUrl: data.photo_url || '',
      }, ...prev]);
    }

    setNewCandidateName('');
    setNewCandidatePhoto('');
    setErrorMessage('');
  };

  const incrementVote = useCallback((id: string) => {
    if (!canManageVotes) {
      toast({
        title: 'Akses Ditolak',
        description: 'Perhitungan suara hanya dapat dilakukan oleh 1 user operator.',
        variant: 'destructive',
      });
      return;
    }

    const now = Date.now();
    if (now - lastClickTime < 200) return; // Rate limit: 200ms between clicks
    setLastClickTime(now);

    setCandidates(prev => prev.map(c =>
      c.id === id ? { ...c, votes: c.votes + 1 } : c
    ));
    const candidate = candidates.find(c => c.id === id);
    if (candidate) {
      setLastVotedCandidate({
        id: candidate.id,
        name: candidate.name,
        votes: candidate.votes + 1,
        photoUrl: candidate.photoUrl || '',
      });
    }
    debouncedUpdateVote(id, true);
  }, [canManageVotes, candidates, debouncedUpdateVote, lastClickTime, toast]);

  const decrementVote = useCallback((id: string) => {
    if (!canManageVotes) {
      toast({
        title: 'Akses Ditolak',
        description: 'Perhitungan suara hanya dapat dilakukan oleh 1 user operator.',
        variant: 'destructive',
      });
      return;
    }

    const now = Date.now();
    if (now - lastClickTime < 200) return; // Rate limit: 200ms between clicks
    setLastClickTime(now);

    setCandidates(prev => prev.map(c =>
      c.id === id ? { ...c, votes: Math.max(0, c.votes - 1) } : c
    ));
    debouncedUpdateVote(id, false);
  }, [canManageVotes, debouncedUpdateVote, lastClickTime, toast]);

  const removeCandidate = async (id: string) => {
    if (!canManageVotes) {
      toast({
        title: 'Akses Ditolak',
        description: 'Perhitungan suara hanya dapat dilakukan oleh 1 user operator.',
        variant: 'destructive',
      });
      return;
    }

    const { error } = await supabase.from('candidates').delete().eq('id', id);
    if (error) {
      console.error('Supabase delete candidate error', error);
      return;
    }
    setCandidates(prev => prev.filter(c => c.id !== id));
  };

  const resetVotes = async () => {
    if (!canManageVotes) {
      toast({
        title: 'Akses Ditolak',
        description: 'Perhitungan suara hanya dapat dilakukan oleh 1 user operator.',
        variant: 'destructive',
      });
      return;
    }

    const { error } = await supabase.from('candidates').update({ votes: 0 });
    if (error) {
      console.error('Supabase reset votes error', error);
      return;
    }
  };

  const exportToPDF = useCallback(() => {
    try {
      const doc = new jsPDF();

      // Title
      doc.setFontSize(20);
      doc.text('Hasil Perhitungan Suara Calon Ketua', 20, 30);

      // Date
      doc.setFontSize(12);
      doc.text(`Tanggal: ${new Date().toLocaleDateString('id-ID')}`, 20, 45);
      doc.text(`Waktu: ${new Date().toLocaleTimeString('id-ID')}`, 20, 52);

      // Sort candidates by votes (descending)
      const sortedCandidates = [...candidates].sort((a, b) => b.votes - a.votes);

      let yPosition = 70;

      sortedCandidates.forEach((candidate, index) => {
        // Rank and name
        doc.setFontSize(14);
        doc.text(`${index + 1}. ${candidate.name}`, 20, yPosition);

        // Votes
        doc.setFontSize(12);
        doc.text(`Suara: ${candidate.votes}`, 150, yPosition);

        yPosition += 15;

        // Add new page if needed
        if (yPosition > 270) {
          doc.addPage();
          yPosition = 30;
        }
      });

      // Total votes
      const totalVotes = sortedCandidates.reduce((sum, c) => sum + c.votes, 0);
      doc.setFontSize(14);
      doc.text(`Total Suara: ${totalVotes}`, 20, yPosition + 10);

      // Save the PDF
      doc.save(`hasil-voting-${new Date().toISOString().split('T')[0]}.pdf`);

      toast({
        title: 'PDF Berhasil Diekspor',
        description: 'File PDF hasil voting telah didownload.',
      });
    } catch (error) {
      console.error('Error exporting PDF:', error);
      toast({
        title: 'Error Export PDF',
        description: 'Terjadi kesalahan saat mengekspor PDF.',
        variant: 'destructive',
      });
    }
  }, [candidates, toast]);

  const controlsHidden = cleanMode;
  const cardStyle = cleanMode ? 'w-full max-w-none p-8 min-h-[420px]' : 'min-w-[280px] p-3';

  return (
    <div className="space-y-4">
      <div className="text-sm font-semibold text-foreground p-2 rounded shadow-sm bg-white/60 border border-border">
        Auth status: {isAdmin ? 'Admin' : isGuest ? 'Guest' : 'Member'}
        {isAdmin && !canManageVotes && (
          <span className="ml-2 px-2 py-1 rounded text-xs bg-yellow-100 text-yellow-800">
            Viewer admin (operator tunggal: {voteOperatorEmail || 'belum diset'})
          </span>
        )}
        {canManageVotes && (
          <span className="ml-2 px-2 py-1 rounded text-xs bg-green-100 text-green-800">
            Operator utama
          </span>
        )}
        <span className={`ml-4 px-2 py-1 rounded text-xs font-medium ${
          connectionStatus === 'online' ? 'bg-green-100 text-green-800' :
          connectionStatus === 'reconnecting' ? 'bg-yellow-100 text-yellow-800' :
          'bg-red-100 text-red-800'
        }`}>
          {connectionStatus === 'online' ? '🟢 Online' :
           connectionStatus === 'reconnecting' ? '🟡 Menyambung...' :
           '🔴 Offline'}
        </span>
        {offlineVoteQueue.current.length > 0 && (
          <span className="ml-2 px-2 py-1 rounded text-xs bg-orange-100 text-orange-800">
            📋 {offlineVoteQueue.current.length} vote pending
          </span>
        )}
      </div>
      <div className={`glass-card rounded-xl p-4 transition-all duration-500 ${controlsHidden ? 'max-h-0 opacity-0 overflow-hidden' : 'max-h-96 opacity-100'}`}>
        {!controlsHidden && <h2 className="text-lg font-bold text-foreground mb-3">Menu Gunakan Hitung Suara Calon Ketua</h2>}
        {!controlsHidden && (
          <>
            {canManageVotes && (
            <form
            onSubmit={e => {
              e.preventDefault();
              addCandidate(newCandidateName, newCandidatePhoto);
            }}
            className="space-y-2"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <input
                value={newCandidateName}
                onChange={e => setNewCandidateName(e.target.value)}
                placeholder="Nama calon ketua"
                className="input input-bordered w-full"
              />
              <input
                value={newCandidatePhoto}
                onChange={e => setNewCandidatePhoto(e.target.value)}
                placeholder="URL foto calon (opsional)"
                className="input input-bordered w-full"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Upload foto kandidat (opsional)</label>
              <input
                type="file"
                accept="image/*"
                className="file-input file-input-bordered w-full mt-1"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      setNewCandidatePhoto(reader.result);
                    }
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <button type="submit" className="btn btn-primary w-full">
                Tambah Calon
              </button>
              <button type="button" className="btn btn-secondary w-full" onClick={resetVotes}>
                Reset Suara
              </button>
              <button type="button" className="btn btn-accent w-full" onClick={exportToPDF}>
                Export PDF
              </button>
              <button
                type="button"
                className="btn btn-outline w-full"
                onClick={() => {
                  setNewCandidateName('');
                  setNewCandidatePhoto('');
                  setErrorMessage('');
                }}
              >
                Batal
              </button>
            </div>
          </form>
          )}
          {errorMessage && <p className="text-sm text-destructive mt-2">{errorMessage}</p>}
        </>
      )}
      </div>

      <div className={`glass-card rounded-xl p-4 ${fullScreenMode ? 'p-0 border-0 shadow-none bg-transparent' : ''}`}>
        {!fullScreenMode && <h3 className="text-md font-semibold text-foreground mb-2">Daftar Calon</h3>}
        {candidates.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada calon terdaftar.</p>
        ) : (
          <div className={`grid ${candidates.length === 1 ? 'grid-cols-1' : candidates.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'} gap-6 place-items-center justify-items-center ${cleanMode ? 'min-h-[70vh] mx-auto max-w-[1160px]' : 'mx-auto'}`}>
              {(() => {
                const rankedCandidates = candidates
                  .slice()
                  .sort((a, b) => b.votes - a.votes);

                // Display candidates in original order to avoid name swapping on render,
                // but compute rank from vote order.
                return candidates.map((candidate, idx) => {
                  const rank = rankedCandidates.findIndex(c => c.id === candidate.id) + 1;
                const rankClass =
                  rank === 1 ? 'bg-amber-100 border-amber-400' :
                  rank === 2 ? 'bg-slate-100 border-slate-400' :
                  rank === 3 ? 'bg-amber-50 border-amber-300' :
                  'bg-white/60 border-border';
                const cleanLeaderClass = cleanMode && rank === 1 ? 'ring-4 ring-amber-500/70 shadow-[0_0_20px_rgba(245,158,11,0.45)] border-4 border-amber-400' : '';

                return (
                  <div
                    id={`candidate-card-${candidate.id}`}
                    key={candidate.id}
                    className={`flex-none ${cardStyle} flex flex-col items-center gap-3 rounded-lg border shadow-2xl ${rankClass} ${cleanLeaderClass}`}
                  >
                    {!cleanMode && (
                    <div className="flex items-center justify-center gap-2 w-full">
                      <span className="text-xs font-bold text-muted-foreground">#{rank}</span>
                      {rank === 1 && <span className="badge badge-outline badge-primary">Juara 1</span>}
                      {rank === 2 && <span className="badge badge-outline badge-secondary">Juara 2</span>}
                      {rank === 3 && <span className="badge badge-outline badge-accent">Juara 3</span>}
                    </div>
                    )}
                    <img
                      src={candidate.photoUrl || '/profile-placeholder.png'}
                      alt={candidate.name}
                      className={`rounded-lg object-contain border border-primary bg-white ${
                        cleanMode
                          ? 'h-40 w-40 sm:h-52 sm:w-52 md:h-56 md:w-56'
                          : 'h-24 w-24 sm:h-28 sm:w-28 md:h-32 md:w-32'
                      }`}
                      onError={e => {
                        const img = e.currentTarget as HTMLImageElement;
                        if (!img.dataset.fallback) {
                          img.dataset.fallback = 'true';
                          img.src = '/profile-placeholder.png';
                        }
                      }}
                    />
                    {cleanMode ? (
                      <div className="flex flex-col items-center gap-2 w-full">
                        <p className="font-bold text-4xl text-foreground tracking-tight truncate">{candidate.name}</p>
                        <p className="text-8xl font-black text-primary">{candidate.votes}</p>
                        <div className="flex items-center gap-4 pt-3">
                          {canManageVotes && (
                            <>
                              <button
                                className="btn btn-success btn-lg px-8 py-4"
                                type="button"
                                onClick={() => incrementVote(candidate.id)}
                              >
                                Tambah
                              </button>
                              <button
                                className="btn btn-error btn-lg px-8 py-4"
                                type="button"
                                onClick={() => decrementVote(candidate.id)}
                              >
                                Kurang
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ) : fullScreenMode ? (
                      <div className="mt-4 flex justify-center">
                        {canManageVotes && (
                          <button
                            className="btn btn-success btn-lg opacity-75 hover:opacity-100 transition-opacity"
                            type="button"
                            onClick={() => incrementVote(candidate.id)}
                          >
                            +1 Suara
                          </button>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="flex-1 min-w-0 text-center">
                          <p className={`font-bold text-foreground truncate ${presentationMode ? 'text-3xl' : 'text-base'}`}>{candidate.name}</p>
                          <p className={`text-primary font-extrabold ${presentationMode ? 'text-4xl' : 'text-sm'}`}>Suara: {candidate.votes}</p>
                        </div>
                        <div className={presentationMode ? 'hidden' : 'flex gap-2 flex-wrap justify-center mt-2'}>
                          {canManageVotes && (
                            <>
                              <button
                                className={`btn btn-success ${presentationMode ? 'btn-md' : 'btn-sm'}`}
                                type="button"
                                onClick={() => incrementVote(candidate.id)}
                              >
                                +1 Suara
                              </button>
                              <button
                                className={`btn btn-warning ${presentationMode ? 'btn-md' : 'btn-sm'}`}
                                type="button"
                                onClick={() => decrementVote(candidate.id)}
                              >
                                -1 Suara
                              </button>
                              <button
                                className={`btn btn-error ${presentationMode ? 'btn-md' : 'btn-sm'}`}
                                type="button"
                                onClick={() => removeCandidate(candidate.id)}
                              >
                                Hapus
                              </button>
                            </>
                          )}
                        </div>
                  </>
                    )}
                  </div>
                );
              });
              })()}
          </div>
        )}
      </div>
    </div>
  );
}
