/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { supabase } from '../lib/supabaseClient';
import { TEACHER_RANKS } from '../constants/TeacherRanks';
import {
  PROFESSIONAL_STATUSES,
  SCHOOL_TYPES,
  SCHOOL_SIZES,
  TEACHING_LEVELS,
  SUBJECT_GROUPS,
  NO_ROLE,
} from '../constants/RegisterOptions';
import {
  labelOf,
  labelWithOther,
  earRoleLabel,
  groupTrainings,
  optLabel,
  PROVINCE_OPTIONS,
  OTHER_UNSURE,
} from '../constants/ProfileOptions';

interface UserProfile {
  id: string;
  first_name: string;
  last_name: string;
  school_name: string | null;
  province: string | null;
  rank: string | null;
  bio: string | null;
  role: string | null;
  profilepic?: string | null;
  professional_status: string | null;
  school_type: string | null;
  school_type_other: string | null;
  school_size: string | null;
  teaching_level: string | null;
  teaching_level_other: string | null;
  subject_group: string | null;
  subject_group_other: string | null;
  training_years: string[] | null;
  ear_roles: string[] | null;
}

const PROFILE_COLUMNS =
  'id, first_name, last_name, school_name, province, rank, bio, role, profilepic, ' +
  'professional_status, school_type, school_type_other, school_size, ' +
  'teaching_level, teaching_level_other, subject_group, subject_group_other, ' +
  'training_years, ear_roles';

const CREATOR_ROLES = ['admin', 'co_admin', 'developer'];

const CREATE_MENU = [
  { key: 'create_blog', path: '/create/blog', color: 'bg-blue-100 text-[#1e3a8a]' },
  { key: 'create_member_work', path: '/create/member-work', color: 'bg-pink-100 text-pink-600' },
  { key: 'create_news', path: '/create/news', color: 'bg-orange-100 text-orange-700' },
  { key: 'create_showcase', path: '/create/showcase', color: 'bg-purple-100 text-purple-700' },
  { key: 'create_event', path: '/create/event', color: 'bg-emerald-100 text-emerald-700' },
];

const SectionHeading = ({ title }: { title: string }) => (
  <div className="flex items-center gap-4 mb-4">
    <h2 className="text-[#1e3a8a] font-bold text-2xl sm:text-3xl">{title}</h2>
    <hr className="flex-1 border-slate-200" />
  </div>
);

const InfoRow = ({ label, value }: { label: string; value?: string | null }) => {
  if (!value) return null;
  return (
    <li className="flex flex-col sm:flex-row sm:gap-4 text-lg sm:text-xl text-slate-700">
      <span className="text-slate-500 sm:w-56 flex-shrink-0">{label}</span>
      <span className="font-medium">{value}</span>
    </li>
  );
};

