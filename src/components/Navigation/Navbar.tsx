/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Trophy, 
  Calendar, 
  Shield, 
  Film, 
  Upload, 
  Lock, 
  LogOut, 
  Share2, 
  CheckCircle2 
} from 'lucide-react';

export type ActiveTab = 'standings' | 'matches' | 'teams' | 'videos';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenImport: () => void;
  isAdmin: boolean;
  onOpenLogin: () => void;
  onLogout: () => void;
  onCopyViewerLink: () => void;
  tournamentName: string;
  season: string;
  totalTeams: number;
  totalMatches: number;
  totalVideos: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  onOpenImport,
  isAdmin,
  onOpenLogin,
  onLogout,
  onCopyViewerLink,
  tournamentName,
  season,
  totalTeams,
  totalMatches,
  totalVideos,
}) => {
  return (
    <>
      {/* Top Application Header */}
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-xl border-b border-emerald-500/20 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          {/* Logo & Brand & Admin/Viewer Badge */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-600 to-emerald-700 flex items-center justify-center text-white shadow-lg shadow-emerald-500/30 shrink-0 border border-emerald-400/30">
              <Trophy className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-white font-display tracking-tight leading-none">
                  {tournamentName || 'بطولتي'}
                </h1>
                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                  {season}
                </span>

                {/* Role Badge */}
                {isAdmin ? (
                  <span className="bg-amber-500/20 text-amber-300 text-[10px] font-black px-2.5 py-0.5 rounded-full border border-amber-500/40 flex items-center gap-1 shadow-sm">
                    <Shield className="w-3 h-3 text-amber-400" />
                    <span>وضع المشرف (Admin)</span>
                  </span>
                ) : (
                  <span className="bg-blue-500/20 text-blue-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-blue-500/30 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-blue-400" />
                    <span>وضع المشاهد (Viewer)</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 font-medium hidden sm:block mt-0.5">
                نظام إدارة البطولات الرياضية وجداول المباريات والنتائج والفيديوهات
              </p>
            </div>
          </div>

          {/* Desktop Nav Tabs */}
          <nav className="hidden md:flex items-center gap-1.5 bg-slate-950/70 p-1.5 rounded-2xl border border-slate-800">
            <button
              onClick={() => onSelectTab('standings')}
              className={`cursor-pointer px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
                activeTab === 'standings'
                  ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span>الترتيب والهدافين</span>
            </button>

            <button
              onClick={() => onSelectTab('matches')}
              className={`cursor-pointer px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
                activeTab === 'matches'
                  ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>جدول المباريات ({totalMatches})</span>
            </button>

            <button
              onClick={() => onSelectTab('teams')}
              className={`cursor-pointer px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
                activeTab === 'teams'
                  ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Shield className="w-4 h-4" />
              <span>الفرق ({totalTeams})</span>
            </button>

            <button
              onClick={() => onSelectTab('videos')}
              className={`cursor-pointer px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
                activeTab === 'videos'
                  ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>الفيديوهات ({totalVideos})</span>
            </button>
          </nav>

          {/* Right Action Buttons: Share Viewer Link & Admin Login/Logout */}
          <div className="flex items-center gap-2">
            <button
              onClick={onCopyViewerLink}
              className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs border border-slate-700 transition-all"
              title="نسخ رابط المشاهدين لمشاركته مع الآخرين بدون كلمة مرور"
            >
              <Share2 className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">نسخ رابط المشاهدين</span>
            </button>

            {isAdmin ? (
              <button
                onClick={onLogout}
                className="cursor-pointer bg-red-600/20 hover:bg-red-600/30 text-red-300 font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs border border-red-500/30 transition-all"
                title="تسجيل خروج المشرف والتحويل لوضع المشاهد"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">خروج المشرف</span>
              </button>
            ) : (
              <button
                onClick={onOpenLogin}
                className="cursor-pointer bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 text-xs shadow-md shadow-emerald-600/20 transition-all"
                title="تسجيل دخول المشرف بالبريد وكلمة المرور"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>دخول المشرف</span>
              </button>
            )}

            {isAdmin && (
              <button
                onClick={onOpenImport}
                className="cursor-pointer hidden lg:flex bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black px-4 py-2 rounded-xl items-center gap-2 text-xs shadow-md shadow-emerald-500/20 transition-all"
              >
                <Upload className="w-4 h-4" />
                <span>استيراد جدول</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur-xl border-t border-slate-800 px-3 py-2 flex items-center justify-around">
        <button
          onClick={() => onSelectTab('standings')}
          className={`cursor-pointer flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
            activeTab === 'standings' ? 'text-emerald-400 font-bold' : 'text-slate-400'
          }`}
        >
          <Trophy className="w-5 h-5" />
          <span className="text-[11px]">الترتيب</span>
        </button>

        <button
          onClick={() => onSelectTab('matches')}
          className={`cursor-pointer flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
            activeTab === 'matches' ? 'text-emerald-400 font-bold' : 'text-slate-400'
          }`}
        >
          <Calendar className="w-5 h-5" />
          <span className="text-[11px]">المباريات</span>
        </button>

        <button
          onClick={() => onSelectTab('teams')}
          className={`cursor-pointer flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
            activeTab === 'teams' ? 'text-emerald-400 font-bold' : 'text-slate-400'
          }`}
        >
          <Shield className="w-5 h-5" />
          <span className="text-[11px]">الفرق</span>
        </button>

        <button
          onClick={() => onSelectTab('videos')}
          className={`cursor-pointer flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
            activeTab === 'videos' ? 'text-emerald-400 font-bold' : 'text-slate-400'
          }`}
        >
          <Film className="w-5 h-5" />
          <span className="text-[11px]">الفيديوهات</span>
        </button>

        {isAdmin && (
          <button
            onClick={onOpenImport}
            className="cursor-pointer flex flex-col items-center gap-1 p-2 text-teal-400"
          >
            <Upload className="w-5 h-5" />
            <span className="text-[11px] font-bold">استيراد</span>
          </button>
        )}
      </div>
    </>
  );
};
