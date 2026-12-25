import { type ReactNode, useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import type { UserRole } from '../../types/user.types';

import type { Notice } from '../../lib/api';

interface MainLayoutProps {
  onNotifications?: (rows: Notice[]) => void;
  children: ReactNode;
  userRole: UserRole;
}

const SIDEBAR_STORAGE_KEY = 'emaar:sidebar-collapsed';

export default function MainLayout({ children, userRole, onNotifications }: MainLayoutProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  });
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  /* Start every layout mount at the top and disable browser scroll restoration */
  useEffect(() => {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }

    if (window.location.hash === '#main-content') {
      history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}`,
      );
    }

    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant' as ScrollBehavior,
    });
  }, []);

  /* Persist */
  useEffect(() => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  }, [collapsed]);

  /* Scroll-to-top */
  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Mobile drawer scroll lock */
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  /* Keyboard */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <div className="emaar-shell flex min-h-screen" dir="rtl">
      {/* Background decorative */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 right-1/4 h-[500px] w-[500px] rounded-full bg-[#E8B67A]/10 blur-3xl" />
        <div className="absolute -bottom-40 left-1/4 h-[500px] w-[500px] rounded-full bg-[#8B4513]/8 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, #6B3A1F 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        />
      </div>

      {/* Skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:right-4 focus:z-[100] focus:rounded-lg focus:bg-[#6B3A1F] focus:px-4 focus:py-2 focus:text-white focus:shadow-lg"
      >
        تخطَّ إلى المحتوى الرئيسي
      </a>

      {/* ========== Desktop Sidebar — sticky ========== */}
      <div className="hidden lg:block">
        <Sidebar
          userRole={userRole}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
        />
      </div>

      {/* ========== Mobile drawer ========== */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 32 }}
              className="fixed inset-y-0 right-0 z-50 w-[280px] lg:hidden"
              aria-label="القائمة الجانبية"
            >
              <Sidebar
                userRole={userRole}
                collapsed={false}
                onCloseMobile={() => setMobileOpen(false)}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ========== Main column ========== */}
      <div
        className={`flex min-h-screen min-w-0 flex-1 flex-col transition-[padding-right] duration-300 ${
          collapsed ? 'lg:pr-[84px]' : 'lg:pr-[272px]'
        }`}
      >
        <Topbar onNotifications={onNotifications} onOpenMobileMenu={() => setMobileOpen(true)} />
        <main
          id="main-content"
          className="emaar-content flex-1 !pt-[78px] max-lg:!pt-[68px]"
          tabIndex={-1}
        >
          {children}
        </main>
      </div>

      {/* Scroll-to-top FAB */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            onClick={scrollToTop}
            className="group fixed bottom-6 left-6 z-30 grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-[#6B3A1F] to-[#B87333] text-white shadow-lg shadow-[#6B3A1F]/30 transition-shadow hover:shadow-xl"
            aria-label="العودة إلى الأعلى"
            whileHover={shouldReduceMotion ? undefined : { scale: 1.08 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
          >
            <ArrowUp className="h-5 w-5" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Collapse styles */}
      <style>{`
        .emaar-shell.sidebar-collapsed .sidebar-brand-copy,
        .emaar-shell.sidebar-collapsed .sidebar-section-label,
        .emaar-shell.sidebar-collapsed .sidebar-link span:not([role="tooltip"]),
        .emaar-shell.sidebar-collapsed .sidebar-footer > *:not(button) {
          display: none;
        }
        .emaar-shell.sidebar-collapsed .sidebar-brand {
          justify-content: center;
          padding-inline: 0;
        }
        .emaar-shell.sidebar-collapsed .sidebar-link {
          justify-content: center;
          padding-inline: 0;
        }
        #main-content:focus {
          outline: none;
        }
      `}</style>
    </div>
  );
}