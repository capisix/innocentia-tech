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
  const [progress, setProgress] = useState(0);
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    const checkWidth = () => setIsDesktop(window.innerWidth >= 1024);
    checkWidth();
    window.addEventListener("resize", checkWidth);

    let rafId = 0;

    const readScrollTarget = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const scrolled = Math.max(0, Math.min(totalScrollable, -rect.top));
      targetRef.current = scrolled / totalScrollable;
    };

    const tick = () => {
      const diff = targetRef.current - smoothRef.current;
      if (Math.abs(diff) > 0.0004) {
        smoothRef.current += diff * 0.14;
        setProgress(smoothRef.current);
      } else if (smoothRef.current !== targetRef.current) {
        smoothRef.current = targetRef.current;
        setProgress(smoothRef.current);
      }
      rafId = requestAnimationFrame(tick);
    };

    readScrollTarget();
    smoothRef.current = targetRef.current;
    setProgress(smoothRef.current);
    rafId = requestAnimationFrame(tick);

    window.addEventListener("scroll", readScrollTarget, { passive: true });
    window.addEventListener("resize", readScrollTarget);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", readScrollTarget);
      window.removeEventListener("resize", readScrollTarget);
      window.removeEventListener("resize", checkWidth);
    };
  }, []);

  // Curvas continuas sin saltos de layout
  const glideT = smoothstep(0.14, 0.30, progress);
  const introOpacity = 1 - smoothstep(0.12, 0.23, progress);
  const topHeaderOpacity = smoothstep(0.20, 0.30, progress);
  const narrativeOpacity = smoothstep(0.24, 0.33, progress);
  const dissolveProgress = smoothstep(0.54, 0.92, progress);
  const isDarkPhase = dissolveProgress > 0.42;

  const stage: 0 | 1 | 2 | 3 =
    progress < 0.24 ? 0 : progress < 0.46 ? 1 : progress < 0.68 ? 2 : 3;

  const activeNarrativeIdx = stage <= 1 ? 0 : stage === 2 ? 1 : 2;
  const cardSlideXPercent = isDesktop ? (1 - glideT) * 73 : 0;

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

  const levelLabel =
    stage === 0
      ? "MODELO TRADICIONAL"
      : stage === 1
      ? "NIVEL 01 · SOFÍA UX"
      : stage === 2
      ? "NIVEL 02 · IVÁN CLOUD"
      : "NIVEL 03 · ECOSISTEMA 360°";

  return (
    <section id="estandar-innocentia" className="relative z-10 bg-transparent">
      {/* ===================================================================== */}
      {/* SCROLL-CHOREOGRAPHED STICKY STAGE — CRISTAL APENAS VISIBLE SOBRE ESTRELLAS */}
      {/* ===================================================================== */}
      <div ref={trackRef} className="relative w-full h-[380vh] lg:h-[460vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden bg-transparent flex items-stretch pt-16 sm:pt-[76px] pb-3 sm:pb-5 px-0 xl:px-10">
          {/* Cuadro contenedor de cristal ULTRA-TRANSLÚCIDO (apenas visible para armonizar al 100% con las estrellas) */}
          <div
            className={`relative w-full max-w-[1280px] mx-auto xl:rounded-[28px] overflow-hidden backdrop-blur-md border-y xl:border transition-colors duration-500 flex flex-col justify-between ${
              isDarkPhase
                ? "border-cyan-400/20 shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
                : "border-white/[0.11] shadow-[0_24px_80px_rgba(0,0,0,0.35)]"
            }`}
          >
            {/* PIXEL-MATRIX DISSOLVE CURTAIN: velo blanco apenas visible (5.5%) -> ola de píxeles luminosos -> velo obsidiana suave */}
            <div className="pointer-events-none absolute inset-0 z-10">
              <PixelMatrixCurtain
                progress={dissolveProgress}
                lightColor="rgba(255, 255, 255, 0.055)"
                darkColor="rgba(5, 9, 16, 0.42)"
              />
            </div>

            {/* Sutil retícula arquitectónica sobre el cristal */}
            <div
              className="pointer-events-none absolute inset-0 z-[11] hairline-grid opacity-55"
            />

            {/* Destello sutil Dual Core en esquinas del cristal */}
            <div
              className="pointer-events-none absolute inset-0 z-[11] transition-opacity duration-500"
              style={{
                background: isDarkPhase
                  ? "radial-gradient(circle at 18% 20%, rgba(0, 229, 255, 0.10), transparent 45%), radial-gradient(circle at 86% 80%, rgba(255, 56, 88, 0.08), transparent 46%)"
                  : "radial-gradient(circle at 86% 12%, rgba(0, 229, 255, 0.08), transparent 44%), radial-gradient(circle at 12% 88%, rgba(255, 56, 88, 0.07), transparent 44%)",
              }}
            />

            {/* =============================================================== */}
            {/* CAPA DE CONTENIDO (CERO SALTOS — CONTRASTE NÍTIDO SOBRE ESTRELLAS) */}
            {/* =============================================================== */}
            <div className="relative z-20 flex-1 flex flex-col justify-between px-5 sm:px-10 lg:px-14 pt-6 sm:pt-9 pb-5 sm:pb-7">
              {/* BARRA SUPERIOR EDITORIAL */}
              <div className="relative min-h-[64px] sm:min-h-[82px]">
                {/* Eyebrow Fase 0 */}
                <div
                  className="absolute inset-x-0 top-0 flex items-center justify-between gap-4 will-change-transform"
                  style={{
                    opacity: introOpacity,
                    transform: `translate3d(0, ${(1 - introOpacity) * -14}px, 0)`,
                    pointerEvents: introOpacity > 0.1 ? "auto" : "none",
                  }}
                >
                  <div className="inline-flex items-center gap-2.5 text-[10px] sm:text-[11px] font-mono font-semibold tracking-[0.22em] uppercase text-[#00E5FF]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]" />
                    <span>INNOCENTIA TECH · INGENIERÍA DIGITAL</span>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-2 text-[10px] font-mono tracking-[0.18em] uppercase text-slate-400">
                    <span>DESLIZA PARA TRANSFORMAR</span>
                    <span className="w-8 h-px bg-white/25" />
                  </span>
                </div>

                {/* Encabezado Fases 1-3 */}
                <div
                  className="will-change-transform"
                  style={{
                    opacity: topHeaderOpacity,
                    transform: `translate3d(0, ${(1 - topHeaderOpacity) * 18}px, 0)`,
                    pointerEvents: topHeaderOpacity > 0.1 ? "auto" : "none",
                  }}
                >
                  <h2 className="font-editorial text-3xl sm:text-5xl lg:text-[52px] leading-[1.03] tracking-tight text-white text-left">
                    Imaginación abierta.{" "}
                    <span className="block sm:inline italic font-normal bg-gradient-to-r from-[#00E5FF] via-[#18E6CC] to-[#FF3858] bg-clip-text text-transparent">
                      Tecnología que transforma tu negocio.
                    </span>
                  </h2>
                </div>
              </div>

              {/* ESCENARIO PRINCIPAL DE COREOGRAFÍA CONTINUA */}
              <div className="relative flex-1 flex items-center my-2">
                <div className="relative w-full">
                  {/* CAPA A: DISCURSO COMERCIAL FASE 0 (Izquierda) */}
                  <div
                    className="lg:absolute lg:left-0 lg:top-1/2 lg:w-[42%] text-left space-y-4 sm:space-y-5 will-change-transform"
                    style={{
                      opacity: introOpacity,
                      transform: isDesktop
                        ? `translate3d(${(1 - introOpacity) * -28}px, calc(-50% + ${(1 - introOpacity) * -16}px), 0)`
                        : `translate3d(0, ${(1 - introOpacity) * -14}px, 0)`,
                      pointerEvents: introOpacity > 0.15 ? "auto" : "none",
                      display: !isDesktop && introOpacity < 0.05 ? "none" : undefined,
                    }}
                  >
                    <h2 className="font-editorial text-3xl sm:text-5xl lg:text-[50px] text-white leading-[1.04] tracking-tight">
                      No desarrollamos tecnología por desarrollar.{" "}
                      <span className="block mt-1 italic bg-gradient-to-r from-[#FF3858] via-[#FF7A00] to-[#00E5FF] bg-clip-text text-transparent">
                        Construimos soluciones que transforman negocios.
                      </span>
                    </h2>
                    <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed max-w-md font-normal">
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

                    {/* Tarjeta secundaria flotante (abajo izquierda) en vidrio translúcido */}
                    <div className="hidden sm:block pt-1">
                      <div
                        className="max-w-[300px] rounded-2xl bg-[#0A0F1A]/75 border border-white/[0.12] backdrop-blur-xl p-3.5 shadow-xl"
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

                  {/* CAPA B: TARJETA ÚNICA INNOCENTIA RECORD (Se desliza suavemente sin brinco) */}
                  <div
                    className="relative z-20 w-full lg:w-[56%] will-change-transform"
                    style={{
                      transform: `translate3d(${cardSlideXPercent}%, 0, 0)`,
                    }}
                  >
                    {/* Tarjeta flotante superior derecha ("COPY / PASTE") en vidrio oscuro translúcido */}
                    <div
                      className="hidden md:flex items-center justify-between gap-4 absolute -top-16 right-2 z-30 w-[305px] rounded-2xl bg-[#0A0F1A]/85 border border-white/[0.14] backdrop-blur-xl px-4 py-3 shadow-2xl will-change-transform"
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

                    {/* SUPERFICIE DE LA TARJETA RECORD EN CRISTAL TRANSLÚCIDO */}
                    <div
                      className={`relative z-20 rounded-2xl sm:rounded-[22px] p-4 sm:p-6 transition-all duration-500 backdrop-blur-xl ${
                        isDarkPhase
                          ? "bg-[#080F1A]/82 border border-cyan-400/30 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.85),0_0_40px_rgba(0,229,255,0.12)]"
                          : "bg-[#0B101C]/72 border border-white/[0.15] shadow-[0_24px_70px_-20px_rgba(0,0,0,0.75)]"
                      }`}
                    >
                      {/* Header Bar */}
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
                          <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-[0.18em] uppercase text-slate-200">
                            INNOCENTIA RECORD · CORE-2026
                          </span>
                        </div>
                        <span
                          className={`text-[9.5px] sm:text-[10px] font-mono font-bold tracking-[0.16em] uppercase px-2.5 py-1 rounded-md border transition-all duration-500 ${
                            stage === 0
                              ? "bg-rose-500/15 border-rose-400/35 text-rose-300"
                              : stage === 1
                              ? "bg-[#FF3858]/15 border-[#FF3858]/40 text-[#FF8AA0]"
                              : stage === 2
                              ? "bg-[#00E5FF]/15 border-[#00E5FF]/40 text-[#7CEFFF]"
                              : "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                          }`}
                        >
                          {levelLabel}
                        </span>
                      </div>

                      {/* 6 Filas de Auditoría / Evolución */}
                      <div className="space-y-1.5 sm:space-y-2">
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
                              className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 sm:py-2.5 rounded-xl border transition-all duration-500 ${
                                isActiveRow
                                  ? "bg-white/[0.07] border-cyan-400/40"
                                  : "bg-white/[0.025] border-white/[0.06]"
                              }`}
                            >
                              <span className="text-[10px] sm:text-[11px] font-mono font-semibold tracking-[0.14em] uppercase text-slate-300">
                                {row.label}
                              </span>

                              <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
                                {isVerified ? (
                                  <>
                                    <span
                                      className={`text-[9.5px] sm:text-[10px] font-mono font-semibold tracking-wider px-2 py-0.5 rounded border transition-all duration-500 ${verifiedPillClass}`}
                                    >
                                      {row.verifiedLeft}
                                    </span>
                                    <span className="text-[9.5px] sm:text-[10px] font-mono font-bold tracking-wider px-2 py-0.5 rounded border bg-emerald-400/15 border-emerald-400/35 text-emerald-300">
                                      {row.verifiedRight}
                                    </span>
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                                  </>
                                ) : (
                                  <>
                                    <span className="text-[9.5px] sm:text-[10px] font-mono tracking-wider text-rose-300/80 uppercase">
                                      {row.riskLeft}
                                    </span>
                                    <span className="text-[9.5px] sm:text-[10px] font-mono font-bold tracking-wider px-2 py-0.5 rounded bg-rose-500/15 border border-rose-400/35 text-rose-300 uppercase">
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

                  {/* CAPA C: NARRATIVA DERECHA (Fases 1, 2, 3 con cross-fade sedoso) */}
                  <div
                    className="mt-5 lg:mt-0 lg:absolute lg:right-0 lg:top-1/2 lg:w-[40%] text-left will-change-transform"
                    style={{
                      opacity: narrativeOpacity,
                      transform: isDesktop
                        ? `translate3d(${(1 - narrativeOpacity) * 28}px, -50%, 0)`
                        : `translate3d(0, ${(1 - narrativeOpacity) * 14}px, 0)`,
                      pointerEvents: narrativeOpacity > 0.15 ? "auto" : "none",
                      display: !isDesktop && narrativeOpacity < 0.05 ? "none" : undefined,
                    }}
                  >
                    <div className="relative min-h-[210px] sm:min-h-[240px]">
                      {NARRATIVE_STEPS.map((item, idx) => {
                        const isActive = idx === activeNarrativeIdx;
                        return (
                          <div
                            key={item.eyebrow}
                            className={`space-y-4 transition-all duration-500 ease-out ${
                              idx === 0 ? "relative" : "absolute inset-0"
                            } ${
                              isActive
                                ? "opacity-100 translate-y-0"
                                : "opacity-0 translate-y-4 pointer-events-none"
                            }`}
                          >
                            <div
                              className={`text-[10px] sm:text-[11px] font-mono font-bold tracking-[0.2em] uppercase ${
                                item.stage === 1
                                  ? "text-[#FF8AA0]"
                                  : item.stage === 2
                                  ? "text-[#00E5FF]"
                                  : "text-[#18E6CC]"
                              }`}
                            >
                              {item.eyebrow}
                            </div>

                            <h3 className="font-editorial text-3xl sm:text-4xl lg:text-[42px] leading-[1.06] tracking-tight text-white">
                              {item.title}
                            </h3>

                            <p className="text-sm sm:text-[15px] leading-relaxed font-normal text-slate-300">
                              {item.body}
                            </p>

                            <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border bg-white/[0.05] border-white/15 text-emerald-300 text-[11px] font-mono font-semibold backdrop-blur-md">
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

              {/* BARRA INFERIOR DE PROGRESO Y NAVEGACIÓN DE FASES */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/[0.09]">
                <div className="flex items-center gap-1.5 sm:gap-2">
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
                        className={`px-2.5 sm:px-3 py-1 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider transition-all cursor-pointer ${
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

                <div className="hidden sm:flex items-center gap-3">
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
      <div className="relative bg-transparent border-t border-white/[0.08] py-24 sm:py-28">
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 space-y-16">
          {/* Bloque Central: Nuestra Razón de Ser */}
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
