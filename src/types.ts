export type NoteType = 'TEXT' | 'CHECKLIST';
export type NoteFolder = 'ACTIVE' | 'ARCHIVED' | 'TRASH';
export type RepeatMode = 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
export type SortMode = 'modified_desc' | 'created_desc' | 'alpha_asc' | 'color';
export type ViewMode = 'list' | 'grid' | 'details';
export type LanguageCode = 'en' | 'el';
export type ThemeMode = 'light' | 'dark';
export type FontSizeMode = 'normal' | 'large' | 'xlarge';
export type AppTab = 'notes' | 'calendar' | 'widgets';

export type NoteColorKey =
  | 'yellow'
  | 'orange'
  | 'red'
  | 'green'
  | 'blue'
  | 'purple'
  | 'black'
  | 'grey'
  | 'white';

export interface NoteColorDef {
  key: NoteColorKey;
  labelEn: string;
  labelEl: string;
  bgLight: string;
  bgDark: string;
  header: string;
  textLight: string;
  textDark: string;
  order: number;
}

export const NOTE_COLORS: NoteColorDef[] = [
  { key: 'yellow', labelEn: 'Yellow', labelEl: 'Κίτρινο', bgLight: '#FFF3A8', bgDark: '#473F19', header: '#E8C840', textLight: '#2A2411', textDark: '#FFF8D4', order: 0 },
  { key: 'orange', labelEn: 'Orange', labelEl: 'Πορτοκαλί', bgLight: '#FFD9B3', bgDark: '#4D2F18', header: '#F09B48', textLight: '#301D0C', textDark: '#FFE8D1', order: 1 },
  { key: 'red', labelEn: 'Red', labelEl: 'Κόκκινο', bgLight: '#FFCDD2', bgDark: '#4B2125', header: '#E57373', textLight: '#311417', textDark: '#FFE3E6', order: 2 },
  { key: 'green', labelEn: 'Green', labelEl: 'Πράσινο', bgLight: '#CDECCF', bgDark: '#204024', header: '#66BB6A', textLight: '#142916', textDark: '#DEF4DF', order: 3 },
  { key: 'blue', labelEn: 'Blue', labelEl: 'Μπλε', bgLight: '#CCE5FF', bgDark: '#1C3650', header: '#4FA3F7', textLight: '#102438', textDark: '#DFEEFF', order: 4 },
  { key: 'purple', labelEn: 'Purple', labelEl: 'Μωβ', bgLight: '#E2D1FA', bgDark: '#35224F', header: '#A47BE5', textLight: '#221436', textDark: '#F0E6FF', order: 5 },
  { key: 'black', labelEn: 'Dark', labelEl: 'Μαύρο', bgLight: '#242426', bgDark: '#171719', header: '#0F0F10', textLight: '#F3F3F5', textDark: '#F3F3F5', order: 6 },
  { key: 'grey', labelEn: 'Grey', labelEl: 'Γκρι', bgLight: '#E4E4E7', bgDark: '#2E2F32', header: '#A1A1AA', textLight: '#1E1E21', textDark: '#ECEDF0', order: 7 },
  { key: 'white', labelEn: 'White', labelEl: 'Λευκό', bgLight: '#FFFFFF', bgDark: '#232325', header: '#D4D4D8', textLight: '#1C1B18', textDark: '#F2F2F0', order: 8 },
];

export function getColorDef(key: NoteColorKey): NoteColorDef {
  return NOTE_COLORS.find((c) => c.key === key) ?? NOTE_COLORS[0];
}

export interface ChecklistItem {
  id: string;
  text: string;
  isChecked: boolean;
}

export interface NoteReminder {
  triggerAtMillis: number;
  isAllDay: boolean;
  repeatMode: RepeatMode;
  isEnabled: boolean;
}

export interface NoteRecord {
  id: string;
  title: string;
  content: string;
  type: NoteType;
  colorKey: NoteColorKey;
  isPinned: boolean;
  isLocked: boolean;
  folder: NoteFolder;
  calendarDate: string | null; // yyyy-MM-dd
  items: ChecklistItem[];
  reminder: NoteReminder | null;
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  language: LanguageCode;
  theme: ThemeMode;
  viewMode: ViewMode;
  sortMode: SortMode;
  masterPinHash: string | null;
  widgetNoteId: string | null;
  widgetSize: '1x1' | '2x2' | '4x2';
  fontSize: FontSizeMode;
  boldText: boolean;
}

export function getTypographyClasses(fontSize: FontSizeMode, boldText: boolean) {
  const scale = {
    normal: {
      cardTitle: 'text-[15px]',
      cardTitleGrid: 'text-base',
      cardBody: 'text-xs',
      editorTitle: 'text-2xl',
      editorBody: 'text-[16px] leading-[32px]',
      checklistItem: 'text-[15px]',
      paperScale: 'paper-scale-normal',
      calDayNum: 'text-xs sm:text-sm',
      calEntry: 'text-[10px] sm:text-[11px]',
    },
    large: {
      cardTitle: 'text-[17px]',
      cardTitleGrid: 'text-lg',
      cardBody: 'text-sm',
      editorTitle: 'text-[26px]',
      editorBody: 'text-[19px] leading-[38px]',
      checklistItem: 'text-[18px]',
      paperScale: 'paper-scale-large',
      calDayNum: 'text-sm sm:text-base',
      calEntry: 'text-[11px] sm:text-xs',
    },
    xlarge: {
      cardTitle: 'text-[20px]',
      cardTitleGrid: 'text-xl',
      cardBody: 'text-base',
      editorTitle: 'text-[30px]',
      editorBody: 'text-[22px] leading-[44px]',
      checklistItem: 'text-[21px]',
      paperScale: 'paper-scale-xlarge',
      calDayNum: 'text-base sm:text-lg',
      calEntry: 'text-xs sm:text-[13px]',
    },
  }[fontSize];

  return {
    ...scale,
    weightTitle: boldText ? 'font-extrabold' : 'font-bold',
    weightBody: boldText ? 'font-semibold' : 'font-normal',
  };
}
