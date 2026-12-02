/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { THAI_PROVINCES } from '../constants/Province';
import { TEACHER_RANKS } from '../constants/TeacherRanks';
import {
  type Option,
  EAR_ROLE_OPTIONS,
  PROFESSIONAL_STATUS_OPTIONS,
  SCHOOL_TYPE_OPTIONS,
  SCHOOL_SIZE_OPTIONS,
  TEACHING_LEVEL_OPTIONS,
  SUBJECT_GROUP_OPTIONS,
} from '../constants/ProfileOptions';

const inputCls =
  'w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1e3a8a] focus:outline-none bg-white';
const labelCls = 'block text-slate-500 font-semibold mb-2';

const SectionHeading = ({ title }: { title: string }) => (
  <div className="flex items-center gap-4 mb-5">
    <h2 className="text-[#1e3a8a] font-bold text-xl">{title}</h2>
    <hr className="flex-1 border-slate-200" />
  </div>
);

interface FormState {
  first_name: string;
  last_name: string;
  phone: string;
  bio: string;
  school_name: string;
  province: string;
  school_type: string;
  school_type_other: string;
  school_size: string;
  professional_status: string;
  rank: string;
  teaching_level: string;
  teaching_level_other: string;
  subject_group: string;
  subject_group_other: string;
  ear_roles: string[];
  training_years: string[];
  password: string;
}

const emptyForm: FormState = {
  first_name: '', last_name: '', phone: '', bio: '',
  school_name: '', province: '', school_type: '', school_type_other: '', school_size: '',
  professional_status: '', rank: '',
  teaching_level: '', teaching_level_other: '', subject_group: '', subject_group_other: '',
  ear_roles: [], training_years: [], password: '',
};

