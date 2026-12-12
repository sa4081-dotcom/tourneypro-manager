/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Match, Team } from '../../types/tournament';
import { JerseyBadge } from '../Common/JerseyBadge';
import { 
  Shield, 
  Plus, 
  Edit3, 
  Trash2, 
  UserCheck, 
  Check, 
  X, 
  AlertTriangle,
  Sparkles,
  Search
} from 'lucide-react';

interface TeamsManagementProps {
  teams: Team[];
  matches: Match[];
  isAdmin: boolean;
  onAddTeam: (team: Omit<Team, 'id' | 'createdAt'>) => void;
  onUpdateTeam: (id: string, updated: Partial<Team>) => void;
  onDeleteTeam: (id: string) => void;
}

const PRESET_COLORS = [
  { name: 'أخضر ملكي', hex: '#059669', sec: '#ffffff' },
  { name: 'أزرق هلالي', hex: '#1d4ed8', sec: '#ffffff' },
  { name: 'أصفر ذهبي', hex: '#eab308', sec: '#1e3a8a' },
  { name: 'أحمر ناري', hex: '#dc2626', sec: '#ffffff' },
  { name: 'أبيض ناصع', hex: '#f8fafc', sec: '#0f172a' },
  { name: 'أسود فاحم', hex: '#0f172a', sec: '#eab308' },
  { name: 'سماوي كلاسيك', hex: '#0284c7', sec: '#ffffff' },
  { name: 'عنابي فاخر', hex: '#991b1b', sec: '#ffffff' },
  { name: 'برتقالي مشع', hex: '#ea580c', sec: '#0f172a' },
  { name: 'بنفسجي ملكي', hex: '#7e22ce', sec: '#ffffff' },
];

const PRESET_EMOJIS = ['⚽', '🦅', '🦁', '🐯', '⚡', '🛡️', '👑', '🔵', '🟡', '🟢', '🔴', '🐺', '🔥', '🏆'];

