/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/rules-of-hooks */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useLanguage } from '../contexts/LanguageContext';
import AlertBox, { type AlertType } from '../components/AlertBox';
import { TEACHER_RANKS } from '../constants/TeacherRanks';
import { THAI_PROVINCES } from '../constants/Province';
import {
  PROFESSIONAL_STATUSES,
  SCHOOL_TYPES,
  SCHOOL_SIZES,
  TEACHING_LEVELS,
  SUBJECT_GROUPS,
  MEMBER_TYPES,
  TRAINING_YEAR_GROUPS,
  EAR_ROLES,
  ALUMNI,
  OTHER_UNSURE,
  NO_ROLE,
} from '../constants/RegisterOptions';


/* ---------- helpers ---------- */
type Option = { value: string; label: string };

const OTHER = 'other'; // ค่า value ของตัวเลือก "อื่น ๆ" ที่ต้องระบุเพิ่ม
const TEACHER = 'teacher'; // ค่า value ของ "ครูผู้สอน"

const toOptions = (list: any[], lang: string): Option[] =>
  list.map((o) =>
    typeof o === 'string'
      ? { value: o, label: o }
      : {
          value: o.value ?? o.label,
          label: lang === 'en' && o.labelEn ? o.labelEn : o.label ?? o.value,
        }
  );

const inputCls =
  'w-full px-4 py-2.5 border border-slate-200 rounded-xl bg-white text-md md:text-lg focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none';
const labelCls = 'block text-md md:text-lg font-medium text-slate-700 mb-1.5';

const Req = () => <span className="text-red-500"> *</span>;

