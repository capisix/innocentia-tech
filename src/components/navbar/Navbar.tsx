"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Globe, Menu, X, ArrowRight, Lock } from "../../lib/icons";
import AuthLoginModal, { RoleType } from "../portal/AuthLoginModal";

interface NavbarProps {
  onOpenProjectModal?: () => void;
}

export default function Navbar({ onOpenProjectModal }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { name: "Inicio", icon: "🏠", href: "/" },
    { name: "Restaurantes", icon: "🍽️", href: "/restaurantes", badge: "POS" },
    { name: "Branding", icon: "🎨", href: "/branding", badge: "Sofía" },
    { name: "Campañas", icon: "📈", href: "/marketing", badge: "Growth" },
    { name: "Proyectos", icon: "🚀", href: "/proyectos" },
    { name: "Blog & Precios", icon: "📰", href: "/blog" },
    { name: "FAQ", icon: "💬", href: "/faq" },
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
            ? "bg-[#040407]/90 backdrop-blur-2xl border-b border-white/10 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.8)]"
            : "bg-transparent py-4 sm:py-5"
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-6 sm:px-8 flex items-center justify-between">
          {/* Official Innocentia Logo */}
          <Link href="/" className="flex items-center group cursor-pointer">
            <img
              src="/images/logo_official_header.png?v=20"
              alt="INNOCENTIA TECH"
              className="h-10 sm:h-12 w-auto max-w-[200px] sm:max-w-[240px] object-contain filter drop-shadow-[0_0_12px_rgba(255,56,88,0.4)] group-hover:scale-105 transition-transform duration-300"
            />
          </Link>

          {/* Clean Navigation Menu with Icons on ALL items */}
          <nav className="hidden lg:flex items-center gap-3.5 xl:gap-5">
            {navLinks.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== "/" && pathname?.startsWith(link.href));

              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`relative text-xs sm:text-sm font-medium transition-all tracking-wide py-1.5 whitespace-nowrap flex items-center gap-1.5 ${
                    isActive
                      ? "text-white font-bold drop-shadow-[0_0_10px_#FF3858]"
                      : "text-gray-300 hover:text-white"
                  }`}
                >
                  <span className="text-sm">{link.icon}</span>
                  <span>{link.name}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#FF3858] to-[#FF7A00] rounded-full shadow-[0_0_10px_#FF3858]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* CTA Buttons: INGRESAR & Crear Proyecto */}
          <div className="hidden lg:flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/20 hover:border-[#00D1FF] text-xs font-black text-white uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 shadow-[0_0_15px_rgba(0,209,255,0.15)] hover:scale-105"
            >
              <Lock className="w-3.5 h-3.5 text-[#00D1FF]" />
              <span>INGRESAR</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#00D1FF] animate-pulse" />
            </button>

            <button
              type="button"
              onClick={handleCreateProject}
              className="px-5 py-2 rounded-full bg-gradient-to-r from-[#FF3858] to-[#FF7A00] hover:from-[#FF4D6D] hover:to-[#FF8800] text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all shadow-[0_0_20px_rgba(255,56,88,0.4)] hover:scale-105 cursor-pointer"
            >
              <span>Crear Proyecto</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/15 text-xs font-semibold text-gray-300">
              <Globe className="w-3.5 h-3.5 text-[#00D1FF]" />
              <span>ES</span>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex lg:hidden items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-black text-white uppercase flex items-center gap-1.5"
            >
              <Lock className="w-3 h-3 text-[#00D1FF]" />
              <span>Ingresar</span>
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-white/5 border border-white/10 text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#07070D]/95 border-b border-white/10 p-6 space-y-4 backdrop-blur-2xl animate-in slide-in-from-top duration-200">
            <nav className="flex flex-col space-y-3">
              {navLinks.map((link) => {
                const isActive =
                  pathname === link.href ||
                  (link.href !== "/" && pathname?.startsWith(link.href));

                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`text-sm font-semibold py-1 flex items-center justify-between transition-colors ${
                      isActive ? "text-white font-bold" : "text-gray-300 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-base">{link.icon}</span>
                      <span>{link.name}</span>
                    </div>
                    <ArrowRight className={`w-3.5 h-3.5 ${isActive ? "text-[#FF3858]" : "text-gray-500"}`} />
                  </Link>
                );
              })}
            </nav>
            <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setIsAuthModalOpen(true);
                }}
                className="w-full py-3 rounded-full bg-white/10 border border-white/20 text-white font-bold text-xs uppercase flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4 text-[#00D1FF]" />
                <span>Ingresar al Portal (Roles)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleCreateProject();
                }}
                className="w-full py-3 rounded-full bg-gradient-to-r from-[#FF3858] to-[#FF7A00] text-white font-bold text-xs uppercase flex items-center justify-center gap-2"
              >
                <span>Crear Proyecto</span>
                <ArrowRight className="w-4 h-4" />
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
