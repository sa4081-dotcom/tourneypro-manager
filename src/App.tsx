/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { Match, Team, TournamentSettings } from './types/tournament';
import {
  clearAllTournamentData,
  getInitialSettingsSync,
  getStoredMatches,
  getStoredSettings,
  getStoredTeams,
  saveMatchesToDB,
  saveSettings,
  saveTeamsToDB,
} from './utils/storage';
import { Navbar, ActiveTab } from './components/Navigation/Navbar';
import { StandingsAndScorers } from './components/Standings/StandingsAndScorers';
import { MatchSchedule } from './components/Matches/MatchSchedule';
import { TeamsManagement } from './components/Teams/TeamsManagement';
import { VideosHub } from './components/Videos/VideosHub';
import { MatchResultModal } from './components/Matches/MatchResultModal';
import { StreamClipperModal } from './components/LiveStream/StreamClipperModal';
import { VideoPlayerModal } from './components/Videos/VideoPlayerModal';
import { ScheduleImportModal } from './components/Import/ScheduleImportModal';
import { AdminLoginPage } from './components/Auth/AdminLoginModal';
import { AdminDashboardBar } from './components/Admin/AdminDashboardBar';

function readUrlFlags() {
  const searchParams = new URLSearchParams(window.location.search);
  const hash = window.location.hash.toLowerCase();
  const hasViewerQuery =
    searchParams.get('view') === '1' ||
    searchParams.get('role') === 'viewer' ||
    hash.includes('view=1');
  const hasAdminQuery = searchParams.get('admin') === '1';
  const isViewerHash = hash === '#/view' || hash.startsWith('#/view?') || hash.startsWith('#/view/') || hash.startsWith('#/viewer');
  const isAdminHash = hash === '#/admin' || hash.startsWith('#/admin?') || hash.startsWith('#/admin/');

  return { hasViewerQuery, hasAdminQuery, isViewerHash, isAdminHash };
}

interface TournamentAppState {
  teams: Team[];
  setTeams: React.Dispatch<React.SetStateAction<Team[]>>;
  matches: Match[];
  setMatches: React.Dispatch<React.SetStateAction<Match[]>>;
  settings: TournamentSettings;
  onSaveSettings: (updated: TournamentSettings) => Promise<void>;
  isLoaded: boolean;
  isAdmin: boolean;
  onLoginSuccess: () => void;
  onLogout: () => void;
}

const DeveloperFooter: React.FC = () => (
  <footer className="mt-auto py-6 px-4 text-center text-xs text-slate-500 border-t border-slate-800/60">
    <div className="space-y-0.5 leading-relaxed">
      <p>تطوير: سليمان المحمودي</p>
      <p>Developed by: Suleiman Al-Mahmoudi</p>
      <p dir="ltr" className="text-slate-400">sa4081@gmail.com</p>
    </div>
  </footer>
);

interface TournamentShellProps {
  mode: 'viewer' | 'admin';
  state: TournamentAppState;
}

