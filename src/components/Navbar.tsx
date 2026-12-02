import { useState, useEffect, useRef } from 'react'
import { useLanguage } from '../contexts/LanguageContext';
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import type { User } from '@supabase/supabase-js'

interface UserProfile {
  first_name: string;
  last_name: string;
  role: string;
  profilepic?: string;
}

const Navbar = () => {
  
  const [isAuthLoading, setIsAuthLoading] = useState(true); 
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserProfile | null>(null);
  
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); 
  
  const [expandedMobileMenus, setExpandedMobileMenus] = useState<string[]>([]);
  
  const [forceOpenDropdown, setForceOpenDropdown] = useState<string | null>(null);
  const [forceOpenSubDropdown, setForceOpenSubDropdown] = useState<string | null>(null);
  
  // 💡 เปลี่ยนจาก useState เป็น useRef เพื่อให้ยกเลิก Timeout ได้ทันที ไม่เกิดบั๊ก Stale State
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const subHoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const dropdownRef = useRef<HTMLDivElement>(null);
  const desktopNavRef = useRef<HTMLDivElement>(null);

  const location = useLocation(); 
  const navigate = useNavigate(); 

  const { t, language, setLanguage } = useLanguage();

  useEffect(() => {
    let isMounted = true; 

    const refreshUserData = async (userId: string) => {
      const { data, error } = await supabase
        .from('user')
        .select('first_name, last_name, role, profilepic')
        .eq('id', userId)
        .single();
      if (!error && data && isMounted) {
        setUserData(data);
      }
    };
    

    const handleProfileUpdate = () => {
      if (user?.id) refreshUserData(user.id);
    };

    window.addEventListener('profileUpdated', handleProfileUpdate);

    const loadAuthData = async () => {
      try {
        const wasRememberMe = localStorage.getItem('wasRememberMe');
        const tabSession = sessionStorage.getItem('tabSession');

        if (wasRememberMe === 'false' && !tabSession) {
          await supabase.auth.signOut(); 
          localStorage.removeItem('wasRememberMe');
          if (isMounted) {
            setUser(null);
            setUserData(null);
            setIsAuthLoading(false);
          }
          return; 
        }

        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) throw sessionError;

        if (session?.user) {
          if (isMounted) setUser(session.user);
          
          const { data, error: dbError } = await supabase
            .from('user')
            .select('first_name, last_name, role, profilepic') 
            .eq('id', session.user.id)
            .single();
            
          if (!dbError && data && isMounted) {
            setUserData(data);
          }
        } else {
          if (isMounted) {
            setUser(null);
            setUserData(null);
          }
        }
      } catch (err) {
        console.error("Auth Error:", err);
        supabase.auth.signOut().catch(() => {});
        
        for (const key in localStorage) {
          if (key.startsWith('sb-')) {
            localStorage.removeItem(key);
          }
        }
        localStorage.removeItem('wasRememberMe'); 
        
        if (isMounted) {
          setUser(null);
          setUserData(null);
        }
      } finally {
        if (isMounted) setIsAuthLoading(false);
      }
    };

    loadAuthData();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        if (isMounted) setUser(session.user);
        supabase
          .from('user')
          .select('first_name, last_name, role, profilepic') 
          .eq('id', session.user.id)
          .single()
          .then(({ data }) => {
            if (data && isMounted) setUserData(data);
            if (isMounted) setIsAuthLoading(false);
          });
      } else {
        if (isMounted) {
          setUser(null);
          setUserData(null);
          setIsAuthLoading(false);
        }
      }
    });

    const fallbackTimeout = setTimeout(() => {
      if (isMounted && isAuthLoading) {
        setIsAuthLoading(false);
      }
    }, 2500);

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      clearTimeout(fallbackTimeout);
      window.removeEventListener('profileUpdated', handleProfileUpdate);
    };
  }, [user?.id]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (desktopNavRef.current && !desktopNavRef.current.contains(event.target as Node)) {
        setForceOpenDropdown(null);
        setForceOpenSubDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside); 
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isMobileMenuOpen]);
  

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('wasRememberMe');
    sessionStorage.removeItem('tabSession');
    setIsDropdownOpen(false);
    setIsMobileMenuOpen(false); 
    navigate('/'); 
  };

  const toggleMobileMenu = (menuName: string, e: React.MouseEvent) => {
    e.preventDefault();
    setExpandedMobileMenus(prev => 
      prev.includes(menuName) ? prev.filter(n => n !== menuName) : [...prev, menuName]
    );
  };

  // 💡 ฟังก์ชันจัดการ Hover โดยใช้ useRef ช่วย
  const handleMouseEnter = (menuName: string) => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setForceOpenDropdown(menuName);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setForceOpenDropdown(null);
      setForceOpenSubDropdown(null);
    }, 200);
  };

  const handleSubMouseEnter = (subName: string) => {
    if (subHoverTimeoutRef.current) {
      clearTimeout(subHoverTimeoutRef.current);
      subHoverTimeoutRef.current = null;
    }
    setForceOpenSubDropdown(subName);
  };

  const handleSubMouseLeave = () => {
    subHoverTimeoutRef.current = setTimeout(() => {
      setForceOpenSubDropdown(null);
    }, 150);
  };

  const menuItems = [
    { name: t('nav_home') || 'หน้าหลัก', path: '/' },
    { 
      name: t('nav_about') || 'เกี่ยวกับ TReN', 
      path: '/about',
      dropdown: [
        { 
          name: t('nav_about_1') || '1. กรอบการทำงานของเครือข่าย', 
          path: '/about#constitution',
          subDropdown: [
            { name: t('nav_about_1_1') || 'หมวดที่ 1: ข้อมูลทั่วไป', path: '/about#general-info' },
            { name: t('nav_about_1_2') || 'หมวดที่ 2: สมาชิกภาพ', path: '/about#membership' },
            { name: t('nav_about_1_3') || 'หมวดที่ 3: ขอบเขตการดำเนินงานและโครงการหลัก', path: '/about#operations' },
            { name: t('nav_about_1_4') || 'หมวดที่ 4: โครงสร้างเครือข่ายและการบริหารงาน', path: '/about#governance-structure' },
            { name: t('nav_about_1_5') || 'หมวดที่ 5: การประชุมและการดำเนินงาน', path: '/about#meetings' },
            { name: t('nav_about_1_6') || 'หมวดที่ 6: การเงิน ทรัพย์สิน และการแก้ไขข้อตกลง', path: '/about#finances' },
          ]
        },
        { name: t('nav_about_2') || '2. เส้นทางการเจริญเติบโต / TReN Journey', path: '/about#journey' },
        { name: t('nav_about_3') || '3. ทีมบริหารเครือข่าย', path: '/about#team' },
        { name: t('nav_about_4') || '4. ทีมงานศูนย์ขับเคลื่อนวิจัยครูระดับภูมิภาค', path: '/about#regional-teams' },
        { name: t('nav_about_5') || '5. องค์กรพันธมิตร', path: '/about#supporters' },
      ]
    },
    { 
      name: t('nav_knowledge') || 'คลังความรู้', 
      path: '/knowledge',
      dropdown: [
        { 
          name: t('knowledge_menu_1') || '1. ความรู้พื้นฐาน EAR', 
          path: '/knowledge#ear-basic',
          subDropdown: [
            { name: t('knowledge_menu_1_1') || '1.1 ทำความรู้จักกับ EAR', path: '/knowledge#ear-intro' },
            { 
              name: t('knowledge_menu_1_2') || '1.2 หลักการ EAR', 
              path: '/knowledge#ear-principles',
              subDropdown: [
                { name: t('knowledge_menu_1_2_1') || '2 ขั้นตอนของ EAR', path: '/knowledge#ear-stages' },
                { name: t('knowledge_menu_1_2_2') || 'EAR ต่างจากวิจัยอื่นอย่างไร', path: '/knowledge#ear-diff' }
              ]
            }
          ]
        },
        { name: t('knowledge_menu_2') || '2. คลังบทเรียนออนไลน์: ขั้นตอนการทำ EAR (วิดีโอ)', path: '/knowledge#ear-clips' },
        { name: t('knowledge_menu_4') || '3. คำถามที่พบบ่อย (FAQ)', path: '/knowledge#ear-faq' },
        { 
          name: t('knowledge_menu_5') || '4. แหล่งเรียนรู้และเครือข่ายสากล', 
          path: '/knowledge#global-network',
          subDropdown: [
            { name: t('global_tab_resources') || '1. คลังงานวิจัย & คู่มือครู', path: '/knowledge?tab=resources#global-network' },
            { name: t('global_tab_mentoring') || '2. คู่มือครูพี่เลี้ยง (Mentors)', path: '/knowledge?tab=mentoring#global-network' },
            { name: t('global_tab_networks') || '3. เครือข่ายการเรียนรู้สากล', path: '/knowledge?tab=networks#global-network' },
            { name: t('global_tab_articles') || '4. บทความวิชาการ & วารสาร', path: '/knowledge?tab=articles#global-network' },
            { name: t('global_tab_tools') || '5. คลังเครื่องมือทำวิจัย', path: '/knowledge?tab=tools#global-network' }
          ]
        }
      ]
    },
    { 
      name: t('nav_events') || 'กิจกรรม TReN', 
      path: '#',
      dropdown: [
        { name: t('all_events') || 'กิจกรรมทั้งหมด', path: '/events' }, 
        { name: t('upcoming_events_navbar') || 'กำลังมาถึง', path: '/events/all?filter=upcoming' },
        { name: t('past_events_navbar') || 'ผ่านมาแล้ว', path: '/events/all?filter=past' }
      ]
    },
    { name: t('nav_research') || 'งานวิจัยครู', path: '/researcharchive' }, 
    { name: t('nav_blogs') || 'บล็อกงานวิจัย', path: '/blogs' },
    { name: t('nav_contact') || 'ติดต่อเรา', path: '/contact' }
  ];

  return (
    <>
      <nav className="sticky top-0 z-50 font-sans w-full bg-white border-b border-slate-200 flex flex-col">
        
        {/* ================= 1. Top Bar (Facebook & Language) ================= */}
        <div className="w-full bg-[#1e3a8a] border-b border-slate-100 py-1.5 px-4 lg:px-8 xl:px-12 flex justify-end items-center gap-4">
          {/* Facebook Icon */}
          <a 
            href="https://www.facebook.com/britishcouncilthailand" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="flex items-center justify-center w-7 h-7 bg-white border border-slate-300 rounded-full text-slate-500 hover:text-[#1877F2] hover:border-[#1877F2] hover:shadow-sm transition-all"
            title="Facebook Page"
          >
            <svg fill="currentColor" viewBox="0 0 24 24" className="w-4 h-4">
              <path fillRule="evenodd" d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" clipRule="evenodd" />
            </svg>
          </a>
          
          {/* เส้นคั่น */}
          <div className="w-[1px] h-4 bg-slate-300"></div>

          {/* Language Selection */}
          <button 
            onClick={() => setLanguage(language === 'th' ? 'en' : 'th')} 
            className="flex items-center gap-1.5 text-[0.8rem] md:text-sm font-bold text-white cursor-pointer"
          >
            <span className={`${language === 'th' ? 'text-white underline underline-offset-4' : 'hover:text-white'}`}>THAI</span>
            <span className="font-normal text-slate-300">/</span>
            <span className={`${language === 'en' ? 'text-white underline underline-offset-4' : 'hover:text-white'}`}>ENG</span>
          </button>
        </div>

        {/* ================= 2. Main Navbar ================= */}
        <div className="w-full px-2 sm:px-4 lg:px-8 xl:px-12 h-[4.5rem] flex items-center justify-between">
          
          <div className="flex items-center gap-2 cursor-pointer flex-shrink-0">
            <Link to="/" className="text-3xl lg:text-4xl font-black text-primary tracking-tighter hover:opacity-80 transition-opacity">
              TReN
            </Link>
          </div>

          <div className="flex items-center ml-auto gap-2 xl:gap-5">
            
            {/* Desktop Menu */}
            <div className="hidden lg:flex items-center justify-end" ref={desktopNavRef}>
              {menuItems.map((menu, index) => {
                const isActive = location.pathname === menu.path || (menu.path === '/showcases' && location.pathname.startsWith('/showcases'));
                return (
                  <div 
                    key={menu.name} 
                    className="relative py-6 px-2 xl:px-4"
                    onMouseEnter={() => menu.dropdown && handleMouseEnter(menu.name)}
                    onMouseLeave={() => menu.dropdown && handleMouseLeave()}
                  >
                    <Link 
                      to={menu.path}
                      title={menu.name}
                      onClick={() => setForceOpenDropdown(null)}
                      className={`text-[0.9rem] xl:text-[1rem] 2xl:text-[1.1rem] transition-colors whitespace-nowrap flex items-center gap-1 ${
                        isActive ? 'text-primary font-bold' : 'text-dark font-medium hover:text-primary'
                      }`}
                    >
                      {menu.name}

                      {menu.dropdown && (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={`w-3.5 h-3.5 lg:w-4 lg:h-4 mt-0.5 transition-transform ${forceOpenDropdown === menu.name ? 'rotate-180 text-primary' : ''}`}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                        </svg>
                      )}
                    </Link>

                    {menu.dropdown && (
                      <div className={`absolute top-[80%] mt-2 bg-white border border-slate-100 shadow-xl rounded-2xl transition-all duration-300 z-50 transform py-2 
                        w-[15rem] lg:w-[17rem] xl:w-[19rem] 
                        ${index > 1 ? 'left-1/2 -translate-x-[75%]' : 'left-1/2 -translate-x-1/2'} 
                        ${forceOpenDropdown === menu.name ? 'opacity-100 visible translate-y-0' : 'opacity-0 invisible translate-y-2'}
                      `}>
                        <div className="absolute -top-4 left-0 w-full h-4 bg-transparent pointer-events-auto"></div>
                        <div className="absolute -bottom-4 left-0 w-full h-4 bg-transparent pointer-events-auto"></div>

                        {menu.dropdown.map(sub => (
                          <div 
                            key={sub.name} 
                            className="relative group/sub"
                            onMouseEnter={() => sub.subDropdown && handleSubMouseEnter(sub.name)}
                            onMouseLeave={() => sub.subDropdown && handleSubMouseLeave()}
                          >
                            <Link 
                              to={sub.path} 
                              onClick={() => { setForceOpenDropdown(null); setForceOpenSubDropdown(null); }}
                              className="w-full text-left flex items-center justify-between px-5 py-3 text-[0.95rem] lg:text-[1rem] text-slate-600 hover:bg-[#EBF1FA] hover:text-[#1e3a8a] transition-colors font-medium border-b border-slate-50 last:border-0 whitespace-normal leading-relaxed relative z-10"
                            >
                              <span>{sub.name}</span>
                              {sub.subDropdown && (
                                <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 ml-2 flex-shrink-0 transition-transform ${forceOpenSubDropdown === sub.name ? 'text-[#1e3a8a]' : 'text-slate-400 -rotate-90'}`} viewBox="0 0 20 20" fill="currentColor">
                                  <path fillRule="evenodd" d="M19.5 8.25l-7.5 7.5-7.5-7.5" clipRule="evenodd" />
                                </svg>
                              )}
                            </Link>

                            {sub.subDropdown && (
                              <div className="hidden lg:block absolute top-0 -right-6 w-8 h-full z-40 bg-transparent pointer-events-auto"></div>
                            )}

                            {sub.subDropdown && (
                              <div className={`absolute top-0 left-[100%] ml-0.5 w-[15rem] lg:w-[17rem] xl:w-[18rem] bg-white border border-slate-100 shadow-xl rounded-2xl transition-all duration-200 z-50 transform py-2 ${
                                forceOpenSubDropdown === sub.name
                                  ? 'opacity-100 visible translate-x-0'
                                  : 'opacity-0 invisible -translate-x-2'
                              }`}>
                                <div className="absolute top-0 -left-4 w-4 h-full bg-transparent pointer-events-auto z-40"></div>

                                {sub.subDropdown.map(nested => (
                                  <div key={nested.name} className="relative group/nested">
                                    <Link 
                                      to={nested.path} 
                                      onClick={() => { setForceOpenDropdown(null); setForceOpenSubDropdown(null); }}
                                      className="block px-5 py-3 text-[0.9rem] lg:text-[0.95rem] text-slate-600 hover:bg-[#EBF1FA] hover:text-[#1e3a8a] transition-colors font-medium whitespace-normal leading-relaxed border-b border-slate-50 last:border-0 relative z-10"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span>{nested.name}</span>
                                        {nested.subDropdown && (
                                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 ml-2 flex-shrink-0 text-slate-400 group-hover/nested:text-[#1e3a8a] -rotate-90 transition-transform" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M19.5 8.25l-7.5 7.5-7.5-7.5" clipRule="evenodd" />
                                          </svg>
                                        )}
                                      </div>
                                    </Link>

                                    {nested.subDropdown && (
                                      <>
                                        {/* เปลี่ยนสะพานจาก left เป็น right */}
                                        <div className="hidden lg:block absolute top-0 -right-6 w-8 h-full z-40 bg-transparent pointer-events-auto"></div>
                                        
                                        {/* เปลี่ยนทิศทางการกางจาก right-[98%] เป็น left-[100%] และเปลี่ยนทิศอนิเมชั่นเป็น -translate-x-2 */}
                                        <div className="absolute top-0 left-[100%] ml-0.5 w-max min-w-[12rem] bg-white border border-slate-100 shadow-xl rounded-2xl transition-all duration-200 z-50 transform py-2 opacity-0 invisible -translate-x-2 group-hover/nested:opacity-100 group-hover/nested:visible group-hover/nested:translate-x-0">
                                          
                                          {/* สะพานดักเมาส์ลากกลับ เปลี่ยนจาก right เป็น left */}
                                          <div className="absolute top-0 -left-4 w-4 h-full bg-transparent pointer-events-auto z-40"></div>
                                          
                                          {nested.subDropdown.map(deepNested => (
                                            <Link 
                                              key={deepNested.name} 
                                              to={deepNested.path} 
                                              onClick={() => { setForceOpenDropdown(null); setForceOpenSubDropdown(null); }}
                                              className="block px-5 py-2.5 text-[0.85rem] lg:text-[0.9rem] text-slate-600 hover:bg-[#EBF1FA] hover:text-[#1e3a8a] transition-colors font-medium whitespace-nowrap border-b border-slate-50 last:border-0 relative z-10"
                                            >
                                              {deepNested.name}
                                            </Link>
                                          ))}
                                        </div>
                                      </>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Search Icon (Desktop: หลังติดต่อเรา) */}
              <Link
                to="/search"
                aria-label={t('nav_search') || 'ค้นหา'}
                title={t('nav_search') || 'ค้นหา'}
                onClick={() => setForceOpenDropdown(null)}
                className={`p-2 rounded-xl transition-colors flex items-center justify-center ml-1 xl:ml-2 ${
                  location.pathname === '/search'
                    ? 'text-primary bg-primary/10'
                    : 'text-dark hover:text-primary hover:bg-slate-100'
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-5 h-5 xl:w-6 xl:h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </Link>
            </div>

            <div className="hidden lg:block w-px h-6 bg-slate-300 mx-2 xl:mx-4"></div>

            {/* Search Icon (Mobile: แสดงบน Navbar เลย) */}
            <Link
              to="/search"
              aria-label={t('nav_search') || 'ค้นหา'}
              title={t('nav_search') || 'ค้นหา'}
              className={`lg:hidden p-1.5 sm:p-2 rounded-xl transition-colors flex items-center justify-center flex-shrink-0 ${
                location.pathname === '/search'
                  ? 'text-primary bg-primary/10'
                  : 'text-primary hover:bg-slate-100'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.2} stroke="currentColor" className="w-6 h-6 sm:w-7 sm:h-7">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
            </Link>

            <div className="flex items-center gap-2">
              {isAuthLoading ? (
                <div className="w-[85px] lg:w-[95px] xl:w-[115px] h-[36px] bg-slate-100 animate-pulse rounded-lg"></div>
              ) : user && userData ? (
                <div className="relative" ref={dropdownRef}>
                  <button 
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="w-10 h-10 bg-primary hover:bg-secondary text-white rounded-full flex items-center justify-center font-bold text-lg shadow-md transition-transform active:scale-95 flex-shrink-0 overflow-hidden cursor-pointer border-2 border-transparent hover:border-blue-200"
                    title={userData.first_name}
                  >
                    {userData.profilepic ? (
                      <img src={userData.profilepic} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      userData.first_name?.[0]
                    )}
                  </button>

                  {isDropdownOpen && (
                    <div className="absolute right-0 mt-3 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 transform transition-all">
                      <div className="px-5 py-4 border-b border-slate-100">
                        <p className="text-[1.15rem] font-bold text-slate-800 leading-tight">
                          {userData.first_name} {userData.last_name}
                        </p>
                        <p className="text-md text-slate-500 mt-1 truncate">
                          {user.email}
                        </p>
                      </div>
                      <div className="py-2">
                        <Link to="/profile" onClick={() => setIsDropdownOpen(false)} className="block px-5 py-3 text-lg font-normal text-dark hover:bg-slate-50 hover:text-primary transition-colors">
                          {t('profile') || 'Profile'}
                        </Link>
                        {['admin', 'co_admin', 'developer'].includes(userData.role.toLowerCase()) && (
                          <Link to="/admin-dashboard" onClick={() => setIsDropdownOpen(false)} className="block px-5 py-3 text-lg font-normal text-dark hover:bg-slate-50 hover:text-primary transition-colors">
                            {t('adminDashboard') || 'Admin Dashboard'}
                          </Link>
                        )}
                        <button onClick={handleLogout} className="w-full text-left px-5 py-3 text-lg font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer">
                          {t('logout') || 'Log Out'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {/* 💡 แสดงปุ่มเต็มใบเฉพาะจอใหญ่ (xl ขึ้นไป) */}
                  <Link
                    to="/login"
                    className="hidden xl:flex bg-primary hover:bg-secondary text-white px-4 py-2 text-[0.95rem] font-bold transition-all active:scale-95 shadow-md shadow-primary/10 rounded-xl cursor-pointer">
                    {t('nav_register') || 'เข้าสู่ระบบ / สมัครสมาชิก'}
                  </Link>
                  {/* 💡 แสดงปุ่มย่อรูปไอคอนในมือถือถึงจอ lg เพื่อประหยัดพื้นที่ */}
                  <Link
                    to="/login"
                    aria-label="Login"
                    className="xl:hidden bg-primary hover:bg-secondary text-white w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center font-bold transition-all active:scale-95 shadow-md shadow-primary/10 rounded-xl cursor-pointer">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5 sm:w-6 sm:h-6">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                    </svg>
                  </Link>
                </>
              )}
            </div>

            <button 
              className="lg:hidden p-1.5 sm:p-2 text-primary hover:bg-slate-100 rounded-lg transition-colors ml-1 sm:ml-2 flex-shrink-0 cursor-pointer"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-7 h-7 sm:w-8 sm:h-8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            </button>
            
          </div>
          
        </div>
      </nav>

      {/* ================= 3. Mobile Sidebar Overlay ================= */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[100] flex lg:hidden">
          <div className="w-[15%] sm:w-1/3 bg-black/40 backdrop-blur-sm relative" onClick={() => setIsMobileMenuOpen(false)}></div>

          <div className="w-[85%] sm:w-2/3 bg-white h-full shadow-2xl flex flex-col relative animate-slide-in-right">
            <button className="w-full flex justify-end px-4 py-4 cursor-pointer" onClick={() => setIsMobileMenuOpen(false)}>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="#0a2558" className="w-8 h-8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            </button>

            {user && userData ? (
              <Link to="/profile" onClick={() => setIsMobileMenuOpen(false)} className="bg-[#e6f0fa] hover:bg-[#d8e8f8] transition-colors px-6 py-6 sm:py-8 flex flex-col gap-2 relative cursor-pointer group">
                <div className="flex items-center gap-4">        
                  <div className="shrink-0 w-12 h-12 sm:w-14 sm:h-14 bg-primary text-white rounded-full flex items-center justify-center font-bold text-xl shadow-sm overflow-hidden group-hover:scale-105 transition-transform">
                    {userData.profilepic ? <img src={userData.profilepic} alt="Profile" className="w-full h-full object-cover" /> : userData.first_name?.[0]}
                  </div>    
                  <div className="flex flex-col flex-1 min-w-0">               
                    <span className="truncate block text-lg sm:text-xl font-bold text-slate-800 leading-tight group-hover:text-primary transition-colors">
                      {userData.first_name} {userData.last_name}
                    </span>                 
                    <span className="truncate block text-sm sm:text-[1.05rem] text-slate-600">{user.email}</span>       
                  </div>
                </div>
              </Link>
            ) : (
               <div className="px-6 py-6 sm:py-8 pt-8 sm:pt-10 flex flex-col gap-4 border-b border-slate-100">
                  <span className="text-lg sm:text-xl font-bold text-slate-800">ยินดีต้อนรับสู่ TReN</span>
                  <Link
                    to="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="bg-primary hover:bg-secondary text-white py-2.5 sm:py-3 rounded-xl font-medium text-base sm:text-lg w-full transition-colors cursor-pointer text-center block">
                    {t('nav_register') || 'สมัครสมาชิก / เข้าสู่ระบบ'}
                  </Link>
               </div>
            )}

            <div className="flex-1 overflow-y-auto py-4 sm:py-6 flex flex-col">
              {menuItems.map((menu) => {
                const isActive = location.pathname === menu.path || (menu.path === '/showcases' && location.pathname.startsWith('/showcases'));
                const isExpanded = expandedMobileMenus.includes(menu.name);

                return (
                  <div key={menu.name} className="flex flex-col">
                    <div className="flex justify-between items-center relative pr-2 sm:pr-4">
                      {menu.dropdown ? (
                        <button onClick={(e) => toggleMobileMenu(menu.name, e)} className={`flex-1 text-left px-6 sm:px-8 py-3 sm:py-3.5 text-base sm:text-[1.15rem] transition-colors cursor-pointer flex items-center gap-2 ${isActive || isExpanded ? 'text-[#0a2558] font-bold' : 'text-slate-800 font-medium hover:bg-slate-50'}`}>
                          {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-10 bg-[#1e3a8a] rounded-r-md"></div>}
                          {menu.name}
                        </button>
                      ) : (
                        <Link to={menu.path} onClick={() => setIsMobileMenuOpen(false)} className={`flex-1 px-6 sm:px-8 py-3 sm:py-3.5 text-base sm:text-[1.15rem] transition-colors flex items-center gap-2 ${isActive ? 'text-[#0a2558] font-bold' : 'text-slate-800 font-medium hover:bg-slate-50'}`}>
                          {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-10 bg-[#1e3a8a] rounded-r-md"></div>}
                          {menu.name}
                        </Link>
                      )}
                      
                      {menu.dropdown && (
                        <button onClick={(e) => toggleMobileMenu(menu.name, e)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg transition-colors z-10 cursor-pointer">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={`w-4 h-4 sm:w-5 sm:h-5 transition-transform ${isExpanded ? 'rotate-180 text-[#1e3a8a]' : ''}`}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                        </button>
                      )}
                    </div>

                    {/* 💡 Mobile Menu: รองรับซับซ้อนหลายชั้น (Nested Dropdown) */}
                    {menu.dropdown && isExpanded && (
                      <div className="bg-slate-50/70 flex flex-col border-y border-slate-100">
                        {menu.dropdown.map((sub, index) => {
                          const isSubExpanded = expandedMobileMenus.includes(sub.name);
                          return (
                            <div key={index} className="flex flex-col">
                              <div className="flex justify-between items-center pr-2 sm:pr-4">
                                {sub.subDropdown ? (
                                  <button onClick={(e) => toggleMobileMenu(sub.name, e)} className="flex-1 text-left pl-10 sm:pl-14 pr-4 py-3 sm:py-3.5 text-sm sm:text-[1.05rem] text-slate-700 hover:text-[#1e3a8a] font-medium transition-colors cursor-pointer whitespace-normal">
                                    {sub.name}
                                  </button>
                                ) : (
                                  <Link to={sub.path} onClick={() => setIsMobileMenuOpen(false)} className="flex-1 pl-10 sm:pl-14 pr-6 sm:pr-8 py-3 sm:py-3.5 text-sm sm:text-[1.05rem] text-slate-700 hover:text-[#1e3a8a] font-medium transition-colors cursor-pointer whitespace-normal">
                                    {sub.name}
                                  </Link>
                                )}
                                {sub.subDropdown && (
                                  <button onClick={(e) => toggleMobileMenu(sub.name, e)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg transition-colors z-10 cursor-pointer flex-shrink-0">
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform ${isSubExpanded ? 'rotate-180 text-[#1e3a8a]' : ''}`}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                                  </button>
                                )}
                              </div>

                              {sub.subDropdown && isSubExpanded && (
                                <div className="bg-slate-100/50 flex flex-col border-y border-slate-100">
                                  {sub.subDropdown.map((nested, nIdx) => {
                                    // 💡 เพิ่มการเช็กสำหรับเมนูชั้นที่ 4 ใน Mobile
                                    const isNestedExpanded = expandedMobileMenus.includes(nested.name);
                                    return (
                                      <div key={nIdx} className="flex flex-col">
                                        <div className="flex justify-between items-center pr-2 sm:pr-4">
                                          {nested.subDropdown ? (
                                            <button onClick={(e) => toggleMobileMenu(nested.name, e)} className="flex-1 text-left pl-14 sm:pl-20 pr-4 py-2.5 sm:py-3 text-[0.85rem] sm:text-[0.95rem] text-slate-600 hover:text-[#1e3a8a] font-normal transition-colors cursor-pointer whitespace-normal">
                                              {nested.name}
                                            </button>
                                          ) : (
                                            <Link to={nested.path} onClick={() => setIsMobileMenuOpen(false)} className="flex-1 pl-14 sm:pl-20 pr-6 sm:pr-8 py-2.5 sm:py-3 text-[0.85rem] sm:text-[0.95rem] text-slate-600 hover:text-[#1e3a8a] font-normal transition-colors cursor-pointer whitespace-normal">
                                              {nested.name}
                                            </Link>
                                          )}
                                          {nested.subDropdown && (
                                            <button onClick={(e) => toggleMobileMenu(nested.name, e)} className="p-2 text-slate-400 hover:bg-slate-200 rounded-lg transition-colors z-10 cursor-pointer flex-shrink-0">
                                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={`w-3 h-3 transition-transform ${isNestedExpanded ? 'rotate-180 text-[#1e3a8a]' : ''}`}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
                                            </button>
                                          )}
                                        </div>

                                        {/* เมนูชั้นที่ 4 (ถ้ามี) */}
                                        {nested.subDropdown && isNestedExpanded && (
                                          <div className="bg-slate-200/40 flex flex-col border-y border-slate-100">
                                            {nested.subDropdown.map((deepNested, dIdx) => (
                                              <Link key={dIdx} to={deepNested.path} onClick={() => setIsMobileMenuOpen(false)} className="pl-18 sm:pl-24 pr-6 sm:pr-8 py-2.5 sm:py-3 text-[0.8rem] sm:text-[0.9rem] text-slate-500 hover:text-[#1e3a8a] font-light transition-colors cursor-pointer whitespace-normal border-b border-slate-100/50 last:border-0">
                                                {deepNested.name}
                                              </Link>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {user && userData && ['admin', 'co-admin', 'developer'].includes(userData.role.toLowerCase()) && (
                <div className="mt-2 border-t border-slate-100 pt-2">
                  <Link to="/admin-dashboard" onClick={() => setIsMobileMenuOpen(false)} className={`relative block px-6 sm:px-8 py-3 sm:py-3.5 text-lg sm:text-xl font-medium transition-colors cursor-pointer ${location.pathname === '/admin-dashboard' ? 'text-[#0a2558] font-semibold' : 'text-slate-800 hover:bg-slate-50'}`}>
                    {location.pathname === '/admin-dashboard' && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-10 bg-[#1e3a8a] rounded-r-md"></div>}
                    {t('adminDashboard') || 'Admin Dashboard'}
                  </Link>
                </div>
              )}
            </div>

            {user && (
              <div className="mt-auto mb-8 sm:mb-10 px-6 sm:px-8 text-center border-t border-slate-100 pt-4 sm:pt-6">
                <button onClick={handleLogout} className="text-lg sm:text-xl font-bold text-red-500 hover:text-red-700 transition-colors py-3 sm:py-4 w-full cursor-pointer">
                  {t('logout') || 'Log Out'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default Navbar