/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Match, Team, TournamentSettings } from '../types/tournament';

const DB_NAME = 'tournament_manager_db';
const DB_VERSION = 2;
const TEAMS_STORE = 'teams';
const MATCHES_STORE = 'matches';
const VIDEOS_STORE = 'video_blobs';
const SETTINGS_STORE = 'settings';

const LOCAL_TEAMS_KEY = 'tm_teams_cache';
const LOCAL_MATCHES_KEY = 'tm_matches_cache';
const LOCAL_SETTINGS_KEY = 'tm_settings_cache';

// In-memory cache for Object URLs to avoid recreating them and leaking memory
const objectUrlCache = new Map<string, string>();

/**
 * Open or upgrade the IndexedDB database
 */
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this environment'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(TEAMS_STORE)) {
        db.createObjectStore(TEAMS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(MATCHES_STORE)) {
        db.createObjectStore(MATCHES_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(VIDEOS_STORE)) {
        db.createObjectStore(VIDEOS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Initial default teams for initial experience
export const DEFAULT_TEAMS: Team[] = [
  {
    id: 'team_hilal',
    name: 'الهلال',
    shirtColor: '#1d4ed8', // Blue
    shirtSecondaryColor: '#ffffff',
    coachName: 'خورخي خيسوس',
    logoEmoji: '🔵',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'team_nassr',
    name: 'النصر',
    shirtColor: '#eab308', // Yellow
    shirtSecondaryColor: '#1e3a8a',
    coachName: 'ستيفانو بيولي',
    logoEmoji: '🟡',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'team_ahli',
    name: 'الأهلي',
    shirtColor: '#059669', // Emerald
    shirtSecondaryColor: '#ffffff',
    coachName: 'ماتياس يايسله',
    logoEmoji: '🟢',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'team_ittihad',
    name: 'الاتحاد',
    shirtColor: '#ca8a04', // Amber/Black
    shirtSecondaryColor: '#0f172a',
    coachName: 'لوران بلان',
    logoEmoji: '🐅',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'team_shabab',
    name: 'الشباب',
    shirtColor: '#000000', // Black/White
    shirtSecondaryColor: '#ffffff',
    coachName: 'فيتور بيريرا',
    logoEmoji: '🦁',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'team_taawoun',
    name: 'التعاون',
    shirtColor: '#facc15', // Yellow
    shirtSecondaryColor: '#1e293b',
    coachName: 'رودولفو أروابارينا',
    logoEmoji: '🐺',
    createdAt: new Date().toISOString(),
  },
];

// Initial default matches
export const DEFAULT_MATCHES: Match[] = [
  {
    id: 'match_1',
    team1Id: 'team_hilal',
    team2Id: 'team_nassr',
    team1Name: 'الهلال',
    team2Name: 'النصر',
    date: '2025-05-18',
    time: '20:45',
    stadium: 'ملعب المملكة أرينا',
    round: 'دور المجموعات',
    status: 'finished',
    team1Score: 3,
    team2Score: 2,
    goals: [
      { id: 'g_1', playerName: 'ألكسندر ميتروفيتش', teamId: 'team_hilal', minute: 17 },
      { id: 'g_2', playerName: 'كريستيانو رونالدو', teamId: 'team_nassr', minute: 38, isPenalty: true },
      { id: 'g_3', playerName: 'سالم الدوسري', teamId: 'team_hilal', minute: 55 },
      { id: 'g_4', playerName: 'ساديو ماني', teamId: 'team_nassr', minute: 74 },
      { id: 'g_5', playerName: 'سيرجي سافيتش', teamId: 'team_hilal', minute: 88 },
    ],
    summaryText: 'قمة نارية مثيرة شهدت ندية بالغة بين الفريقين وحسمها الهلال في الدقائق الأخيرة بهدف سافيتش الرائع وسط حضور جماهيري غفير.',
    summaryVideoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    goalsVideoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    liveStreamUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    streamClips: [
      { id: 'clip_1', title: 'هدف التقدم لميتروفيتش رأسية خيالية', timestamp: '17:20', seconds: 1040, clipType: 'goal' },
      { id: 'clip_2', title: 'ركلة جزاء رونالدو وإشعال القمة', timestamp: '38:10', seconds: 2290, clipType: 'goal' },
      { id: 'clip_3', title: 'صاروخية سافيتش هدف الحسم 88', timestamp: '88:45', seconds: 5325, clipType: 'goal' },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'match_2',
    team1Id: 'team_ahli',
    team2Id: 'team_ittihad',
    team1Name: 'الأهلي',
    team2Name: 'الاتحاد',
    date: '2025-05-19',
    time: '21:00',
    stadium: 'مدينة الملك عبد الله الرياضية (الجوهرة)',
    round: 'دور المجموعات',
    status: 'finished',
    team1Score: 1,
    team2Score: 1,
    goals: [
      { id: 'g_6', playerName: 'كريم بنزيما', teamId: 'team_ittihad', minute: 29 },
      { id: 'g_7', playerName: 'رياض محرز', teamId: 'team_ahli', minute: 62 },
    ],
    summaryText: 'ديربي جدة الكبير ينتهي بتعادل إيجابي عادل بعد مباراة تكتيكية عالية وتألق لحارسي المرمى.',
    summaryVideoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    goalsVideoUrl: '',
    liveStreamUrl: '',
    streamClips: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'match_3',
    team1Id: 'team_shabab',
    team2Id: 'team_taawoun',
    team1Name: 'الشباب',
    team2Name: 'التعاون',
    date: '2025-05-20',
    time: '19:30',
    stadium: 'ملعب نادي الشباب',
    round: 'دور المجموعات',
    status: 'scheduled',
    team1Score: 0,
    team2Score: 0,
    goals: [],
    summaryText: '',
    liveStreamUrl: 'https://www.youtube.com/live',
    streamClips: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'match_4',
    team1Id: 'team_hilal',
    team2Id: 'team_ittihad',
    team1Name: 'الهلال',
    team2Name: 'الاتحاد',
    date: '2025-05-25',
    time: '21:00',
    stadium: 'ملعب المملكة أرينا',
    round: 'نصف النهائي',
    status: 'scheduled',
    team1Score: 0,
    team2Score: 0,
    goals: [],
    summaryText: '',
    liveStreamUrl: '',
    streamClips: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const DEFAULT_SETTINGS: TournamentSettings = {
  name: 'بطولة كأس النخبة الرياضية',
  season: '2025 / 2026',
  stadiumDefault: 'الملعب الرئيسي',
};

// Storage operations
export async function getStoredTeams(): Promise<Team[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(TEAMS_STORE, 'readonly');
    const store = tx.objectStore(TEAMS_STORE);
    const request = store.getAll();

    return new Promise((resolve) => {
      request.onsuccess = () => {
        const result = request.result as Team[];
        if (result && result.length > 0) {
          resolve(result);
        } else {
          if (localStorage.getItem('tm_cleared_demo') === 'true') {
            resolve([]);
            return;
          }
          // Fallback to localStorage or default
          const local = localStorage.getItem(LOCAL_TEAMS_KEY);
          if (local) {
            try {
              const parsed = JSON.parse(local);
              if (Array.isArray(parsed)) {
                saveTeamsToDB(parsed);
                resolve(parsed);
                return;
              }
            } catch {
              // ignore
            }
          }
          // Seed defaults
          saveTeamsToDB(DEFAULT_TEAMS);
          resolve(DEFAULT_TEAMS);
        }
      };
      request.onerror = () => {
        resolve(localStorage.getItem('tm_cleared_demo') === 'true' ? [] : DEFAULT_TEAMS);
      };
    });
  } catch (err) {
    console.warn('IDB getStoredTeams error, using fallback:', err);
    if (localStorage.getItem('tm_cleared_demo') === 'true') {
      return [];
    }
    const local = localStorage.getItem(LOCAL_TEAMS_KEY);
    if (local) {
      try {
        return JSON.parse(local);
      } catch {
        // ignore
      }
    }
    return DEFAULT_TEAMS;
  }
}

export async function saveTeamsToDB(teams: Team[]): Promise<void> {
  try {
    if (teams.length > 0) {
      localStorage.removeItem('tm_cleared_demo');
    }
    // Save to localStorage as backup
    localStorage.setItem(LOCAL_TEAMS_KEY, JSON.stringify(teams));

    const db = await openDB();
    const tx = db.transaction(TEAMS_STORE, 'readwrite');
    const store = tx.objectStore(TEAMS_STORE);
    store.clear();
    for (const team of teams) {
      store.put(team);
    }
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Error saving teams:', err);
  }
}

export async function getStoredMatches(): Promise<Match[]> {
  try {
    const db = await openDB();
    const tx = db.transaction(MATCHES_STORE, 'readonly');
    const store = tx.objectStore(MATCHES_STORE);
    const request = store.getAll();

    return new Promise((resolve) => {
      request.onsuccess = () => {
        const result = request.result as Match[];
        if (result && result.length > 0) {
          resolve(result);
        } else {
          if (localStorage.getItem('tm_cleared_demo') === 'true') {
            resolve([]);
            return;
          }
          const local = localStorage.getItem(LOCAL_MATCHES_KEY);
          if (local) {
            try {
              const parsed = JSON.parse(local);
              if (Array.isArray(parsed)) {
                saveMatchesToDB(parsed);
                resolve(parsed);
                return;
              }
            } catch {
              // ignore
            }
          }
          saveMatchesToDB(DEFAULT_MATCHES);
          resolve(DEFAULT_MATCHES);
        }
      };
      request.onerror = () => {
        resolve(localStorage.getItem('tm_cleared_demo') === 'true' ? [] : DEFAULT_MATCHES);
      };
    });
  } catch (err) {
    console.warn('IDB getStoredMatches error, using fallback:', err);
    if (localStorage.getItem('tm_cleared_demo') === 'true') {
      return [];
    }
    const local = localStorage.getItem(LOCAL_MATCHES_KEY);
    if (local) {
      try {
        return JSON.parse(local);
      } catch {
        // ignore
      }
    }
    return DEFAULT_MATCHES;
  }
}

export async function saveMatchesToDB(matches: Match[]): Promise<void> {
  try {
    if (matches.length > 0) {
      localStorage.removeItem('tm_cleared_demo');
    }
    localStorage.setItem(LOCAL_MATCHES_KEY, JSON.stringify(matches));
    const db = await openDB();
    const tx = db.transaction(MATCHES_STORE, 'readwrite');
    const store = tx.objectStore(MATCHES_STORE);
    store.clear();
    for (const match of matches) {
      store.put(match);
    }
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('Error saving matches:', err);
  }
}

export function getInitialSettingsSync(): TournamentSettings {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const local = localStorage.getItem(LOCAL_SETTINGS_KEY);
      if (local) {
        const parsed = JSON.parse(local);
        if (parsed && typeof parsed.name === 'string' && parsed.name.trim()) {
          return {
            name: parsed.name,
            season: typeof parsed.season === 'string' && parsed.season.trim() ? parsed.season : DEFAULT_SETTINGS.season,
            stadiumDefault: parsed.stadiumDefault || DEFAULT_SETTINGS.stadiumDefault,
          };
        }
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

export async function getStoredSettings(): Promise<TournamentSettings> {
  try {
    const local = localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (local) {
      const parsed = JSON.parse(local);
      if (parsed && typeof parsed.name === 'string' && parsed.name.trim()) {
        return {
          name: parsed.name,
          season: typeof parsed.season === 'string' && parsed.season.trim() ? parsed.season : DEFAULT_SETTINGS.season,
          stadiumDefault: parsed.stadiumDefault || DEFAULT_SETTINGS.stadiumDefault,
        };
      }
    }

    const db = await openDB();
    const tx = db.transaction(SETTINGS_STORE, 'readonly');
    const store = tx.objectStore(SETTINGS_STORE);
    const request = store.get('main');

    return new Promise((resolve) => {
      request.onsuccess = () => {
        const res = request.result;
        if (res && typeof res.name === 'string' && res.name.trim()) {
          const settingsObj: TournamentSettings = {
            name: res.name,
            season: typeof res.season === 'string' && res.season.trim() ? res.season : DEFAULT_SETTINGS.season,
            stadiumDefault: res.stadiumDefault || DEFAULT_SETTINGS.stadiumDefault,
          };
          localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settingsObj));
          resolve(settingsObj);
        } else {
          resolve(DEFAULT_SETTINGS);
        }
      };
      request.onerror = () => resolve(DEFAULT_SETTINGS);
    });
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

export async function saveSettings(settings: TournamentSettings): Promise<void> {
  try {
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
    const db = await openDB();
    const tx = db.transaction(SETTINGS_STORE, 'readwrite');
    tx.objectStore(SETTINGS_STORE).put({ id: 'main', ...settings });
    return new Promise((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

/**
 * Save binary video file to IndexedDB and return unique blobId
 */
export async function saveVideoFile(file: File | Blob, name?: string): Promise<string> {
  const blobId = 'vid_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
  const db = await openDB();
  const tx = db.transaction(VIDEOS_STORE, 'readwrite');
  const store = tx.objectStore(VIDEOS_STORE);

  const record = {
    id: blobId,
    name: name || (file instanceof File ? file.name : 'video.mp4'),
    mimeType: file.type || 'video/mp4',
    size: file.size,
    blob: file,
    createdAt: new Date().toISOString(),
  };

  store.put(record);

  return new Promise((resolve, reject) => {
    tx.oncomplete = () => {
      // Create and cache object URL
      const url = URL.createObjectURL(file);
      objectUrlCache.set(blobId, url);
      resolve(blobId);
    };
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Get video URL for display/playback (from ObjectURL cache or recreated from IndexedDB blob)
 */
export async function getVideoPlaybackUrl(blobId: string): Promise<string | null> {
  if (objectUrlCache.has(blobId)) {
    return objectUrlCache.get(blobId)!;
  }

  try {
    const db = await openDB();
    const tx = db.transaction(VIDEOS_STORE, 'readonly');
    const store = tx.objectStore(VIDEOS_STORE);
    const request = store.get(blobId);

    return new Promise((resolve) => {
      request.onsuccess = () => {
        const item = request.result;
        if (item && item.blob) {
          const url = URL.createObjectURL(item.blob);
          objectUrlCache.set(blobId, url);
          resolve(url);
        } else {
          resolve(null);
        }
      };
      request.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

/**
 * Delete a video blob
 */
export async function deleteVideoBlob(blobId: string): Promise<void> {
  if (objectUrlCache.has(blobId)) {
    try {
      URL.revokeObjectURL(objectUrlCache.get(blobId)!);
    } catch {
      // ignore
    }
    objectUrlCache.delete(blobId);
  }

  try {
    const db = await openDB();
    const tx = db.transaction(VIDEOS_STORE, 'readwrite');
    tx.objectStore(VIDEOS_STORE).delete(blobId);
  } catch (err) {
    console.error('Error deleting video blob:', err);
  }
}

/**
 * Clear all demo / tournament data completely (Admin only)
 */
export async function clearAllTournamentData(): Promise<void> {
  localStorage.setItem('tm_cleared_demo', 'true');
  localStorage.setItem(LOCAL_TEAMS_KEY, '[]');
  localStorage.setItem(LOCAL_MATCHES_KEY, '[]');

  for (const url of objectUrlCache.values()) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }
  }
  objectUrlCache.clear();

  try {
    const db = await openDB();
    const tx = db.transaction([TEAMS_STORE, MATCHES_STORE, VIDEOS_STORE], 'readwrite');
    tx.objectStore(TEAMS_STORE).clear();
    tx.objectStore(MATCHES_STORE).clear();
    tx.objectStore(VIDEOS_STORE).clear();
    return new Promise((resolve) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch (err) {
    console.error('Error clearing tournament data:', err);
  }
}