const TournamentShell: React.FC<TournamentShellProps> = ({ mode, state }) => {
  const {
    teams,
    setTeams,
    matches,
    setMatches,
    settings,
    onSaveSettings,
    isAdmin,
    onLogout,
  } = state;

  // Strictly enforce viewer mode whenever route mode is 'viewer'
  const effectiveIsAdmin = mode === 'admin' && isAdmin;

  const [activeTab, setActiveTab] = useState<ActiveTab>('standings');
  const [resultModalMatch, setResultModalMatch] = useState<Match | null>(null);
  const [streamClipperMatch, setStreamClipperMatch] = useState<Match | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const [playerModal, setPlayerModal] = useState<{
    isOpen: boolean;
    title: string;
    videoUrl?: string;
    videoBlobId?: string;
    subtitle?: string;
  }>({
    isOpen: false,
    title: '',
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  // Clear all demo/tournament data (Admin only)
  const handleClearAllData = async () => {
    if (!effectiveIsAdmin) return;
    await clearAllTournamentData();
    setTeams([]);
    setMatches([]);
    showToast('تم تصفير وحذف جميع البيانات التجريبية بنجاح!');
  };

  // Teams Handlers (Admin Protected)
  const handleAddTeam = async (newTeamData: Omit<Team, 'id' | 'createdAt'>) => {
    if (!effectiveIsAdmin) return;
    const newTeam: Team = {
      ...newTeamData,
      id: `team_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    const updated = [...teams, newTeam];
    setTeams(updated);
    await saveTeamsToDB(updated);
    showToast(`تمت إضافة فريق "${newTeam.name}" بنجاح!`);
  };

  const handleUpdateTeam = async (id: string, updatedFields: Partial<Team>) => {
    if (!effectiveIsAdmin) return;
    const updatedTeams = teams.map((t) => (t.id === id ? { ...t, ...updatedFields } : t));
    setTeams(updatedTeams);
    await saveTeamsToDB(updatedTeams);

    if (updatedFields.name) {
      const updatedMatches = matches.map((m) => {
        let changed = false;
        let t1Name = m.team1Name;
        let t2Name = m.team2Name;
        if (m.team1Id === id) {
          t1Name = updatedFields.name!;
          changed = true;
        }
        if (m.team2Id === id) {
          t2Name = updatedFields.name!;
          changed = true;
        }
        return changed ? { ...m, team1Name: t1Name, team2Name: t2Name } : m;
      });
      setMatches(updatedMatches);
      await saveMatchesToDB(updatedMatches);
    }

    showToast('تم حفظ تعديلات الفريق بنجاح مع الحفاظ على المباريات.');
  };

  const handleDeleteTeam = async (id: string) => {
    if (!effectiveIsAdmin) return;
    const teamToDelete = teams.find((t) => t.id === id);
    const updatedTeams = teams.filter((t) => t.id !== id);
    setTeams(updatedTeams);
    await saveTeamsToDB(updatedTeams);
    showToast(`تم حذف فريق "${teamToDelete?.name || ''}" بنجاح.`);
  };

  // Matches Handlers (Admin Protected)
  const handleAddMatch = async (newMatchData: Omit<Match, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (!effectiveIsAdmin) return;
    const newMatch: Match = {
      ...newMatchData,
      id: `match_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = [...matches, newMatch];
    setMatches(updated);
    await saveMatchesToDB(updated);
    showToast(`تمت جدولة مباراة ${newMatch.team1Name} ضد ${newMatch.team2Name} بنجاح!`);
  };

  const handleUpdateMatch = async (id: string, updatedFields: Partial<Match>) => {
    if (!effectiveIsAdmin) return;
    const updated = matches.map((m) =>
      m.id === id ? { ...m, ...updatedFields, updatedAt: new Date().toISOString() } : m
    );
    setMatches(updated);
    await saveMatchesToDB(updated);
    showToast('تم حفظ تعديل المباراة بنجاح.');
  };

  const handleDeleteMatch = async (id: string) => {
    if (!effectiveIsAdmin) return;
    const updated = matches.filter((m) => m.id !== id);
    setMatches(updated);
    await saveMatchesToDB(updated);
    showToast('تم حذف المباراة من الجدول بنجاح.');
  };

  const handleSaveMatchResult = async (updatedMatch: Match) => {
    if (!effectiveIsAdmin) return;
    const updated = matches.map((m) => (m.id === updatedMatch.id ? updatedMatch : m));
    setMatches(updated);
    await saveMatchesToDB(updated);
    setResultModalMatch(null);

    if (updatedMatch.status === 'finished') {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#10b981', '#34d399', '#facc15', '#ffffff'],
        });
      } catch {
        // ignore
      }
    }

    showToast(`تم حفظ نتيجة وتفاصيل مباراة ${updatedMatch.team1Name} ضد ${updatedMatch.team2Name}!`);
  };

  const handleSaveStreamClipperMatch = async (updatedMatch: Match) => {
    if (!effectiveIsAdmin) return;
    const updated = matches.map((m) => (m.id === updatedMatch.id ? updatedMatch : m));
    setMatches(updated);
    await saveMatchesToDB(updated);
    setStreamClipperMatch(null);
    showToast('تم حفظ لقطات البث والملخص في المباراة.');
  };

  const handleConfirmImport = async (newMatches: Match[], newlyCreatedTeams: Team[]) => {
    if (!effectiveIsAdmin) return;
    let mergedTeams = [...teams];
    if (newlyCreatedTeams.length > 0) {
      mergedTeams = [...teams, ...newlyCreatedTeams];
      setTeams(mergedTeams);
      await saveTeamsToDB(mergedTeams);
    }

    const mergedMatches = [...matches, ...newMatches];
    setMatches(mergedMatches);
    await saveMatchesToDB(mergedMatches);

    try {
      confetti({
        particleCount: 100,
        spread: 90,
        origin: { y: 0.5 },
        colors: ['#10b981', '#38bdf8', '#fbbf24', '#ffffff'],
      });
    } catch {
      // ignore
    }

    showToast(
      `تم استيراد ${newMatches.length} مباراة بنجاح! ${
        newlyCreatedTeams.length > 0 ? `وإضافة ${newlyCreatedTeams.length} فرق جديدة.` : ''
      }`
    );

    setActiveTab('matches');
  };

  const handleOpenPlayer = (
    title: string,
    videoUrl?: string,
    videoBlobId?: string,
    subtitle?: string
  ) => {
    setPlayerModal({
      isOpen: true,
      title,
      videoUrl,
      videoBlobId,
      subtitle,
    });
  };

  const totalVideosCount = matches.reduce((acc, m) => {
    let count = 0;
    if (m.summaryVideoUrl || m.summaryVideoBlobId) count++;
    if (m.goalsVideoUrl || m.goalsVideoBlobId) count++;
    if (m.goals) {
      count += m.goals.filter((g) => g.videoUrl || g.videoBlobId).length;
    }
    if (m.streamClips) {
      count += m.streamClips.length;
    }
    return acc + count;
  }, 0);

  return (
    <div className="min-h-screen bg-[#081215] text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-white pb-20 md:pb-8">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenImport={() => {
          if (effectiveIsAdmin) {
            setIsImportModalOpen(true);
          }
        }}
        isAdmin={effectiveIsAdmin}
        onLogout={onLogout}
        tournamentName={settings.name}
        season={settings.season}
        totalTeams={teams.length}
        totalMatches={matches.length}
        totalVideos={totalVideosCount}
      />

      {toastMessage && (
        <div className="fixed top-18 right-4 left-4 sm:left-auto sm:right-6 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="bg-emerald-600 text-white font-bold px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-emerald-400 text-xs sm:text-sm">
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {effectiveIsAdmin && (
          <AdminDashboardBar
            settings={settings}
            onSaveSettings={async (updated) => {
              await onSaveSettings(updated);
              showToast('تم حفظ اسم البطولة والموسم بنجاح!');
            }}
            onClearAllData={handleClearAllData}
          />
        )}

        {activeTab === 'standings' && (
          <StandingsAndScorers teams={teams} matches={matches} />
        )}

        {activeTab === 'matches' && (
          <MatchSchedule
            matches={matches}
            teams={teams}
            isAdmin={effectiveIsAdmin}
            onAddMatch={handleAddMatch}
            onUpdateMatch={handleUpdateMatch}
            onDeleteMatch={handleDeleteMatch}
            onOpenResultModal={(m) => {
              if (effectiveIsAdmin) setResultModalMatch(m);
            }}
            onOpenStreamClipper={(m) => {
              if (effectiveIsAdmin) setStreamClipperMatch(m);
            }}
            onOpenPlayer={handleOpenPlayer}
            onOpenImportModal={() => {
              if (effectiveIsAdmin) setIsImportModalOpen(true);
            }}
          />
        )}

        {activeTab === 'teams' && (
          <TeamsManagement
            teams={teams}
            matches={matches}
            isAdmin={effectiveIsAdmin}
            onAddTeam={handleAddTeam}
            onUpdateTeam={handleUpdateTeam}
            onDeleteTeam={handleDeleteTeam}
          />
        )}

        {activeTab === 'videos' && (
          <VideosHub
            matches={matches}
            teams={teams}
            isAdmin={effectiveIsAdmin}
            onOpenPlayer={handleOpenPlayer}
            onOpenMatchDetails={(m) => {
              if (!effectiveIsAdmin) {
                handleOpenPlayer(
                  `ملخص مباراة ${m.team1Name} ضد ${m.team2Name}`,
                  m.summaryVideoUrl,
                  m.summaryVideoBlobId
                );
              } else {
                setResultModalMatch(m);
              }
            }}
          />
        )}
      </main>

      <DeveloperFooter />

      {resultModalMatch && effectiveIsAdmin && (
        <MatchResultModal
          match={resultModalMatch}
          teams={teams}
          onSave={handleSaveMatchResult}
          onClose={() => setResultModalMatch(null)}
          onOpenPlayer={handleOpenPlayer}
        />
      )}

      {streamClipperMatch && effectiveIsAdmin && (
        <StreamClipperModal
          match={streamClipperMatch}
          teams={teams}
          onSaveMatch={handleSaveStreamClipperMatch}
          onClose={() => setStreamClipperMatch(null)}
        />
      )}

      {playerModal.isOpen && (
        <VideoPlayerModal
          title={playerModal.title}
          subtitle={playerModal.subtitle}
          videoUrl={playerModal.videoUrl}
          videoBlobId={playerModal.videoBlobId}
          onClose={() => setPlayerModal({ isOpen: false, title: '' })}
        />
      )}

      {isImportModalOpen && effectiveIsAdmin && (
        <ScheduleImportModal
          existingTeams={teams}
          onConfirmImport={handleConfirmImport}
          onClose={() => setIsImportModalOpen(false)}
        />
      )}
    </div>
  );
};

const AdminRouteView: React.FC<{ state: TournamentAppState }> = ({ state }) => {
  if (!state.isAdmin) {
    return (
      <AdminLoginPage
        onLoginSuccess={state.onLoginSuccess}
        tournamentName={state.settings.name}
        season={state.settings.season}
      />
    );
  }
  return <TournamentShell mode="admin" state={state} />;
};

const AppRouterContent: React.FC<{ state: TournamentAppState }> = ({ state }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [urlFlags, setUrlFlags] = useState(() => readUrlFlags());

  useEffect(() => {
    const onUrlChange = () => {
      setUrlFlags(readUrlFlags());
    };
    window.addEventListener('hashchange', onUrlChange);
    window.addEventListener('popstate', onUrlChange);
    onUrlChange();
    return () => {
      window.removeEventListener('hashchange', onUrlChange);
      window.removeEventListener('popstate', onUrlChange);
    };
  }, [location]);

  // Force redirect empty hash '/' -> '#/view' (unless ?admin=1 emergency override)
  useEffect(() => {
    const { hasViewerQuery, hasAdminQuery, isViewerHash, isAdminHash } = urlFlags;

    if (hasViewerQuery && !isViewerHash) {
      navigate('/view', { replace: true });
      return;
    }

    if (hasAdminQuery && !isViewerHash && !isAdminHash) {
      navigate('/admin', { replace: true });
      return;
    }

    if (!window.location.hash || window.location.hash === '#' || window.location.hash === '#/') {
      if (hasAdminQuery) {
        navigate('/admin', { replace: true });
      } else {
        navigate('/view', { replace: true });
      }
    }
  }, [urlFlags, navigate]);

  if (!state.isLoaded) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="w-14 h-14 border-4 border-emerald-500/20 border-t-emerald-400 rounded-full animate-spin mb-4" />
        <h2 className="text-xl font-bold text-white font-display">بطولتي - نظام إدارة البطولات الرياضية</h2>
        <p className="text-xs text-slate-400 mt-1">جاري تحميل بيانات البطولة وقواعد البيانات والملفات...</p>
      </div>
    );
  }

  // Emergency override: ?admin=1 always opens Admin Login / Admin Dashboard even if hash is malformed
  if (urlFlags.hasAdminQuery && !urlFlags.isViewerHash && !urlFlags.hasViewerQuery) {
    return <AdminRouteView state={state} />;
  }

  // Viewer query override: ?view=1 forces Viewer Mode regardless of hash
  if (urlFlags.hasViewerQuery) {
    return <TournamentShell mode="viewer" state={state} />;
  }

  return (
    <Routes>
      <Route path="/view" element={<TournamentShell mode="viewer" state={state} />} />
      <Route path="/viewer" element={<Navigate to="/view" replace />} />
      <Route path="/admin" element={<AdminRouteView state={state} />} />
      <Route
        path="/"
        element={<Navigate to={urlFlags.hasAdminQuery ? '/admin' : '/view'} replace />}
      />
      <Route
        path="*"
        element={<Navigate to={urlFlags.hasAdminQuery ? '/admin' : '/view'} replace />}
      />
    </Routes>
  );
};

