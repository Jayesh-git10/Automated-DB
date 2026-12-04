'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LogOut,
  User,
  LayoutGrid,
  PlusCircle,
  History,
  ArrowUpRight,
  LogIn,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import {
  AUTH_CHANGE_EVENT,
  AuthUser,
  clearAuth,
  getStoredUser,
} from '@/lib/auth';
import { BrandLogo } from '@/components/BrandLogo';

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => setUser(getStoredUser());
    sync();
    window.addEventListener(AUTH_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(AUTH_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  function handleLogout() {
    clearAuth();
    setMenuOpen(false);
    setMobileNavOpen(false);
    router.push('/login');
  }

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'User';
  const initial = firstName.charAt(0).toUpperCase();

  const authLinks = [
    { href: '/', label: 'Dashboard', icon: LayoutGrid },
    { href: '/projects/new', label: 'New Schema', icon: PlusCircle },
    { href: '/migrations', label: 'Migrations', icon: History },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#2E362E] bg-[#1B1F1C]/88 backdrop-blur-xl">
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-50"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(198,242,119,0.45) 50%, transparent 100%)',
        }}
      />

      <div className="mx-auto flex h-14 max-w-[1520px] items-center justify-between gap-2 px-3 sm:h-16 sm:px-6">
        {/* Left: Striped Isometric Cube Brand Mark + AutoDB Lockup */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-[#E8E9DF]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#313931] bg-[#171A18] p-1 shadow-inner transition duration-300 group-hover:border-[#C6F277]/60 group-hover:shadow-[0_0_18px_rgba(198,242,119,0.22)] sm:h-9 sm:w-9 sm:p-1.5">
            <BrandLogo size={20} />
          </span>
          <span className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-tight transition group-hover:text-[#C6F277] sm:text-[15px]">
              AutoDB
            </span>
            <span className="hidden rounded-md border border-[#313931] bg-[#252B25] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-[#C6F277] sm:inline">
              Studio
            </span>
          </span>
        </Link>

        {/* Right: Desktop Navigation Rail + Responsive Account/Auth */}
        <div ref={menuRef} className="relative flex items-center gap-2 sm:gap-4">
          {user ? (
            <>
              <nav className="hidden items-center gap-1 rounded-xl border border-[#2E362E] bg-[#171A18]/90 p-1 shadow-inner md:flex">
                {authLinks.map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'text-[#C6F277]'
                          : 'text-[#929A8E] hover:text-[#E8E9DF]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="nav-active-pill"
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 30,
                          }}
                          className="absolute inset-0 rounded-lg border border-[#3A443A] bg-[#252B25] shadow-sm"
                        />
                      )}
                      <Icon className="relative z-10 h-3.5 w-3.5" />
                      <span className="relative z-10">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="hidden h-5 w-px bg-[#2E362E] md:block" />

              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-label="Account menu"
                className="group flex cursor-pointer items-center gap-2 rounded-xl border border-[#2E362E] bg-[#252B25]/80 py-1 pl-2.5 pr-1 transition hover:border-[#C6F277]/45 hover:bg-[#252B25] sm:gap-2.5 sm:pl-3"
              >
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#E8E9DF] sm:text-[13px]">
                  <User className="h-3.5 w-3.5 shrink-0 text-[#C6F277]" />
                  <span className="max-w-[84px] truncate sm:max-w-none">
                    Hi, {firstName}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-[#929A8E] transition-transform duration-200 ${
                      menuOpen ? 'rotate-180 text-[#C6F277]' : ''
                    }`}
                  />
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#C6F277] to-[#8EC449] text-xs font-bold text-[#171A18] shadow-[0_0_14px_rgba(198,242,119,0.28)] transition group-hover:scale-105 sm:h-8 sm:w-8">
                  {initial}
                </span>
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-[calc(100%+10px)] w-52 overflow-hidden rounded-xl border border-[#353E35] bg-[#252B25] p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.55)]"
                  >
                    <div className="flex items-center justify-between border-b border-[#313931] px-3 py-2.5">
                      <span className="truncate pr-2 text-xs font-semibold text-[#E8E9DF]">
                        {user.name}
                      </span>
                      <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] text-[#C6F277]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#C6F277]" />
                        Online
                      </span>
                    </div>
                    <div className="mt-1 space-y-0.5 text-xs">
                      {authLinks.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-[#E8E9DF]/85 transition hover:bg-[#171A18] hover:text-[#C6F277]"
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {item.label}
                          </Link>
                        );
                      })}
                      <div className="my-1 h-px bg-[#313931]" />
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-red-300 transition hover:bg-red-500/15"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Log out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          ) : (
            <div className="flex items-center gap-2 text-xs font-medium sm:gap-3">
              <div className="hidden items-center gap-1 rounded-xl border border-[#2E362E] bg-[#171A18]/90 p-1 md:flex">
                <Link
                  href="/"
                  className={`rounded-lg px-3 py-1.5 transition ${
                    pathname === '/'
                      ? 'bg-[#252B25] text-[#C6F277]'
                      : 'text-[#929A8E] hover:text-[#E8E9DF]'
                  }`}
                >
                  Overview
                </Link>
                <Link
                  href="/#workflow"
                  className="rounded-lg px-3 py-1.5 text-[#929A8E] transition hover:text-[#E8E9DF]"
                >
                  Workflow
                </Link>
              </div>
              <Link
                href="/login"
                className="hidden items-center gap-1.5 rounded-xl border border-[#353E35] bg-[#252B25] px-3.5 py-2 text-[#E8E9DF] transition hover:border-[#C6F277]/50 hover:text-[#C6F277] sm:flex"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Login</span>
              </Link>
              <Link
                href="/register"
                className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#C6F277] to-[#A7E248] px-3 py-1.5 font-semibold text-[#171A18] shadow-[0_0_20px_rgba(198,242,119,0.22)] transition hover:brightness-105 sm:gap-1.5 sm:px-4 sm:py-2"
              >
                <span>Get Started</span>
                <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.3]" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileNavOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#353E35] bg-[#252B25] text-[#E8E9DF] md:hidden"
              >
                {mobileNavOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Drawer for Signed-Out Navigation */}
      <AnimatePresence>
        {!user && mobileNavOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-[#2E362E] bg-[#1E231F] md:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-3 text-sm font-medium">
              <Link
                href="/"
                className="rounded-lg px-3 py-2 text-[#E8E9DF] hover:bg-[#252B25] hover:text-[#C6F277]"
              >
                Overview
              </Link>
              <Link
                href="/#workflow"
                className="rounded-lg px-3 py-2 text-[#929A8E] hover:bg-[#252B25] hover:text-[#E8E9DF]"
              >
                Workflow
              </Link>
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-[#E8E9DF] hover:bg-[#252B25] hover:text-[#C6F277]"
              >
                Login
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
