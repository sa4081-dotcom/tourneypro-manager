/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Match, MatchRound, MatchStatus, Team } from '../../types/tournament';
import { JerseyBadge } from '../Common/JerseyBadge';
import { formatArabicDate } from '../../utils/tournamentCalculations';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Plus, 
  Play, 
  Tv, 
  Film, 
  Award, 
  Scissors, 
  Edit3, 
  Trash2, 
  X, 
  Check, 
  Filter, 
  FileText,
  AlertTriangle
} from 'lucide-react';

interface MatchScheduleProps {
  matches: Match[];
  teams: Team[];
  isAdmin: boolean;
  onAddMatch: (newMatch: Omit<Match, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateMatch: (id: string, updated: Partial<Match>) => void;
  onDeleteMatch: (id: string) => void;
  onOpenResultModal: (match: Match) => void;
  onOpenStreamClipper: (match: Match) => void;
  onOpenPlayer: (title: string, videoUrl?: string, videoBlobId?: string, subtitle?: string) => void;
  onOpenImportModal: () => void;
}

const COMMON_ROUNDS: MatchRound[] = [
  'دور المجموعات',
  'دور الـ 16',
  'ربع النهائي',
  'نصف النهائي',
  'مباراة المركز الثالث',
  'النهائي',
  'مباراة ودية',
];

export const MatchSchedule: React.FC<MatchScheduleProps> = ({
  matches,
  teams,
  isAdmin,
  onAddMatch,
  onUpdateMatch,
  onDeleteMatch,
  onOpenResultModal,
  onOpenStreamClipper,
  onOpenPlayer,
  onOpenImportModal,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'scheduled' | 'live' | 'finished'>('all');
  const [roundFilter, setRoundFilter] = useState<string>('all');
  const [isAddMatchOpen, setIsAddMatchOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [deletingMatchId, setDeletingMatchId] = useState<string | null>(null);

  // Form State
  const [team1Id, setTeam1Id] = useState<string>(teams[0]?.id || '');
  const [team2Id, setTeam2Id] = useState<string>(teams[1]?.id || '');
  const [matchDate, setMatchDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [matchTime, setMatchTime] = useState<string>('20:00');
  const [stadium, setStadium] = useState<string>('الملعب الرئيسي');
  const [round, setRound] = useState<string>('دور المجموعات');
  const [liveStreamUrl, setLiveStreamUrl] = useState<string>('');
  const [formError, setFormError] = useState<string>('');

  const teamMap = new Map(teams.map((t) => [t.id, t]));

  const resetForm = () => {
    setTeam1Id(teams[0]?.id || '');
    setTeam2Id(teams[1]?.id || '');
    setMatchDate(new Date().toISOString().split('T')[0]);
    setMatchTime('20:00');
    setStadium('الملعب الرئيسي');
    setRound('دور المجموعات');
    setLiveStreamUrl('');
    setFormError('');
  };

  const handleOpenAdd = () => {
    resetForm();
    setIsAddMatchOpen(true);
  };

  const handleOpenEdit = (m: Match) => {
    setEditingMatch(m);
    setTeam1Id(m.team1Id);
    setTeam2Id(m.team2Id);
    setMatchDate(m.date);
    setMatchTime(m.time);
    setStadium(m.stadium);
    setRound(m.round);
    setLiveStreamUrl(m.liveStreamUrl || '');
    setFormError('');
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!team1Id || !team2Id) {
      setFormError('يرجى اختيار الفريقين المتنافسين');
      return;
    }
    if (team1Id === team2Id) {
      setFormError('لا يمكن اختيار نفس الفريق كطرفين في المباراة');
      return;
    }

    const t1 = teamMap.get(team1Id);
    const t2 = teamMap.get(team2Id);

    onAddMatch({
      team1Id,
      team2Id,
      team1Name: t1?.name || 'فريق 1',
      team2Name: t2?.name || 'فريق 2',
      date: matchDate,
      time: matchTime,
      stadium: stadium.trim() || 'الملعب الرئيسي',
      round,
      status: 'scheduled',
      team1Score: 0,
      team2Score: 0,
      goals: [],
      summaryText: '',
      liveStreamUrl: liveStreamUrl.trim() || undefined,
    });

    setIsAddMatchOpen(false);
    resetForm();
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatch) return;
    if (team1Id === team2Id) {
      setFormError('لا يمكن اختيار نفس الفريق كطرفين');
      return;
    }

    const t1 = teamMap.get(team1Id);
    const t2 = teamMap.get(team2Id);

    onUpdateMatch(editingMatch.id, {
      team1Id,
      team2Id,
      team1Name: t1?.name || editingMatch.team1Name,
      team2Name: t2?.name || editingMatch.team2Name,
      date: matchDate,
      time: matchTime,
      stadium: stadium.trim() || 'الملعب الرئيسي',
      round,
      liveStreamUrl: liveStreamUrl.trim() || undefined,
    });

    setEditingMatch(null);
    resetForm();
  };

  // Filter matches
  const filteredMatches = matches.filter((m) => {
    if (statusFilter !== 'all' && m.status !== statusFilter) return false;
    if (roundFilter !== 'all' && m.round !== roundFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-5 shadow-xl backdrop-blur-md flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs mb-1">
            <Calendar className="w-4 h-4" />
            <span>جدول المنافسات</span>
          </div>
          <h2 className="text-2xl font-black text-white font-display">
            جدول مباريات البطولة ({matches.length})
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            تابع المباريات القادمة والمباشرة والمنتهية، وسجل النتائج، واستمتع بالملخصات وأهداف كل لقاء.
          </p>
        </div>

        {/* Action Buttons */}
        {isAdmin && (
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onOpenImportModal}
              className="cursor-pointer bg-slate-700 hover:bg-slate-600 border border-slate-600 text-white font-bold px-4 py-3 rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm transition-all"
            >
              <span>⚡ استيراد جدول كامل</span>
            </button>
            <button
              onClick={handleOpenAdd}
              className="cursor-pointer bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black px-5 py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all text-xs sm:text-sm"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>إضافة مباراة</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter Tabs & Round Dropdown */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Status Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-800/80 rounded-xl border border-slate-700/80 overflow-x-auto">
          <button
            onClick={() => setStatusFilter('all')}
            className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
              statusFilter === 'all'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            الكل ({matches.length})
          </button>
          <button
            onClick={() => setStatusFilter('scheduled')}
            className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
              statusFilter === 'scheduled'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ⏳ القادمة ({matches.filter((m) => m.status === 'scheduled').length})
          </button>
          <button
            onClick={() => setStatusFilter('live')}
            className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
              statusFilter === 'live'
                ? 'bg-red-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🔴 جارية الآن ({matches.filter((m) => m.status === 'live').length})
          </button>
          <button
            onClick={() => setStatusFilter('finished')}
            className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
              statusFilter === 'finished'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ✅ المنتهية ({matches.filter((m) => m.status === 'finished').length})
          </button>
        </div>

        {/* Filter by Round */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={roundFilter}
            onChange={(e) => setRoundFilter(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-medium focus:outline-none focus:border-emerald-500"
          >
            <option value="all">جميع المراحل</option>
            {COMMON_ROUNDS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Matches List */}
      {filteredMatches.length === 0 ? (
        <div className="text-center py-16 bg-slate-800/40 rounded-3xl border border-dashed border-slate-700 p-8 space-y-3">
          <Calendar className="w-12 h-12 text-slate-500 mx-auto opacity-50" />
          <h3 className="text-lg font-bold text-white">لا توجد مباريات في هذا التصنيف</h3>
          <p className="text-slate-400 text-xs sm:text-sm max-w-md mx-auto">
            {isAdmin
              ? 'يمكنك جدولة مباراة جديدة يدوياً أو استيراد جدول كامل بضغطة زر عبر خيار "استيراد جدول كامل".'
              : 'لا توجد مباريات مجدولة في هذا التصنيف حالياً.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMatches.map((match) => {
            const t1: Team = teamMap.get(match.team1Id) || {
              id: match.team1Id,
              name: match.team1Name,
              shirtColor: '#10b981',
              shirtSecondaryColor: '#ffffff',
              coachName: undefined,
              createdAt: '',
            };
            const t2: Team = teamMap.get(match.team2Id) || {
              id: match.team2Id,
              name: match.team2Name,
              shirtColor: '#3b82f6',
              shirtSecondaryColor: '#ffffff',
              coachName: undefined,
              createdAt: '',
            };

            const isLive = match.status === 'live';
            const isFinished = match.status === 'finished';
            const isScheduled = match.status === 'scheduled';

            return (
              <div
                key={match.id}
                className={`bg-slate-800/90 border rounded-3xl p-5 shadow-xl transition-all duration-200 relative group overflow-hidden ${
                  isLive
                    ? 'border-red-500/60 ring-1 ring-red-500/30 bg-gradient-to-r from-slate-900 via-red-950/20 to-slate-900'
                    : isFinished
                    ? 'border-slate-700/80 hover:border-emerald-500/40'
                    : 'border-slate-700/80 hover:border-amber-500/40'
                }`}
              >
                {/* Match Header Info */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-700/60 text-xs text-slate-400">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-emerald-400 bg-emerald-950/80 px-2.5 py-1 rounded-lg border border-emerald-800/40">
                      {match.round}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>{formatArabicDate(match.date)}</span>
                    </span>
                    <span className="flex items-center gap-1.5 font-mono">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span>{match.time}</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span>{match.stadium}</span>
                    </span>
                  </div>

                  {/* Status Badge & Actions */}
                  <div className="flex items-center gap-2">
                    {isLive && (
                      <span className="bg-red-500 text-white font-black text-[11px] px-2.5 py-1 rounded-full flex items-center gap-1.5 animate-pulse">
                        <span className="w-2 h-2 rounded-full bg-white" />
                        <span>مباشر الآن</span>
                      </span>
                    )}
                    {isFinished && (
                      <span className="bg-emerald-950 text-emerald-400 border border-emerald-800/50 font-bold text-[11px] px-2.5 py-1 rounded-full">
                        انتهت
                      </span>
                    )}
                    {isScheduled && (
                      <span className="bg-amber-950 text-amber-400 border border-amber-800/50 font-bold text-[11px] px-2.5 py-1 rounded-full">
                        لم تبدأ
                      </span>
                    )}

                    {isAdmin && (
                      <>
                        <button
                          onClick={() => handleOpenEdit(match)}
                          className="cursor-pointer p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/60"
                          title="تعديل الموعد أو الملعب"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeletingMatchId(match.id)}
                          className="cursor-pointer p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10"
                          title="حذف المباراة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Scoreboard and Teams Presentation */}
                <div className="py-5 grid grid-cols-5 items-center gap-3">
                  {/* Team 1 */}
                  <div className="col-span-2 flex items-center gap-3 justify-end text-left sm:text-right">
                    <div className="text-right">
                      <h3 className="text-base sm:text-xl font-bold text-white font-display line-clamp-1">
                        {t1.name}
                      </h3>
                      {t1.coachName && (
                        <span className="text-[11px] text-slate-400 hidden sm:block">المدرب: {t1.coachName}</span>
                      )}
                    </div>
                    <JerseyBadge color={t1.shirtColor} secondaryColor={t1.shirtSecondaryColor} size="lg" />
                  </div>

                  {/* Score or VS */}
                  <div className="col-span-1 flex flex-col items-center justify-center">
                    {isFinished || isLive ? (
                      <div className="flex items-center gap-2 bg-slate-950/90 border border-slate-700/80 px-4 py-2 rounded-2xl shadow-inner font-mono">
                        <span className="text-2xl sm:text-3xl font-black text-emerald-400">
                          {match.team1Score}
                        </span>
                        <span className="text-slate-500 font-bold">-</span>
                        <span className="text-2xl sm:text-3xl font-black text-emerald-400">
                          {match.team2Score}
                        </span>
                      </div>
                    ) : (
                      <div className="bg-slate-950/60 border border-slate-800 px-3.5 py-1.5 rounded-xl font-display font-black text-slate-400 text-sm">
                        VS
                      </div>
                    )}
                  </div>

                  {/* Team 2 */}
                  <div className="col-span-2 flex items-center gap-3 justify-start text-right">
                    <JerseyBadge color={t2.shirtColor} secondaryColor={t2.shirtSecondaryColor} size="lg" />
                    <div>
                      <h3 className="text-base sm:text-xl font-bold text-white font-display line-clamp-1">
                        {t2.name}
                      </h3>
                      {t2.coachName && (
                        <span className="text-[11px] text-slate-400 hidden sm:block">المدرب: {t2.coachName}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Goals mini timeline preview if finished / live */}
                {match.goals && match.goals.length > 0 && (
                  <div className="pb-3 pt-1 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-300">
                    <span className="text-emerald-400 font-bold text-[11px]">الأهداف:</span>
                    {match.goals.map((g) => {
                      const gTeam = g.teamId === match.team1Id ? t1 : t2;
                      return (
                        <span
                          key={g.id}
                          className="bg-slate-900/90 border border-slate-800 px-2 py-0.5 rounded-md flex items-center gap-1 text-[11px]"
                        >
                          <span>⚽ {g.playerName} ({g.minute}')</span>
                          <span className="text-slate-500">[{gTeam.name}]</span>
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Match Summary text preview */}
                {match.summaryText && (
                  <div className="mb-4 p-3 bg-slate-900/60 rounded-xl border border-slate-800/80 text-xs text-slate-300 leading-relaxed">
                    <div className="text-[11px] font-bold text-emerald-400 mb-0.5 flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      <span>تقرير المباراة:</span>
                    </div>
                    <p className="line-clamp-2">{match.summaryText}</p>
                  </div>
                )}

                {/* Bottom Card Action Buttons */}
                <div className="pt-3 border-t border-slate-700/60 flex flex-wrap items-center justify-between gap-2.5">
                  {/* Left: Video & Stream Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Live Stream / Replay Button */}
                    {match.liveStreamUrl && (
                      <button
                        onClick={() =>
                          onOpenPlayer(
                            isFinished
                              ? `إعادة بث مباراة ${t1.name} ضد ${t2.name}`
                              : `بث مباشر: ${t1.name} ضد ${t2.name}`,
                            match.liveStreamUrl,
                            undefined,
                            `${match.round} • ${match.stadium}`
                          )
                        }
                        className={`cursor-pointer px-3.5 py-2 rounded-xl text-xs font-black inline-flex items-center gap-1.5 transition-all active:scale-95 ${
                          isFinished
                            ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40 hover:bg-blue-600/30'
                            : 'bg-red-600 text-white shadow-md shadow-red-600/30 hover:bg-red-500 animate-pulse'
                        }`}
                      >
                        <Tv className="w-3.5 h-3.5" />
                        <span>{isFinished ? '📺 مشاهدة إعادة البث' : '🔴 مشاهدة البث المباشر'}</span>
                      </button>
                    )}

                    {/* Summary Video Button */}
                    {(match.summaryVideoBlobId || match.summaryVideoUrl) && (
                      <button
                        onClick={() =>
                          onOpenPlayer(
                            `ملخص مباراة ${t1.name} ضد ${t2.name}`,
                            match.summaryVideoUrl,
                            match.summaryVideoBlobId,
                            `${match.round} • ${match.stadium}`
                          )
                        }
                        className="cursor-pointer px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/30 inline-flex items-center gap-1.5 transition-all"
                      >
                        <Film className="w-3.5 h-3.5 text-emerald-400" />
                        <span>🎬 ملخص المباراة</span>
                      </button>
                    )}

                    {/* Goals Video Button */}
                    {(match.goalsVideoBlobId || match.goalsVideoUrl) && (
                      <button
                        onClick={() =>
                          onOpenPlayer(
                            `أهداف مباراة ${t1.name} ضد ${t2.name}`,
                            match.goalsVideoUrl,
                            match.goalsVideoBlobId,
                            `${match.round} • النتيجة ${match.team1Score} - ${match.team2Score}`
                          )
                        }
                        className="cursor-pointer px-3 py-2 rounded-xl text-xs font-bold bg-amber-600/20 text-amber-300 border border-amber-500/40 hover:bg-amber-600/30 inline-flex items-center gap-1.5 transition-all"
                      >
                        <Award className="w-3.5 h-3.5 text-amber-400" />
                        <span>⚽ أهداف اللقاء</span>
                      </button>
                    )}

                    {/* Stream Clipper Studio Button (Admin only) */}
                    {isAdmin && (
                      <button
                        onClick={() => onOpenStreamClipper(match)}
                        className="cursor-pointer px-3 py-2 rounded-xl text-xs font-bold bg-purple-600/20 text-purple-300 border border-purple-500/40 hover:bg-purple-600/30 inline-flex items-center gap-1.5 transition-all"
                      >
                        <Scissors className="w-3.5 h-3.5" />
                        <span>استوديو اللقطات والقص</span>
                      </button>
                    )}
                  </div>

                  {/* Right: Enter Result & Edit Goals Button */}
                  {isAdmin && (
                    <button
                      onClick={() => onOpenResultModal(match)}
                      className="cursor-pointer px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1.5 shadow-md shadow-emerald-600/20 active:scale-95 transition-all mr-auto"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>إدخال النتيجة والأهداف والفيديو</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Match Modal */}
      {(isAddMatchOpen || editingMatch) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-5 bg-gradient-to-r from-slate-900 to-slate-850 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                  <Calendar className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white font-display">
                    {editingMatch ? 'تعديل موعد وتفاصيل المباراة' : 'جدولة مباراة جديدة'}
                  </h3>
                  <p className="text-xs text-slate-400">حدد الفريقين والموعد والملعب والمرحلة</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsAddMatchOpen(false);
                  setEditingMatch(null);
                  resetForm();
                }}
                className="cursor-pointer p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700/50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={editingMatch ? handleSaveEdit : handleSaveAdd} className="p-6 space-y-4 overflow-y-auto">
              {formError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-3 rounded-xl text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Team 1 & Team 2 Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    الفريق الأول (صاحب الأرض) <span className="text-red-400">*</span>
                  </label>
                  <select
                    value={team1Id}
                    onChange={(e) => setTeam1Id(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-xs font-bold focus:outline-none focus:border-emerald-500"
                    required
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    الفريق الثاني (الضيف) <span className="text-red-400">*</span>
                  </label>
                  <select
                    value={team2Id}
                    onChange={(e) => setTeam2Id(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-xs font-bold focus:outline-none focus:border-emerald-500"
                    required
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    التاريخ <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="date"
                    value={matchDate}
                    onChange={(e) => setMatchDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-xs font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    الوقت <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="time"
                    value={matchTime}
                    onChange={(e) => setMatchTime(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-xs font-mono"
                    required
                  />
                </div>
              </div>

              {/* Stadium & Round */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    الملعب أو الصالة
                  </label>
                  <input
                    type="text"
                    value={stadium}
                    onChange={(e) => setStadium(e.target.value)}
                    placeholder="مثال: استاد المملكة أرينا، الجوهرة..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">
                    مرحلة البطولة
                  </label>
                  <select
                    value={round}
                    onChange={(e) => setRound(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-xs"
                  >
                    {COMMON_ROUNDS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Live stream URL */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  رابط البث المباشر (اختياري):
                </label>
                <input
                  type="url"
                  value={liveStreamUrl}
                  onChange={(e) => setLiveStreamUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... أو رابط مباشر"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-xs"
                />
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-700 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddMatchOpen(false);
                    setEditingMatch(null);
                    resetForm();
                  }}
                  className="cursor-pointer px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs font-bold"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="cursor-pointer px-6 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-2 shadow-lg shadow-emerald-600/30 active:scale-95 transition-all"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>{editingMatch ? 'حفظ التعديلات' : 'جدولة المباراة'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deletingMatchId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-800 border border-red-500/30 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-xl font-bold text-white text-center font-display">
              تأكيد حذف المباراة من الجدول؟
            </h3>

            <p className="text-slate-300 text-xs text-center">
              هل أنت متأكد من حذف هذه المباراة؟ لن يتم حذف أي من الفريقين أو المباريات الأخرى.
            </p>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setDeletingMatchId(null)}
                className="cursor-pointer px-5 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-bold"
              >
                تراجع
              </button>
              <button
                onClick={() => {
                  onDeleteMatch(deletingMatchId);
                  setDeletingMatchId(null);
                }}
                className="cursor-pointer px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black shadow-lg shadow-red-600/30 active:scale-95"
              >
                تأكيد الحذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
