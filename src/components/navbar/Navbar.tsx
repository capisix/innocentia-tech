"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Menu, X, ArrowRight, Lock } from "../../lib/icons";
import AuthLoginModal from "../portal/AuthLoginModal";

interface NavbarProps {
  onOpenProjectModal?: () => void;
}

export default function Navbar({ onOpenProjectModal }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const handleScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 24);
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        setScrollPct(Math.min(100, Math.max(0, (y / maxScroll) * 100)));
      });
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const navLinks = [
    { name: "Inicio", href: "/" },
    { name: "Restaurantes", href: "/restaurantes", badge: "POS" },
    { name: "Branding", href: "/branding" },
    { name: "Campañas", href: "/marketing" },
    { name: "Proyectos", href: "/proyectos" },
    { name: "Blog", href: "/blog" },
    { name: "FAQ", href: "/faq" },
  ];

  const handleCreateProject = () => {
    if (onOpenProjectModal) {
      onOpenProjectModal();
    } else {
      router.push("/crear-proyecto");
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-[#05070B]/88 backdrop-blur-2xl border-b border-white/[0.08] py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.65)]"
            : "bg-[#05070B]/55 backdrop-blur-xl border-b border-white/[0.05] py-3.5"
        }`}
      >
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 flex items-center justify-between gap-4">
          {/* Official Innocentia Logo */}
          <Link href="/" className="flex items-center gap-3 py-0.5 group cursor-pointer shrink-0 overflow-visible">
            <img
              src="/images/logo_official_header.png?v=20"
              alt="INNOCENTIA TECH"
              className="h-9 sm:h-11 w-auto max-w-[190px] sm:max-w-[220px] object-contain filter drop-shadow-[0_0_10px_rgba(255,56,88,0.28)] group-hover:scale-[1.03] transition-transform duration-300"
            />
          </Link>

          {/* Architectural Center Navigation */}
          <nav className="hidden lg:flex items-center gap-1 px-2 py-1 rounded-full bg-white/[0.03] border border-white/[0.07]">
            {navLinks.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== "/" && pathname?.startsWith(link.href));

              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`relative px-3.5 py-1.5 rounded-full text-xs font-medium tracking-wide whitespace-nowrap flex items-center gap-1.5 transition-all duration-200 ${
                    isActive
                      ? "bg-white/[0.1] text-white font-semibold"
                      : "text-slate-300 hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  <span>{link.name}</span>
                  {link.badge && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold tracking-wider bg-[#FF3858]/20 text-[#FF8AA0] border border-[#FF3858]/30">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Action Controls */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="px-4 py-2 rounded-full bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.12] hover:border-[#00E5FF]/50 text-[11px] font-mono font-semibold text-slate-200 hover:text-white uppercase tracking-[0.14em] transition-all cursor-pointer flex items-center gap-2"
            >
              <Lock className="w-3.5 h-3.5 text-[#00E5FF]" />
              <span>Portal</span>
            </button>

            <button
              type="button"
              onClick={handleCreateProject}
              className="shimmer-sweep px-5 py-2 rounded-full bg-white hover:bg-slate-100 text-[#05070B] font-mono font-bold text-[11px] uppercase tracking-[0.14em] flex items-center gap-2 transition-all shadow-[0_0_24px_rgba(255,255,255,0.16)] cursor-pointer"
            >
              <span>Crear Proyecto</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mobile Menu Trigger */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/15 text-[10px] font-mono font-bold text-white uppercase tracking-wider flex items-center gap-1.5"
            >
              <Lock className="w-3 h-3 text-[#00E5FF]" />
              <span>Portal</span>
            </button>
            <button
              type="button"
              aria-label="Menú"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-white/[0.05] border border-white/10 text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Ultra-thin Dual-Core Scroll Progress Hairline */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-transparent overflow-hidden pointer-events-none"
        >
          <div
            className="h-full origin-left transition-transform duration-100 ease-out"
            style={{
              transform: `scaleX(${scrollPct / 100})`,
              background:
                "linear-gradient(90deg, #FF3858 0%, #A855F7 45%, #00E5FF 80%, #18E6CC 100%)",
            }}
          />
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#070A10]/96 border-b border-white/10 px-6 py-6 space-y-5 backdrop-blur-2xl">
            <nav className="flex flex-col divide-y divide-white/[0.06]">
              {navLinks.map((link) => {
                const isActive =
                  pathname === link.href ||
                  (link.href !== "/" && pathname?.startsWith(link.href));

                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`text-sm font-medium py-3 flex items-center justify-between transition-colors ${
                      isActive ? "text-white font-semibold" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span>{link.name}</span>
                      {link.badge && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-[#FF3858]/20 text-[#FF8AA0] border border-[#FF3858]/30">
                          {link.badge}
                        </span>
                      )}
                    </div>
                    <ArrowRight
                      className={`w-3.5 h-3.5 ${
                        isActive ? "text-[#00E5FF]" : "text-slate-600"
                      }`}
                    />
                  </Link>
                );
              })}
            </nav>
            <div className="pt-2 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsAuthModalOpen(true);
                }}
                className="w-full py-3 rounded-xl bg-white/[0.06] border border-white/15 text-white font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <Lock className="w-3.5 h-3.5 text-[#00E5FF]" />
                <span>Ingresar al Portal</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleCreateProject();
                }}
                className="w-full py-3 rounded-xl bg-white text-[#05070B] font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2"
              >
                <span>Crear Proyecto</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Role-Based Authentication Modal */}
      <AuthLoginModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onSelectRole={(role, user) => {
          setIsAuthModalOpen(false);
          if (user?.id === "usr_client_eduardo" || user?.email?.includes("openhouse")) {
            router.push("/portal?user=eduardo");
          } else if (role) {
            router.push(`/portal?role=${role}`);
          } else {
            router.push("/portal");
          }
        }}
      />
    </>
  );
}
