/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Match, Team } from '../../types/tournament';
import { 
  ParsedScheduleMatch, 
  parseScheduleTextClient, 
  parseScheduleWithAI 
} from '../../utils/scheduleParser';
import { 
  X, 
  Upload, 
  FileText, 
  Image as ImageIcon, 
  Sparkles, 
  Check, 
  Plus, 
  Trash2, 
  AlertTriangle,
  Calendar,
  Clock,
  Shield,
  Layers
} from 'lucide-react';

interface ScheduleImportModalProps {
  existingTeams: Team[];
  onConfirmImport: (newMatches: Match[], newlyCreatedTeams: Team[]) => void;
  onClose: () => void;
}

const PRESET_SHIRT_COLORS = [
  '#059669', '#1d4ed8', '#eab308', '#dc2626', 
  '#7e22ce', '#ea580c', '#0284c7', '#0f172a',
  '#047857', '#b91c1c', '#4338ca', '#d97706'
];

const PRESET_ROUNDS = [
  'دور المجموعات',
  'دور الـ 16',
  'ربع النهائي',
  'نصف النهائي',
  'مباراة المركز الثالث',
  'النهائي',
  'مباراة ودية',
];

export const ScheduleImportModal: React.FC<ScheduleImportModalProps> = ({
  existingTeams,
  onConfirmImport,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'text' | 'pdf' | 'image'>('text');
  
  // Method 1: Text state
  const [scheduleText, setScheduleText] = useState(
    `الهلال ضد النصر - 2025-05-28 20:45 ملعب المملكة أرينا - نصف النهائي\nالأهلي vs الاتحاد - 2025-05-29 21:00 مدينة الملك عبدالله الرياضية - نصف النهائي\nالشباب - التعاون 2025-05-30 19:30 ملعب نادي الشباب - مباراة المركز الثالث\nالفائز 1 ضد الفائز 2 - 2025-06-05 21:00 استاد الجوهرة - النهائي`
  );

  // Method 2 & 3: File state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);

  // Parsing & Loading state
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedMatches, setParsedMatches] = useState<ParsedScheduleMatch[]>([]);
  const [hasParsed, setHasParsed] = useState(false);

  // Handle file select for PDF or Image
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setParseError(null);

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setFilePreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setFilePreview(null);
    }
  };

  // Convert File to Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Process and Parse
  const handleStartParsing = async () => {
    setIsParsing(true);
    setParseError(null);

    try {
      let results: ParsedScheduleMatch[] = [];

      if (activeTab === 'text') {
        if (!scheduleText.trim()) {
          setParseError('يرجى لصق نص جدول المباريات أولاً');
          setIsParsing(false);
          return;
        }

        try {
          // Attempt AI parsing first
          results = await parseScheduleWithAI({ text: scheduleText });
        } catch {
          // Fallback to client regex parsing
          results = parseScheduleTextClient(scheduleText);
        }
      } else if (activeTab === 'image' || activeTab === 'pdf') {
        if (!selectedFile) {
          setParseError('يرجى اختيار ملف أولاً');
          setIsParsing(false);
          return;
        }

        const base64Data = await fileToBase64(selectedFile);
        results = await parseScheduleWithAI({
          fileBase64: base64Data,
          mimeType: selectedFile.type || (activeTab === 'pdf' ? 'application/pdf' : 'image/jpeg'),
        });
      }

      if (results.length === 0) {
        setParseError('لم نتمكن من استخراج مباريات، يرجى التأكد من وضوح الملف أو النص.');
      } else {
        setParsedMatches(results);
        setHasParsed(true);
      }
    } catch (err: any) {
      console.error('Parsing error:', err);
      // If error occurred during text, do local client fallback
      if (activeTab === 'text' && scheduleText) {
        const local = parseScheduleTextClient(scheduleText);
        if (local.length > 0) {
          setParsedMatches(local);
          setHasParsed(true);
          setIsParsing(false);
          return;
        }
      }
      setParseError(err.message || 'حدث خطأ أثناء قراءة الجدول، يرجى المحاولة بطريقة أخرى.');
    } finally {
      setIsParsing(false);
    }
  };

  // Update parsed row
  const handleUpdateRow = (index: number, field: keyof ParsedScheduleMatch, val: string) => {
    const updated = [...parsedMatches];
    updated[index] = { ...updated[index], [field]: val };
    setParsedMatches(updated);
  };

  // Delete parsed row
  const handleDeleteRow = (index: number) => {
    setParsedMatches(parsedMatches.filter((_, i) => i !== index));
  };

  // Add empty row
  const handleAddEmptyRow = () => {
    const newRow: ParsedScheduleMatch = {
      id: `manual_${Date.now()}_${Math.random()}`,
      team1: 'فريق جديد 1',
      team2: 'فريق جديد 2',
      date: new Date().toISOString().split('T')[0],
      time: '20:00',
      stadium: 'الملعب الرئيسي',
      round: 'دور المجموعات',
    };
    setParsedMatches([...parsedMatches, newRow]);
  };

  // Confirm & Add All
  const handleConfirmAndAddAll = () => {
    if (parsedMatches.length === 0) return;

    // Track teams
    const teamNameToId = new Map<string, string>();
    for (const t of existingTeams) {
      teamNameToId.set(t.name.trim().toLowerCase(), t.id);
    }

    const newlyCreatedTeams: Team[] = [];
    let colorIndex = 0;

    const findOrCreateTeam = (rawName: string): { id: string; name: string } => {
      const cleanName = rawName.trim();
      const lower = cleanName.toLowerCase();

      if (teamNameToId.has(lower)) {
        const existing = existingTeams.find((t) => t.id === teamNameToId.get(lower))!;
        return { id: existing.id, name: existing.name };
      }

      // Check if already created in this import batch
      const alreadyCreated = newlyCreatedTeams.find((t) => t.name.toLowerCase() === lower);
      if (alreadyCreated) {
        return { id: alreadyCreated.id, name: alreadyCreated.name };
      }

      // Auto-create team
      const newTeamId = `team_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const assignedColor = PRESET_SHIRT_COLORS[colorIndex % PRESET_SHIRT_COLORS.length];
      colorIndex++;

      const newTeam: Team = {
        id: newTeamId,
        name: cleanName,
        shirtColor: assignedColor,
        shirtSecondaryColor: '#ffffff',
        coachName: undefined,
        logoEmoji: '⚽',
        createdAt: new Date().toISOString(),
      };

      newlyCreatedTeams.push(newTeam);
      teamNameToId.set(lower, newTeamId);

      return { id: newTeamId, name: cleanName };
    };

    // Construct Match objects
    const newMatches: Match[] = parsedMatches.map((m) => {
      const t1 = findOrCreateTeam(m.team1);
      const t2 = findOrCreateTeam(m.team2);

      return {
        id: `match_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        team1Id: t1.id,
        team2Id: t2.id,
        team1Name: t1.name,
        team2Name: t2.name,
        date: m.date || new Date().toISOString().split('T')[0],
        time: m.time || '20:00',
        stadium: m.stadium || 'الملعب الرئيسي',
        round: m.round || 'دور المجموعات',
        status: 'scheduled',
        team1Score: 0,
        team2Score: 0,
        goals: [],
        summaryText: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    });

    onConfirmImport(newMatches, newlyCreatedTeams);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-800 border border-slate-700 rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-black text-white font-display">
                استيراد جدول المباريات الكامل
              </h3>
              <p className="text-xs text-slate-400">
                استيراد ذكي بثلاث طرق: ملف PDF، لصق نصي، أو قراءة صورة الجدول (OCR)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="cursor-pointer p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 overflow-y-auto">
          {!hasParsed ? (
            <div className="space-y-5">
              {/* Tabs for 3 methods */}
              <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-900 rounded-2xl border border-slate-700/80">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('text');
                    setSelectedFile(null);
                    setParseError(null);
                  }}
                  className={`cursor-pointer py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                    activeTab === 'text'
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>1. لصق نص الجدول</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('pdf');
                    setSelectedFile(null);
                    setParseError(null);
                  }}
                  className={`cursor-pointer py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                    activeTab === 'pdf'
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span>2. رفع ملف PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('image');
                    setSelectedFile(null);
                    setParseError(null);
                  }}
                  className={`cursor-pointer py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                    activeTab === 'image'
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>3. رفع صورة (OCR)</span>
                </button>
              </div>

              {parseError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-300 p-3.5 rounded-xl text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{parseError}</span>
                </div>
              )}

              {/* Method 1: Text Area */}
              {activeTab === 'text' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span className="font-bold">الصق سطور الجدول هنا (كل سطر = مباراة):</span>
                    <span className="text-slate-400">يفهم: "ضد"، "vs"، "-" والتاريخ والوقت والملعب</span>
                  </div>
                  <textarea
                    rows={8}
                    value={scheduleText}
                    onChange={(e) => setScheduleText(e.target.value)}
                    placeholder="مثال:
الهلال ضد النصر - 2025-05-20 20:30 ملعب المملكة أرينا - دور المجموعات
الأهلي vs الاتحاد | 2025-05-21 | 21:00 | الجوهرة | ربع النهائي
الشباب - التعاون 2025-05-22 19:00"
                    className="w-full bg-slate-900 border border-slate-700 rounded-2xl p-4 text-white text-xs sm:text-sm leading-relaxed font-mono focus:outline-none focus:border-emerald-500"
                  />
                  <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 text-[11px] text-slate-400">
                    💡 ملاحظة: يمكنك كتابة أسماء الفرق بفاصل "ضد" أو "vs" أو "-". حتى لو لم تكن الفرق مسجلة مسبقاً، سيقوم النظام بإنشائها تلقائياً!
                  </div>
                </div>
              )}

              {/* Method 2: PDF File Upload */}
              {activeTab === 'pdf' && (
                <div className="space-y-4">
                  <div className="text-xs text-slate-300 font-bold">
                    ارفع ملف PDF يحتوي على جدول البطولة أو جدول المباريات:
                  </div>
                  <label className="cursor-pointer flex flex-col items-center justify-center p-8 bg-slate-900 border-2 border-dashed border-emerald-500/40 hover:border-emerald-500 rounded-2xl transition-all">
                    <FileText className="w-12 h-12 text-emerald-400 mb-3" />
                    <span className="text-sm font-bold text-white mb-1">
                      {selectedFile ? selectedFile.name : 'انقر لاختيار ملف PDF أو اسحبه إلى هنا'}
                    </span>
                    <span className="text-xs text-slate-400">
                      سيقوم الذكاء الاصطناعي بقراءة الجداول والنصوص من داخل الـ PDF واستخراج المباريات بدقة
                    </span>
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
              )}

              {/* Method 3: Image OCR Upload */}
              {activeTab === 'image' && (
                <div className="space-y-4">
                  <div className="text-xs text-slate-300 font-bold">
                    ارفع صورة لجدول المباريات (صورة ورقية، لقطة شاشة، أو لوحة الإعلانات):
                  </div>
                  <label className="cursor-pointer flex flex-col items-center justify-center p-8 bg-slate-900 border-2 border-dashed border-emerald-500/40 hover:border-emerald-500 rounded-2xl transition-all">
                    {filePreview ? (
                      <div className="space-y-2 text-center">
                        <img
                          src={filePreview}
                          alt="Schedule preview"
                          className="max-h-48 rounded-xl mx-auto object-contain border border-slate-700 shadow-md"
                        />
                        <span className="text-xs text-emerald-400 font-bold block">
                          تم تحميل الصورة ({selectedFile?.name}) - انقر لتغييرها
                        </span>
                      </div>
                    ) : (
                      <>
                        <ImageIcon className="w-12 h-12 text-emerald-400 mb-3" />
                        <span className="text-sm font-bold text-white mb-1">
                          انقر لاختيار صورة الجدول (JPG, PNG) أو التقط صورة
                        </span>
                        <span className="text-xs text-slate-400">
                          نظام OCR الذكي يتعرف على النصوص العربية وأسماء الأندية والتواريخ
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
              )}

              {/* Start Parse Action Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleStartParsing}
                  disabled={isParsing}
                  className="w-full cursor-pointer bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-3 shadow-xl shadow-emerald-500/20 active:scale-[0.99] transition-all text-base disabled:opacity-50"
                >
                  <Sparkles className="w-5 h-5" />
                  <span>
                    {isParsing
                      ? 'جاري قراءة وتحليل جدول المباريات بالذكاء الاصطناعي...'
                      : 'قراءة واستخراج المباريات للمعاينة الآن'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            /* Preview Table & Confirmation */
            <div className="space-y-5">
              <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-emerald-400 font-bold flex items-center gap-1.5 mb-1">
                    <Check className="w-4 h-4" />
                    <span>تم استخراج {parsedMatches.length} مباراة بنجاح!</span>
                  </div>
                  <p className="text-xs text-slate-300">
                    راجع الجدول أدناه، يمكنك تعديل أي اسم أو تاريخ قبل الحفظ النهائي. الفرق غير المسجلة سيتم إنشاؤها تلقائياً.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddEmptyRow}
                    className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-white font-bold px-3 py-2 rounded-xl text-xs inline-flex items-center gap-1.5 border border-slate-700"
                  >
                    <Plus className="w-3.5 h-3.5 text-emerald-400" />
                    <span>إضافة مباراة أخرى</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHasParsed(false)}
                    className="cursor-pointer text-slate-400 hover:text-white text-xs underline px-2 py-1"
                  >
                    إعادة الاستيراد
                  </button>
                </div>
              </div>

              {/* Editable Preview Table */}
              <div className="overflow-x-auto rounded-2xl border border-slate-700">
                <table className="w-full text-right text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 font-bold border-b border-slate-700">
                    <tr>
                      <th className="py-3 px-3 w-10 text-center">#</th>
                      <th className="py-3 px-3">الفريق الأول</th>
                      <th className="py-3 px-3">الفريق الثاني</th>
                      <th className="py-3 px-3">التاريخ</th>
                      <th className="py-3 px-3">الوقت</th>
                      <th className="py-3 px-3">الملعب</th>
                      <th className="py-3 px-3">المرحلة</th>
                      <th className="py-3 px-3 w-12 text-center">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-slate-950/60">
                    {parsedMatches.map((m, idx) => (
                      <tr key={m.id || idx} className="hover:bg-slate-900/60 transition-colors">
                        <td className="py-2.5 px-3 text-center font-mono text-slate-500 font-bold">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={m.team1}
                            onChange={(e) => handleUpdateRow(idx, 'team1', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold text-xs"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={m.team2}
                            onChange={(e) => handleUpdateRow(idx, 'team2', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold text-xs"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="date"
                            value={m.date}
                            onChange={(e) => handleUpdateRow(idx, 'date', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-xs font-mono"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="time"
                            value={m.time}
                            onChange={(e) => handleUpdateRow(idx, 'time', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-xs font-mono"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={m.stadium}
                            onChange={(e) => handleUpdateRow(idx, 'stadium', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <select
                            value={m.round}
                            onChange={(e) => handleUpdateRow(idx, 'round', e.target.value)}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-xs"
                          >
                            {PRESET_ROUNDS.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(idx)}
                            className="cursor-pointer p-1 text-slate-500 hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Confirmation Banner */}
              <div className="bg-slate-900/90 rounded-2xl p-4 border border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-xs text-slate-300">
                  <span className="font-bold text-white">حفظ بدون حذف أي مباريات قديمة: </span>
                  سيتم إضافة جميع المباريات ({parsedMatches.length}) إلى جدول بطولتك الحالي وحفظها في الذاكرة الدائمة.
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setHasParsed(false)}
                    className="cursor-pointer px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                  >
                    تراجع
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmAndAddAll}
                    className="cursor-pointer px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/30 active:scale-95 transition-all"
                  >
                    <Check className="w-4 h-4 stroke-[2.5]" />
                    <span>تأكيد وإضافة الكل ({parsedMatches.length} مباراة)</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