const EditProfile = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(emptyForm);
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [currentPic, setCurrentPic] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [yearInput, setYearInput] = useState('');
  const [alertInfo, setAlertInfo] = useState({ show: false, type: 'success', message: '' });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showAlert = (type: 'success' | 'error', message: string, ms = 3000) => {
    setAlertInfo({ show: true, type, message });
    setTimeout(() => setAlertInfo({ show: false, type: 'success', message: '' }), ms);
  };

  // โหลดข้อมูลของผู้ใช้ที่ล็อกอินอยู่
  useEffect(() => {
    const load = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) {
        navigate(-1);
        return;
      }
      setUserId(authUser.id);

      const { data, error } = await supabase
        .from('user')
        .select(
          'first_name, last_name, phone, bio, email, profilepic, school_name, province, ' +
          'school_type, school_type_other, school_size, professional_status, rank, ' +
          'teaching_level, teaching_level_other, subject_group, subject_group_other, ' +
          'ear_roles, training_years'
        )
        .eq('id', authUser.id)
        .single();

      if (error || !data) {
        console.error('Error loading profile:', error);
        showAlert('error', 'ไม่สามารถโหลดข้อมูลได้');
        setIsLoading(false);
        return;
      }

      const d = data as any;
      setEmail(d.email || authUser.email || '');
      setCurrentPic(d.profilepic || null);
      setForm({
        first_name: d.first_name || '',
        last_name: d.last_name || '',
        phone: d.phone || '',
        bio: d.bio || '',
        school_name: d.school_name || '',
        province: d.province || '',
        school_type: d.school_type || '',
        school_type_other: d.school_type_other || '',
        school_size: d.school_size || '',
        professional_status: d.professional_status || '',
        rank: d.rank || '',
        teaching_level: d.teaching_level || '',
        teaching_level_other: d.teaching_level_other || '',
        subject_group: d.subject_group || '',
        subject_group_other: d.subject_group_other || '',
        ear_roles: (d.ear_roles || []).filter((r: string) => r !== 'no_role'),
        training_years: d.training_years || [],
        password: '',
      });
      setIsLoading(false);
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showAlert('error', 'รองรับเฉพาะไฟล์ JPG, PNG และ WEBP เท่านั้น');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showAlert('error', 'ขนาดไฟล์ต้องไม่เกิน 5MB');
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const toggleEarRole = (value: string) => {
    setForm((prev) => ({
      ...prev,
      ear_roles: prev.ear_roles.includes(value)
        ? prev.ear_roles.filter((r) => r !== value)
        : [...prev.ear_roles, value],
    }));
  };

  const addYear = () => {
    const y = yearInput.trim();
    if (!/^\d{4}$/.test(y)) {
      showAlert('error', 'กรุณากรอกปีเป็นตัวเลข 4 หลัก เช่น 2567');
      return;
    }
    if (!form.training_years.includes(y)) {
      setForm((prev) => ({ ...prev, training_years: [...prev.training_years, y].sort() }));
    }
    setYearInput('');
  };

  const removeYear = (y: string) => {
    setForm((prev) => ({ ...prev, training_years: prev.training_years.filter((x) => x !== y) }));
  };

  const handleSave = async () => {
    if (!form.first_name.trim() || !form.last_name.trim()) {
      showAlert('error', 'กรุณากรอกชื่อและนามสกุล');
      return;
    }

    setIsSaving(true);
    try {
      let finalPic = currentPic;

      if (selectedFile) {
        if (currentPic) {
          try {
            const oldFileName = currentPic.split('/').pop();
            if (oldFileName) await supabase.storage.from('avatars').remove([oldFileName]);
          } catch (err) {
            console.error('Error deleting old avatar:', err);
          }
        }
        const fileExt = selectedFile.name.split('.').pop();
        const fileName = `${userId}-${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(fileName, selectedFile, { cacheControl: '3600', upsert: true });
        if (uploadError) throw uploadError;
        finalPic = supabase.storage.from('avatars').getPublicUrl(fileName).data.publicUrl;
      }

      const nz = (v: string) => (v.trim() === '' ? null : v.trim());

      const { error: dbError } = await supabase
        .from('user')
        .update({
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          phone: nz(form.phone),
          bio: nz(form.bio),
          profilepic: finalPic,
          school_name: nz(form.school_name),
          province: nz(form.province),
          school_type: nz(form.school_type),
          school_type_other: form.school_type === 'other' ? nz(form.school_type_other) : null,
          school_size: nz(form.school_size),
          professional_status: nz(form.professional_status),
          rank: nz(form.rank), // enum teacher_rank: ส่ง null เมื่อไม่ได้เลือก
          teaching_level: nz(form.teaching_level),
          teaching_level_other: form.teaching_level === 'other' ? nz(form.teaching_level_other) : null,
          subject_group: nz(form.subject_group),
          subject_group_other: form.subject_group === 'other' ? nz(form.subject_group_other) : null,
          ear_roles: form.ear_roles.length > 0 ? form.ear_roles : ['no_role'],
          training_years: form.training_years,
        })
        .eq('id', userId);
      if (dbError) throw dbError;

      if (form.password.trim() !== '') {
        const { error: authError } = await supabase.auth.updateUser({ password: form.password });
        if (authError) throw authError;
      }

      window.dispatchEvent(new Event('profileUpdated'));
      showAlert('success', 'บันทึกข้อมูลเรียบร้อยแล้ว', 1500);
      setTimeout(() => navigate('/profile'), 1200);
    } catch (error: any) {
      console.error('Error updating profile:', error);
      showAlert('error', `เกิดข้อผิดพลาด: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  // select ธรรมดา
  const renderSelect = (label: string, name: keyof FormState, options: Option[], placeholder: string) => (
    <div>
      <label className={labelCls}>{label}</label>
      <select name={name} value={form[name] as string} onChange={handleChange} className={`${inputCls} cursor-pointer`}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );

  // select ที่มีตัวเลือก "อื่น ๆ" แล้วให้กรอกเอง
  const renderSelectWithOther = (
    label: string,
    name: keyof FormState,
    otherName: keyof FormState,
    options: Option[],
    placeholder: string
  ) => (
    <div>
      {renderSelect(label, name, options, placeholder)}
      {form[name] === 'other' && (
        <input
          type="text"
          name={otherName}
          value={form[otherName] as string}
          onChange={handleChange}
          placeholder="โปรดระบุ"
          className={`${inputCls} mt-2`}
        />
      )}
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex-1 bg-[#F8FAFC] min-h-screen flex items-center justify-center">
        <div className="text-[#1e3a8a] text-xl font-bold animate-pulse">กำลังโหลดข้อมูล...</div>
      </div>
    );
  }

  const displayImage = previewUrl || currentPic;

  return (
    <div className="flex-1 bg-[#F8FAFC] min-h-screen pb-24 relative">
      {alertInfo.show && (
        <div
          className={`fixed top-6 left-1/2 -translate-x-1/2 z-[200] px-6 py-3.5 rounded-xl shadow-lg text-white font-semibold ${
            alertInfo.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'
          }`}
        >
          {alertInfo.message}
        </div>
      )}

      <div className="max-w-3xl mx-auto px-4 sm:px-8 pt-10">
        <button
          onClick={() => navigate(-1)}
          className="text-slate-500 hover:text-[#1e3a8a] text-sm font-medium mb-3 cursor-pointer"
        >
          ← กลับไปหน้าโปรไฟล์
        </button>
        <h1 className="text-3xl font-bold text-[#1e3a8a] mb-10">แก้ไขข้อมูลโปรไฟล์</h1>

        {/* ================= ข้อมูลส่วนตัว ================= */}
        <section className="mb-10">
          <SectionHeading title="ข้อมูลส่วนตัว" />

          <div className="flex items-center gap-6 mb-6">
            <div className="w-20 h-20 bg-[#1e3a8a] rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-md overflow-hidden">
              {displayImage ? (
                <img src={displayImage} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                (form.first_name.charAt(0) || '').toUpperCase()
              )}
            </div>
            <input type="file" ref={fileInputRef} className="hidden" accept="image/jpeg, image/png, image/webp" onChange={handleFileChange} />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="border border-slate-300 text-slate-600 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
            >
              เปลี่ยนรูปโปรไฟล์
            </button>
            {selectedFile && <span className="text-xs text-emerald-600 font-medium">เลือกไฟล์แล้ว: {selectedFile.name}</span>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className={labelCls}>ชื่อ</label>
              <input type="text" name="first_name" value={form.first_name} onChange={handleChange} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>นามสกุล</label>
              <input type="text" name="last_name" value={form.last_name} onChange={handleChange} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>เบอร์โทรศัพท์</label>
              <input type="tel" name="phone" value={form.phone} onChange={handleChange} className={inputCls} />
            </div>
          </div>

          <div>
            <label className={labelCls}>เกี่ยวกับสมาชิก (About Me)</label>
            <textarea
              name="bio"
              value={form.bio}
              onChange={handleChange}
              rows={5}
              placeholder="แนะนำตัวโดยย่อ ประวัติการสอน และความสนใจด้านการวิจัยในชั้นเรียนและการพัฒนาวิชาชีพครู"
              className={`${inputCls} resize-none`}
            />
          </div>
        </section>

        {/* ================= หน่วยงาน ================= */}
        <section className="mb-10">
          <SectionHeading title="โรงเรียน / หน่วยงาน" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={labelCls}>ชื่อโรงเรียน / หน่วยงาน</label>
              <input type="text" name="school_name" value={form.school_name} onChange={handleChange} className={inputCls} />
            </div>
            {renderSelect('จังหวัด', 'province', THAI_PROVINCES, 'เลือกจังหวัด')}
            {renderSelectWithOther('ประเภทสถานศึกษา', 'school_type', 'school_type_other', SCHOOL_TYPE_OPTIONS, 'เลือกประเภทสถานศึกษา')}
            {renderSelect('ขนาดสถานศึกษา', 'school_size', SCHOOL_SIZE_OPTIONS, 'เลือกขนาดสถานศึกษา')}
          </div>
        </section>

        {/* ================= ข้อมูลวิชาชีพ ================= */}
        <section className="mb-10">
          <SectionHeading title="บทบาทและข้อมูลการสอน" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {renderSelect('บทบาทปัจจุบัน', 'professional_status', PROFESSIONAL_STATUS_OPTIONS, 'เลือกบทบาท')}
            {renderSelect('วิทยฐานะ', 'rank', TEACHER_RANKS, 'เลือกวิทยฐานะ')}
            {renderSelectWithOther('ระดับชั้นที่สอน', 'teaching_level', 'teaching_level_other', TEACHING_LEVEL_OPTIONS, 'เลือกระดับชั้น')}
            {renderSelectWithOther('กลุ่มสาระการเรียนรู้', 'subject_group', 'subject_group_other', SUBJECT_GROUP_OPTIONS, 'เลือกกลุ่มสาระ')}
          </div>
        </section>

        {/* ================= EAR ================= */}
        <section className="mb-10">
          <SectionHeading title="ประสบการณ์ด้านการวิจัยและ EAR" />

          <div className="mb-6">
            <label className={labelCls}>บทบาทใน EAR</label>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-8">
              {EAR_ROLE_OPTIONS.map((o) => (
                <label key={o.value} className="flex items-center gap-2 cursor-pointer text-slate-700 font-medium">
                  <input
                    type="checkbox"
                    checked={form.ear_roles.includes(o.value)}
                    onChange={() => toggleEarRole(o.value)}
                    className="w-4 h-4 accent-[#1e3a8a] cursor-pointer"
                  />
                  {o.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>โครงการอบรม EAR (EAR Training Programme) — ปีที่เข้าร่วม (พ.ศ.)</label>
            <div className="flex gap-3">
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={yearInput}
                onChange={(e) => setYearInput(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addYear();
                  }
                }}
                placeholder="เช่น 2567"
                className={`${inputCls} max-w-[180px]`}
              />
              <button
                type="button"
                onClick={addYear}
                className="border border-slate-300 text-slate-600 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                เพิ่มปี
              </button>
            </div>
            {form.training_years.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {form.training_years.map((y) => (
                  <span key={y} className="inline-flex items-center gap-2 pl-3 pr-2 py-1 rounded-full border border-blue-200 bg-blue-50 text-[#1e3a8a] text-sm font-medium">
                    {y}
                    <button
                      type="button"
                      onClick={() => removeYear(y)}
                      aria-label={`ลบปี ${y}`}
                      className="w-5 h-5 rounded-full hover:bg-blue-100 flex items-center justify-center cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ================= บัญชี ================= */}
        <section className="mb-10">
          <SectionHeading title="บัญชีผู้ใช้" />
          <div className="mb-6">
            <label className={labelCls}>อีเมล</label>
            <input type="email" value={email} disabled className="w-full p-3 border border-slate-300 rounded-lg bg-slate-100 text-slate-500 cursor-not-allowed" />
            <p className="text-xs text-slate-400 mt-1">* ไม่สามารถเปลี่ยนอีเมลได้ในหน้านี้</p>
          </div>
          <div>
            <label className={labelCls}>รหัสผ่านใหม่ (เว้นว่างไว้หากไม่ต้องการเปลี่ยน)</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                autoComplete="new-password"
                className={`${inputCls} pr-20`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-500 hover:text-[#1e3a8a] cursor-pointer"
              >
                {showPassword ? 'ซ่อน' : 'แสดง'}
              </button>
            </div>
          </div>
        </section>

        <div className="flex gap-4 pt-6 border-t border-slate-200">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="bg-[#1e3a8a] text-white px-6 py-2.5 rounded-lg font-bold hover:bg-blue-900 transition-colors disabled:bg-slate-400 cursor-pointer"
          >
            {isSaving ? 'กำลังบันทึก...' : 'บันทึกการเปลี่ยนแปลง'}
          </button>
          <button
            onClick={() => navigate(-1)}
            className="bg-white text-slate-600 border border-slate-300 px-6 py-2.5 rounded-lg font-bold hover:bg-slate-50 transition-colors cursor-pointer"
          >
            ยกเลิก
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditProfile;