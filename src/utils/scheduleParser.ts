/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ParsedScheduleMatch {
  id: string;
  team1: string;
  team2: string;
  date: string;
  time: string;
  stadium: string;
  round: string;
}

const COMMON_ROUNDS = [
  'دور المجموعات',
  'دور الـ 16',
  'ربع النهائي',
  'نصف النهائي',
  'مباراة المركز الثالث',
  'النهائي',
  'مباراة ودية',
];

/**
 * Client-side robust fallback parser for pasted text lines
 * Parses lines like:
 * "الهلال ضد النصر - 2025-05-20 20:30 ملعب المملكة أرينا - دور المجموعات"
 * "الأهلي vs الاتحاد | 15/05/2025 | 21:00 | الجوهرة | ربع النهائي"
 * "الشباب - التعاون 2025-06-01 19:00"
 */
export function parseScheduleTextClient(text: string): ParsedScheduleMatch[] {
  if (!text || !text.trim()) return [];

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 2 && !l.startsWith('#') && !l.startsWith('//'));

  const results: ParsedScheduleMatch[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Detect round if mentioned
    let round = 'دور المجموعات';
    for (const r of COMMON_ROUNDS) {
      if (line.includes(r)) {
        round = r;
        break;
      }
    }
    if (round === 'دور المجموعات') {
      if (line.includes('مجموعات') || line.includes('المجموعة')) round = 'دور المجموعات';
      else if (line.includes('نهائي') && !line.includes('نصف') && !line.includes('ربع')) round = 'النهائي';
      else if (line.includes('نصف')) round = 'نصف النهائي';
      else if (line.includes('ربع')) round = 'ربع النهائي';
      else if (line.includes('دور 16') || line.includes('دور الـ16') || line.includes('دور الـ 16')) round = 'دور الـ 16';
    }

    // Detect Date (YYYY-MM-DD or DD/MM/YYYY or DD-MM-YYYY)
    let date = '';
    const dateMatch = line.match(/\b(202\d[-/.](?:0?[1-9]|1[0-2])[-/.](?:0?[1-9]|[12]\d|3[01]))\b/) ||
                      line.match(/\b((?:0?[1-9]|[12]\d|3[01])[-/.](?:0?[1-9]|1[0-2])[-/.]202\d)\b/);
    if (dateMatch) {
      date = normalizeDate(dateMatch[1]);
    } else {
      // Default to upcoming date
      const today = new Date();
      today.setDate(today.getDate() + results.length + 1);
      date = today.toISOString().split('T')[0];
    }

    // Detect Time (HH:MM or H:MM with optional am/pm/م/ص)
    let time = '20:00';
    const timeMatch = line.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?:\s*(?:صباحاً|مساءً|ص|م|am|pm|AM|PM))?\b/);
    if (timeMatch) {
      time = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`;
      if (line.toLowerCase().includes('pm') || line.includes('مساءً') || line.includes('م')) {
        let hour = parseInt(timeMatch[1], 10);
        if (hour < 12) hour += 12;
        time = `${hour.toString().padStart(2, '0')}:${timeMatch[2]}`;
      }
    }

    // Detect Stadium (ملعب... or استاد... or صالة...)
    let stadium = 'الملعب الرئيسي';
    const stadiumMatch = line.match(/(?:ملعب|استاد|صالة|مدينة)\s+([^\s,|-]+(?:\s+[^\s,|-]+){0,3})/);
    if (stadiumMatch) {
      stadium = stadiumMatch[0].trim();
    }

    // Clean line from date, time, and common delimiters to isolate teams
    let teamSegment = line
      .replace(new RegExp(round, 'g'), '')
      .replace(/(?:ملعب|استاد|صالة|مدينة)\s+([^\s,|-]+(?:\s+[^\s,|-]+){0,3})/, '')
      .replace(/\b(?:202\d[-/.](?:0?[1-9]|1[0-2])[-/.](?:0?[1-9]|[12]\d|3[01]))\b/, '')
      .replace(/\b(?:(?:0?[1-9]|[12]\d|3[01])[-/.](?:0?[1-9]|1[0-2])[-/.]202\d)\b/, '')
      .replace(/\b(?:[01]?\d|2[0-3]):(?:[0-5]\d)(?:\s*(?:صباحاً|مساءً|ص|م|am|pm|AM|PM))?\b/, '')
      .replace(/\|/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Now split teams by separator: "ضد", "vs", "VS", "v", "-", "أمَام", "امام"
    let team1 = '';
    let team2 = '';

    const separators = [' ضد ', ' vs ', ' VS ', ' v ', ' أمام ', ' امام ', ' - ', '-'];
    for (const sep of separators) {
      if (teamSegment.includes(sep)) {
        const parts = teamSegment.split(sep);
        if (parts.length >= 2) {
          team1 = cleanTeamName(parts[0]);
          team2 = cleanTeamName(parts[1]);
          break;
        }
      }
    }

    if (!team1 || !team2) {
      // Fallback split by space if two words
      const words = teamSegment.split(' ').filter(Boolean);
      if (words.length >= 2) {
        team1 = words[0];
        team2 = words[words.length - 1];
      } else {
        team1 = `فريق ${i + 1} أ`;
        team2 = `فريق ${i + 1} ب`;
      }
    }

    results.push({
      id: `parsed_${Date.now()}_${i}`,
      team1: team1 || `فريق ${i + 1}`,
      team2: team2 || `فريق ${i + 2}`,
      date,
      time,
      stadium,
      round,
    });
  }

  return results;
}

function cleanTeamName(raw: string): string {
  return raw
    .replace(/[0-9:/-]/g, '')
    .replace(/\b(?:الجولة|المباراة|رقم|كأس|دوري)\b/g, '')
    .trim()
    .replace(/^[-–—:,|]+|[-–—:,|]+$/g, '')
    .trim();
}

function normalizeDate(raw: string): string {
  const parts = raw.split(/[-/.]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      // YYYY-MM-DD
      const y = parts[0];
      const m = parts[1].padStart(2, '0');
      const d = parts[2].padStart(2, '0');
      return `${y}-${m}-${d}`;
    } else if (parts[2].length === 4) {
      // DD-MM-YYYY
      const d = parts[0].padStart(2, '0');
      const m = parts[1].padStart(2, '0');
      const y = parts[2];
      return `${y}-${m}-${d}`;
    }
  }
  return raw;
}

/**
 * Call Server-Side Gemini API to parse schedule from Text, Image Base64, or PDF Base64
 */
export async function parseScheduleWithAI(options: {
  text?: string;
  fileBase64?: string;
  mimeType?: string;
}): Promise<ParsedScheduleMatch[]> {
  try {
    const res = await fetch('/api/gemini/parse-schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `Server error: ${res.status}`);
    }

    const data = await res.json();
    if (Array.isArray(data.matches) && data.matches.length > 0) {
      return data.matches.map((m: any, idx: number) => ({
        id: `ai_${Date.now()}_${idx}`,
        team1: m.team1?.trim() || `فريق أ`,
        team2: m.team2?.trim() || `فريق ب`,
        date: m.date || new Date().toISOString().split('T')[0],
        time: m.time || '20:00',
        stadium: m.stadium || 'الملعب الرئيسي',
        round: m.round || 'دور المجموعات',
      }));
    }

    // If AI returned empty, try client parsing as fallback
    if (options.text) {
      return parseScheduleTextClient(options.text);
    }
    return [];
  } catch (err) {
    console.warn('AI Parsing failed or offline, falling back:', err);
    if (options.text) {
      return parseScheduleTextClient(options.text);
    }
    throw err;
  }
}