export default function App() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [settings, setSettings] = useState<TournamentSettings>(() => getInitialSettingsSync());
  const [isLoaded, setIsLoaded] = useState(false);

  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    return sessionStorage.getItem('tm_is_admin') === 'true';
  });

  useEffect(() => {
    document.title = `${settings.name} - نظام إدارة البطولات الرياضية`;
  }, [settings.name]);

  useEffect(() => {
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === 'tm_settings_cache' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed && typeof parsed.name === 'string') {
            setSettings(parsed);
          }
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        const [loadedTeams, loadedMatches, loadedSettings] = await Promise.all([
          getStoredTeams(),
          getStoredMatches(),
          getStoredSettings(),
        ]);
        setTeams(loadedTeams);
        setMatches(loadedMatches);
        if (loadedSettings) setSettings(loadedSettings);
      } catch (err) {
        console.error('Failed to load initial tournament data:', err);
      } finally {
        setIsLoaded(true);
      }
    }
    loadData();
  }, []);

  const handleSaveSettings = async (updated: TournamentSettings) => {
    setSettings(updated);
    await saveSettings(updated);
  };

  const handleLoginSuccess = () => {
    setIsAdmin(true);
    sessionStorage.setItem('tm_is_admin', 'true');
  };

  const handleLogout = () => {
    setIsAdmin(false);
    sessionStorage.removeItem('tm_is_admin');
    // Clear ?admin=1 if present and switch directly to #/view
    if (window.location.search.includes('admin=1')) {
      window.history.replaceState(null, '', `${window.location.pathname}#/view`);
    } else {
      window.location.hash = '#/view';
    }
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  };

  const appState: TournamentAppState = {
    teams,
    setTeams,
    matches,
    setMatches,
    settings,
    onSaveSettings: handleSaveSettings,
    isLoaded,
    isAdmin,
    onLoginSuccess: handleLoginSuccess,
    onLogout: handleLogout,
  };

  return (
    <HashRouter>
      <AppRouterContent state={appState} />
    </HashRouter>
  );
}
