/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Copy, Check, Link2, Trash2, AlertTriangle, Shield } from 'lucide-react';

interface AdminDashboardBarProps {
  onClearAllData: () => Promise<void>;
}

export const AdminDashboardBar: React.FC<AdminDashboardBarProps> = ({
  onClearAllData,
}) => {
  const [copied, setCopied] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const viewerUrl = 'https://sa4081-dotcom.github.io/tourneypro-manager/#/view';

  const copyToClipboardSafariSafe = async (text: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
        return;
      }
    } catch {
      // Fall through to iOS Safari legacy fallback
    }

    // iOS Safari / WebView reliable fallback
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.top = '0';
      textArea.style.left = '0';
      textArea.style.opacity = '0';
      textArea.readOnly = false;
      textArea.contentEditable = 'true';
      document.body.appendChild(textArea);

      const range = document.createRange();
      range.selectNodeContents(textArea);
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
      textArea.setSelectionRange(0, 999999);
      textArea.focus();

      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);

      if (successful) {
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  const handleConfirmClear = async () => {
    setIsClearing(true);
    try {
      await onClearAllData();
      setConfirmClearOpen(false);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="mb-6 bg-gradient-to-br from-slate-900 via-slate-800/95 to-emerald-950/50 border border-amber-500/40 rounded-3xl p-4 sm:p-5 shadow-2xl space-y-4">
      {/* Top Row: Admin Badge + Clear Demo Data Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-700/70">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-black text-white font-display flex items-center gap-2">
              <span>لوحة تحكم المشرف (Admin Mode)</span>
            </h2>
            <p className="text-[11px] text-slate-400">
              هذا القسم يظهر للمشرف فقط ولا يظهر للجمهور أو المشاهدين
            </p>
          </div>
        </div>

        {/* تصفير / Clear All Demo Data */}
        <button
          type="button"
          onClick={() => setConfirmClearOpen(true)}
          className="cursor-pointer px-4 py-2.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-95 shrink-0"
        >
          <Trash2 className="w-4 h-4 text-red-400" />
          <span>تصفير / Clear All Demo Data</span>
        </button>
      </div>

      {/* Viewer Link Section */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-400">
          <Link2 className="w-4 h-4" />
          <span>رابط المشاهدة / Viewer Link</span>
        </label>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            readOnly
            value={viewerUrl}
            dir="ltr"
            onClick={(e) => (e.target as HTMLInputElement).select()}
            className="flex-1 bg-slate-950/90 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 font-mono text-xs sm:text-sm select-all focus:outline-none focus:border-emerald-500"
          />

          <button
            type="button"
            onClick={() => copyToClipboardSafariSafe(viewerUrl)}
            className={`cursor-pointer px-6 py-3.5 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 shrink-0 ${
              copied
                ? 'bg-emerald-500 text-slate-950 shadow-emerald-500/30'
                : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white shadow-emerald-500/20'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 stroke-[3]" />
                <span>تم النسخ ✅ Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>نسخ رابط المشاهدة / Copy Viewer Link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Confirm Clear All Demo Data Modal */}
      {confirmClearOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-red-500/40 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-white text-center font-display">
              هل أنت متأكد؟ / Are you sure?
            </h3>

            <p className="text-slate-300 text-xs text-center leading-relaxed">
              سيتم حذف جميع الفرق التجريبية والمباريات والنتائج والأهداف لتصبح البطولة فارغة وجاهزة لبياناتك الحقيقية. لا يمكن التراجع عن هذا الإجراء!
            </p>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                disabled={isClearing}
                className="cursor-pointer px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmClear}
                disabled={isClearing}
                className="cursor-pointer px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-black shadow-lg shadow-red-600/30 active:scale-95 disabled:opacity-50"
              >
                {isClearing ? 'جاري التصفير...' : 'نعم، تصفير الكل'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
