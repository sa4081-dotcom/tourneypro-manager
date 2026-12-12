/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Match, StreamClip, Team } from '../../types/tournament';
import { JerseyBadge } from '../Common/JerseyBadge';
import { getVideoPlaybackUrl } from '../../utils/storage';
import { 
  X, 
  Tv, 
  Play, 
  Pause, 
  Scissors, 
  Plus, 
  Trash2, 
  Sparkles, 
  Clock, 
  Award, 
  Check, 
  Info, 
  ExternalLink,
  Film
} from 'lucide-react';

interface StreamClipperModalProps {
  match: Match;
  teams: Team[];
  onSaveMatch: (updated: Match) => void;
  onClose: () => void;
}

export const StreamClipperModal: React.FC<StreamClipperModalProps> = ({
  match,
  teams,
  onSaveMatch,
  onClose,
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

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [videoBlobUrl, setVideoBlobUrl] = useState<string | null>(null);

  // Clips list
  const [clips, setClips] = useState<StreamClip[]>(match.streamClips ? [...match.streamClips] : []);
  const [newClipTitle, setNewClipTitle] = useState('');
  const [newClipType, setNewClipType] = useState<'goal' | 'save' | 'foul' | 'highlight'>('goal');
  const [clipStartSec, setClipStartSec] = useState<number>(0);
  const [clipEndSec, setClipEndSec] = useState<number>(15);

  const [activeClipToPlay, setActiveClipToPlay] = useState<StreamClip | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [generatedTimelineSummary, setGeneratedTimelineSummary] = useState<string>('');

  // Load video if match has summary or goals blob
  useEffect(() => {
    let isMounted = true;
    async function resolveSource() {
      const blobId = match.summaryVideoBlobId || match.goalsVideoBlobId;
      if (blobId) {
        const url = await getVideoPlaybackUrl(blobId);
        if (isMounted) setVideoBlobUrl(url);
      }
    }
    resolveSource();
    return () => {
      isMounted = false;
    };
  }, [match]);

  const streamSource = videoBlobUrl || match.summaryVideoUrl || match.liveStreamUrl;

  // Extract YouTube ID if any
  const getYouTubeEmbed = (url?: string): string | null => {
    if (!url) return null;
    try {
      if (url.includes('youtube.com/watch')) {
        const v = new URL(url).searchParams.get('v');
        if (v) return `https://www.youtube.com/embed/${v}`;
      }
      if (url.includes('youtu.be/')) {
        const id = url.split('youtu.be/')[1]?.split('?')[0];
        if (id) return `https://www.youtube.com/embed/${id}`;
      }
      if (url.includes('youtube.com/live/')) {
        const id = url.split('youtube.com/live/')[1]?.split('?')[0];
        if (id) return `https://www.youtube.com/embed/${id}`;
      }
    } catch {
      return null;
    }
    return null;
  };

  const youtubeEmbed = getYouTubeEmbed(match.liveStreamUrl);

  const formatSeconds = (sec: number): string => {
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      setDuration(videoRef.current.duration || 0);
    }
  };

  // Quick mark timestamp button
  const handleMarkCurrentTimestamp = (type: 'goal' | 'save' | 'foul' | 'highlight') => {
    const timeFormatted = formatSeconds(currentTime);
    const defaultTitle =
      type === 'goal'
        ? `هدف رائع (${timeFormatted})`
        : type === 'save'
        ? `تصدي حاسم للحارس (${timeFormatted})`
        : type === 'foul'
        ? `لقطة تحكيمية (${timeFormatted})`
        : `لقطة مميزة (${timeFormatted})`;

    const newClip: StreamClip = {
      id: `clip_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: defaultTitle,
      timestamp: timeFormatted,
      seconds: Math.floor(currentTime),
      endSeconds: Math.floor(currentTime) + 15,
      clipType: type,
      videoUrl: streamSource,
    };

    setClips([...clips, newClip]);
  };

  const handleAddManualClip = () => {
    if (!newClipTitle.trim()) {
      alert('يرجى إدخال عنوان للقطة');
      return;
    }

    const newClip: StreamClip = {
      id: `clip_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: newClipTitle.trim(),
      timestamp: formatSeconds(clipStartSec),
      seconds: clipStartSec,
      endSeconds: clipEndSec > clipStartSec ? clipEndSec : clipStartSec + 15,
      clipType: newClipType,
      videoUrl: streamSource,
    };

    setClips([...clips, newClip]);
    setNewClipTitle('');
  };

  const handleRemoveClip = (id: string) => {
    setClips(clips.filter((c) => c.id !== id));
  };

  const handlePlayClip = (clip: StreamClip) => {
    setActiveClipToPlay(clip);
    if (videoRef.current && clip.seconds !== undefined) {
      videoRef.current.currentTime = clip.seconds;
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  // AI Stream Highlights Generator
  const handleGenerateAIHighlights = async () => {
    setIsGeneratingSummary(true);
    try {
      const clipNotes = clips.map((c) => `- [${c.timestamp}] ${c.title} (${c.clipType})`).join('\n');
      const res = await fetch('/api/gemini/summarize-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team1Name: team1.name,
          team2Name: team2.name,
          team1Score: match.team1Score,
          team2Score: match.team2Score,
          round: match.round,
          stadium: match.stadium,
          notes: `جدول لقطات وأحداث البث المقصوصة:\n${clipNotes}`,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setGeneratedTimelineSummary(data.summary || '');
      } else {
        setGeneratedTimelineSummary(
          `ملخص أحداث البث المباشر بين ${team1.name} و${team2.name}: تضمن اللقاء ${clips.length} لقطة مميزة تم قصها وتوثيقها في سجل المباراة.`
        );
      }
    } catch {
      setGeneratedTimelineSummary(
        `ملخص أحداث البث المباشر بين ${team1.name} و${team2.name}: تضمن اللقاء ${clips.length} لقطة مميزة تم قصها وتوثيقها في سجل المباراة.`
      );
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const handleSaveAll = () => {
    const updated: Match = {
      ...match,
      streamClips: clips,
      summaryText: generatedTimelineSummary || match.summaryText,
      updatedAt: new Date().toISOString(),
    };
    onSaveMatch(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-500/20 text-red-400 border border-red-500/30">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white font-display">
                استوديو البث المباشر وقص لقطات الأهداف
              </h3>
              <p className="text-xs text-slate-400">
                {team1.name} ضد {team2.name} • {match.round}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="cursor-pointer p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {/* Explanation Banner */}
          <div className="bg-gradient-to-r from-emerald-950/40 to-slate-900 border border-emerald-500/30 rounded-2xl p-4 text-xs text-slate-300 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <Info className="w-4 h-4 shrink-0" />
              <span>آلية عمل استوديو البث والقص الاحترافي:</span>
            </div>
            <p className="leading-relaxed text-slate-300">
              نظراً لسياسات الأمان في المتصفحات (CORS / DRM) التي تمنع التحميل والقص المباشر لبيكسلات منصات البث الخارجية (مثل YouTube وTwitch) في بيئة المتصفح العادية، يوفر هذا الاستوديو الحل العملي المعتمد:
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-400 text-[11px] pr-2">
              <li>تسجيل التوقيت الدقيق لأي هدف أو حدث بنقرة واحدة (Timestamp Marker).</li>
              <li>قص ومعاينة مقاطع الفيديو المرفوعة مباشرة من هاتفك عبر شريط التمرير.</li>
              <li>توليد تقرير وملخص أحداث متكامل بالذكاء الاصطناعي بناءً على اللقطات المسجلة.</li>
            </ul>
          </div>

          {/* Video Player or Embed */}
          <div className="rounded-2xl overflow-hidden bg-black border border-slate-800 relative aspect-video flex items-center justify-center">
            {youtubeEmbed ? (
              <iframe
                src={youtubeEmbed}
                title="Live Stream"
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : streamSource ? (
              <video
                ref={videoRef}
                src={streamSource}
                controls
                onTimeUpdate={handleTimeUpdate}
                className="w-full h-full object-contain"
              >
                متصفحك لا يدعم تشغيل هذا الفيديو.
              </video>
            ) : (
              <div className="text-center p-6 text-slate-500 space-y-2">
                <Tv className="w-12 h-12 mx-auto text-slate-600 mb-2" />
                <p className="text-sm font-semibold text-slate-400">لا يوجد رابط بث مباشر أو فيديو مسجل لهذه المباراة</p>
                <p className="text-xs text-slate-500">
                  يمكنك إضافة رابط بث مباشر (YouTube أو MP4) أو رفع فيديو المباراة من شاشة إدخال النتيجة.
                </p>
              </div>
            )}
          </div>

          {/* Realtime Quick Marker Bar */}
          <div className="bg-slate-950/80 rounded-2xl p-4 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-emerald-400" />
                <span>التوقيت الحالي: <span className="font-mono text-emerald-400 font-bold">{formatSeconds(currentTime)}</span></span>
              </span>
              <span className="text-slate-400 text-[11px]">انقر لتسجيل اللقطة فوراً بالتوقيت الحالي</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => handleMarkCurrentTimestamp('goal')}
                className="cursor-pointer bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold p-3 rounded-xl flex items-center justify-center gap-2 text-xs transition-all active:scale-95"
              >
                <Award className="w-4 h-4 text-emerald-400" />
                <span>⚽ تسجيل لقطة هدف</span>
              </button>

              <button
                type="button"
                onClick={() => handleMarkCurrentTimestamp('save')}
                className="cursor-pointer bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 font-bold p-3 rounded-xl flex items-center justify-center gap-2 text-xs transition-all active:scale-95"
              >
                <span>🧤 تصدي حاسم</span>
              </button>

              <button
                type="button"
                onClick={() => handleMarkCurrentTimestamp('foul')}
                className="cursor-pointer bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 font-bold p-3 rounded-xl flex items-center justify-center gap-2 text-xs transition-all active:scale-95"
              >
                <span>🟨 بطاقة / خطأ</span>
              </button>

              <button
                type="button"
                onClick={() => handleMarkCurrentTimestamp('highlight')}
                className="cursor-pointer bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 font-bold p-3 rounded-xl flex items-center justify-center gap-2 text-xs transition-all active:scale-95"
              >
                <Scissors className="w-4 h-4 text-purple-400" />
                <span>⭐ لقطة مميزة</span>
              </button>
            </div>
          </div>

          {/* Captured Clips List */}
          <div className="bg-slate-950/80 rounded-2xl p-4 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Film className="w-4 h-4 text-emerald-400" />
                <span>اللقطات المقصوصة من المباراة ({clips.length})</span>
              </h4>

              {clips.length > 0 && (
                <button
                  type="button"
                  onClick={handleGenerateAIHighlights}
                  disabled={isGeneratingSummary}
                  className="cursor-pointer text-xs font-bold text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isGeneratingSummary ? 'جاري التحليل...' : 'توليد ملخص نصي للقطات بالذكاء الاصطناعي'}</span>
                </button>
              )}
            </div>

            {clips.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">
                لم تقم بتسجيل أي لقطات بعد. انقر على أزرار التسجيل أعلاه لحفظ لحظات الأهداف والتصديات.
              </p>
            ) : (
              <div className="space-y-2">
                {clips.map((clip) => (
                  <div
                    key={clip.id}
                    className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono bg-emerald-500/20 text-emerald-400 font-bold px-2 py-0.5 rounded">
                        {clip.timestamp}
                      </span>
                      <span className="font-bold text-white">{clip.title}</span>
                      <span className="text-[10px] text-slate-400">
                        {clip.clipType === 'goal'
                          ? '⚽ هدف'
                          : clip.clipType === 'save'
                          ? '🧤 تصدي'
                          : clip.clipType === 'foul'
                          ? '🟨 خطأ'
                          : '⭐ لقطة'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {streamSource && (
                        <button
                          type="button"
                          onClick={() => handlePlayClip(clip)}
                          className="cursor-pointer px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1 text-[11px]"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>تشغيل</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveClip(clip.id)}
                        className="cursor-pointer p-1 text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Generated Timeline Summary */}
          {generatedTimelineSummary && (
            <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-2xl p-4 space-y-2 animate-in fade-in">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                <Sparkles className="w-4 h-4" />
                <span>ملخص اللقطات المولد بالذكاء الاصطناعي:</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
                {generatedTimelineSummary}
              </p>
            </div>
          )}

          {/* Manual Clip Add Bar */}
          <div className="bg-slate-950/60 rounded-2xl p-3.5 border border-slate-800 text-xs space-y-2">
            <span className="font-bold text-slate-300">إضافة لقطة مخصصة يدوياً:</span>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newClipTitle}
                onChange={(e) => setNewClipTitle(e.target.value)}
                placeholder="عنوان اللقطة (مثال: تسديدة صاروخية دقيقة 55)"
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
              />
              <select
                value={newClipType}
                onChange={(e) => setNewClipType(e.target.value as any)}
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs"
              >
                <option value="goal">⚽ هدف</option>
                <option value="save">🧤 تصدي</option>
                <option value="foul">🟨 بطاقة / خطأ</option>
                <option value="highlight">⭐ لقطة مميزة</option>
              </select>
              <button
                type="button"
                onClick={handleAddManualClip}
                className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-2 rounded-xl text-xs shrink-0"
              >
                إضافة اللقطة
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors"
          >
            إغلاق
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            className="cursor-pointer px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-2 shadow-lg shadow-emerald-600/30 active:scale-95 transition-all"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>حفظ اللقطات والملخص في المباراة</span>
          </button>
        </div>
      </div>
    </div>
  );
};