const Profile = () => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { id: paramId } = useParams();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOwnProfile, setIsOwnProfile] = useState(true);
  const [isFabOpen, setIsFabOpen] = useState(false);

  const fetchProfile = async () => {
    setIsLoading(true);
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      const targetUserId = paramId || authUser?.id;

      if (!targetUserId) {
        setUser(null);
        return;
      }

      setIsOwnProfile(!paramId || (authUser ? paramId === authUser.id : false));

      const { data, error } = await supabase
        .from('user')
        .select(PROFILE_COLUMNS)
        .eq('id', targetUserId)
        .single();

      if (error) console.error('Error fetching profile:', error);
      setUser((data as unknown as UserProfile) || null);
    } catch (error) {
      console.error('Unexpected error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramId]);

  const getInitials = (first?: string) => (first?.charAt(0) || '').toUpperCase();

  if (isLoading && !user) {
    return (
      <div className="flex-1 bg-[#F8FAFC] min-h-screen flex items-center justify-center">
        <div className="text-[#1e3a8a] text-2xl font-bold animate-pulse">{t('loading_profile')}</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex-1 bg-[#F8FAFC] min-h-screen flex items-center justify-center flex-col">
        <h2 className="text-3xl font-bold text-slate-700 mb-2">{t('profile_page_not_found')}</h2>
        <button onClick={() => navigate(-1)} className="text-lg sm:text-xl text-[#1e3a8a] hover:underline">{t('profile_page_go_back')}</button>
      </div>
    );
  }

  const canCreate = isOwnProfile && CREATOR_ROLES.includes((user.role || '').toLowerCase());

  const provinceLabel = labelOf(PROVINCE_OPTIONS, user.province, language);
  const earRoles = (user.ear_roles || []).filter((r) => r !== NO_ROLE);
  const trainingGroups = groupTrainings(user.training_years);

  const emptyBio = isOwnProfile
    ? t('profile_page_about_placeholder')
    : t('profile_page_no_info');

  return (
    <div className="flex-1 bg-[#F8FAFC] min-h-screen pb-24 relative">
      <div className="h-32 sm:h-48 w-full bg-slate-600"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 relative">
        <div className="absolute -top-16 sm:-top-20">
          <div className="w-32 h-32 sm:w-40 sm:h-40 bg-[#1e3a8a] rounded-full border-4 border-[#F8FAFC] shadow-md flex items-center justify-center text-white text-5xl sm:text-6xl font-bold overflow-hidden">
            {user.profilepic ? (
              <img src={user.profilepic} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              getInitials(user.first_name)
            )}
          </div>
        </div>

        {/* ===== Header: ชื่อ / หน่วยงาน / จังหวัด / บทบาท EAR ===== */}
        <div className="pt-0 sm:pt-24 flex flex-col sm:flex-row justify-between items-start gap-4 relative z-10">
          <div className="pt-20 pr-24 flex flex-col gap-1.5 sm:pt-0 sm:pr-0">
            <h1 className="text-4xl sm:text-5xl font-bold text-[#1e3a8a]">
              {user.first_name || 'Unknown'} {user.last_name || ''}
            </h1>

            {user.school_name && (
              <p className="text-slate-700 text-xl sm:text-2xl font-medium">{user.school_name}</p>
            )}
            <p className="text-slate-500 text-lg sm:text-xl">
              {provinceLabel ? `${provinceLabel}, ${t('profile_page_country')}` : t('profile_page_country')}
            </p>

            {earRoles.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {earRoles.map((r) => (
                  <span
                    key={r}
                    className="px-3.5 py-1 rounded-full border border-blue-200 bg-blue-50 text-[#1e3a8a] text-base sm:text-lg font-medium"
                  >
                    {earRoleLabel(r, language)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {isOwnProfile && (
            <button
              onClick={() => navigate('/edit-profile')}
              className="bg-[#1e3a8a] text-white px-5 py-2.5 rounded-lg flex items-center gap-2 hover:bg-blue-900 transition-colors shadow-sm text-base md:text-xl font-medium flex-shrink-0 cursor-pointer absolute right-0 top-6"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5 md:w-6 md:h-6">
                <path d="M2.695 14.763l-1.262 3.155a.5.5 0 00.65.65l3.155-1.262a4 4 0 001.343-.885L17.5 5.5a2.121 2.121 0 00-3-3L3.58 13.42a4 4 0 00-.885 1.343z" />
              </svg>
              {t('edit_profile') || 'Edit profile'}
            </button>
          )}
        </div>

        <div className="mt-12 space-y-10 max-w-4xl">
          {/* ===== เกี่ยวกับสมาชิก ===== */}
          <section>
            <SectionHeading title={t('profile_page_about_title')} />
            {user.bio ? (
              <p className="text-slate-700 text-xl sm:text-2xl leading-relaxed whitespace-pre-line">{user.bio}</p>
            ) : (
              <p className="text-slate-400 text-xl sm:text-2xl leading-relaxed">{emptyBio}</p>
            )}
          </section>

          {/* ===== ประสบการณ์ด้านการวิจัยและ EAR ===== */}
          <section>
            <SectionHeading title={t('profile_page_ear_title')} />
            <ul className="list-disc pl-6 text-xl sm:text-2xl text-slate-700 marker:text-slate-400">
              <li>
                <span className="font-medium">{t('profile_page_ear_training')}</span>

                {trainingGroups.length === 0 ? (
                  <p className="text-slate-400 text-lg sm:text-xl mt-1">{t('profile_page_no_training')}</p>
                ) : (
                  <div className="mt-2 space-y-3">
                    {trainingGroups.map((g) => {
                      const hasUnsure = g.items.some((i) => i.value === OTHER_UNSURE);
                      const heading = g.year
                        ? `${t('profile_page_year')} ${g.year}`
                        : hasUnsure
                          ? optLabel(g.items.find((i) => i.value === OTHER_UNSURE)!, language)
                          : t('profile_page_other');
                      const subItems = g.items.filter((i) => i.value !== OTHER_UNSURE);

                      return (
                        <div key={g.year || 'other'}>
                          <p className="font-semibold text-slate-800 text-xl sm:text-2xl">{heading}</p>
                          {subItems.length > 0 && (
                            <ul className="list-[circle] pl-6 mt-1 space-y-1 text-lg sm:text-xl text-slate-600 marker:text-slate-400">
                              {subItems.map((i) => (
                                <li key={i.value}>{optLabel(i, language)}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </li>
            </ul>
          </section>

          {/* ===== บทบาท ===== */}
          <section>
            <SectionHeading title={t('profile_page_roles_title')} />
            <ul className="space-y-3">
              <InfoRow
                label={t('profile_page_current_role')}
                value={
                  earRoles.length > 0
                    ? earRoles.map((r) => earRoleLabel(r, language)).join(', ')
                    : earRoleLabel(NO_ROLE, language)
                }
              />
              <InfoRow label={t('profile_page_professional_status')} value={labelOf(PROFESSIONAL_STATUSES, user.professional_status, language)} />
              <InfoRow label={t('profile_page_rank')} value={labelOf(TEACHER_RANKS, user.rank, language)} />
              <InfoRow label={t('profile_page_school_type')} value={labelWithOther(SCHOOL_TYPES, user.school_type, user.school_type_other, language)} />
              <InfoRow label={t('profile_page_school_size')} value={labelOf(SCHOOL_SIZES, user.school_size, language)} />
              <InfoRow label={t('profile_page_teaching_level')} value={labelWithOther(TEACHING_LEVELS, user.teaching_level, user.teaching_level_other, language)} />
              <InfoRow label={t('profile_page_subject_group')} value={labelWithOther(SUBJECT_GROUPS, user.subject_group, user.subject_group_other, language)} />
            </ul>
          </section>
        </div>
      </div>

      {/* ===== ปุ่มสร้างผลงาน: เฉพาะ admin / co_admin / developer ===== */}
      {canCreate && (
        <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-3">
          {isFabOpen && (
            <div className="bg-white rounded-2xl shadow-[0_0_20px_rgba(0,0,0,0.1)] border border-slate-100 p-2 flex flex-col w-72 animate-fade-in-up">
              {CREATE_MENU.map((item) => (
                <button
                  key={item.key}
                  onClick={() => { setIsFabOpen(false); navigate(item.path); }}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 rounded-xl text-left text-base sm:text-lg text-slate-700 font-medium transition-colors cursor-pointer"
                >
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${item.color}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                  </span>
                  {t(item.key)}
                </button>
              ))}
            </div>
          )}

          <button
            onClick={() => setIsFabOpen(!isFabOpen)}
            className={`w-16 h-16 rounded-full bg-[#1e3a8a] text-white flex items-center justify-center shadow-[0_8px_16px_rgba(30,58,138,0.3)] hover:bg-blue-900 transition-all duration-300 transform cursor-pointer ${isFabOpen ? 'rotate-45' : 'hover:scale-105'}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-8 h-8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
};

export default Profile;