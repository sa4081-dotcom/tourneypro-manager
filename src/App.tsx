/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Match, Team, TournamentSettings } from './types/tournament';
import { 
  getStoredMatches, 
  getStoredSettings, 
  getStoredTeams, 
  saveMatchesToDB, 
  saveSettings, 
  saveTeamsToDB 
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
import { AdminLoginModal } from './components/Auth/AdminLoginModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('standings');
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [settings, setSettings] = useState<TournamentSettings>({
    name: 'بطولة كأس النخبة الرياضية',
    season: '2025 / 2026',
    stadiumDefault: 'الملعب الرئيسي',
  });
  const [isLoaded, setIsLoaded] = useState(false);

  // Authentication & Role State (supports ?role=viewer and #/viewer hash routes)
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash.toLowerCase();
    if (params.get('role') === 'viewer' || hash.includes('viewer')) {
      return false;
    }
    return sessionStorage.getItem('tm_is_admin') === 'true';
  });

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // Active Modals State
  const [resultModalMatch, setResultModalMatch] = useState<Match | null>(null);
  const [streamClipperMatch, setStreamClipperMatch] = useState<Match | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Video Player Modal State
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

  // Success Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  // Load initial data from persistent IndexedDB / localStorage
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

  // Admin login success
  const handleAdminLoginSuccess = () => {
    setIsAdmin(true);
    sessionStorage.setItem('tm_is_admin', 'true');
    showToast('تم تسجيل دخول المشرف بنجاح! وضع المشرف مفعل.');
  };

  // Admin logout
  const handleAdminLogout = () => {
    setIsAdmin(false);
    sessionStorage.removeItem('tm_is_admin');
    showToast('تم تسجيل خروج المشرف. أنت الآن في وضع المشاهد.');
  };

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash.toLowerCase().includes('viewer')) {
        setIsAdmin(false);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Copy Viewer Link (hash-based for static GitHub Pages)
  const handleCopyViewerLink = () => {
    const viewerUrl = `${window.location.origin}${window.location.pathname}#/viewer`;
    navigator.clipboard.writeText(viewerUrl).then(() => {
      showToast('تم نسخ رابط المشاهدين بنجاح! شاركه مع المشاهدين.');
    }).catch(() => {
      showToast(`رابط المشاهدين: ${viewerUrl}`);
    });
  };

  // 1. Teams Management Handlers (Admin Protected)
  const handleAddTeam = async (newTeamData: Omit<Team, 'id' | 'createdAt'>) => {
    if (!isAdmin) {
      setIsLoginModalOpen(true);
      return;
    }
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
    if (!isAdmin) {
      setIsLoginModalOpen(true);
      return;
    }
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
    if (!isAdmin) {
      setIsLoginModalOpen(true);
      return;
    }
    const teamToDelete = teams.find((t) => t.id === id);
    const updatedTeams = teams.filter((t) => t.id !== id);
    setTeams(updatedTeams);
    await saveTeamsToDB(updatedTeams);
    showToast(`تم حذف فريق "${teamToDelete?.name || ''}" بنجاح.`);
  };

  // 2. Matches Management Handlers (Admin Protected)
  const handleAddMatch = async (newMatchData: Omit<Match, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (!isAdmin) {
      setIsLoginModalOpen(true);
      return;
    }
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
    if (!isAdmin) {
      setIsLoginModalOpen(true);
      return;
    }
    const updated = matches.map((m) =>
      m.id === id ? { ...m, ...updatedFields, updatedAt: new Date().toISOString() } : m
    );
    setMatches(updated);
    await saveMatchesToDB(updated);
    showToast('تم حفظ تعديل المباراة بنجاح.');
  };

  const handleDeleteMatch = async (id: string) => {
    if (!isAdmin) {
      setIsLoginModalOpen(true);
      return;
    }
    const updated = matches.filter((m) => m.id !== id);
    setMatches(updated);
    await saveMatchesToDB(updated);
    showToast('تم حذف المباراة من الجدول بنجاح.');
  };

  // 3. Save Match Result from modal (Admin Protected)
  const handleSaveMatchResult = async (updatedMatch: Match) => {
    if (!isAdmin) {
      setIsLoginModalOpen(true);
      return;
    }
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

  // 4. Save Stream Clips from StreamClipper modal (Admin Protected)
  const handleSaveStreamClipperMatch = async (updatedMatch: Match) => {
    if (!isAdmin) {
      setIsLoginModalOpen(true);
      return;
    }
    const updated = matches.map((m) => (m.id === updatedMatch.id ? updatedMatch : m));
    setMatches(updated);
    await saveMatchesToDB(updated);
    setStreamClipperMatch(null);
    showToast('تم حفظ لقطات البث والملخص في المباراة.');
  };

  // 5. Confirm Full Schedule Import (Admin Protected)
  const handleConfirmImport = async (newMatches: Match[], newlyCreatedTeams: Team[]) => {
    if (!isAdmin) {
      setIsLoginModalOpen(true);
      return;
    }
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

  // Open Video Player (Accessible to Everyone)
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

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="w-14 h-14 border-4 border-emerald-500/20 border-t-emerald-400 rounded-full animate-spin mb-4" />
        <h2 className="text-xl font-bold text-white font-display">بطولتي - نظام إدارة البطولات الرياضية</h2>
        <p className="text-xs text-slate-400 mt-1">جاري تحميل بيانات البطولة وقواعد البيانات والملفات...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#081215] text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-white pb-20 md:pb-12">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenImport={() => {
          if (!isAdmin) {
            setIsLoginModalOpen(true);
          } else {
            setIsImportModalOpen(true);
          }
        }}
        isAdmin={isAdmin}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        onLogout={handleAdminLogout}
        onCopyViewerLink={handleCopyViewerLink}
        tournamentName={settings.name}
        season={settings.season}
        totalTeams={teams.length}
        totalMatches={matches.length}
        totalVideos={totalVideosCount}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-18 right-4 left-4 sm:left-auto sm:right-6 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="bg-emerald-600 text-white font-bold px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-emerald-400 text-xs sm:text-sm">
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'standings' && (
          <StandingsAndScorers teams={teams} matches={matches} />
        )}

        {activeTab === 'matches' && (
          <MatchSchedule
            matches={matches}
            teams={teams}
            isAdmin={isAdmin}
            onAddMatch={handleAddMatch}
            onUpdateMatch={handleUpdateMatch}
            onDeleteMatch={handleDeleteMatch}
            onOpenResultModal={(m) => {
              if (!isAdmin) {
                setIsLoginModalOpen(true);
              } else {
                setResultModalMatch(m);
              }
            }}
            onOpenStreamClipper={(m) => {
              setStreamClipperMatch(m);
            }}
            onOpenPlayer={handleOpenPlayer}
            onOpenImportModal={() => {
              if (!isAdmin) {
                setIsLoginModalOpen(true);
              } else {
                setIsImportModalOpen(true);
              }
            }}
          />
        )}

        {activeTab === 'teams' && (
          <TeamsManagement
            teams={teams}
            matches={matches}
            isAdmin={isAdmin}
            onAddTeam={handleAddTeam}
            onUpdateTeam={handleUpdateTeam}
            onDeleteTeam={handleDeleteTeam}
          />
        )}

        {activeTab === 'videos' && (
          <VideosHub
            matches={matches}
            teams={teams}
            onOpenPlayer={handleOpenPlayer}
            onOpenMatchDetails={(m) => {
              if (!isAdmin) {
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

      {/* Modal: Admin Login */}
      {isLoginModalOpen && (
        <AdminLoginModal
          onLoginSuccess={handleAdminLoginSuccess}
          onClose={() => setIsLoginModalOpen(false)}
        />
      )}

      {/* Modal: Match Result & Goals Entry */}
      {resultModalMatch && isAdmin && (
        <MatchResultModal
          match={resultModalMatch}
          teams={teams}
          onSave={handleSaveMatchResult}
          onClose={() => setResultModalMatch(null)}
          onOpenPlayer={handleOpenPlayer}
        />
      )}

      {/* Modal: Live Stream & Clip Studio */}
      {streamClipperMatch && (
        <StreamClipperModal
          match={streamClipperMatch}
          teams={teams}
          onSaveMatch={handleSaveStreamClipperMatch}
          onClose={() => setStreamClipperMatch(null)}
        />
      )}

      {/* Modal: Video Player */}
      {playerModal.isOpen && (
        <VideoPlayerModal
          title={playerModal.title}
          subtitle={playerModal.subtitle}
          videoUrl={playerModal.videoUrl}
          videoBlobId={playerModal.videoBlobId}
          onClose={() => setPlayerModal({ isOpen: false, title: '' })}
        />
      )}

      {/* Modal: Import Full Schedule */}
      {isImportModalOpen && isAdmin && (
        <ScheduleImportModal
          existingTeams={teams}
          onConfirmImport={handleConfirmImport}
          onClose={() => setIsImportModalOpen(false)}
        />
      )}
    </div>
  );
}