export const TeamsManagement: React.FC<TeamsManagementProps> = ({
  teams,
  matches,
  isAdmin,
  onAddTeam,
  onUpdateTeam,
  onDeleteTeam,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [deletingTeamId, setDeletingTeamId] = useState<string | null>(null);

  // Form State
  const [teamName, setTeamName] = useState('');
  const [shirtColor, setShirtColor] = useState('#059669');
  const [shirtSecondaryColor, setShirtSecondaryColor] = useState('#ffffff');
  const [coachName, setCoachName] = useState('');
  const [logoEmoji, setLogoEmoji] = useState('⚽');
  const [errorMsg, setErrorMsg] = useState('');

  const resetForm = () => {
    setTeamName('');
    setShirtColor('#059669');
    setShirtSecondaryColor('#ffffff');
    setCoachName('');
    setLogoEmoji('⚽');
    setErrorMsg('');
  };

  const handleOpenAdd = () => {
    resetForm();
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (team: Team) => {
    setEditingTeam(team);
    setTeamName(team.name);
    setShirtColor(team.shirtColor || '#059669');
    setShirtSecondaryColor(team.shirtSecondaryColor || '#ffffff');
    setCoachName(team.coachName || '');
    setLogoEmoji(team.logoEmoji || '⚽');
    setErrorMsg('');
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) {
      setErrorMsg('يرجى إدخال اسم الفريق');
      return;
    }
    // Check duplicate name
    if (teams.some((t) => t.name.trim().toLowerCase() === teamName.trim().toLowerCase())) {
      setErrorMsg('يوجد فريق آخر بنفس هذا الاسم بالفعل');
      return;
    }

    onAddTeam({
      name: teamName.trim(),
      shirtColor,
      shirtSecondaryColor,
      coachName: coachName.trim() || undefined,
      logoEmoji,
    });

    setIsAddModalOpen(false);
    resetForm();
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeam) return;
    if (!teamName.trim()) {
      setErrorMsg('يرجى إدخال اسم الفريق');
      return;
    }

    // Check duplicate name on other teams
    if (
      teams.some(
        (t) => t.id !== editingTeam.id && t.name.trim().toLowerCase() === teamName.trim().toLowerCase()
      )
    ) {
      setErrorMsg('يوجد فريق آخر بنفس هذا الاسم بالفعل');
      return;
    }

    onUpdateTeam(editingTeam.id, {
      name: teamName.trim(),
      shirtColor,
      shirtSecondaryColor,
      coachName: coachName.trim() || undefined,
      logoEmoji,
    });

    setEditingTeam(null);
    resetForm();
  };

  const getTeamMatchesCount = (teamId: string) => {
    return matches.filter((m) => m.team1Id === teamId || m.team2Id === teamId).length;
  };

  const filteredTeams = teams.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.coachName && t.coachName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header and Action Banner */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-slate-800/90 border border-slate-700/80 rounded-2xl p-5 shadow-xl backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm mb-1">
            <Shield className="w-4 h-4" />
            <span>أندية وفرق البطولة</span>
          </div>
          <h2 className="text-2xl font-black text-white font-display">إدارة الفرق المشاركة ({teams.length})</h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1">
            أضف فرق البطولة وحدد ألوان القمصان والمدربين، أو عدّل بيانات الفرق بدون التأثير على المباريات السابقة.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={handleOpenAdd}
            className="cursor-pointer bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black px-6 py-3.5 rounded-xl flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all text-base shrink-0"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>إضافة فريق جديد</span>
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="ابحث عن اسم الفريق أو المدرب..."
          className="w-full bg-slate-800/80 border border-slate-700/80 rounded-xl pr-12 pl-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all text-sm"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Teams Grid */}
      {filteredTeams.length === 0 ? (
        <div className="text-center py-12 bg-slate-800/40 rounded-2xl border border-dashed border-slate-700 p-8">
          <Shield className="w-12 h-12 text-slate-500 mx-auto mb-3 opacity-60" />
          <h3 className="text-lg font-bold text-white mb-1">لا توجد فرق مطابقة</h3>
          <p className="text-slate-400 text-sm mb-4">
            {searchTerm
              ? 'لم نجد أي فريق بهذا الاسم، جرّب كلمة بحث أخرى.'
              : isAdmin
              ? 'لم تقم بإضافة أي فريق بعد.'
              : 'لا توجد فرق مسجلة في البطولة حالياً.'}
          </p>
          {isAdmin && (
            <button
              onClick={handleOpenAdd}
              className="cursor-pointer bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2.5 rounded-xl inline-flex items-center gap-2 text-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة فريق الآن</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTeams.map((team) => {
            const matchesCount = getTeamMatchesCount(team.id);
            return (
              <div
                key={team.id}
                className="bg-slate-800/90 border border-slate-700/80 hover:border-emerald-500/50 rounded-2xl p-5 shadow-lg hover:shadow-emerald-900/10 transition-all duration-200 relative group flex flex-col justify-between"
              >
                <div>
                  {/* Top Bar with Jersey and Actions */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                      <JerseyBadge
                        color={team.shirtColor}
                        secondaryColor={team.shirtSecondaryColor}
                        size="lg"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xl" title="شعار الفريق">{team.logoEmoji || '⚽'}</span>
                          <h3 className="text-xl font-bold text-white font-display leading-tight">{team.name}</h3>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className="inline-block w-3.5 h-3.5 rounded-full border border-white/30"
                            style={{ backgroundColor: team.shirtColor }}
                            title={`اللون: ${team.shirtColor}`}
                          />
                          <span className="text-xs text-slate-400 font-medium">القميص الأساسي</span>
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    {isAdmin && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleOpenEdit(team)}
                          className="cursor-pointer p-2 rounded-lg bg-slate-700/60 hover:bg-slate-600 text-slate-200 hover:text-emerald-400 transition-colors"
                          title="تعديل بيانات الفريق"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeletingTeamId(team.id)}
                          className="cursor-pointer p-2 rounded-lg bg-slate-700/60 hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
                          title="حذف الفريق"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Coach and Stats */}
                  <div className="bg-slate-900/60 rounded-xl p-3 space-y-2 border border-slate-800 text-xs sm:text-sm">
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="flex items-center gap-1.5 text-slate-400">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>المدرب الفني:</span>
                      </span>
                      <span className="font-semibold text-white">
                        {team.coachName || 'غير محدد'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-slate-300">
                      <span className="text-slate-400">مباريات في الجدول:</span>
                      <span className="font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-800/40">
                        {matchesCount} مباراة
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-700/50 flex items-center justify-between text-[11px] text-slate-400">
                  <span>معرّف الفريق: #{team.id.substring(0, 8)}</span>
                  <span className="text-emerald-400/80 font-medium">جاهز للمنافسة</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Team Modal */}
      {(isAddModalOpen || editingTeam) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-800 border border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white font-display">
                    {editingTeam ? 'تعديل بيانات الفريق' : 'إضافة فريق جديد للبطولة'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {editingTeam
                      ? 'تعديل الاسم أو اللون سيتم تحديثه في جدول المباريات دون فقدان أي نتائج'
                      : 'أدخل تفاصيل الفريق لجدولته في مباريات البطولة'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingTeam(null);
                  resetForm();
                }}
                className="cursor-pointer p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700/50 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={editingTeam ? handleSaveEdit : handleSaveAdd} className="p-6 space-y-5 overflow-y-auto">
              {errorMsg && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-3.5 rounded-xl text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Live Preview Jersey */}
              <div className="bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 p-4 rounded-2xl border border-emerald-500/20 flex items-center justify-center gap-5">
                <JerseyBadge
                  color={shirtColor}
                  secondaryColor={shirtSecondaryColor}
                  size="lg"
                  number="10"
                />
                <div className="text-right">
                  <div className="text-xs text-emerald-400 font-bold mb-0.5">معاينة القميص</div>
                  <div className="text-lg font-black text-white font-display">
                    {logoEmoji} {teamName || 'اسم الفريق'}
                  </div>
                  <div className="text-xs text-slate-400">
                    المدرب: {coachName || 'غير محدد'}
                  </div>
                </div>
              </div>

              {/* Team Name */}
              <div>
                <label className="block text-sm font-bold text-slate-200 mb-1.5">
                  اسم الفريق <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="مثال: الهلال، النصر، الأهلي، الاتحاد..."
                  className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-medium"
                  required
                />
              </div>

              {/* Logo Emoji Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  رمز أو شعار الفريق:
                </label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setLogoEmoji(emoji)}
                      className={`cursor-pointer w-10 h-10 rounded-xl flex items-center justify-center text-lg border transition-all ${
                        logoEmoji === emoji
                          ? 'bg-emerald-500/20 border-emerald-400 scale-110 shadow-md shadow-emerald-500/30'
                          : 'bg-slate-900 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              {/* Shirt Color - Primary */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  لون القميص الأساسي <span className="text-red-400">*</span>
                </label>
                <div className="flex flex-wrap gap-2.5 mb-2.5">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => {
                        setShirtColor(c.hex);
                        setShirtSecondaryColor(c.sec);
                      }}
                      className={`cursor-pointer w-8 h-8 rounded-full border-2 transition-transform ${
                        shirtColor.toLowerCase() === c.hex.toLowerCase()
                          ? 'scale-125 border-emerald-400 ring-2 ring-emerald-500/40'
                          : 'border-slate-700 hover:scale-110'
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.name}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={shirtColor}
                    onChange={(e) => setShirtColor(e.target.value)}
                    className="w-10 h-10 rounded-lg cursor-pointer bg-slate-900 border border-slate-700 p-1"
                  />
                  <input
                    type="text"
                    value={shirtColor}
                    onChange={(e) => setShirtColor(e.target.value)}
                    placeholder="#10b981"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs"
                  />
                </div>
              </div>

              {/* Shirt Color - Secondary */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  لون أطراف القميص والياقة (اللون الثانوي):
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={shirtSecondaryColor}
                    onChange={(e) => setShirtSecondaryColor(e.target.value)}
                    className="w-10 h-10 rounded-lg cursor-pointer bg-slate-900 border border-slate-700 p-1"
                  />
                  <input
                    type="text"
                    value={shirtSecondaryColor}
                    onChange={(e) => setShirtSecondaryColor(e.target.value)}
                    placeholder="#ffffff"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs"
                  />
                </div>
              </div>

              {/* Coach Name */}
              <div>
                <label className="block text-sm font-bold text-slate-200 mb-1.5">
                  اسم المدرب الفني <span className="text-slate-400 text-xs font-normal">(اختياري)</span>
                </label>
                <input
                  type="text"
                  value={coachName}
                  onChange={(e) => setCoachName(e.target.value)}
                  placeholder="مثال: خورخي خيسوس، بيب غوارديولا..."
                  className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 font-medium"
                />
              </div>

              {/* Buttons */}
              <div className="pt-3 border-t border-slate-700 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingTeam(null);
                    resetForm();
                  }}
                  className="cursor-pointer px-5 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm font-bold transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="cursor-pointer px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-black flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all active:scale-95"
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                  <span>{editingTeam ? 'حفظ التعديلات' : 'إضافة الفريق الآن'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deletingTeamId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-800 border border-red-500/30 rounded-3xl w-full max-w-md p-6 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center mb-4 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-xl font-bold text-white text-center font-display mb-2">
              تأكيد حذف الفريق؟
            </h3>

            {(() => {
              const teamToDelete = teams.find((t) => t.id === deletingTeamId);
              const teamMatches = matches.filter(
                (m) => m.team1Id === deletingTeamId || m.team2Id === deletingTeamId
              );

              return (
                <div className="space-y-4">
                  <p className="text-slate-300 text-sm text-center">
                    هل أنت متأكد من رغبتك في حذف فريق{' '}
                    <strong className="text-white">"{teamToDelete?.name}"</strong>؟
                  </p>

                  {teamMatches.length > 0 && (
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-300">
                      ⚠️ تنبيه: هذا الفريق مسجل في <strong>{teamMatches.length} مباراة</strong> مجدولة أو ملعوبة.
                      حذفه سيزيله من قائمة الفرق، لكن يمكنك تعديل اسمه بدلاً من حذفه للحفاظ على سجل المباريات.
                    </div>
                  )}

                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      onClick={() => setDeletingTeamId(null)}
                      className="cursor-pointer px-5 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-bold transition-colors"
                    >
                      تراجع وإلغاء
                    </button>
                    <button
                      onClick={() => {
                        onDeleteTeam(deletingTeamId);
                        setDeletingTeamId(null);
                      }}
                      className="cursor-pointer px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-black shadow-lg shadow-red-600/30 transition-all active:scale-95"
                    >
                      نعم، احذف الفريق
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