/* ---------- Dropdown กลาง (ใช้หน้าตาเดียวกันทุกช่อง) ---------- */
function Dropdown({
  label, placeholder, options, value, onChange, required, searchable = false, emptyText = 'ไม่พบข้อมูล', other,
}: {
  label: string;
  placeholder?: string;
  options: Option[];
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  searchable?: boolean;
  emptyText?: string;
  other?: { value: string; onChange: (v: string) => void; label: string; placeholder: string };
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);
  const filtered = searchable
    ? options.filter((o) => o.label.toLowerCase().includes(search.trim().toLowerCase()))
    : options;

  // ปิดเมื่อคลิกนอกช่อง
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const pick = (v: string) => {
    onChange(v);
    setSearch('');
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') return setOpen(false);
    if (e.key === 'Enter') {
      e.preventDefault(); // กัน Enter ไป submit ฟอร์ม
      if (open && searchable && filtered[0]) pick(filtered[0].value);
      else setOpen((o) => !o);
    }
  };

  return (
    <div ref={ref}>
      <label className={labelCls}>{label}{required && <Req />}</label>

      <div className="relative">
        <input
          type="text"
          readOnly={!searchable}
          placeholder={placeholder}
          value={searchable && open ? search : selected?.label ?? ''}
          onFocus={() => { if (searchable) { setSearch(''); setOpen(true); } }}
          onClick={() => { if (searchable) setOpen(true); else setOpen((o) => !o); }}
          onChange={(e) => { setSearch(e.target.value); setOpen(true); }}
          onKeyDown={handleKeyDown}
          className={`${inputCls} pr-10 ${searchable ? '' : 'cursor-pointer'}`}
        />
        <svg
          className={`w-5 h-5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
        </svg>

        {open && (
          <ul className="absolute z-20 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-xl">
            {filtered.length === 0 && <li className="px-4 py-2.5 text-slate-400">{emptyText}</li>}
            {filtered.map((o) => (
              <li
                key={o.value}
                onMouseDown={(e) => { e.preventDefault(); pick(o.value); }}
                className={`px-4 py-2.5 cursor-pointer hover:bg-slate-50 flex items-center justify-between gap-2 ${
                  o.value === value ? 'text-primary font-semibold' : 'text-slate-700'
                }`}
              >
                <span>{o.label}</span>
                {o.value === value && (
                  <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ช่องกรอกเพิ่มเมื่อเลือก "อื่น ๆ" */}
      {other && value === OTHER && (
        <div className="mt-3">
          <label className={labelCls}>{other.label}<Req /></label>
          <input
            type="text"
            value={other.value}
            onChange={(e) => other.onChange(e.target.value)}
            maxLength={100}
            placeholder={other.placeholder}
            className={inputCls}
          />
        </div>
      )}
    </div>
  );
}

/* ---------- Checkbox card ---------- */
function CheckItem({
  label, checked, onChange, disabled = false,
}: { label: string; checked: boolean; onChange: () => void; disabled?: boolean }) {
  return (
    <label
      className={`flex items-center gap-3 px-4 py-2.5 border-2 rounded-xl transition-all ${
        disabled
          ? 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed opacity-60'
          : checked
          ? 'border-primary bg-primary/5 text-primary cursor-pointer'
          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 cursor-pointer'
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="w-5 h-5 accent-primary shrink-0 disabled:cursor-not-allowed"
      />
      <span className="font-medium">{label}</span>
    </label>
  );
}

// เลือก/ยกเลิกรายการใน checkbox หลายตัว
// ตัวเลือก "exclusive" (เช่น ยังไม่มีบทบาท, ไม่แน่ใจ) จะเลือกพร้อมตัวอื่นไม่ได้
const toggleExclusive = (list: string[], value: string, exclusive?: string): string[] => {
  if (list.includes(value)) return list.filter((x) => x !== value);
  if (exclusive && value === exclusive) return [exclusive];
  return [...list.filter((x) => x !== exclusive), value];
};

/* ---------- Page ---------- */
type Mode = 'login' | 'register' | 'forgot';

const initialForm = {
  email: '',
  password: '',
  first_name: '',
  last_name: '',
  phone: '',
  professional_status: '',
  rank: '',
  school_name: '',
  province: '',
  school_type: '',
  school_type_other: '',
  school_size: '',
  teaching_level: [] as string[], // เลือกได้หลายระดับ (คอลัมน์ text[])
  teaching_level_other: '',
  subject_group: '',
  subject_group_other: '',
  member_type: 'general',
  training_years: [] as string[],
  ear_roles: [NO_ROLE] as string[],
  role: 'user', // ⚠️ ปรับให้ตรงกับค่า default ของ enum app_role ที่คุณใช้
};

type FormData = typeof initialForm;

type AlertState = { id: number; type: AlertType; message: string };

export default function AuthPage({ defaultTab = 'login' }: { defaultTab?: 'login' | 'register' }) {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo: string = (location.state as any)?.from || '/';

  // helper สำหรับข้อความใหม่ (ไม่ต้องเพิ่ม key ใน LanguageContext)
  const tr = (th: string, en: string) => (language === 'en' ? en : th);

  const [mode, setMode] = useState<Mode>(defaultTab);
  const [formData, setFormData] = useState<FormData>(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [alertInfo, setAlertInfo] = useState<AlertState | null>(null);

  const [pdpaAccepted, setPdpaAccepted] = useState(false);
  const [pdpaError, setPdpaError] = useState(false);
  const pdpaRef = useRef<HTMLDivElement>(null);
  const pdpaInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setMode(defaultTab); setAlertInfo(null); }, [defaultTab]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate('/', { replace: true });
    });
  }, [navigate]);

  /* ----- options ทั้งหมดประกาศรวมกันตรงนี้ (ต้นฟังก์ชัน) ----- */
  const provinceOptions = toOptions(THAI_PROVINCES as any[], language);
  const rankOptions = toOptions(TEACHER_RANKS as unknown as any[], language);
  const statusOptions = toOptions(PROFESSIONAL_STATUSES, language);
  const schoolTypeOptions = toOptions(SCHOOL_TYPES, language);
  const schoolSizeOptions = toOptions(SCHOOL_SIZES, language);
  const levelOptions = toOptions(TEACHING_LEVELS, language);
  const subjectOptions = toOptions(SUBJECT_GROUPS, language);
  const memberTypeOptions = toOptions(MEMBER_TYPES, language);
  const earRoleOptions = toOptions(EAR_ROLES, language);
  const emptyText = tr('ไม่พบข้อมูล', 'No results');

  // id ใหม่ทุกครั้ง -> AlertBox ถูกสร้างใหม่และเล่น animation ซ้ำ แม้ข้อความเดิม
  const showAlert = (type: AlertType, message: string) => {
    setAlertInfo({ id: Date.now(), type, message });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const alertTitle = (type: AlertType) =>
    ({
      success: tr('สำเร็จ', 'Success'),
      error: tr('เกิดข้อผิดพลาด', 'Error'),
      warning: tr('โปรดทราบ', 'Notice'),
      info: tr('ข้อมูล', 'Info'),
    }[type]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const setField = (name: keyof FormData, value: string) =>
    setFormData((prev) => ({ ...prev, [name]: value }));

  // เปลี่ยนสถานภาพ: ถ้าไม่ใช่ครูผู้สอน ให้ล้างวิทยฐานะที่เคยเลือกไว้
  const handleStatusChange = (v: string) =>
    setFormData((prev) => ({ ...prev, professional_status: v, rank: v === TEACHER ? prev.rank : '' }));

  // สลับประเภทสมาชิก: ทั่วไป -> ล้างปีอบรม + ตั้ง "ยังไม่มีบทบาท" อัตโนมัติ
  //                    ศิษย์เก่า -> เริ่มว่าง ให้เลือกเอง
  const handleMemberTypeChange = (v: string) =>
    setFormData((prev) =>
      v === prev.member_type
        ? prev
        : {
            ...prev,
            member_type: v,
            training_years: [],
            ear_roles: v === ALUMNI ? [] : [NO_ROLE],
          }
    );

  const toggleMulti = (field: 'training_years' | 'ear_roles' | 'teaching_level', value: string, exclusive?: string) =>
    setFormData((prev) => ({ ...prev, [field]: toggleExclusive(prev[field], value, exclusive) }));

  const switchMode = (next: Mode) => {
    setAlertInfo(null);
    if (next === 'forgot') { setMode('forgot'); return; }
    navigate(next === 'login' ? '/login' : '/register', { replace: true, state: location.state });
  };

  /* ----- Login ----- */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });
      if (error) {
        if (error.message.toLowerCase().includes('invalid login credentials'))
          throw new Error(tr('อีเมลหรือรหัสผ่านไม่ถูกต้อง', 'Incorrect email or password'));
        throw error;
      }

      if (data.user) {
        const { data: userData, error: userError } = await supabase
          .from('user')
          .select('role')
          .eq('id', data.user.id)
          .single();
        if (userError) throw userError;

        if (userData?.role === 'banned') {
          await supabase.auth.signOut();
          throw new Error(t('account_suspended') || 'บัญชีของคุณถูกระงับการใช้งาน');
        }

        if (rememberMe) {
          localStorage.setItem('wasRememberMe', 'true');
        } else {
          localStorage.setItem('wasRememberMe', 'false');
          sessionStorage.setItem('tabSession', 'active');
        }
      }

      showAlert('success', t('login_success') || 'เข้าสู่ระบบสำเร็จ!');
      setTimeout(() => navigate(redirectTo, { replace: true }), 800);
    } catch (error) {
      showAlert(
        'error',
        error instanceof Error ? error.message : t('unknown_error') || 'เกิดข้อผิดพลาดที่ไม่รู้จัก'
      );
    } finally {
      setLoading(false);
    }
  };

  /* ----- Register ----- */
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    // dropdown แบบ custom ใช้ required ของ HTML ไม่ได้ ต้องเช็กเอง
    if (!/^0[6-9]\d{8}$/.test(formData.phone.replace(/\D/g, '')))
      return showAlert('warning', tr('กรุณากรอกเบอร์โทรศัพท์มือถือ 10 หลักให้ถูกต้อง', 'Please enter a valid 10-digit mobile number'));
    if (!formData.professional_status)
      return showAlert('warning', tr('กรุณาเลือกสถานภาพ', 'Please select your professional status'));
    if (!formData.province)
      return showAlert('warning', tr('กรุณาเลือกจังหวัด', 'Please select a province'));
    if (!formData.school_type)
      return showAlert('warning', tr('กรุณาเลือกประเภทโรงเรียน', 'Please select a school type'));
    if (formData.school_type === OTHER && !formData.school_type_other.trim())
      return showAlert('warning', tr('กรุณาระบุประเภทโรงเรียน', 'Please specify the school type'));
    if (formData.teaching_level.includes(OTHER) && !formData.teaching_level_other.trim())
      return showAlert('warning', tr('กรุณาระบุระดับที่สอน', 'Please specify the teaching level'));
    if (formData.subject_group === OTHER && !formData.subject_group_other.trim())
      return showAlert('warning', tr('กรุณาระบุกลุ่มวิชาที่สอน', 'Please specify the subject group'));
    if (formData.member_type === ALUMNI) {
      if (formData.training_years.length === 0)
        return showAlert('warning', tr('กรุณาเลือกปีที่เคยอบรมอย่างน้อย 1 รายการ', 'Please select at least one training'));
      if (formData.ear_roles.length === 0)
        return showAlert('warning', tr('กรุณาเลือกบทบาทในโครงการ EAR อย่างน้อย 1 รายการ', 'Please select at least one EAR role'));
    }
    if (!pdpaAccepted) {
      setPdpaError(true);
      pdpaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      pdpaInputRef.current?.focus();
      return;
    }
    if (formData.password.length < 6)
      return showAlert('warning', tr('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร', 'Password must be at least 6 characters'));

    setLoading(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
      });
      if (authError) throw authError;

      // อีเมลซ้ำใน auth.users: ถ้าเปิด Confirm email Supabase จะไม่โยน error
      // แต่คืน user ที่ identities เป็น array ว่างแทน
      if (authData.user && authData.user.identities?.length === 0) {
        showAlert('error', tr('อีเมลนี้ถูกใช้งานแล้ว', 'This email is already registered'));
        return;
      }

      if (authData.user) {
        const now = new Date();
        const thailandTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);

        const emptyToNull = (v: string) => (v.trim() === '' ? null : v.trim());
        // เก็บค่า "อื่น ๆ" เฉพาะตอนที่เลือก other จริง ๆ
        const otherText = (choice: string, text: string) => (choice === OTHER ? emptyToNull(text) : null);
        const isAlumni = formData.member_type === ALUMNI;

        const { error: dbError } = await supabase.from('user').insert([
          {
            id: authData.user.id,
            email: formData.email,
            first_name: formData.first_name.trim(),
            last_name: formData.last_name.trim(),
            phone: formData.phone.replace(/\D/g, ''),
            professional_status: formData.professional_status,
            rank: formData.professional_status === TEACHER ? emptyToNull(formData.rank) : null,
            school_name: formData.school_name.trim(),
            province: formData.province,
            school_type: formData.school_type,
            school_type_other: otherText(formData.school_type, formData.school_type_other),
            school_size: emptyToNull(formData.school_size),
            teaching_level: formData.teaching_level, // text[] — เลือกได้หลายระดับ
            teaching_level_other: formData.teaching_level.includes(OTHER) ? emptyToNull(formData.teaching_level_other) : null,
            subject_group: emptyToNull(formData.subject_group),
            subject_group_other: otherText(formData.subject_group, formData.subject_group_other),
            member_type: formData.member_type,
            training_years: isAlumni ? formData.training_years : [],
            ear_roles: isAlumni ? formData.ear_roles : [NO_ROLE],
            role: formData.role,
            register_date: thailandTime.toISOString(),
          },
        ]);
        if (dbError) throw dbError;

        localStorage.setItem('wasRememberMe', 'true');
        showAlert('success', t('register_success') || 'สมัครสมาชิกสำเร็จ!');
        setTimeout(() => navigate(redirectTo, { replace: true }), 1500);
      }
    } catch (error: any) {
      const msg: string = error?.message || '';
      if (msg.toLowerCase().includes('already registered')) {
        showAlert('error', tr('อีเมลนี้ถูกใช้งานแล้ว', 'This email is already registered'));
      } else {
        showAlert('error', msg || t('unknown_error') || 'เกิดข้อผิดพลาดที่ไม่รู้จัก');
      }
    } finally {
      setLoading(false);
    }
  };

  /* ----- Reset password ----- */
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email.trim()) return showAlert('warning', tr('กรุณากรอกอีเมลของคุณ', 'Please enter your email'));

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(formData.email, {
        redirectTo: `${window.location.origin}/update-password`,
      });
      if (error) throw error;
      showAlert('success', tr('ส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลของคุณเรียบร้อยแล้ว!', 'Password reset link sent to your email!'));
      setTimeout(() => switchMode('login'), 2500);
    } catch (error: any) {
      showAlert('error', error.message || tr('เกิดข้อผิดพลาดในการส่งอีเมล', 'Failed to send email'));
    } finally {
      setLoading(false);
    }
  };

  const submitBtnCls =
    'w-full bg-primary hover:bg-secondary text-white py-3 rounded-xl font-bold text-lg transition-all active:scale-95 shadow-md shadow-primary/10 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed';

  const passwordField = (
    <div>
      <label className={labelCls}>{t('password') || 'รหัสผ่าน'}<Req /></label>
      <div className="relative">
        <input
          type={showPassword ? 'text' : 'password'}
          name="password"
          value={formData.password}
          onChange={handleChange}
          required
          minLength={6}
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          placeholder="••••••••"
          className={`${inputCls} pr-16`}
        />
        <button
          type="button"
          onClick={() => setShowPassword((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-sm font-medium cursor-pointer"
        >
          {showPassword ? tr('ซ่อน', 'Hide') : tr('แสดง', 'Show')}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <main className="flex-1 flex">
        {/* ฝั่งซ้าย: แบรนด์ (เฉพาะจอใหญ่)
            ข้อความเป็น sticky: อยู่บนสุด และเลื่อนตามเวลา scroll ลง
            ปรับ top-100 ให้พอดีกับความสูง Navbar ของคุณได้ */}
        <aside className="hidden lg:flex lg:w-5/12 xl:w-1/3 bg-gradient-to-br from-primary to-secondary text-white p-12 justify-center items-start">
          <div className="sticky top-100 max-w-sm text-center">
            <h1 className="text-4xl font-bold leading-tight mb-4">
              {mode === 'register'
                ? t('auth_side_register_title') || 'ร่วมเป็นส่วนหนึ่งกับเรา'
                : t('auth_side_login_title') || 'ยินดีต้อนรับกลับมา'}
            </h1>
            <p className="text-xl text-white/80 whitespace-pre-line break-words">
              {mode === 'register'
                ? t('auth_side_register_desc') || 'สมัครสมาชิกเพื่อเข้าถึงกิจกรรม ผลงาน และเครือข่ายครู'
                : t('auth_side_login_desc') || 'เข้าสู่ระบบเพื่อใช้งานฟีเจอร์สำหรับสมาชิก'}
            </p>
          </div>
        </aside>

        {/* ฝั่งขวา: ฟอร์ม */}
        <section className="flex-1 bg-slate-50 px-4 sm:px-8 py-10 md:py-14">
          <div className="w-full max-w-2xl mx-auto">
            {alertInfo && (
              <AlertBox
                key={alertInfo.id}
                type={alertInfo.type}
                title={alertTitle(alertInfo.type)}
                message={alertInfo.message}
                autoCloseMs={alertInfo.type === 'success' ? 4000 : 8000}
                onClose={() => setAlertInfo(null)}
                className="mb-6"
              />
            )}

            {/* Tab switcher */}
            {mode !== 'forgot' && (
              <div className="flex border-b border-slate-200 mb-8">
                {(['login', 'register'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => switchMode(tab)}
                    className={`flex-1 text-center py-3 text-xl font-bold transition-colors relative cursor-pointer ${
                      mode === tab ? 'text-primary' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab === 'login'
                      ? t('login_tab') || 'เข้าสู่ระบบ'
                      : t('register_tab') || 'สมัครสมาชิก'}
                    {mode === tab && (
                      <div className="absolute bottom-[-1px] left-0 w-full h-[3px] bg-primary rounded-t-full" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* ===== LOGIN ===== */}
            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label className={labelCls}>{t('email') || 'อีเมล'}<Req /></label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange}
                    required autoComplete="email" placeholder="example@email.com" className={inputCls} />
                </div>
                {passwordField}
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-600">
                    <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 accent-primary cursor-pointer" />
                    {t('remember_me') || 'จดจำฉันไว้ในระบบ'}
                  </label>
                  <button type="button" onClick={() => switchMode('forgot')}
                    className="text-primary hover:underline font-medium cursor-pointer">
                    {t('forgot_password') || 'ลืมรหัสผ่าน?'}
                  </button>
                </div>
                <button type="submit" disabled={loading} className={submitBtnCls}>
                  {loading ? t('loading') || 'กำลังดำเนินการ...' : t('login_tab') || 'เข้าสู่ระบบ'}
                </button>
                <p className="text-center text-slate-500">
                  {t('no_account') || 'ยังไม่มีบัญชี?'}{' '}
                  <button type="button" onClick={() => switchMode('register')}
                    className="text-primary font-bold hover:underline cursor-pointer">
                    {t('register_tab') || 'สมัครสมาชิก'}
                  </button>
                </p>
              </form>
            )}

            {/* ===== FORGOT ===== */}
            {mode === 'forgot' && (
              <form onSubmit={handleResetPassword} className="space-y-5">
                <h2 className="text-2xl font-bold text-slate-800">{t('forgot_password') || 'ลืมรหัสผ่าน'}</h2>
                <p className="text-slate-500">
                  {tr('กรอกอีเมลที่ใช้สมัคร เราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้', 'Enter your email and we will send you a link to reset your password')}
                </p>
                <div>
                  <label className={labelCls}>{t('email') || 'อีเมล'}<Req /></label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange}
                    required placeholder="example@email.com" className={inputCls} />
                </div>
                <button type="submit" disabled={loading} className={submitBtnCls}>
                  {loading ? t('loading') || 'กำลังส่ง...' : tr('ส่งลิงก์รีเซ็ตรหัสผ่าน', 'Send reset link')}
                </button>
                <button type="button" onClick={() => switchMode('login')}
                  className="w-full text-center text-slate-500 hover:text-slate-800 font-medium cursor-pointer">
                  {tr('← กลับไปหน้าเข้าสู่ระบบ', '← Back to login')}
                </button>
              </form>
            )}

            {/* ===== REGISTER ===== */}
            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-8">
                {/* ส่วนที่ 1: ข้อมูลส่วนตัว */}
                <div className="space-y-5">
                  <h2 className="text-xl font-bold text-slate-800">{tr('ข้อมูลส่วนตัว', 'Personal Information')}</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className={labelCls}>{t('first_name') || 'ชื่อ'}<Req /></label>
                      <input type="text" name="first_name" value={formData.first_name} onChange={handleChange}
                        required className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>{t('last_name') || 'นามสกุล'}<Req /></label>
                      <input type="text" name="last_name" value={formData.last_name} onChange={handleChange}
                        required className={inputCls} />
                    </div>
                  </div>
                  <div>
                    <label className={labelCls}>{t('phone') || 'เบอร์โทรศัพท์'}<Req /></label>
                    <input type="tel" name="phone" value={formData.phone} onChange={handleChange}
                      required inputMode="numeric" maxLength={12} autoComplete="tel"
                      placeholder="0812345678" className={inputCls} />
                  </div>
                </div>

                {/* ส่วนที่ 2: สถานภาพวิชาชีพ */}
                <div className="space-y-5">
                  <h2 className="text-xl font-bold text-slate-800">{tr('สถานภาพทางวิชาชีพ', 'Professional Status')}</h2>
                  <Dropdown
                    label={t('professional_status') || 'สถานภาพ / บทบาททางวิชาชีพ'}
                    placeholder={tr('เลือกสถานภาพ', 'Select status')}
                    options={statusOptions}
                    value={formData.professional_status}
                    onChange={handleStatusChange}
                    emptyText={emptyText}
                    required
                  />

                  {/* วิทยฐานะ: โชว์เฉพาะเมื่อเลือก "ครูผู้สอน" */}
                  {formData.professional_status === TEACHER && (
                    <Dropdown
                      label={t('academic_rank') || 'วิทยฐานะ'}
                      placeholder={tr('เลือกวิทยฐานะ (ถ้ามี)', 'Select academic rank (if any)')}
                      options={rankOptions}
                      value={formData.rank}
                      onChange={(v) => setField('rank', v)}
                      emptyText={emptyText}
                      searchable
                    />
                  )}
                </div>

                {/* ส่วนที่ 3: สถานที่ทำงาน */}
                <div className="space-y-5">
                  <h2 className="text-xl font-bold text-slate-800">{tr('โรงเรียน / หน่วยงาน', 'School / Organization')}</h2>
                  <div>
                    <label className={labelCls}>{t('school_name') || 'โรงเรียน / หน่วยงาน'}<Req /></label>
                    <input type="text" name="school_name" value={formData.school_name} onChange={handleChange}
                      required className={inputCls} />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                    <Dropdown
                      label={t('province') || 'จังหวัด'}
                      placeholder={t('school_province_placeholder') || 'จังหวัดของโรงเรียน'}
                      options={provinceOptions}
                      value={formData.province}
                      onChange={(v) => setField('province', v)}
                      emptyText={emptyText}
                      searchable
                      required
                    />
                    <Dropdown
                      label={t('school_type') || 'ประเภทโรงเรียน'}
                      placeholder={tr('เลือกประเภทโรงเรียน', 'Select school type')}
                      options={schoolTypeOptions}
                      value={formData.school_type}
                      onChange={(v) => setField('school_type', v)}
                      emptyText={emptyText}
                      required
                      other={{
                        value: formData.school_type_other,
                        onChange: (v) => setField('school_type_other', v),
                        label: tr('โปรดระบุประเภทโรงเรียน', 'Please specify school type'),
                        placeholder: tr('เช่น โรงเรียนในสังกัด...', 'e.g. a school under...'),
                      }}
                    />
                  </div>
                  <Dropdown
                    label={t('school_size') || 'ขนาดโรงเรียน'}
                    placeholder={tr('เลือกขนาดโรงเรียน', 'Select school size')}
                    options={schoolSizeOptions}
                    value={formData.school_size}
                    onChange={(v) => setField('school_size', v)}
                    emptyText={emptyText}
                  />
                </div>

                {/* ส่วนที่ 4: การสอน */}
                <div className="space-y-5">
                  <h2 className="text-xl font-bold text-slate-800">{tr('ข้อมูลการสอน', 'Teaching Information')}</h2>
                  {/* ระดับที่สอน: เลือกได้หลายระดับ (ครูบางท่านสอนทั้งประถมและมัธยม) */}
                  <div>
                    <label className={labelCls}>{t('teaching_level') || 'ระดับที่สอน'}</label>
                    <p className="text-slate-500 text-sm mb-3">
                      {tr('เลือกได้มากกว่า 1 ระดับ (กรณีสอนหลายระดับ)', 'You can select more than one level')}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {levelOptions.map((o) => {
                        const isOtherSelected = formData.teaching_level.includes(OTHER);
                        const isDisabled = isOtherSelected && o.value !== OTHER;

                        return (
                          <CheckItem
                            key={o.value}
                            label={o.label}
                            checked={formData.teaching_level.includes(o.value)}
                            disabled={isDisabled}
                            onChange={() => toggleMulti('teaching_level', o.value, OTHER)}
                          />
                        );
                      })}
                    </div>

                    {formData.teaching_level.includes(OTHER) && (
                      <div className="mt-3">
                        <label className={labelCls}>{tr('โปรดระบุระดับที่สอน', 'Please specify teaching level')}<Req /></label>
                        <input
                          type="text"
                          value={formData.teaching_level_other}
                          onChange={(e) => setField('teaching_level_other', e.target.value)}
                          maxLength={100}
                          placeholder={tr('เช่น ปฐมวัย, อนุบาล', 'e.g. early childhood')}
                          className={inputCls}
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                    <Dropdown
                      label={t('subject_group') || 'กลุ่มวิชาที่สอน'}
                      placeholder={tr('เลือกกลุ่มวิชา', 'Select subject group')}
                      options={subjectOptions}
                      value={formData.subject_group}
                      onChange={(v) => setField('subject_group', v)}
                      emptyText={emptyText}
                      other={{
                        value: formData.subject_group_other,
                        onChange: (v) => setField('subject_group_other', v),
                        label: tr('โปรดระบุวิชาที่สอน', 'Please specify subject'),
                        placeholder: tr('เช่น ดนตรี, คอมพิวเตอร์', 'e.g. music, computing'),
                      }}
                    />
                  </div>
                </div>

                {/* ส่วนที่ 4.5: ประเภทสมาชิก / โครงการ EAR */}
                <div className="space-y-5">
                  <h2 className="text-xl font-bold text-slate-800">{tr('ประเภทสมาชิก', 'Membership Type')}</h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {memberTypeOptions.map((o) => (
                      <label
                        key={o.value}
                        className={`flex items-center gap-3 px-4 py-3 border-2 rounded-2xl cursor-pointer transition-all ${
                          formData.member_type === o.value
                            ? 'border-primary bg-white text-primary'
                            : 'border-slate-200 bg-white text-slate-500'
                        }`}
                      >
                        <input
                          type="radio"
                          name="member_type"
                          value={o.value}
                          checked={formData.member_type === o.value}
                          onChange={() => handleMemberTypeChange(o.value)}
                          className="w-5 h-5 accent-primary cursor-pointer"
                        />
                        <span className="font-semibold">{o.label}</span>
                      </label>
                    ))}
                  </div>

                  {formData.member_type === ALUMNI && (
                    <>
                      {/* ปีที่เคยอบรม */}
                      <div>
                        <label className={labelCls}>
                          {tr('เคยเข้าร่วมการอบรมปีไหนบ้าง', 'Trainings you have attended')}<Req />
                        </label>
                        <p className="text-slate-500 text-sm mb-3">
                          {tr('เลือกได้มากกว่า 1 รายการ', 'You can select more than one')}
                        </p>
                        <div className="space-y-4">
                          {TRAINING_YEAR_GROUPS.map((group) => (
                            <div key={group.year || 'other'}>
                              {group.year && (
                                <p className="font-bold text-slate-700 mb-2">{group.year}</p>
                              )}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {toOptions(group.items, language).map((o) => (
                                  <CheckItem
                                    key={o.value}
                                    label={o.label}
                                    checked={formData.training_years.includes(o.value)}
                                    onChange={() => toggleMulti('training_years', o.value, OTHER_UNSURE)}
                                  />
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* บทบาทปัจจุบันในโครงการ EAR */}
                      <div>
                        <label className={labelCls}>
                          {tr('บทบาทปัจจุบันในโครงการ EAR', 'Current role in the EAR project')}<Req />
                        </label>
                        <p className="text-slate-500 text-sm mb-3">
                          {tr('เลือกได้มากกว่า 1 รายการ', 'You can select more than one')}
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {earRoleOptions.map((o) => (
                            <CheckItem
                              key={o.value}
                              label={o.label}
                              checked={formData.ear_roles.includes(o.value)}
                              onChange={() => toggleMulti('ear_roles', o.value, NO_ROLE)}
                            />
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* ส่วนที่ 5: บัญชี */}
                <div className="space-y-5">
                  <h2 className="text-xl font-bold text-slate-800">{tr('ข้อมูลบัญชี', 'Account Information')}</h2>
                  <div>
                    <label className={labelCls}>{t('email') || 'อีเมล'}<Req /></label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange}
                      required autoComplete="email" placeholder="example@email.com" className={inputCls} />
                  </div>
                  {passwordField}
                </div>

                {/* ===== PDPA Consent ===== */}
                <div ref={pdpaRef} className="space-y-1.5">
                  <label
                    className={`flex items-start gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${
                      pdpaError
                        ? 'border-red-500 bg-red-50 text-red-700'
                        : pdpaAccepted
                          ? 'border-primary bg-primary/5 text-slate-700'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <input
                      ref={pdpaInputRef}
                      type="checkbox"
                      checked={pdpaAccepted}
                      onChange={(e) => {
                        setPdpaAccepted(e.target.checked);
                        if (e.target.checked) setPdpaError(false);
                      }}
                      className={`w-5 h-5 mt-0.5 cursor-pointer shrink-0 ${
                        pdpaError ? 'accent-red-500' : 'accent-primary'
                      }`}
                    />
                    <span className="text-sm md:text-base leading-relaxed">
                      {t('pdpa_consent')}
                      <Req />
                    </span>
                  </label>
                  {pdpaError && (
                    <p className="text-red-500 text-sm font-medium pl-1">
                      {t('pdpa_required')}
                    </p>
                  )}
                </div>

                <button type="submit" disabled={loading} className={submitBtnCls}>
                  {loading ? t('loading') || 'กำลังสมัครสมาชิก...' : t('register_tab') || 'สมัครสมาชิก'}
                </button>
                <p className="text-center text-slate-500">
                  {t('have_account') || 'มีบัญชีอยู่แล้ว?'}{' '}
                  <button type="button" onClick={() => switchMode('login')}
                    className="text-primary font-bold hover:underline cursor-pointer">
                    {t('login_tab') || 'เข้าสู่ระบบ'}
                  </button>
                </p>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}