// Fictional records used throughout the prototype. No real students.

export type Status = 'present' | 'absent' | 'excused' | 'pending'

export interface Subject {
  id: string
  code: string
  en: string
  ar: string
  term: string
  sections: number[]
  roster: number
  teacher: string
}

export const SUBJECTS: Subject[] = [
  { id: 'phys', code: 'AGR 214', en: 'Plant Physiology Lab', ar: 'فسيولوجيا النبات — عملي', term: 'Spring 2026', sections: [1, 2, 3, 4], roster: 142, teacher: 'Dr. Hebatallah Mostafa' },
  { id: 'soil', code: 'SOIL 231', en: 'Soil Chemistry Lab', ar: 'كيمياء الأراضي — عملي', term: 'Spring 2026', sections: [1, 2, 3], roster: 118, teacher: 'Dr. Karim El-Sayed' },
  { id: 'micro', code: 'MIC 205', en: 'Agricultural Microbiology', ar: 'الميكروبيولوجيا الزراعية', term: 'Spring 2026', sections: [1, 2, 3, 4, 5], roster: 167, teacher: 'Dr. Hebatallah Mostafa' },
  { id: 'food', code: 'FST 240', en: 'Food Science Practical', ar: 'علوم الأغذية — عملي', term: 'Spring 2026', sections: [1, 2], roster: 0, teacher: 'Unassigned' },
]

export const STUDENT = {
  nameEn: 'Mariam Adel',
  nameAr: 'مريم عادل عبد الفتاح الشربيني',
  id: '0021437',
  section: 2,
}

export const DUAL = {
  nameEn: 'Youssef Hamdy',
  nameAr: 'يوسف حمدي عبد العزيز أبو العينين',
  id: '0020815',
}

export const TEACHER = {
  nameEn: 'Dr. Hebatallah Mostafa',
  nameAr: 'د. هبة الله مصطفى كامل',
}

export const CURRENT_WEEK = 7
export const WEEKS = 12

// Weekly marks per subject for the signed-in student. Index 0 = week 1.
export const MY_WEEKS: Record<string, Status[]> = {
  phys: ['present', 'present', 'absent', 'present', 'excused', 'present', 'pending'],
  soil: ['present', 'absent', 'present', 'present', 'absent', 'present', 'present'],
  micro: ['present', 'present', 'present', 'present', 'present', 'absent', 'pending'],
}

export interface CheckIn {
  subject: string
  section: number
  enrolledSection: number
  date: string
  time: string
  week: number
  how: 'scan' | 'manual'
}

export const MY_HISTORY: CheckIn[] = [
  { subject: 'soil', section: 2, enrolledSection: 2, date: 'Mon 16 Mar', time: '10:42', week: 7, how: 'scan' },
  { subject: 'micro', section: 3, enrolledSection: 2, date: 'Sun 8 Mar', time: '12:07', week: 6, how: 'scan' },
  { subject: 'phys', section: 2, enrolledSection: 2, date: 'Sat 7 Mar', time: '09:15', week: 6, how: 'manual' },
  { subject: 'soil', section: 2, enrolledSection: 2, date: 'Mon 9 Mar', time: '10:39', week: 6, how: 'scan' },
  { subject: 'micro', section: 2, enrolledSection: 2, date: 'Sun 1 Mar', time: '12:02', week: 5, how: 'scan' },
]

export interface RosterRow {
  id: string
  ar: string
  en?: string
  section: number
  weeks: Status[]
  note?: string
}

export const ROSTER: RosterRow[] = [
  { id: '0019284', ar: 'أحمد سمير عبد الحميد', en: 'Ahmed Samir', section: 2, weeks: ['present', 'present', 'present', 'absent', 'present', 'present', 'present'] },
  { id: '0020815', ar: 'يوسف حمدي عبد العزيز أبو العينين', en: 'Youssef Hamdy', section: 2, weeks: ['present', 'present', 'present', 'present', 'present', 'present', 'pending'] },
  { id: '0021437', ar: 'مريم عادل عبد الفتاح الشربيني', en: 'Mariam Adel', section: 2, weeks: ['present', 'present', 'absent', 'present', 'excused', 'present', 'pending'] },
  { id: '0021502', ar: 'عبد الرحمن محمد عبد الله أبو النجا', en: 'Abdelrahman Mohamed', section: 2, weeks: ['absent', 'absent', 'present', 'absent', 'present', 'absent', 'pending'], note: '3+ absences' },
  { id: '0021590', ar: 'نور الهدى إبراهيم السيد', en: 'Nour El-Hoda Ibrahim', section: 2, weeks: ['present', 'excused', 'excused', 'present', 'present', 'present', 'present'] },
  { id: '0021633', ar: 'سلمى خالد فؤاد', en: 'Salma Khaled', section: 3, weeks: ['present', 'present', 'present', 'present', 'absent', 'present', 'present'] },
  { id: '0021718', ar: 'محمود طارق عبد الغني', en: 'Mahmoud Tarek', section: 2, weeks: ['present', 'present', 'absent', 'absent', 'present', 'present', 'pending'] },
  { id: '0021744', ar: 'فاطمة الزهراء حسن عبد المنعم', en: 'Fatma El-Zahraa Hassan', section: 2, weeks: ['present', 'present', 'present', 'present', 'present', 'present', 'present'] },
  { id: '0021809', ar: 'عمر وليد الشناوي', en: 'Omar Walid', section: 1, weeks: ['present', 'absent', 'present', 'present', 'present', 'excused', 'pending'] },
  { id: '0021856', ar: 'هاجر أشرف عبد الباسط', en: 'Hagar Ashraf', section: 2, weeks: ['present', 'present', 'present', 'present', 'present', 'present', 'present'] },
]

export function absences(weeks: Status[]) {
  return weeks.filter((w) => w === 'absent').length
}

export const subjectById = (id: string) => SUBJECTS.find((s) => s.id === id)!

// Rows as extracted from a college PDF (fictional). Flags drive the review step.
export interface ImportRow {
  serial: number
  id: string
  ar: string
  level?: string
  flag?: 'duplicate' | 'spacing' | 'short-id' | 'latin'
  fix?: string
}

export const IMPORT_ROWS: ImportRow[] = [
  { serial: 1, id: '0021901', ar: 'آية محمد عبد الرازق', level: '2' },
  { serial: 2, id: '0021902', ar: 'إسلام رضا  الدسوقي', level: '2', flag: 'spacing', fix: 'إسلام رضا الدسوقي' },
  { serial: 3, id: '0021903', ar: 'بسنت عادل مصطفى الجمال', level: '2' },
  { serial: 4, id: '0021437', ar: 'مريم عادل عبد الفتاح الشربيني', level: '2' },
  { serial: 5, id: '0021905', ar: 'حبيبة شريف عبد الحليم', level: '2' },
  { serial: 6, id: '0021437', ar: 'مريم عادل عبدالفتاح', level: '2', flag: 'duplicate' },
  { serial: 7, id: '21907', ar: 'زياد هشام فاروق', level: '2', flag: 'short-id', fix: '0021907' },
  { serial: 8, id: '0021908', ar: 'عبد الله ياسر عبد الله أبو الفتوح', level: '2' },
  { serial: 9, id: '0021909', ar: 'رحمة أيمن السيد', level: '2' },
  { serial: 10, id: '0021910', ar: 'Kareem Nabil', level: '2', flag: 'latin' },
  { serial: 11, id: '0021911', ar: 'ملك عمرو الحسيني', level: '2' },
  { serial: 12, id: '0021912', ar: 'يوسف إيهاب عبد السلام', level: '2' },
]
