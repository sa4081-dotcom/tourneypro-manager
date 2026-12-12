/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Support large payloads for base64 image/PDF schedule uploads (up to 30mb)
app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true, limit: '30mb' }));

// Initialize Gemini SDK with User-Agent telemetry
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * POST /api/gemini/parse-schedule
 * Parses tournament schedules from plain text, images (OCR), or PDF files
 */
app.post('/api/gemini/parse-schedule', async (req: Request, res: Response) => {
  try {
    const { text, fileBase64, mimeType } = req.body;

    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API Key is not configured on the server. Falling back to local parser.',
      });
    }

    const parts: any[] = [];

    // System instruction prompt
    const promptText = `
أنت خبير ذكاء اصطناعي متخصص في قراءة وتحليل جداول بطولات كرة القدم والرياضات المختلفة باللغة العربية والإنجليزية.
مهمتك: استخراج قائمة المباريات بدقة متناهية من النص أو الصورة (OCR) أو ملف الـ PDF المرفق.

قواعد الاستخراج:
1. استخرج:
   - الفريق الأول (team1): اسم الفريق الأول بدون إضافات مثل (نادي أو فريق ما لم تكن جزءاً أصيلاً).
   - الفريق الثاني (team2): اسم الفريق الثاني. تفهم علامات الربط مثل: "ضد", "vs", "VS", "-", "أمَام".
   - التاريخ (date): بصيغة YYYY-MM-DD. إذا كانت السنة غير محددة استخدم سنة 2025.
   - الوقت (time): بصيغة 24 ساعة HH:MM (مثال 20:30 أو 18:00).
   - الملعب (stadium): اسم الملعب أو الصالة إن وجد، وإلا "الملعب الرئيسي".
   - المرحلة (round): اختر الأنسب من: "دور المجموعات", "دور الـ 16", "ربع النهائي", "نصف النهائي", "النهائي", "مباراة ودية".
2. حتى لو كان الخط مائلاً أو الصورة منخفضة الجودة، اقرأ أسماء الفرق العربية بدقة.
`;

    if (fileBase64 && mimeType) {
      // Clean base64 prefix if provided (e.g. data:image/png;base64,...)
      const cleanedBase64 = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;
      parts.push({
        inlineData: {
          mimeType: mimeType,
          data: cleanedBase64,
        },
      });
    }

    if (text && text.trim()) {
      parts.push({
        text: `جدول المباريات المراد تحليله:\n${text}`,
      });
    }

    parts.push({
      text: promptText,
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matches: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  team1: { type: Type.STRING },
                  team2: { type: Type.STRING },
                  date: { type: Type.STRING },
                  time: { type: Type.STRING },
                  stadium: { type: Type.STRING },
                  round: { type: Type.STRING },
                },
                required: ['team1', 'team2', 'date', 'time', 'stadium', 'round'],
              },
            },
          },
          required: ['matches'],
        },
      },
    });

    const rawOutput = response.text || '{"matches": []}';
    const parsed = JSON.parse(rawOutput);

    return res.json(parsed);
  } catch (err: any) {
    console.error('Error in /api/gemini/parse-schedule:', err);
    return res.status(500).json({
      error: err.message || 'Failed to parse schedule with AI',
    });
  }
});

/**
 * POST /api/gemini/summarize-match
 * Generates an enthusiastic Arabic sports match summary, highlights timeline and commentary
 */
app.post('/api/gemini/summarize-match', async (req: Request, res: Response) => {
  try {
    const { team1Name, team2Name, team1Score, team2Score, goals, round, stadium, notes } = req.body;

    if (!ai) {
      // Fallback local generated commentary
      const fallbackSummary = `انتهت مواجهة ${team1Name} و${team2Name} في ${round} على ${stadium} بنتيجة ${team1Score} - ${team2Score}. شهدت المباراة إثارة وندية وأداءً رائعاً من الفريقين.`;
      return res.json({ summary: fallbackSummary });
    }

    const goalsSummary = (goals || [])
      .map((g: any) => `- الدقيقة ${g.minute}: هدف بواسطة ${g.playerName} (${g.teamId === 'team1' ? team1Name : team2Name})`)
      .join('\n');

    const prompt = `
أنت معلق ومحلل رياضي عربي شهير ومتحمس جداً.
اكتب تقريراً صحفياً وملخصاً كروياً مثيراً وحماسياً للمباراة التالية:
- الفريقان: ${team1Name} ضد ${team2Name}
- النتيجة النهائية: ${team1Name} (${team1Score}) - (${team2Score}) ${team2Name}
- المرحلة: ${round}
- الملعب: ${stadium}
- سجل الأهداف:
${goalsSummary || 'لم يتم تسجيل أهداف'}
${notes ? `- ملاحظات إضافية وأحداث من البث المباشر: ${notes}` : ''}

المطلوب:
فقرتان بأسلوب إعلامي شيق مع إبراز نجم اللقاء ولحظة التحول في المباراة. لا تستخدم علامات تصنيف غريبة واجعل النص سلساً وممتعاً للقراءة باللغة العربية الفصحى الرياضية.
`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
    });

    return res.json({
      summary: response.text?.trim() || 'ملخص المباراة متوفر قريباً.',
    });
  } catch (err: any) {
    console.error('Error in /api/gemini/summarize-match:', err);
    return res.status(500).json({ error: err.message || 'Failed to generate summary' });
  }
});

// Setup Vite middleware in dev or static files in production
async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tournament Manager server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
