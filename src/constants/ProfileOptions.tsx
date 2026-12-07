/* eslint-disable react-refresh/only-export-components */
// src/constants/ProfileOptions.ts
// ไฟล์นี้ไม่เก็บรายการตัวเลือกเองแล้ว — ใช้ค่าจาก RegisterOptions (ชุดเดียวกับหน้าสมัครสมาชิก)
// เหลือเฉพาะ helper สำหรับแปลงค่าใน database ให้เป็นข้อความที่อ่านรู้เรื่อง

import { THAI_PROVINCES } from './Province';
import {
  EAR_ROLES,
  NO_ROLE,
  OTHER_UNSURE,
  TRAINING_YEAR_GROUPS,
  TRAINING_YEARS,
} from './RegisterOptions';

export interface Option {
  value: string;
  label: string;
  labelEn?: string;
}

/** เลือกข้อความตามภาษา (ถ้าไม่มี labelEn จะใช้ label ภาษาไทย) */
export const optLabel = (o: Option, lang: string): string =>
  lang === 'en' && o.labelEn ? o.labelEn : o.label;

/** แปลง value → label ถ้าหาไม่เจอจะคืนค่าดิบ (หน้าจะได้ไม่ว่าง) */
export const labelOf = (
  options: readonly Option[],
  value?: string | null,
  lang = 'th'
): string => {
  if (!value) return '';
  const found = options.find((o) => o.value === value);
  return found ? optLabel(found, lang) : value;
};

/** ใช้กับ field ที่มีตัวเลือก "อื่น ๆ" + ช่องกรอกเอง (*_other) — ถ้าเลือก other จะแสดงเฉพาะข้อความที่ผู้ใช้กรอก */
export const labelWithOther = (
  options: readonly Option[],
  value?: string | null,
  other?: string | null,
  lang = 'th'
): string => {
  if (!value) return '';
  if (value === 'other') return other?.trim() || (lang === 'en' ? 'Other' : 'อื่น ๆ');
  return labelOf(options, value, lang);
};

/** teaching_level เป็น text[] (รองรับค่าเก่าที่ยังเป็น string เดี่ยว ๆ ด้วย) → รายการ value */
export const toArray = (v: string | string[] | null | undefined): string[] =>
  Array.isArray(v) ? v : v ? [v] : [];

/** ใช้กับ field แบบเลือกได้หลายค่า + "อื่น ๆ" เช่น teaching_level → "ประถมศึกษา, มัธยมศึกษา" */
export const labelListWithOther = (
  options: readonly Option[],
  values: string | string[] | null | undefined,
  other?: string | null,
  lang = 'th'
): string =>
  toArray(values)
    .map((v) => labelWithOther(options, v, other, lang))
    .filter(Boolean)
    .join(', ');

/* ---------- จังหวัด ---------- */
// ชื่อภาษาอังกฤษสร้างจาก value เช่น 'chiang_mai' -> 'Chiang Mai'
const toTitleCase = (value: string): string =>
  value
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

export const PROVINCE_OPTIONS: Option[] = THAI_PROVINCES.map((p) => ({
  ...p,
  labelEn: toTitleCase(p.value),
}));

/* ---------- บทบาทในโครงการ EAR ---------- */
const EAR_ROLE_DISPLAY_TH: Record<string, string> = {
  teacher_researcher: 'ครูนักวิจัย (Teacher-Researcher)',
  mentor: 'พี่เลี้ยง (Mentor)',
  trainer: 'วิทยากร (Trainer)',
  knowledge_sharer: 'ผู้แบ่งปันความรู้ (Knowledge Sharer)',
  [NO_ROLE]: 'ยังไม่มีบทบาท',
};

export const earRoleLabel = (value: string, lang = 'th'): string => {
  if (lang === 'en') return labelOf(EAR_ROLES, value, 'en');
  return EAR_ROLE_DISPLAY_TH[value] ?? labelOf(EAR_ROLES, value, 'th');
};

/** ตัวเลือก ear_roles ที่ให้ผู้ใช้ติ๊กได้ (ตัด no_role ออก) */
export const SELECTABLE_EAR_ROLES = EAR_ROLES.filter((r) => r.value !== NO_ROLE);

/* ---------- โครงการอบรม: จัดกลุ่มตามปี ---------- */
export interface TrainingGroup {
  year: string; // '' = กลุ่ม "อื่น ๆ / ไม่แน่ใจ"
  items: Option[];
}

/** รับ training_years (เช่น ['ear_2024','mentor_2025']) → กลุ่มตามปี เฉพาะที่ผู้ใช้เลือก */
export const groupTrainings = (values: string[] | null | undefined): TrainingGroup[] => {
  const selected = values || [];

  const groups: TrainingGroup[] = TRAINING_YEAR_GROUPS.map((g) => ({
    year: g.year,
    items: g.items.filter((i) => selected.includes(i.value)),
  })).filter((g) => g.items.length > 0);

  // ค่าที่ไม่อยู่ในรายการ (เช่น ข้อมูลเก่า) ให้แสดงค่าดิบ ไม่ให้หาย
  const known = new Set(TRAINING_YEARS.map((i) => i.value));
  const unknown = selected.filter((v) => !known.has(v));
  if (unknown.length > 0) {
    groups.push({ year: '', items: unknown.map((v) => ({ value: v, label: v })) });
  }

  return groups;
};

export { OTHER_UNSURE };