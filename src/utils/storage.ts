import { AppSettings, NoteRecord } from '../types';

const NOTES_KEY = 'chromanote_notes_v1';
const SETTINGS_KEY = 'chromanote_settings_v1';

function todayIso(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  theme: 'light',
  viewMode: 'grid',
  sortMode: 'modified_desc',
  masterPinHash: null,
  widgetNoteId: 'seed-1',
  widgetSize: '2x2',
  fontSize: 'normal',
  boldText: false,
};

export function createSeedNotes(): NoteRecord[] {
  const now = Date.now();
  const today = todayIso();
  return [
    {
      id: 'seed-1',
      title: 'Weekend Grocery List',
      content: '',
      type: 'CHECKLIST',
      colorKey: 'yellow',
      isPinned: true,
      isLocked: false,
      folder: 'ACTIVE',
      calendarDate: today,
      items: [
        { id: 'c1', text: 'Olive oil (extra virgin)', isChecked: true },
        { id: 'c2', text: 'Feta cheese & Kalamata olives', isChecked: false },
        { id: 'c3', text: 'Fresh oregano & lemons', isChecked: false },
        { id: 'c4', text: 'Sourdough bread', isChecked: false },
      ],
      reminder: {
        triggerAtMillis: now + 3600 * 1000 * 6,
        isAllDay: false,
        repeatMode: 'WEEKLY',
        isEnabled: true,
      },
      createdAt: now - 86400_000 * 3,
      updatedAt: now - 3600_000,
    },
    {
      id: 'seed-2',
      title: 'Offline Architecture Notes',
      content:
        'Everything runs 100% locally in your browser with Service Worker caching and zero cloud sync.\n\nRelated notes: [[Weekend Grocery List]] and [[PWA Setup Checklist]].\n\nInstall to your home screen for quick standalone access.',
      type: 'TEXT',
      colorKey: 'blue',
      isPinned: true,
      isLocked: false,
      folder: 'ACTIVE',
      calendarDate: today,
      items: [],
      reminder: null,
      createdAt: now - 86400_000 * 5,
      updatedAt: now - 7200_000,
    },
    {
      id: 'seed-3',
      title: 'PWA Setup Checklist',
      content: '',
      type: 'CHECKLIST',
      colorKey: 'green',
      isPinned: false,
      isLocked: false,
      folder: 'ACTIVE',
      calendarDate: null,
      items: [
        { id: 'r1', text: 'Configure standalone web app manifest', isChecked: true },
        { id: 'r2', text: 'Enable Cache-First service worker offline', isChecked: true },
        { id: 'r3', text: 'Deploy to GitHub Pages via workflow', isChecked: true },
      ],
      reminder: null,
      createdAt: now - 86400_000 * 4,
      updatedAt: now - 86400_000,
    },
    {
      id: 'seed-4',
      title: 'Athens Travel Ideas',
      content:
        'Morning walk around Plaka and Anafiotika.\nVisit the Acropolis Museum early.\nTry coffee in Koukaki.\n\nLink to pack list: [[Packing List]].',
      type: 'TEXT',
      colorKey: 'orange',
      isPinned: false,
      isLocked: false,
      folder: 'ACTIVE',
      calendarDate: null,
      items: [],
      reminder: null,
      createdAt: now - 86400_000 * 7,
      updatedAt: now - 86400_000 * 2,
    },
    {
      id: 'seed-5',
      title: 'Dark Mode Focus Draft',
      content: 'Evening reading notes and quiet ideas stored strictly offline on device.',
      type: 'TEXT',
      colorKey: 'black',
      isPinned: false,
      isLocked: false,
      folder: 'ACTIVE',
      calendarDate: null,
      items: [],
      reminder: null,
      createdAt: now - 86400_000 * 9,
      updatedAt: now - 86400_000 * 4,
    },
    {
      id: 'seed-6',
      title: 'Completed Renovation Notes',
      content: 'Kitchen lighting measurements saved for reference.',
      type: 'TEXT',
      colorKey: 'grey',
      isPinned: false,
      isLocked: false,
      folder: 'ARCHIVED',
      calendarDate: null,
      items: [],
      reminder: null,
      createdAt: now - 86400_000 * 18,
      updatedAt: now - 86400_000 * 10,
    },
  ];
}

export function loadNotes(): NoteRecord[] {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) {
      const seeds = createSeedNotes();
      saveNotes(seeds);
      return seeds;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : createSeedNotes();
  } catch {
    return createSeedNotes();
  }
}

export function saveNotes(notes: NoteRecord[]): void {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  } catch {
    // quota fallback ignored
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // quota fallback ignored
  }
}
