"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import PixelMatrixCurtain from "../common/PixelMatrixCurtain";
import { ArrowRight, CheckCircle2, Sparkles } from "../../lib/icons";

interface InnocentiaAuditShowcaseProps {
  onOpenProjectModal?: () => void;
}

interface AuditRow {
  label: string;
  riskLeft: string;
  riskRight: string;
  verifiedLeft: string;
  verifiedRight: string;
  unlockStage: 1 | 2 | 3;
  accent: "sofia" | "ivan" | "emerald";
}

const AUDIT_ROWS: AuditRow[] = [
  {
    label: "IDENTIDAD & UX",
    riskLeft: "SIN SISTEMA",
    riskRight: "GENÉRICO",
    verifiedLeft: "BRANDING 360°",
    verifiedRight: "60 FPS · SOFÍA",
    unlockStage: 1,
    accent: "sofia",
  },
  {
    label: "ARQUITECTURA",
    riskLeft: "PLANTILLA",
    riskRight: "SIN ESCALA",
    verifiedLeft: "NEXT.JS EDGE",
    verifiedRight: "SLA 99.9% · IVÁN",
    unlockStage: 1,
    accent: "ivan",
  },
  {
    label: "VENTAS & PAGOS",
    riskLeft: "INTERMEDIARIOS",
    riskRight: "30% COMISIÓN",
    verifiedLeft: "STRIPE / SPEI",
    verifiedRight: "0% COMISIÓN",
    unlockStage: 2,
    accent: "emerald",
  },
  {
    label: "IA & OPERACIÓN",
    riskLeft: "MANUAL",
    riskRight: "SIN BOTS",
    verifiedLeft: "AGENTES IA",
    verifiedRight: "AUTOMATIZADO",
    unlockStage: 2,
    accent: "ivan",
  },
  {
    label: "CÓDIGO FUENTE",
    riskLeft: "SIN ACCESO",
    riskRight: "DEPENDENCIA",
    verifiedLeft: "100% PROPIO",
    verifiedRight: "REPO GIT · TUYO",
    unlockStage: 3,
    accent: "emerald",
  },
  {
    label: "ECOSISTEMA",
    riskLeft: "HERRAMIENTAS",
    riskRight: "AISLADAS",
    verifiedLeft: "UN SOLO NÚCLEO",
    verifiedRight: "EN VIVO 24/7",
    unlockStage: 3,
    accent: "emerald",
  },
];

