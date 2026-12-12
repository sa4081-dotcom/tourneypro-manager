/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { X, Play, Video, ExternalLink, Film } from 'lucide-react';
import { getVideoPlaybackUrl } from '../../utils/storage';

interface VideoPlayerModalProps {
  title: string;
  subtitle?: string;
  videoUrl?: string;
  videoBlobId?: string;
  onClose: () => void;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({
  title,
  subtitle,
  videoUrl,
  videoBlobId,
  onClose,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadBlob() {
      if (videoBlobId) {
        setLoading(true);
        const resolved = await getVideoPlaybackUrl(videoBlobId);
        if (isMounted) {
          setBlobUrl(resolved);
          setLoading(false);
        }
      }
    }

    loadBlob();
    return () => {
      isMounted = false;
    };
  }, [videoBlobId]);

  // Helper to extract YouTube embed URL if applicable
  const getYouTubeEmbedUrl = (url?: string): string | null => {
    if (!url) return null;
    try {
      if (url.includes('youtube.com/watch')) {
        const urlObj = new URL(url);
        const v = urlObj.searchParams.get('v');
        if (v) return `https://www.youtube.com/embed/${v}?autoplay=1`;
      }
      if (url.includes('youtu.be/')) {
        const id = url.split('youtu.be/')[1]?.split('?')[0];
        if (id) return `https://www.youtube.com/embed/${id}?autoplay=1`;
      }
      if (url.includes('youtube.com/embed/')) {
        return url;
      }
      if (url.includes('youtube.com/live/')) {
        const id = url.split('youtube.com/live/')[1]?.split('?')[0];
        if (id) return `https://www.youtube.com/embed/${id}?autoplay=1`;
      }
    } catch {
      return null;
    }
    return null;
  };

  const finalVideoSource = blobUrl || videoUrl;
  const youtubeEmbed = getYouTubeEmbedUrl(videoUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white font-display line-clamp-1">{title}</h3>
              {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="cursor-pointer p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video Area */}
        <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center gap-3 text-emerald-400">
              <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
              <span className="text-sm">جاري تحميل مقطع الفيديو من الذاكرة...</span>
            </div>
          ) : youtubeEmbed ? (
            <iframe
              src={youtubeEmbed}
              title={title}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : finalVideoSource ? (
            <video
              src={finalVideoSource}
              controls
              autoPlay
              playsInline
              className="w-full h-full object-contain"
            >
              متصفحك لا يدعم تشغيل هذا النوع من الفيديو.
            </video>
          ) : (
            <div className="text-center p-8 text-slate-400 space-y-2">
              <Video className="w-12 h-12 mx-auto text-slate-600 mb-2" />
              <p className="text-sm font-semibold">لم يتم العثور على ملف الفيديو أو الرابط</p>
              <p className="text-xs text-slate-500">تأكد من رفع الفيديو أو إدخال رابط صالح في تفاصيل المباراة.</p>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              {blobUrl ? 'فيديو محفوظ محلياً من الهاتف' : videoUrl ? 'فيديو عبر الرابط المباشر' : 'لا يوجد مصدر'}
            </span>
          </div>

          {videoUrl && (
            <a
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-400 inline-flex items-center gap-1 transition-colors underline"
            >
              <span>فتح الرابط الأصلي</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
