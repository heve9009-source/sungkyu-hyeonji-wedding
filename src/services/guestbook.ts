import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface GuestbookEntry {
  id: string;
  name: string;
  message: string;
  drawingUrl?: string;
  createdAt: string;
  created_at?: string;
}

const DRAWING_PREFIX = '[DRAWING]:';
const STORAGE_KEY = 'wedding_guestbook_list_v3';
const MAX_NAME_LEN = 20;
const MAX_MESSAGE_LEN = 300;
const MAX_DRAWING_BYTES = 250_000;
const SUBMIT_COOLDOWN_MS = 10_000;
let lastSubmitTimestamp = 0;

function sanitizeDrawingUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  // Only allow safe PNG canvas data URLs (blocks external tracking URLs, javascript:, untrusted SVGs)
  if (trimmed.startsWith('data:image/png;base64,') && trimmed.length <= MAX_DRAWING_BYTES) {
    return trimmed;
  }
  return undefined;
}

// Hand-drawn style SVG data URLs matching the dark guestbook canvas (#FFFFFF / #E8D4C8 pen)
const HANDWRITTEN_HEART_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 110" fill="none">
      <path d="M52 62 C44 48, 28 50, 30 64 C32 76, 48 84, 52 90 C56 84, 72 76, 74 64 C76 50, 60 48, 52 62 Z" stroke="#E8D4C8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="92" y="64" fill="#FFFFFF" font-family="'RIDIBatang', 'Noto Serif KR', serif" font-size="22" letter-spacing="2" transform="rotate(-1.5 180 60)">결혼 축하해요!</text>
      <path d="M90 78 Q175 84 268 74" stroke="#E8D4C8" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
      <path d="M282 40 L285 48 L293 51 L285 54 L282 62 L279 54 L271 51 L279 48 Z" fill="#E8D4C8" opacity="0.85"/>
    </svg>`
  );

const HANDWRITTEN_HAPPY_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 110" fill="none">
      <text x="36" y="56" fill="#F6F4EC" font-family="'RIDIBatang', 'Noto Serif KR', serif" font-size="21" letter-spacing="2" transform="rotate(1.2 150 55)">평생 행복하게 살아</text>
      <path d="M248 48 C243 39, 232 41, 233 50 C234 58, 245 64, 248 68 C251 64, 262 58, 263 50 C264 41, 253 39, 248 48 Z" stroke="#D8B8B0" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M40 74 C98 79, 178 72, 230 76" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/>
      <circle cx="276" cy="42" r="2.2" fill="#E8D4C8"/>
      <circle cx="284" cy="54" r="1.6" fill="#E8D4C8" opacity="0.75"/>
    </svg>`
  );

const DEFAULT_ENTRIES: GuestbookEntry[] = [
  {
    id: 'seed-1',
    name: '김지훈',
    message: '성규야 현지 씨랑 결혼 진심으로 축하해! 두 사람 너무 잘 어울린다 :)',
    drawingUrl: HANDWRITTEN_HEART_SVG,
    createdAt: '2026-12-28T11:20:00Z'
  },
  {
    id: 'seed-2',
    name: '박서연',
    message: '현지야 결혼 너무너무 축하해! 5월의 신부 누구보다 예쁠 거야. 늘 웃음 가득한 행복한 가정 이루길 바랄게 💐',
    createdAt: '2026-12-27T14:05:00Z'
  },
  {
    id: 'seed-3',
    name: '정유진',
    message: '오래오래 지금처럼 예쁘게 사랑하세요!',
    drawingUrl: HANDWRITTEN_HAPPY_SVG,
    createdAt: '2026-12-26T09:40:00Z'
  },
  {
    id: 'seed-4',
    name: '최현우',
    message: '두 분의 새로운 시작을 진심으로 축하드립니다. 서로 아끼고 배려하며 평생 행복하시길 응원할게요!',
    createdAt: '2026-12-25T16:30:00Z'
  },
  {
    id: 'seed-6',
    name: '이지연',
    message: '세상에서 제일 사랑스러운 현지야! 영원히 서로의 가장 든든한 편이 되어주길 바랄게. 결혼 진심으로 축하해 🎉',
    createdAt: '2026-12-23T10:15:00Z'
  }
];

export function sortEntriesNewestFirst(entries: GuestbookEntry[]): GuestbookEntry[] {
  return [...entries].sort((a, b) => {
    const timeA = new Date(a.createdAt || a.created_at || 0).getTime() || 0;
    const timeB = new Date(b.createdAt || b.created_at || 0).getTime() || 0;
    return timeB - timeA;
  });
}

