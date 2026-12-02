/* eslint-disable @typescript-eslint/no-explicit-any */
// src/lib/userSearch.ts
// ตัวช่วยค้นหาสมาชิก (ตาราง `user`) แบบกรองหลาย field
//
// หลักการ: แยกคำค้นเป็นคำ ๆ (รองรับเว้นวรรคหลายช่อง / เว้นวรรคหัวท้าย / สลับลำดับ)
//   - "ทุกคำ" ต้องเจออย่างน้อย 1 field  (AND ระหว่างคำ)
//   - แต่ละคำค้นได้ใน: ชื่อ, นามสกุล, โรงเรียน/หน่วยงาน, จังหวัด, บทบาท EAR,
//     สถานะวิชาชีพ, ประเภทโรงเรียน, ระดับชั้นที่สอน, กลุ่มสาระ (รวมช่อง "อื่น ๆ")
//   ตัวอย่าง: "สมชาย ใจดี" · "mentor" · "วิทยากร กรุงเทพ" · "สาธิต" · "mentor chiang mai"

import { PROVINCE_OPTIONS, type Option } from '../constants/ProfileOptions';
import {
  EAR_ROLES,
  NO_ROLE,
  PROFESSIONAL_STATUSES,
  SCHOOL_TYPES,
  TEACHING_LEVELS,
  SUBJECT_GROUPS,
} from '../constants/RegisterOptions';

/** คอลัมน์ที่ดึงมาแสดงในผลการค้นหา (ห้ามมี `position` — ไม่มีในตารางแล้ว) */
export const USER_SEARCH_COLUMNS =
  'id, first_name, last_name, profilepic, school_name, province, professional_status, ear_roles';

// คำพ้อง/คำที่คนมักพิมพ์ ของแต่ละบทบาท EAR
const ROLE_EXTRA_KEYWORDS: Record<string, string[]> = {
  teacher_researcher: ['ครูนักวิจัย', 'นักวิจัย', 'teacher researcher', 'researcher'],
  mentor: ['mentor', 'พี่เลี้ยง', 'ครูพี่เลี้ยง', 'เมนเทอร์'],
  trainer: ['trainer', 'วิทยากร'],
  knowledge_sharer: ['knowledge sharer', 'ผู้แบ่งปันความรู้', 'แบ่งปันความรู้', 'sharer'],
};

/** ทำให้ข้อความเทียบกันได้: ตัด zero-width, ยุบช่องว่าง, - และ _ เป็นช่องว่าง, ตัวพิมพ์เล็ก */
const norm = (s: string): string =>
  s
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[-_]/g, ' ')
    .replace(/[\s\u00A0]+/g, ' ')
    .trim()
    .toLowerCase();

/** แยกคำค้น — ตัดอักขระที่กระทบ filter ของ PostgREST (% \ " *) ออก */
export const tokenizeQuery = (raw: string): string[] =>
  norm(raw.replace(/[%\\"*]/g, ' '))
    .split(' ')
    .filter(Boolean);

/** คำกว้าง ๆ ที่แปลว่า "ผู้ใช้ทั่วไป" (เทียบหลัง norm แล้ว) */
const GENERIC_WORDS = new Set(['ครู', 'คุณครู', 'ผู้ใช้งาน', 'ผู้ใช้', 'สมาชิก', 'user', 'users', 'member', 'members']);

const hasThai = (s: string) => /[\u0E00-\u0E7F]/.test(s);

const matches = (tok: string, keywords: string[]): boolean => {
  const minLen = hasThai(tok) ? 2 : 3; // กันคำสั้น ๆ ไปจับมั่วเกินไป
  return keywords.some((k) => {
    const n = norm(k);
    return n === tok || (tok.length >= minLen && n.includes(tok));
  });
};

const valuesMatching = (tok: string, options: readonly Option[]): string[] =>
  options
    .filter((o) => o.value !== 'other')
    .filter((o) => matches(tok, [o.label, o.labelEn || '', o.value]))
    .map((o) => o.value);

const quote = (v: string) => `"${v.replace(/"/g, '')}"`;
const inList = (col: string, values: string[]) => `${col}.in.(${values.map(quote).join(',')})`;

/** สร้างเงื่อนไข OR ของ "คำเดียว" */
const conditionsForToken = (tok: string): string => {
  const like = quote(`%${tok}%`);
  const conds: string[] = [
    `first_name.ilike.${like}`,
    `last_name.ilike.${like}`,
    `school_name.ilike.${like}`,
    `school_type_other.ilike.${like}`,
    `teaching_level_other.ilike.${like}`,
    `subject_group_other.ilike.${like}`,
  ];

  const provinces = valuesMatching(tok, PROVINCE_OPTIONS);
  if (provinces.length) conds.push(inList('province', provinces));

  // บทบาท EAR (ear_roles เป็น text[] → ใช้ contains)
  EAR_ROLES.filter((r) => r.value !== NO_ROLE).forEach((r) => {
    const kws = [r.label, r.labelEn || '', r.value, ...(ROLE_EXTRA_KEYWORDS[r.value] || [])];
    if (matches(tok, kws)) conds.push(`ear_roles.cs.{${r.value}}`);
  });

  const status = valuesMatching(tok, PROFESSIONAL_STATUSES);
  if (status.length) conds.push(inList('professional_status', status));

  const schoolTypes = valuesMatching(tok, SCHOOL_TYPES);
  if (schoolTypes.length) conds.push(inList('school_type', schoolTypes));

  const levels = valuesMatching(tok, TEACHING_LEVELS);
  if (levels.length) conds.push(inList('teaching_level', levels));

  const subjects = valuesMatching(tok, SUBJECT_GROUPS);
  if (subjects.length) conds.push(inList('subject_group', subjects));

  return conds.join(',');
};

/** ใส่เงื่อนไขค้นหาให้ supabase query ของตาราง user (ถ้าไม่มีคำค้น → คืน query เดิม) */
export const applyUserSearch = (query: any, rawSearch: string): any => {
  // คำกว้าง ๆ เช่น "ครู" "สมาชิก" ไม่ใช้กรอง (เช่น "สมาชิก สมชาย" = ค้นแค่ สมชาย)
  const tokens = tokenizeQuery(rawSearch).filter((tok) => !GENERIC_WORDS.has(tok));
  // .or() หลายครั้งต่อกัน = AND ระหว่างคำ
  return tokens.reduce((q, tok) => q.or(conditionsForToken(tok)), query);
};