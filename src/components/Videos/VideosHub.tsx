/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Match, Team, VideoItem } from '../../types/tournament';
import { JerseyBadge } from '../Common/JerseyBadge';
import { 
  Film, 
  Play, 
  Video, 
  Award, 
  Scissors, 
  Search, 
  Calendar, 
  Tv, 
  Filter,
  Sparkles
} from 'lucide-react';

interface VideosHubProps {
  matches: Match[];
  teams: Team[];
  isAdmin?: boolean;
  onOpenPlayer: (title: string, videoUrl?: string, videoBlobId?: string, subtitle?: string) => void;
  onOpenMatchDetails: (match: Match) => void;
}

export const VideosHub: React.FC<VideosHubProps> = ({
  matches,
  teams,
  isAdmin = false,
  onOpenPlayer,
  onOpenMatchDetails,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | 'summary' | 'goals' | 'clips'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [teamFilter, setTeamFilter] = useState('all');

  const teamMap = new Map(teams.map((t) => [t.id, t]));

  // Build aggregated video items list
  const videoItems: VideoItem[] = [];

  for (const match of matches) {
    const t1 = teamMap.get(match.team1Id) || { name: match.team1Name, shirtColor: '#10b981' };
    const t2 = teamMap.get(match.team2Id) || { name: match.team2Name, shirtColor: '#3b82f6' };
    const matchTitle = `${t1.name} ضد ${t2.name}`;

    // 1. Summary Video
    if (match.summaryVideoUrl || match.summaryVideoBlobId) {
      videoItems.push({
        id: `v_sum_${match.id}`,
        matchId: match.id,
        matchTitle,
        type: 'summary',
        title: `ملخص مباراة ${matchTitle} (${match.team1Score} - ${match.team2Score})`,
        url: match.summaryVideoUrl,
        blobId: match.summaryVideoBlobId,
        date: match.date,
        round: match.round,
        team1Name: t1.name,
        team2Name: t2.name,
      });
    }

    // 2. Goals Video
    if (match.goalsVideoUrl || match.goalsVideoBlobId) {
      videoItems.push({
        id: `v_goals_${match.id}`,
        matchId: match.id,
        matchTitle,
        type: 'goals',
        title: `أهداف مباراة ${matchTitle}`,
        url: match.goalsVideoUrl,
        blobId: match.goalsVideoBlobId,
        date: match.date,
        round: match.round,
        team1Name: t1.name,
        team2Name: t2.name,
      });
    }

    // 3. Single Goal Clips
    if (match.goals && match.goals.length > 0) {
      for (const goal of match.goals) {
        if (goal.videoUrl || goal.videoBlobId) {
          const gTeam = teamMap.get(goal.teamId)?.name || 'الفريق';
          videoItems.push({
            id: `v_goal_${goal.id}`,
            matchId: match.id,
            matchTitle,
            type: 'goal_clip',
            title: `هدف ${goal.playerName} (دقيقة ${goal.minute}) - ${gTeam}`,
            url: goal.videoUrl,
            blobId: goal.videoBlobId,
            date: match.date,
            round: match.round,
            team1Name: t1.name,
            team2Name: t2.name,
          });
        }
      }
    }

    // 4. Stream Clips
    if (match.streamClips && match.streamClips.length > 0) {
      for (const clip of match.streamClips) {
        videoItems.push({
          id: `v_clip_${clip.id}`,
          matchId: match.id,
          matchTitle,
          type: 'stream_clip',
          title: `لقطة: ${clip.title} (${clip.timestamp})`,
          url: clip.videoUrl || match.summaryVideoUrl || match.liveStreamUrl,
          blobId: clip.videoBlobId || match.summaryVideoBlobId,
          date: match.date,
          round: match.round,
          team1Name: t1.name,
          team2Name: t2.name,
        });
      }
    }
  }

  // Filter items
  const filtered = videoItems.filter((item) => {
    if (activeCategory === 'summary' && item.type !== 'summary') return false;
    if (activeCategory === 'goals' && item.type !== 'goals' && item.type !== 'goal_clip') return false;
    if (activeCategory === 'clips' && item.type !== 'stream_clip') return false;

    if (teamFilter !== 'all') {
      const match = matches.find((m) => m.id === item.matchId);
      if (match && match.team1Id !== teamFilter && match.team2Id !== teamFilter) {
        return false;
      }
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.matchTitle.toLowerCase().includes(q) ||
        item.round.toLowerCase().includes(q)
      );
    }

    return true;
  });

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-5 shadow-xl backdrop-blur-md flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs mb-1">
            <Film className="w-4 h-4" />
            <span>مكتبة الوسائط والفيديوهات</span>
          </div>
          <h2 className="text-2xl font-black text-white font-display">
            فيديوهات وملخصات البطولة ({videoItems.length})
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            شاهد ملخصات المباريات، تسجيلات الأهداف، واللقطات المقصوصة المحفوظة مباشرة في التطبيق.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="flex items-center gap-2 bg-slate-900/80 px-4 py-2.5 rounded-xl border border-slate-700/60 text-xs shrink-0">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-slate-300 font-bold">{videoItems.length} فيديو متاح للتشغيل</span>
        </div>
      </div>

      {/* Categories & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Categories */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-800/80 rounded-xl border border-slate-700/80 overflow-x-auto">
          <button
            onClick={() => setActiveCategory('all')}
            className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
              activeCategory === 'all'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            الكل ({videoItems.length})
          </button>
          <button
            onClick={() => setActiveCategory('summary')}
            className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
              activeCategory === 'summary'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🎬 ملخصات المباريات ({videoItems.filter((v) => v.type === 'summary').length})
          </button>
          <button
            onClick={() => setActiveCategory('goals')}
            className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
              activeCategory === 'goals'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ⚽ أهداف ولقطات الأهداف ({videoItems.filter((v) => v.type === 'goals' || v.type === 'goal_clip').length})
          </button>
          <button
            onClick={() => setActiveCategory('clips')}
            className={`cursor-pointer px-4 py-2 rounded-lg text-xs font-bold transition-all shrink-0 ${
              activeCategory === 'clips'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ✂️ لقطات مقصوصة من البث ({videoItems.filter((v) => v.type === 'stream_clip').length})
          </button>
        </div>

        {/* Filter by Team */}
        <div className="flex items-center gap-2">
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-medium focus:outline-none focus:border-emerald-500"
          >
            <option value="all">جميع الفرق</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Videos Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-slate-800/40 rounded-3xl border border-dashed border-slate-700 p-8 space-y-3">
          <Film className="w-12 h-12 text-slate-500 mx-auto opacity-60" />
          <h3 className="text-lg font-bold text-white">لا توجد مقاطع فيديو في هذا التصنيف</h3>
          <p className="text-slate-400 text-xs sm:text-sm max-w-md mx-auto">
            {isAdmin
              ? 'يمكنك رفع فيديوهات ملخصات وأهداف المباريات مباشرة من هاتفك أو إضافة روابط عبر خيار "إدخال النتيجة والأهداف" في أي مباراة.'
              : 'لا توجد مقاطع فيديو متاحة في هذا التصنيف حالياً.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const match = matches.find((m) => m.id === item.matchId);
            const t1 = match ? teamMap.get(match.team1Id) : null;
            const t2 = match ? teamMap.get(match.team2Id) : null;

            return (
              <div
                key={item.id}
                className="bg-slate-800/90 border border-slate-700/80 hover:border-emerald-500/50 rounded-2xl overflow-hidden shadow-lg hover:shadow-emerald-950/20 transition-all flex flex-col justify-between group"
              >
                {/* Video Card Poster / Play Area */}
                <div
                  onClick={() => onOpenPlayer(item.title, item.url, item.blobId, `${item.round} • ${item.date}`)}
                  className="cursor-pointer relative aspect-video bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center overflow-hidden border-b border-slate-800"
                >
                  {/* Subtle sports pitch background */}
                  <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-500 via-transparent to-transparent" />

                  {/* Badges on poster */}
                  <div className="absolute top-3 right-3 z-10">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg backdrop-blur-md border ${
                        item.type === 'summary'
                          ? 'bg-emerald-600/80 text-white border-emerald-400/40'
                          : item.type === 'goals'
                          ? 'bg-amber-600/80 text-white border-amber-400/40'
                          : item.type === 'stream_clip'
                          ? 'bg-purple-600/80 text-white border-purple-400/40'
                          : 'bg-blue-600/80 text-white border-blue-400/40'
                      }`}
                    >
                      {item.type === 'summary'
                        ? '🎬 ملخص كامل'
                        : item.type === 'goals'
                        ? '⚽ فيديو الأهداف'
                        : item.type === 'stream_clip'
                        ? '✂️ لقطة مقصوصة'
                        : '⚽ هدف'}
                    </span>
                  </div>

                  <div className="absolute top-3 left-3 z-10">
                    {item.blobId ? (
                      <span className="text-[10px] font-semibold bg-emerald-950/90 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-md backdrop-blur-sm">
                        📱 مرفوع من الهاتف
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold bg-slate-900/90 text-slate-300 border border-slate-700 px-2 py-0.5 rounded-md backdrop-blur-sm">
                        🌐 رابط ويب
                      </span>
                    )}
                  </div>

                  {/* Center Play Button */}
                  <div className="w-14 h-14 rounded-full bg-emerald-500/90 text-slate-950 flex items-center justify-center shadow-xl shadow-emerald-500/40 group-hover:scale-115 group-hover:bg-emerald-400 transition-all duration-300">
                    <Play className="w-7 h-7 fill-current translate-x-[-2px]" />
                  </div>

                  {/* Team Jerseys on Bottom of Poster */}
                  {t1 && t2 && (
                    <div className="absolute bottom-2 inset-x-3 flex items-center justify-between text-xs text-slate-300 z-10 bg-slate-950/60 backdrop-blur-sm px-2.5 py-1 rounded-lg">
                      <div className="flex items-center gap-1.5 font-bold">
                        <JerseyBadge color={t1.shirtColor} size="sm" />
                        <span>{t1.name}</span>
                      </div>
                      <span className="font-mono text-emerald-400 font-bold">
                        {match?.team1Score} - {match?.team2Score}
                      </span>
                      <div className="flex items-center gap-1.5 font-bold">
                        <span>{t2.name}</span>
                        <JerseyBadge color={t2.shirtColor} size="sm" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Details */}
                <div className="p-4 space-y-2">
                  <h4 className="font-bold text-white text-sm line-clamp-2 leading-snug group-hover:text-emerald-400 transition-colors">
                    {item.title}
                  </h4>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-700/60">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>{item.date}</span>
                    </span>
                    <span className="text-emerald-400 font-medium">{item.round}</span>
                  </div>
                </div>

                {/* Card Footer Action */}
                <div className="px-4 pb-4">
                  <button
                    onClick={() => onOpenPlayer(item.title, item.url, item.blobId, `${item.round} • ${item.date}`)}
                    className="w-full cursor-pointer bg-slate-700/70 hover:bg-emerald-600 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-2 transition-all active:scale-98"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>تشغيل الفيديو الآن</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