const NARRATIVE_STEPS = [
  {
    stage: 1,
    eyebrow: "01 · IDENTIDAD & EXPERIENCIA · SOFÍA",
    title: "Marcas e interfaces diseñadas para conectar y vender",
    body: "Cada punto de contacto nace con dirección de arte, psicología visual y microinteracciones a 60 FPS. Hacemos que tu negocio proyecte autoridad y confianza desde el primer segundo.",
    metric: "Identidad visual + Design System a 60 FPS",
  },
  {
    stage: 2,
    eyebrow: "02 · ESTRATEGIA & INGENIERÍA · IVÁN",
    title: "Sistemas propios que automatizan tu operación",
    body: "Conectamos plataformas web, cobros directos con Stripe/SPEI, CRM y agentes de Inteligencia Artificial para multiplicar ventas y eliminar horas de trabajo manual.",
    metric: "Cobros directos 0% comisión + IA integrada",
  },
  {
    stage: 3,
    eyebrow: "03 · ECOSISTEMA DIGITAL · INNOCENTIA",
    title: "Creatividad, estrategia e ingeniería en un mismo núcleo",
    body: "Desde tu sitio público editorial hasta tu WebApp privada, POS o app móvil iOS/Android. Código 100% tuyo, arquitectura lista para crecer y acompañamiento directo.",
    metric: "Propiedad intelectual 100% · Operación 24/7",
  },
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export default function InnocentiaAuditShowcase({
  onOpenProjectModal,
}: InnocentiaAuditShowcaseProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef(0);
  const smoothRef = useRef(0);
  const animRunningRef = useRef(false);
  const [progress, setProgress] = useState(0);
  const [mobileStage, setMobileStage] = useState<0 | 1 | 2 | 3>(3);

  // Desktop-only scroll listener: on-demand rAF loop (stops completely when settled -> 0% idle CPU!)
  useEffect(() => {
    let rafId = 0;

    const tick = () => {
      const diff = targetRef.current - smoothRef.current;
      if (Math.abs(diff) > 0.0008) {
        smoothRef.current += diff * 0.16;
        setProgress(smoothRef.current);
        rafId = requestAnimationFrame(tick);
      } else {
        smoothRef.current = targetRef.current;
        setProgress(smoothRef.current);
        animRunningRef.current = false;
      }
    };

    const onScroll = () => {
      if (window.innerWidth < 1024) return;
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const scrolled = Math.max(0, Math.min(totalScrollable, -rect.top));
      targetRef.current = scrolled / totalScrollable;

      if (!animRunningRef.current) {
        animRunningRef.current = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      cancelAnimationFrame(rafId);
      animRunningRef.current = false;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Desktop continuous choreography curves
  const glideT = smoothstep(0.14, 0.30, progress);
  const introOpacity = 1 - smoothstep(0.12, 0.23, progress);
  const topHeaderOpacity = smoothstep(0.20, 0.30, progress);
  const narrativeOpacity = smoothstep(0.24, 0.33, progress);
  const dissolveProgress = smoothstep(0.54, 0.92, progress);
  const isDarkPhase = dissolveProgress > 0.42;

  const stage: 0 | 1 | 2 | 3 =
    progress < 0.24 ? 0 : progress < 0.46 ? 1 : progress < 0.68 ? 2 : 3;

  const activeNarrativeIdx = stage <= 1 ? 0 : stage === 2 ? 1 : 2;
  const cardSlideXPercent = (1 - glideT) * 73;

  const jumpToProgress = (targetP: number) => {
    const el = trackRef.current;
    if (!el) return;
    const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const elTop = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: elTop + totalScrollable * targetP,
      behavior: "smooth",
    });
  };

  const getLevelLabel = (s: 0 | 1 | 2 | 3) =>
    s === 0
      ? "MODELO TRADICIONAL"
      : s === 1
      ? "NIVEL 01 · SOFÍA UX"
      : s === 2
      ? "NIVEL 02 · IVÁN CLOUD"
      : "NIVEL 03 · ECOSISTEMA 360°";

  const mobileActiveNarrative =
    mobileStage === 0 ? null : NARRATIVE_STEPS[mobileStage - 1];

  return (
    <section id="estandar-innocentia" className="relative z-10 bg-transparent">
      {/* ===================================================================== */}
      {/* VERSIÓN MÓVIL (< 1024px): 100% FLUIDA A 60 FPS, SIN STICKY TRABADO    */}
      {/* ===================================================================== */}
      <div className="block lg:hidden px-4 sm:px-6 py-14">
        <div className="relative rounded-[24px] overflow-hidden border border-white/[0.12] bg-[#070B14]/88 shadow-[0_24px_60px_rgba(0,0,0,0.6)] p-5 sm:p-7 space-y-6 text-left">
          {/* Subtle Top Dual-Core Accent Line */}
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-[#FF3858]/70 via-[#00E5FF]/80 to-[#18E6CC]/70"
          />

          {/* Eyebrow + Headline */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-[10px] font-mono font-semibold tracking-[0.2em] uppercase text-[#00E5FF]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]" />
              <span>INNOCENTIA TECH · INGENIERÍA DIGITAL</span>
            </div>
            <h2 className="font-editorial text-3xl sm:text-4xl text-white leading-[1.06] tracking-tight">
              No desarrollamos tecnología por desarrollar.{" "}
              <span className="block mt-1 italic bg-gradient-to-r from-[#00E5FF] via-[#18E6CC] to-[#FF3858] bg-clip-text text-transparent">
                Construimos soluciones que transforman negocios.
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Toca cada nivel para ver cómo evolucionamos tu operación de herramientas aisladas a un ecosistema 360°.
            </p>
          </div>

          {/* Interactive Stage Switcher Pills (Zero Scroll Lag!) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 0 as const, label: "00 Tradicional" },
              { id: 1 as const, label: "01 Sofía UX" },
              { id: 2 as const, label: "02 Iván Cloud" },
              { id: 3 as const, label: "03 Full 360°" },
            ].map((item) => {
              const active = mobileStage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMobileStage(item.id)}
                  className={`px-3 py-2 rounded-xl text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                    active
                      ? "bg-white text-[#05070B] border-white"
                      : "bg-white/[0.04] text-slate-300 border-white/[0.1] hover:border-white/25"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Record Card (Compacta, nítida, nunca se corta) */}
          <div className="rounded-2xl bg-[#04070E]/90 border border-white/[0.12] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2 h-2 rounded-full ${
                    mobileStage === 0
                      ? "bg-rose-400"
                      : mobileStage === 1
                      ? "bg-[#FF3858]"
                      : mobileStage === 2
                      ? "bg-[#00E5FF]"
                      : "bg-emerald-400"
                  }`}
                />
                <span className="text-[10px] font-mono font-bold tracking-[0.14em] uppercase text-slate-200">
                  INNOCENTIA RECORD
                </span>
              </div>
              <span
                className={`text-[9px] font-mono font-bold tracking-[0.12em] uppercase px-2 py-0.5 rounded border ${
                  mobileStage === 0
                    ? "bg-rose-500/15 border-rose-400/35 text-rose-300"
                    : "bg-emerald-500/15 border-emerald-400/35 text-emerald-300"
                }`}
              >
                {getLevelLabel(mobileStage)}
              </span>
            </div>

            <div className="space-y-1.5">
              {AUDIT_ROWS.map((row) => {
                const isVerified = mobileStage >= row.unlockStage;
                return (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06]"
                  >
                    <span className="text-[10px] font-mono font-semibold text-slate-300 uppercase">
                      {row.label}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isVerified ? (
                        <>
                          <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-400/15 border border-emerald-400/35 text-emerald-300">
                            {row.verifiedRight}
                          </span>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        </>
                      ) : (
                        <>
                          <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-rose-500/15 border border-rose-400/35 text-rose-300">
                            {row.riskRight}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dynamic Narrative Card Below (Zero Clipping!) */}
          {mobileActiveNarrative ? (
            <div className="rounded-2xl bg-white/[0.03] border border-white/[0.09] p-4 space-y-2.5">
              <span className="text-[10px] font-mono font-bold tracking-[0.18em] uppercase text-[#18E6CC] block">
                {mobileActiveNarrative.eyebrow}
              </span>
              <h3 className="font-editorial text-2xl text-white leading-tight">
                {mobileActiveNarrative.title}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {mobileActiveNarrative.body}
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-[10px] font-mono text-emerald-300">
                <Sparkles className="w-3 h-3 text-[#00E5FF]" />
                <span>{mobileActiveNarrative.metric}</span>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-rose-500/[0.06] border border-rose-400/25 p-4 space-y-1.5">
              <span className="text-[10px] font-mono font-bold tracking-[0.18em] uppercase text-rose-300 block">
                ENFOQUE TRADICIONAL · HERRAMIENTAS AISLADAS
              </span>
              <p className="text-xs text-slate-300 leading-relaxed">
                Desde la identidad de tu marca hasta la automatización de toda tu operación: conectamos creatividad, estrategia e ingeniería en un mismo ecosistema.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* VERSIÓN ESCRITORIO (>= 1024px): COREOGRAFÍA STICKY + PIXEL-MATRIX     */}
      {/* ===================================================================== */}
      <div ref={trackRef} className="hidden lg:block relative w-full h-[440vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden bg-transparent flex items-stretch pt-[76px] pb-5 px-6 xl:px-10">
          {/* Cuadro contenedor de cristal apenas visible sobre las estrellas */}
          <div
            className={`relative w-full max-w-[1280px] mx-auto rounded-[28px] overflow-hidden backdrop-blur-md border transition-colors duration-500 flex flex-col justify-between ${
              isDarkPhase
                ? "border-cyan-400/20 shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
                : "border-white/[0.11] shadow-[0_24px_80px_rgba(0,0,0,0.35)]"
            }`}
          >
            {/* PIXEL-MATRIX DISSOLVE CURTAIN */}
            <div className="pointer-events-none absolute inset-0 z-10">
              <PixelMatrixCurtain
                progress={dissolveProgress}
                lightColor="rgba(255, 255, 255, 0.055)"
                darkColor="rgba(5, 9, 16, 0.44)"
              />
            </div>

            {/* Sutil retícula arquitectónica */}
            <div className="pointer-events-none absolute inset-0 z-[11] hairline-grid opacity-55" />

            {/* Destello sutil Dual Core */}
            <div
              className="pointer-events-none absolute inset-0 z-[11] transition-opacity duration-500"
              style={{
                background: isDarkPhase
                  ? "radial-gradient(circle at 18% 20%, rgba(0, 229, 255, 0.10), transparent 45%), radial-gradient(circle at 86% 80%, rgba(255, 56, 88, 0.08), transparent 46%)"
                  : "radial-gradient(circle at 86% 12%, rgba(0, 229, 255, 0.08), transparent 44%), radial-gradient(circle at 12% 88%, rgba(255, 56, 88, 0.07), transparent 44%)",
              }}
            />

            {/* CAPA DE CONTENIDO (CERO SALTOS — LEGIBILIDAD ALTA SOBRE PÍXELES) */}
            <div className="relative z-20 flex-1 flex flex-col justify-between px-10 lg:px-14 pt-9 pb-7">
              {/* BARRA SUPERIOR EDITORIAL */}
              <div className="relative min-h-[82px]">
                {/* Eyebrow Fase 0 */}
                <div
                  className="absolute inset-x-0 top-0 flex items-center justify-between gap-4 will-change-transform"
                  style={{
                    opacity: introOpacity,
                    transform: `translate3d(0, ${(1 - introOpacity) * -14}px, 0)`,
                    pointerEvents: introOpacity > 0.1 ? "auto" : "none",
                  }}
                >
                  <div className="inline-flex items-center gap-2.5 text-[11px] font-mono font-semibold tracking-[0.22em] uppercase text-[#00E5FF]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]" />
                    <span>INNOCENTIA TECH · INGENIERÍA DIGITAL</span>
                  </div>
                  <span className="inline-flex items-center gap-2 text-[10px] font-mono tracking-[0.18em] uppercase text-slate-400">
                    <span>DESLIZA PARA TRANSFORMAR</span>
                    <span className="w-8 h-px bg-white/25" />
                  </span>
                </div>

                {/* Encabezado Fases 1-3 (Alto contraste y sombra limpia sobre la ola de píxeles) */}
                <div
                  className="will-change-transform"
                  style={{
                    opacity: topHeaderOpacity,
                    transform: `translate3d(0, ${(1 - topHeaderOpacity) * 18}px, 0)`,
                    pointerEvents: topHeaderOpacity > 0.1 ? "auto" : "none",
                  }}
                >
                  <div className="inline-block rounded-2xl px-4 py-1.5 -ml-4 bg-[#050811]/55 backdrop-blur-sm">
                    <h2 className="font-editorial text-5xl lg:text-[52px] leading-[1.03] tracking-tight text-white text-left drop-shadow-[0_2px_18px_rgba(0,0,0,0.95)]">
                      Imaginación abierta.{" "}
                      <span className="italic font-normal text-[#E2F8FF]">
                        Tecnología que transforma tu negocio.
                      </span>
                    </h2>
                  </div>
                </div>
              </div>

              {/* ESCENARIO PRINCIPAL DE COREOGRAFÍA CONTINUA */}
              <div className="relative flex-1 flex items-center my-2">
                <div className="relative w-full">
                  {/* CAPA A: DISCURSO COMERCIAL FASE 0 (Izquierda) */}
                  <div
                    className="absolute left-0 top-1/2 w-[42%] text-left space-y-5 will-change-transform"
                    style={{
                      opacity: introOpacity,
                      transform: `translate3d(${(1 - introOpacity) * -28}px, calc(-50% + ${(1 - introOpacity) * -16}px), 0)`,
                      pointerEvents: introOpacity > 0.15 ? "auto" : "none",
                    }}
                  >
                    <h2 className="font-editorial text-5xl lg:text-[50px] text-white leading-[1.04] tracking-tight">
                      No desarrollamos tecnología por desarrollar.{" "}
                      <span className="block mt-1 italic bg-gradient-to-r from-[#FF3858] via-[#FF7A00] to-[#00E5FF] bg-clip-text text-transparent">
                        Construimos soluciones que transforman negocios.
                      </span>
                    </h2>
                    <p className="text-[15px] text-slate-300 leading-relaxed max-w-md font-normal">
                      Desde la identidad de tu marca hasta la automatización de toda tu operación. Conectamos creatividad, estrategia e ingeniería en un mismo ecosistema.
                    </p>

                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <a
                        href="#servicios"
                        className="shimmer-sweep inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl bg-white text-[#05070B] hover:bg-slate-100 font-mono font-bold text-[11px] uppercase tracking-[0.14em] transition-all"
                      >
                        <span>Descubre lo que podemos construir</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    {/* Tarjeta secundaria flotante */}
                    <div className="pt-1">
                      <div
                        className="max-w-[300px] rounded-2xl bg-[#0A0F1A]/80 border border-white/[0.12] p-3.5 shadow-xl"
                        style={{
                          transform: `translate3d(0, ${glideT * -22}px, 0)`,
                        }}
                      >
                        <div className="text-[9px] font-mono tracking-[0.18em] uppercase text-slate-400 mb-1.5">
                          ENFOQUE TRADICIONAL · HERRAMIENTAS AISLADAS
                        </div>
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
                          <span className="text-xs font-semibold text-slate-200">
                            Agencias desconectadas
                          </span>
                          <span className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-400/30 text-[9px] font-mono font-bold text-rose-300 uppercase">
                            SIN ESCALA
                          </span>
                        </div>
                        <div className="pt-1.5 flex items-center justify-between text-[9px] font-mono text-slate-500">
                          <span>DEUDA TÉCNICA</span>
                          <span>SIN ESTRATEGIA</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* CAPA B: TARJETA ÚNICA INNOCENTIA RECORD (Desliza suavemente de derecha a izquierda) */}
                  <div
                    className="relative z-20 w-[56%] will-change-transform"
                    style={{
                      transform: `translate3d(${cardSlideXPercent}%, 0, 0)`,
                    }}
                  >
                    {/* Tarjeta flotante superior derecha ("COPY / PASTE") */}
                    <div
                      className="flex items-center justify-between gap-4 absolute -top-16 right-2 z-30 w-[305px] rounded-2xl bg-[#0A0F1A]/90 border border-white/[0.14] px-4 py-3 shadow-2xl will-change-transform"
                      style={{
                        opacity: introOpacity,
                        transform: `translate3d(${(1 - introOpacity) * 28}px, ${(1 - introOpacity) * -18}px, 0)`,
                        pointerEvents: introOpacity > 0.15 ? "auto" : "none",
                      }}
                    >
                      <div className="text-left">
                        <div className="text-[8.5px] font-mono tracking-[0.16em] uppercase text-slate-400">
                          PLANTILLAS GENÉRICAS · REVENTA
                        </div>
                        <div className="text-xs font-semibold text-slate-200 mt-0.5">
                          Sitios sin control propio
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded border border-cyan-400/45 bg-cyan-500/15 text-[10px] font-mono font-bold text-[#7CEFFF] tracking-wider shrink-0">
                        COPY / PASTE
                      </span>
                    </div>

                    {/* SUPERFICIE DE LA TARJETA RECORD */}
                    <div
                      className={`relative z-20 rounded-[22px] p-6 transition-all duration-500 backdrop-blur-xl ${
                        isDarkPhase
                          ? "bg-[#070D17]/88 border border-cyan-400/30 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.85),0_0_40px_rgba(0,229,255,0.12)]"
                          : "bg-[#0B101C]/78 border border-white/[0.15] shadow-[0_24px_70px_-20px_rgba(0,0,0,0.75)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 pb-3.5 mb-3 border-b border-white/[0.09]">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-2 h-2 rounded-full transition-colors duration-500 ${
                              stage === 0
                                ? "bg-rose-400"
                                : stage === 1
                                ? "bg-[#FF3858]"
                                : stage === 2
                                ? "bg-[#00E5FF]"
                                : "bg-emerald-400 shadow-[0_0_10px_#34D399]"
                            }`}
                          />
                          <span className="text-[11px] font-mono font-bold tracking-[0.18em] uppercase text-slate-200">
                            INNOCENTIA RECORD · CORE-2026
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-mono font-bold tracking-[0.16em] uppercase px-2.5 py-1 rounded-md border transition-all duration-500 ${
                            stage === 0
                              ? "bg-rose-500/15 border-rose-400/35 text-rose-300"
                              : stage === 1
                              ? "bg-[#FF3858]/15 border-[#FF3858]/40 text-[#FF8AA0]"
                              : stage === 2
                              ? "bg-[#00E5FF]/15 border-[#00E5FF]/40 text-[#7CEFFF]"
                              : "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                          }`}
                        >
                          {getLevelLabel(stage)}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {AUDIT_ROWS.map((row) => {
                          const isVerified = stage >= row.unlockStage;
                          const isActiveRow = stage === row.unlockStage;

                          const verifiedPillClass =
                            row.accent === "sofia"
                              ? "bg-[#FF3858]/15 border-[#FF3858]/40 text-[#FF8AA0]"
                              : row.accent === "ivan"
                              ? "bg-[#00E5FF]/15 border-[#00E5FF]/40 text-[#7CEFFF]"
                              : "bg-emerald-500/15 border-emerald-400/40 text-emerald-300";

                          return (
                            <div
                              key={row.label}
                              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition-all duration-500 ${
                                isActiveRow
                                  ? "bg-white/[0.07] border-cyan-400/40"
                                  : "bg-white/[0.025] border-white/[0.06]"
                              }`}
                            >
                              <span className="text-[11px] font-mono font-semibold tracking-[0.14em] uppercase text-slate-300">
                                {row.label}
                              </span>

                              <div className="flex items-center gap-2 ml-auto">
                                {isVerified ? (
                                  <>
                                    <span
                                      className={`text-[10px] font-mono font-semibold tracking-wider px-2 py-0.5 rounded border transition-all duration-500 ${verifiedPillClass}`}
                                    >
                                      {row.verifiedLeft}
                                    </span>
                                    <span className="text-[10px] font-mono font-bold tracking-wider px-2 py-0.5 rounded border bg-emerald-400/15 border-emerald-400/35 text-emerald-300">
                                      {row.verifiedRight}
                                    </span>
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                                  </>
                                ) : (
                                  <>
                                    <span className="text-[10px] font-mono tracking-wider text-rose-300/80 uppercase">
                                      {row.riskLeft}
                                    </span>
                                    <span className="text-[10px] font-mono font-bold tracking-wider px-2 py-0.5 rounded bg-rose-500/15 border border-rose-400/35 text-rose-300 uppercase">
                                      {row.riskRight}
                                    </span>
                                    <span className="w-3.5 h-3.5 rounded-full bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-[9px] text-rose-300 font-bold shrink-0">
                                      !
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* CAPA C: NARRATIVA DERECHA (Fases 1, 2, 3 con panel sutil de legibilidad sobre píxeles) */}
                  <div
                    className="absolute right-0 top-1/2 w-[40%] text-left will-change-transform"
                    style={{
                      opacity: narrativeOpacity,
                      transform: `translate3d(${(1 - narrativeOpacity) * 28}px, -50%, 0)`,
                      pointerEvents: narrativeOpacity > 0.15 ? "auto" : "none",
                    }}
                  >
                    <div className="relative min-h-[250px] rounded-2xl bg-[#050811]/65 backdrop-blur-md border border-white/[0.08] p-6">
                      {NARRATIVE_STEPS.map((item, idx) => {
                        const isActive = idx === activeNarrativeIdx;
                        return (
                          <div
                            key={item.eyebrow}
                            className={`space-y-4 transition-all duration-500 ease-out ${
                              idx === 0 ? "relative" : "absolute inset-6"
                            } ${
                              isActive
                                ? "opacity-100 translate-y-0"
                                : "opacity-0 translate-y-4 pointer-events-none"
                            }`}
                          >
                            <div
                              className={`text-[11px] font-mono font-bold tracking-[0.2em] uppercase ${
                                item.stage === 1
                                  ? "text-[#FF8AA0]"
                                  : item.stage === 2
                                  ? "text-[#00E5FF]"
                                  : "text-[#18E6CC]"
                              }`}
                            >
                              {item.eyebrow}
                            </div>

                            <h3 className="font-editorial text-4xl lg:text-[40px] leading-[1.06] tracking-tight text-white">
                              {item.title}
                            </h3>

                            <p className="text-[15px] leading-relaxed font-normal text-slate-300">
                              {item.body}
                            </p>

                            <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border bg-white/[0.05] border-white/15 text-emerald-300 text-[11px] font-mono font-semibold">
                              <Sparkles className="w-3.5 h-3.5 text-[#00E5FF]" />
                              <span>{item.metric}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* BARRA INFERIOR DE PROGRESO */}
              <div className="flex items-center justify-between gap-3 pt-4 border-t border-white/[0.09]">
                <div className="flex items-center gap-2">
                  {[
                    { id: 0, label: "00 Enfoque", target: 0.04 },
                    { id: 1, label: "01 Sofía UX", target: 0.36 },
                    { id: 2, label: "02 Iván Cloud", target: 0.54 },
                    { id: 3, label: "03 Ecosistema 360°", target: 0.94 },
                  ].map((item) => {
                    const active = stage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => jumpToProgress(item.target)}
                        className={`px-3 py-1 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                          active
                            ? "bg-white text-[#05070B]"
                            : "text-slate-400 hover:text-white bg-white/[0.05]"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-mono tracking-[0.18em] uppercase text-slate-400">
                    TRANSFORMACIÓN · {Math.round(progress * 100)}%
                  </span>
                  <div className="w-28 h-1 rounded-full overflow-hidden bg-white/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(4, Math.round(progress * 100))}%`,
                        background:
                          "linear-gradient(90deg, #FF3858 0%, #00E5FF 65%, #14F1D9 100%)",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* FRASE DIFERENCIADORA: NUESTRA RAZÓN DE SER + 3 PILARES                */}
      {/* ===================================================================== */}
      <div className="relative bg-transparent border-t border-white/[0.08] py-20 sm:py-28">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 space-y-16">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-3 text-[11px] font-mono font-bold tracking-[0.26em] uppercase text-[#FF3858]">
              <span className="w-6 h-px bg-[#FF3858]" />
              <span>NUESTRA RAZÓN DE SER</span>
              <span className="w-6 h-px bg-[#FF3858]" />
            </div>

            <h2 className="font-display text-3xl sm:text-5xl lg:text-[58px] font-bold leading-[1.08] tracking-tight">
              <span className="block text-white">
                La imaginación es el origen.
              </span>
              <span className="block mt-1 font-editorial italic font-normal text-[1.12em] bg-gradient-to-r from-[#00E5FF] via-[#18E6CC] to-[#7CEFFF] bg-clip-text text-transparent">
                La tecnología es la consecuencia.
              </span>
            </h2>

            <p className="text-sm sm:text-base text-slate-300 font-normal">
              Usemos la tecnología hacia el equilibrio.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenProjectModal}
                className="shimmer-sweep px-6 py-3 rounded-xl bg-white text-[#05070B] hover:bg-slate-100 font-mono font-bold text-[11px] uppercase tracking-[0.16em] inline-flex items-center gap-2.5 transition-all cursor-pointer"
              >
                <span>INICIAR PROYECTO</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <Link
                href="/proyectos"
                className="px-5 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/15 hover:border-[#00E5FF]/50 text-slate-200 font-mono font-semibold text-[11px] uppercase tracking-[0.16em] inline-flex items-center gap-2 transition-all"
              >
                <span>VER PROYECTOS REALES</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF3858]" />
              </Link>
            </div>
          </div>

          {/* 3-Column Crisp Hairline Pillar Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12 pt-10 border-t border-white/[0.08] text-left">
            {[
              {
                tag: "01 · CREATIVIDAD · SOFÍA",
                accent: "#FF3858",
                title: "Identidades y UX que conectan",
                desc: "Diseño visual de alto impacto, microinteracciones fluidas a 60 FPS y sistemas de marca pensados para despertar confianza inmediata.",
              },
              {
                tag: "02 · INGENIERÍA · IVÁN",
                accent: "#00E5FF",
                title: "Ideas convertidas en sistemas",
                desc: "Software a medida, plataformas web SaaS, apps móviles iOS/Android, CRM y cobros directos sin depender de intermediarios.",
              },
              {
                tag: "03 · AUTOMATIZACIÓN · IA",
                accent: "#18E6CC",
                title: "Automatizamos lo complejo",
                desc: "Agentes inteligentes, WhatsApp Cloud API, cotizadores en tiempo real y telemetría operativa trabajando 24/7 para tu empresa.",
              },
            ].map((pillar) => (
              <div key={pillar.tag} className="space-y-3 group">
                <div
                  className="text-[10px] sm:text-[11px] font-mono font-bold tracking-[0.2em] uppercase flex items-center gap-2"
                  style={{ color: pillar.accent }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: pillar.accent }}
                  />
                  <span>{pillar.tag}</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-semibold text-white tracking-tight">
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed font-normal">
                  {pillar.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
