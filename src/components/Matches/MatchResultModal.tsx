/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GoalEvent, Match, MatchStatus, Team } from '../../types/tournament';
import { JerseyBadge } from '../Common/JerseyBadge';
import { saveVideoFile } from '../../utils/storage';
import { 
  X, 
  Check, 
  Plus, 
  Trash2, 
  Video, 
  UploadCloud, 
  Sparkles, 
  Play, 
  Tv, 
  FileText, 
  AlertCircle,
  Clock,
  Award
} from 'lucide-react';

interface MatchResultModalProps {
  match: Match;
  teams: Team[];
  onSave: (updatedMatch: Match) => void;
  onClose: () => void;
  onOpenPlayer: (title: string, videoUrl?: string, videoBlobId?: string) => void;
}

export const MatchResultModal: React.FC<MatchResultModalProps> = ({
  match,
  teams,
  onSave,
  onClose,
  onOpenPlayer,
}) => {
  const team1 = teams.find((t) => t.id === match.team1Id) || {
    id: match.team1Id,
    name: match.team1Name,
    shirtColor: '#10b981',
  };
  const team2 = teams.find((t) => t.id === match.team2Id) || {
    id: match.team2Id,
    name: match.team2Name,
    shirtColor: '#3b82f6',
  };

  const [status, setStatus] = useState<MatchStatus>(match.status || 'finished');
  const [team1Score, setTeam1Score] = useState<number>(match.team1Score || 0);
  const [team2Score, setTeam2Score] = useState<number>(match.team2Score || 0);
  const [goals, setGoals] = useState<GoalEvent[]>(match.goals ? [...match.goals] : []);
  const [summaryText, setSummaryText] = useState<string>(match.summaryText || '');

  // Videos
  const [summaryVideoUrl, setSummaryVideoUrl] = useState<string>(match.summaryVideoUrl || '');
  const [summaryVideoBlobId, setSummaryVideoBlobId] = useState<string | undefined>(match.summaryVideoBlobId);
  const [summaryVideoName, setSummaryVideoName] = useState<string | undefined>(match.summaryVideoName);

  const [goalsVideoUrl, setGoalsVideoUrl] = useState<string>(match.goalsVideoUrl || '');
  const [goalsVideoBlobId, setGoalsVideoBlobId] = useState<string | undefined>(match.goalsVideoBlobId);
  const [goalsVideoName, setGoalsVideoName] = useState<string | undefined>(match.goalsVideoName);

  const [liveStreamUrl, setLiveStreamUrl] = useState<string>(match.liveStreamUrl || '');

  // New Goal Form
  const [newGoalPlayer, setNewGoalPlayer] = useState('');
  const [newGoalMinute, setNewGoalMinute] = useState<number>(45);
  const [newGoalTeamId, setNewGoalTeamId] = useState<string>(match.team1Id);
  const [newGoalIsPenalty, setNewGoalIsPenalty] = useState(false);
  const [newGoalIsOwnGoal, setNewGoalIsOwnGoal] = useState(false);
  const [newGoalVideoUrl, setNewGoalVideoUrl] = useState('');
  const [newGoalVideoBlobId, setNewGoalVideoBlobId] = useState<string | undefined>(undefined);
  const [newGoalVideoName, setNewGoalVideoName] = useState('');
  const [isAddingGoal, setIsAddingGoal] = useState(false);

  // AI Summary Generating state
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);

  // File Upload Handlers
  const handleSummaryVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingTarget('summary');
      const blobId = await saveVideoFile(file, file.name);
      setSummaryVideoBlobId(blobId);
      setSummaryVideoName(file.name);
    } catch (err) {
      alert('حدث خطأ أثناء حفظ الفيديو في الذاكرة');
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleGoalsVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingTarget('goals');
      const blobId = await saveVideoFile(file, file.name);
      setGoalsVideoBlobId(blobId);
      setGoalsVideoName(file.name);
    } catch (err) {
      alert('حدث خطأ أثناء حفظ الفيديو في الذاكرة');
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleSingleGoalVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingTarget('single_goal');
      const blobId = await saveVideoFile(file, file.name);
      setNewGoalVideoBlobId(blobId);
      setNewGoalVideoName(file.name);
    } catch (err) {
      alert('حدث خطأ أثناء حفظ الفيديو');
    } finally {
      setUploadingTarget(null);
    }
  };

  // Add goal event
  const handleAddGoal = () => {
    if (!newGoalPlayer.trim()) {
      alert('يرجى كتابة اسم مسجل الهدف');
      return;
    }

    const newGoal: GoalEvent = {
      id: `goal_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      playerName: newGoalPlayer.trim(),
      teamId: newGoalTeamId,
      minute: Number(newGoalMinute) || 1,
      isPenalty: newGoalIsPenalty,
      isOwnGoal: newGoalIsOwnGoal,
      videoUrl: newGoalVideoUrl.trim() || undefined,
      videoBlobId: newGoalVideoBlobId,
    };

    const updatedGoals = [...goals, newGoal];
    // Sort goals by minute ascending
    updatedGoals.sort((a, b) => a.minute - b.minute);
    setGoals(updatedGoals);

    // Auto-increment the score for that team if appropriate
    if (newGoalTeamId === match.team1Id) {
      setTeam1Score((prev) => Math.max(prev, goals.filter((g) => g.teamId === match.team1Id).length + 1));
    } else {
      setTeam2Score((prev) => Math.max(prev, goals.filter((g) => g.teamId === match.team2Id).length + 1));
    }

    // Reset new goal fields
    setNewGoalPlayer('');
    setNewGoalMinute(50);
    setNewGoalIsPenalty(false);
    setNewGoalIsOwnGoal(false);
    setNewGoalVideoUrl('');
    setNewGoalVideoBlobId(undefined);
    setNewGoalVideoName('');
    setIsAddingGoal(false);
  };

  const handleRemoveGoal = (id: string) => {
    setGoals(goals.filter((g) => g.id !== id));
  };

  // AI Summary generator
  const handleGenerateAISummary = async () => {
    setIsGeneratingAI(true);
    try {
      const res = await fetch('/api/gemini/summarize-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team1Name: team1.name,
          team2Name: team2.name,
          team1Score,
          team2Score,
          goals,
          round: match.round,
          stadium: match.stadium,
          notes: summaryText,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.summary) {
          setSummaryText(data.summary);
        }
      } else {
        // Fallback local generated commentary
        setSummaryText(
          `مباراة كروية رائعة جمعت فريقي ${team1.name} و${team2.name} على أرضية ${match.stadium} ضمن منافسات ${match.round}. انتهت المواجهة بنتيجة (${team1Score} - ${team2Score}) وسط حماس كبير وندية عالية في الأداء والتكتيك.`
        );
      }
    } catch (err) {
      console.warn('AI Summary failed, using fallback:', err);
      setSummaryText(
        `مباراة كروية رائعة جمعت فريقي ${team1.name} و${team2.name} على أرضية ${match.stadium} ضمن منافسات ${match.round}. انتهت المواجهة بنتيجة (${team1Score} - ${team2Score}) وسط حماس كبير وندية عالية في الأداء والتكتيك.`
      );
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const updatedMatch: Match = {
      ...match,
      status,
      team1Score: Number(team1Score),
      team2Score: Number(team2Score),
      goals,
      summaryText: summaryText.trim(),
      summaryVideoUrl: summaryVideoUrl.trim() || undefined,
      summaryVideoBlobId,
      summaryVideoName,
      goalsVideoUrl: goalsVideoUrl.trim() || undefined,
      goalsVideoBlobId,
      goalsVideoName,
      liveStreamUrl: liveStreamUrl.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    onSave(updatedMatch);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-800 border border-slate-700/90 rounded-3xl w-full max-w-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border-b border-slate-700 flex items-center justify-between">
          <div>
            <div className="text-xs text-emerald-400 font-bold mb-0.5 flex items-center gap-2">
              <span>{match.round}</span>
              <span>•</span>
              <span>{match.stadium}</span>
            </div>
            <h3 className="text-xl font-black text-white font-display">
              تسجيل نتيجة وتفاصيل المباراة والفيديو
            </h3>
          </div>
          <button
            onClick={onClose}
            className="cursor-pointer p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto">
          {/* Status Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2">حالة المباراة:</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'scheduled', label: '⏳ لم تبدأ (مجدولة)', color: 'border-amber-500/50 bg-amber-500/10 text-amber-300' },
                  { id: 'live', label: '🔴 جارية الآن (مباشر)', color: 'border-red-500/50 bg-red-500/10 text-red-300' },
                  { id: 'finished', label: '✅ انتهت المباراة', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatus(s.id)}
                  className={`cursor-pointer py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold transition-all text-center ${
                    status === s.id
                      ? `${s.color} ring-2 ring-emerald-500/40 shadow-md`
                      : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Score Board */}
          <div className="bg-gradient-to-b from-slate-900 to-slate-950 p-5 rounded-3xl border border-slate-700 shadow-inner">
            <div className="grid grid-cols-5 items-center gap-3">
              {/* Team 1 */}
              <div className="col-span-2 flex flex-col items-center text-center space-y-2">
                <JerseyBadge color={team1.shirtColor} secondaryColor="#ffffff" size="lg" />
                <span className="font-bold text-white text-base sm:text-lg font-display line-clamp-1">{team1.name}</span>
                {/* Score Controls */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTeam1Score(Math.max(0, team1Score - 1))}
                    className="cursor-pointer w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700 active:scale-95"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="0"
                    value={team1Score}
                    onChange={(e) => setTeam1Score(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-16 h-12 text-center text-2xl font-black bg-slate-950 text-emerald-400 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setTeam1Score(team1Score + 1)}
                    className="cursor-pointer w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700 active:scale-95"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* VS Divider */}
              <div className="col-span-1 flex flex-col items-center justify-center">
                <span className="text-xl sm:text-2xl font-black text-slate-500 font-display">VS</span>
                <span className="text-[10px] text-slate-400 font-mono mt-1">النتيجة</span>
              </div>

              {/* Team 2 */}
              <div className="col-span-2 flex flex-col items-center text-center space-y-2">
                <JerseyBadge color={team2.shirtColor} secondaryColor="#ffffff" size="lg" />
                <span className="font-bold text-white text-base sm:text-lg font-display line-clamp-1">{team2.name}</span>
                {/* Score Controls */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTeam2Score(Math.max(0, team2Score - 1))}
                    className="cursor-pointer w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700 active:scale-95"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min="0"
                    value={team2Score}
                    onChange={(e) => setTeam2Score(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-16 h-12 text-center text-2xl font-black bg-slate-950 text-emerald-400 border border-slate-700 rounded-xl focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setTeam2Score(team2Score + 1)}
                    className="cursor-pointer w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center border border-slate-700 active:scale-95"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Goals Management Section */}
          <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-700 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-bold text-sm">
                <Award className="w-4 h-4 text-emerald-400" />
                <span>سجل الأهداف وهدافي اللقاء ({goals.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingGoal(!isAddingGoal)}
                className="cursor-pointer text-xs font-bold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 rounded-xl border border-emerald-500/30 inline-flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>تسجيل هدف جديد</span>
              </button>
            </div>

            {/* Goals list */}
            {goals.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-3">
                لم يتم تسجيل أهداف بعد. انقر على "تسجيل هدف جديد" لإضافة الهدافين والدقائق وفيديو الهدف.
              </p>
            ) : (
              <div className="space-y-2">
                {goals.map((g) => {
                  const goalTeam = g.teamId === match.team1Id ? team1 : team2;
                  return (
                    <div
                      key={g.id}
                      className="flex items-center justify-between bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <JerseyBadge color={goalTeam.shirtColor} size="sm" />
                        <span className="font-bold text-white">{g.playerName}</span>
                        <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono text-xs">
                          دقيقة {g.minute}'
                        </span>
                        <span className="text-slate-400">({goalTeam.name})</span>
                        {g.isPenalty && (
                          <span className="bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded text-[10px]">
                            ركلة جزاء
                          </span>
                        )}
                        {g.isOwnGoal && (
                          <span className="bg-red-500/20 text-red-300 px-1.5 py-0.5 rounded text-[10px]">
                            هدف عكسي
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {(g.videoBlobId || g.videoUrl) && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenPlayer(
                                `هدف ${g.playerName} - دقيقة ${g.minute}`,
                                g.videoUrl,
                                g.videoBlobId
                              )
                            }
                            className="cursor-pointer text-xs text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-lg flex items-center gap-1"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>فيديو الهدف</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveGoal(g.id)}
                          className="cursor-pointer p-1 text-slate-500 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add Goal Sub-Form */}
            {isAddingGoal && (
              <div className="p-4 bg-slate-950 rounded-xl border border-emerald-500/30 space-y-3 mt-3 animate-in fade-in">
                <div className="text-xs font-bold text-emerald-400">بيانات الهدف الجديد:</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">اسم اللاعب الهداف:</label>
                    <input
                      type="text"
                      value={newGoalPlayer}
                      onChange={(e) => setNewGoalPlayer(e.target.value)}
                      placeholder="مثال: سالم الدوسري"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">الفريق:</label>
                    <select
                      value={newGoalTeamId}
                      onChange={(e) => setNewGoalTeamId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                    >
                      <option value={match.team1Id}>{team1.name}</option>
                      <option value={match.team2Id}>{team2.name}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">الدقيقة:</label>
                    <input
                      type="number"
                      min="1"
                      max="130"
                      value={newGoalMinute}
                      onChange={(e) => setNewGoalMinute(parseInt(e.target.value) || 1)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newGoalIsPenalty}
                      onChange={(e) => setNewGoalIsPenalty(e.target.checked)}
                      className="rounded accent-emerald-500"
                    />
                    <span>ركلة جزاء</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newGoalIsOwnGoal}
                      onChange={(e) => setNewGoalIsOwnGoal(e.target.checked)}
                      className="rounded accent-emerald-500"
                    />
                    <span>هدف عكسي في مرماه</span>
                  </label>
                </div>

                {/* Individual Goal Video */}
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-emerald-400" />
                    <span>مقطع فيديو الهدف (مباشرة من الهاتف أو رابط):</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <label className="cursor-pointer bg-slate-900 hover:bg-slate-850 border border-dashed border-emerald-500/40 rounded-lg p-2.5 flex items-center justify-center gap-2 text-xs text-emerald-400">
                      <UploadCloud className="w-4 h-4" />
                      <span>{newGoalVideoName ? `تم اختيار: ${newGoalVideoName}` : 'رفع فيديو الهدف من الهاتف'}</span>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={handleSingleGoalVideoUpload}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="url"
                      value={newGoalVideoUrl}
                      onChange={(e) => setNewGoalVideoUrl(e.target.value)}
                      placeholder="أو رابط فيديو الهدف (YouTube / MP4)"
                      className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingGoal(false)}
                    className="cursor-pointer px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={handleAddGoal}
                    className="cursor-pointer px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                  >
                    حفظ الهدف في السجل
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Match Videos Section: Match Summary & Goals Videos */}
          <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-700 space-y-4">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <Video className="w-4 h-4 text-emerald-400" />
              <span>فيديوهات المباراة (رفع مباشر من الهاتف أو روابط)</span>
            </div>

            {/* Field 1: Match Summary Video */}
            <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                <span className="flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-emerald-400" />
                  <span>فيديو ملخص المباراة (Match Summary Video):</span>
                </span>
                {(summaryVideoBlobId || summaryVideoUrl) && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPlayer(
                        `ملخص مباراة ${team1.name} ضد ${team2.name}`,
                        summaryVideoUrl,
                        summaryVideoBlobId
                      )
                    }
                    className="cursor-pointer text-emerald-400 hover:text-emerald-300 text-[11px] inline-flex items-center gap-1 font-bold"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>تشغيل الملخص</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="cursor-pointer bg-slate-900 hover:bg-slate-850 border border-dashed border-emerald-500/40 rounded-xl p-3 flex items-center justify-center gap-2 text-xs text-emerald-400 transition-all">
                  <UploadCloud className="w-4 h-4" />
                  <span className="truncate">
                    {uploadingTarget === 'summary'
                      ? 'جاري حفظ الفيديو...'
                      : summaryVideoName
                      ? `تم رفع: ${summaryVideoName}`
                      : 'رفع فيديو الملخص من الهاتف'}
                  </span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleSummaryVideoUpload}
                    className="hidden"
                  />
                </label>
                <input
                  type="url"
                  value={summaryVideoUrl}
                  onChange={(e) => setSummaryVideoUrl(e.target.value)}
                  placeholder="أو رابط فيديو الملخص (YouTube أو MP4)..."
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                />
              </div>
            </div>

            {/* Field 2: Goals Compilation Video */}
            <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-emerald-400" />
                  <span>فيديو أهداف المباراة (Goals Video):</span>
                </span>
                {(goalsVideoBlobId || goalsVideoUrl) && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenPlayer(
                        `أهداف مباراة ${team1.name} ضد ${team2.name}`,
                        goalsVideoUrl,
                        goalsVideoBlobId
                      )
                    }
                    className="cursor-pointer text-emerald-400 hover:text-emerald-300 text-[11px] inline-flex items-center gap-1 font-bold"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>تشغيل الأهداف</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="cursor-pointer bg-slate-900 hover:bg-slate-850 border border-dashed border-emerald-500/40 rounded-xl p-3 flex items-center justify-center gap-2 text-xs text-emerald-400 transition-all">
                  <UploadCloud className="w-4 h-4" />
                  <span className="truncate">
                    {uploadingTarget === 'goals'
                      ? 'جاري حفظ الفيديو...'
                      : goalsVideoName
                      ? `تم رفع: ${goalsVideoName}`
                      : 'رفع فيديو الأهداف من الهاتف'}
                  </span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleGoalsVideoUpload}
                    className="hidden"
                  />
                </label>
                <input
                  type="url"
                  value={goalsVideoUrl}
                  onChange={(e) => setGoalsVideoUrl(e.target.value)}
                  placeholder="أو رابط أهداف المباراة (YouTube أو MP4)..."
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
                />
              </div>
            </div>

            {/* Field 3: Live Stream Link */}
            <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2">
              <label className="block text-xs font-bold text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Tv className="w-3.5 h-3.5 text-red-400" />
                  <span>رابط البث المباشر (Live Stream Link):</span>
                </span>
              </label>
              <input
                type="url"
                value={liveStreamUrl}
                onChange={(e) => setLiveStreamUrl(e.target.value)}
                placeholder="رابط البث (YouTube Live / HLS / Twitch / MP4 Stream)..."
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-emerald-500"
              />
              <p className="text-[11px] text-slate-400">
                سيظهر زر "مشاهدة البث المباشر" في المباريات القادمة وزر "مشاهدة إعادة البث" في المباريات المنتهية.
              </p>
            </div>
          </div>

          {/* Text Match Summary with AI Generator */}
          <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-700 space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-200">
                تقرير وملخص نصي للمباراة:
              </label>
              <button
                type="button"
                onClick={handleGenerateAISummary}
                disabled={isGeneratingAI}
                className="cursor-pointer text-xs font-bold text-emerald-300 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 transition-all disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isGeneratingAI ? 'جاري الصياغة بالذكاء الاصطناعي...' : 'صياغة تقرير حماسي بالذكاء الاصطناعي'}</span>
              </button>
            </div>
            <textarea
              rows={3}
              value={summaryText}
              onChange={(e) => setSummaryText(e.target.value)}
              placeholder="اكتب تقريراً أو وصفاً لأحداث المباراة ولقطاتها المهمة..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white text-xs leading-relaxed focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Footer Save & Cancel Buttons */}
          <div className="pt-4 border-t border-slate-700 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer px-5 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm font-bold transition-colors"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="cursor-pointer px-7 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm flex items-center gap-2 shadow-lg shadow-emerald-600/30 active:scale-95 transition-all"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>حفظ نتيجة وتفاصيل المباراة</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
