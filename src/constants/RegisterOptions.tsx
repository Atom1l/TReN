export const PROFESSIONAL_STATUSES = [
  { value: 'teacher',         label: 'ครูผู้สอน',                  labelEn: 'Teacher' },
  { value: 'student_teacher', label: 'นักศึกษาครู',          labelEn: 'Student Teacher' },
  { value: 'Interested Individuals',           label: 'ผู้สนใจทั่วไป',               labelEn: 'Interested Individuals' },
];

export const SCHOOL_TYPES = [
  { value: 'obec',    label: 'สพฐ. (โรงเรียนรัฐบาลทั่วไป)',   labelEn: 'OBEC (Public School)' },
  { value: 'private',     label: 'สช. (โรงเรียนเอกชน)',    labelEn: 'Private School (OPEC)' },
  { value: 'local_administration',     label: 'อปท. (โรงเรียนเทศบาล / อบจ.)',  labelEn: 'Local Administration School (Municipality / PAO)' },
  { value: 'bma_pattaya',     label: 'กทม. / เมืองพัทยา',              labelEn: 'Bangkok Metropolitan / Pattaya City' },
  { value: 'demonstration',   label: 'อว. (โรงเรียนสาธิต / สังกัดมหาวิทยาลัย)', labelEn: 'Demonstration School (University-affiliated)' },
  { value: 'other',           label: 'อื่น ๆ', labelEn: 'Other' },
];

export const SCHOOL_SIZES = [
  { value: 'small',       label: 'เล็ก (ไม่เกิน 119 คน)',        labelEn: 'Small' },
  { value: 'medium',      label: 'กลาง (120 - 719 คน)',          labelEn: 'Medium' },
  { value: 'large',       label: 'ใหญ่ (720 - 1,679 คน)',        labelEn: 'Large' },
  { value: 'extra_large', label: 'ใหญ่พิเศษ (มากกว่า 1,680 คน)', labelEn: 'Extra Large' },
];

export const TEACHING_LEVELS = [
  { value: 'primary', label: 'ประถมศึกษา', labelEn: 'Primary' },
  { value: 'secondary', label: 'มัธยมศึกษา', labelEn: 'Secondary' },
  { value: 'other', label: 'อื่น ๆ (โปรดระบุ)', labelEn: 'Other (Please specify)' },
];

export const SUBJECT_GROUPS = [
  { value: 'thai', label: 'ภาษาไทย', labelEn: 'Thai Language' },
  { value: 'english', label: 'ภาษาอังกฤษ', labelEn: 'English Language' },
  { value: 'other_foreign_languages', label: 'ภาษาต่างประเทศอื่น ๆ', labelEn: 'Other Foreign Languages' },
  { value: 'science_math_tech', label: 'วิทยาศาสตร์ คณิตศาสตร์ และเทคโนโลยี', labelEn: 'Science, Mathematics & Technology' },
  { value: 'social_history', label: 'สังคมศึกษา - ประวัติศาสตร์', labelEn: 'Social Studies & History' },
  { value: 'health_pe', label: 'สุขศึกษาและพลศึกษา', labelEn: 'Health & Physical Education' },
  { value: 'arts', label: 'ศิลปะ', labelEn: 'Arts' },
  { value: 'career', label: 'การงานอาชีพ', labelEn: 'Career & Occupation' },
  { value: 'other', label: 'วิชาอื่น ๆ (โปรดระบุ)', labelEn: 'Other Subjects (Please specify)' },
];

/* ---------- ประเภทสมาชิก ---------- */
export const ALUMNI = 'alumni';
export const MEMBER_TYPES = [
  { value: 'general', label: 'สมาชิกทั่วไป',   labelEn: 'General Member' },
  { value: ALUMNI,    label: 'สมาชิกศิษย์เก่า', labelEn: 'Alumni Member' },
];
/* ---------- ปีที่เคยอบรม (จัดกลุ่มตามปี ใช้ checkbox) ---------- */
export const OTHER_UNSURE = 'other_unsure';

export const TRAINING_YEAR_GROUPS = [
  { year: '2022', items: [
    { value: 'ear_2022',    label: 'EAR Training 2022',    labelEn: 'EAR Training 2022' },
  ]},
  { year: '2023', items: [
    { value: 'ear_2023',    label: 'EAR Training 2023',    labelEn: 'EAR Training 2023' },
    { value: 'mentor_2023', label: 'Mentor Training 2023', labelEn: 'Mentor Training 2023' },
  ]},
  { year: '2024', items: [
    { value: 'ear_2024',    label: 'EAR Training 2024',    labelEn: 'EAR Training 2024' },
    { value: 'mentor_2024', label: 'Mentor Training 2024', labelEn: 'Mentor Training 2024' },
  ]},
  { year: '2025', items: [
    { value: 'ear_2025',    label: 'EAR Training 2025',    labelEn: 'EAR Training 2025' },
    { value: 'mentor_2025', label: 'Mentor Training 2025', labelEn: 'Mentor Training 2025' },
  ]},
  { year: '2026', items: [
    { value: 'ear_2026',    label: 'EAR Training 2026',    labelEn: 'EAR Training 2026' },
    { value: 'mentor_2026', label: 'Mentor Training 2026', labelEn: 'Mentor Training 2026' },
    { value: 'tm_2026',     label: 'TM Training 2026',     labelEn: 'TM Training 2026' },
  ]},
  { year: '', items: [
    { value: OTHER_UNSURE,  label: 'อื่น ๆ / ไม่แน่ใจ',    labelEn: 'Other / Not sure' },
  ]},
];

// แบบแบนราบ เผื่อใช้แสดงผลในหน้าโปรไฟล์ภายหลัง
export const TRAINING_YEARS = TRAINING_YEAR_GROUPS.flatMap((g) => g.items);
/* ---------- บทบาทในโครงการ EAR (current role) ---------- */
export const NO_ROLE = 'no_role';
export const EAR_ROLES = [
  { value: 'teacher_researcher', label: 'Teacher-Researcher',       labelEn: 'Teacher-Researcher' },
  { value: 'mentor',             label: 'Mentor (ครูพี่เลี้ยง)',    labelEn: 'Mentor' },
  { value: 'trainer',            label: 'Trainer (วิทยากร)',        labelEn: 'Trainer' },
  { value: 'knowledge_sharer',   label: 'ผู้แบ่งปันความรู้',        labelEn: 'Knowledge Sharer' },
  { value: NO_ROLE,              label: 'ยังไม่มีบทบาท',            labelEn: 'No role yet' },
];