function mergeWithDefaults(existing: GuestbookEntry[]): GuestbookEntry[] {
  // Remove deleted seed entry (김민석) and normalize legacy future-dated entries
  const normalized = existing
    .filter((e) => !(e.name === '김민석' && (e.id === '1' || e.id === 'seed-5' || e.message.includes('라도무스 루미니스홀에서 가장 빛날'))))
    .map((e) => {
      if (e.createdAt === '2027-04-22T10:15:00Z') {
        return { ...e, createdAt: '2026-12-23T10:15:00Z' };
      }
      return e;
    });

  const existingKeys = new Set(normalized.map((e) => `${e.name}::${e.message}`));
  const missingDefaults = DEFAULT_ENTRIES.filter(
    (d) => !existingKeys.has(`${d.name}::${d.message}`)
  );
  return sortEntriesNewestFirst([...normalized, ...missingDefaults]);
}

function parseEntry(rawId: string | number, name: string, rawMessage: string, rawCreatedAt?: string): GuestbookEntry {
  let message = rawMessage || '';
  let drawingUrl: string | undefined = undefined;

  if (message.includes(DRAWING_PREFIX)) {
    const parts = message.split(DRAWING_PREFIX);
    message = parts[0]?.trim() || '';
    drawingUrl = sanitizeDrawingUrl(parts[1]);
  }

  return {
    id: String(rawId),
    name: (name || '하객').slice(0, MAX_NAME_LEN),
    message: message.slice(0, MAX_MESSAGE_LEN),
    drawingUrl,
    createdAt: rawCreatedAt || new Date().toISOString()
  };
}

export const guestbookService = {
  async getEntries(): Promise<GuestbookEntry[]> {
    // 1. Try Supabase cloud database
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('guestbook')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && data && data.length > 0) {
          const remoteEntries = data.map((item) =>
            parseEntry(item.id, item.name, item.message, item.created_at || item.createdAt)
          );
          return mergeWithDefaults(remoteEntries);
        }
      } catch (err) {
        console.warn('Supabase guestbook fetch error, falling back to local:', err);
      }
    }

    // 2. Fallback to localStorage
    try {
      const stored = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('wedding_guestbook_list_v2');
      if (!stored) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_ENTRIES));
        return DEFAULT_ENTRIES;
      }
      const merged = mergeWithDefaults(JSON.parse(stored));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      return merged;
    } catch (err) {
      console.error('Guestbook fetch error:', err);
      return DEFAULT_ENTRIES;
    }
  },

  async addEntry(name: string, message: string, drawingUrl?: string): Promise<GuestbookEntry | null> {
    const now = Date.now();
    if (now - lastSubmitTimestamp < SUBMIT_COOLDOWN_MS) {
      throw new Error('잠시 후 다시 작성해 주세요.');
    }

    const timestamp = new Date(now).toISOString();
    const cleanName = name.trim().slice(0, MAX_NAME_LEN);
    const cleanMsg = message.trim().slice(0, MAX_MESSAGE_LEN);
    const safeDrawing = sanitizeDrawingUrl(drawingUrl);
    if (!cleanName || (!cleanMsg && !safeDrawing)) {
      return null;
    }

    lastSubmitTimestamp = now;
    const compositeMessage = safeDrawing
      ? (cleanMsg ? `${cleanMsg}\n${DRAWING_PREFIX}${safeDrawing}` : `${DRAWING_PREFIX}${safeDrawing}`)
      : cleanMsg;

    // 1. Try Supabase cloud database
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('guestbook')
          .insert([
            {
              name: cleanName,
              message: compositeMessage,
              created_at: timestamp
            }
          ])
          .select()
          .single();

        if (!error && data) {
          const entry = parseEntry(data.id, data.name, data.message, data.created_at || timestamp);
          this.backupLocally(entry);
          return entry;
        } else if (error) {
          console.warn('Supabase guestbook insert error, falling back:', error.message);
        }
      } catch (err) {
        console.warn('Supabase guestbook insert network error:', err);
      }
    }

    // 2. Fallback to localStorage
    try {
      const newEntry: GuestbookEntry = {
        id: Date.now().toString(),
        name: cleanName,
        message: cleanMsg,
        drawingUrl: safeDrawing,
        createdAt: timestamp
      };
      this.backupLocally(newEntry);
      return newEntry;
    } catch (err) {
      console.error('Guestbook write error:', err);
      return null;
    }
  },

  backupLocally(entry: GuestbookEntry) {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const entries: GuestbookEntry[] = stored ? JSON.parse(stored) : DEFAULT_ENTRIES;
      const updated = sortEntriesNewestFirst([entry, ...entries.filter((e) => e.id !== entry.id)]);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('LocalStorage guestbook backup error', e);
    }
  },

  // Realtime subscription for live guestbook updates
  subscribe(onNewEntry: (entry: GuestbookEntry) => void) {
    if (!isSupabaseConfigured || !supabase) return () => {};

    const channel = supabase
      .channel('guestbook-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'guestbook' },
        (payload) => {
          const newRow = payload.new;
          if (newRow) {
            const entry = parseEntry(
              newRow.id,
              newRow.name,
              newRow.message,
              newRow.created_at
            );
            onNewEntry(entry);
          }
        }
      )
      .subscribe();

    return () => {
      if (supabase) {
        supabase.removeChannel(channel);
      }
    };
  }
};
