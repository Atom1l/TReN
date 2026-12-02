import { useEffect, useRef, useState } from 'react';

export type AlertType = 'success' | 'error' | 'warning' | 'info';

interface AlertBoxProps {
  type: AlertType;
  message: string;
  title?: string;
  onClose?: () => void;
  /** ปิดเองอัตโนมัติ (ms) ถ้าเป็น 0 หรือไม่ใส่ จะไม่ปิดเอง */
  autoCloseMs?: number;
  className?: string;
}

const STYLES: Record<
  AlertType,
  { box: string; icon: string; title: string; bar: string; path: string }
> = {
  success: {
    box: 'bg-emerald-50 border-emerald-200',
    icon: 'bg-emerald-500',
    title: 'text-emerald-800',
    bar: 'bg-emerald-400',
    path: 'm4.5 12.75 6 6 9-13.5',
  },
  error: {
    box: 'bg-red-50 border-red-200',
    icon: 'bg-red-500',
    title: 'text-red-800',
    bar: 'bg-red-400',
    path: 'M6 18 18 6M6 6l12 12',
  },
  warning: {
    box: 'bg-amber-50 border-amber-200',
    icon: 'bg-amber-500',
    title: 'text-amber-800',
    bar: 'bg-amber-400',
    path: 'M12 9v3.75m0 3.75h.008v.008H12v-.008Z',
  },
  info: {
    box: 'bg-primary/5 border-primary/20',
    icon: 'bg-primary',
    title: 'text-primary',
    bar: 'bg-primary/60',
    path: 'M12 11.25v5.25m0-8.25h.008v.008H12V8.25Z',
  },
};

export default function AlertBox({
  type,
  message,
  title,
  onClose,
  autoCloseMs = 0,
  className = '',
}: AlertBoxProps) {
  const s = STYLES[type];
  const [visible, setVisible] = useState(false); // ใช้ทำ animation ตอนโผล่
  const [barStarted, setBarStarted] = useState(false);

  // เก็บ onClose ไว้ใน ref กัน timer รีเซ็ตทุกครั้งที่หน้าแม่ re-render
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setVisible(true);
      setBarStarted(true);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!autoCloseMs) return;
    const timer = setTimeout(() => closeRef.current?.(), autoCloseMs);
    return () => clearTimeout(timer);
  }, [autoCloseMs]);

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`relative overflow-hidden border rounded-2xl shadow-md px-4 py-3.5 flex items-start gap-3 transition-all duration-300 ${s.box} ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
      } ${className}`}
    >
      {/* ไอคอน */}
      <div className={`${s.icon} text-white w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-sm`}>
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d={s.path} />
        </svg>
      </div>

      {/* ข้อความ */}
      <div className="flex-1 min-w-0 pt-0.5">
        {title && <p className={`font-bold text-md md:text-lg leading-tight ${s.title}`}>{title}</p>}
        <p className="text-slate-600 text-md md:text-lg break-words">{message}</p>
      </div>

      {/* ปุ่มปิด */}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="text-slate-400 hover:text-slate-700 transition-colors cursor-pointer shrink-0 p-1 -mr-1"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      )}

      {/* แถบนับเวลาถอยหลัง */}
      {autoCloseMs > 0 && (
        <div
          className={`absolute bottom-0 left-0 h-1 ${s.bar}`}
          style={{
            width: barStarted ? '0%' : '100%',
            transition: `width ${autoCloseMs}ms linear`,
          }}
        />
      )}
    </div>
  );
}