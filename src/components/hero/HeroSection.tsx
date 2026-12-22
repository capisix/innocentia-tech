"use client";

import React, { useRef, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, MessageSquare, ChevronDown } from "../../lib/icons";

interface HeroSectionProps {
  onOpenProjectModal?: () => void;
  onOpenChatModal?: () => void;
}

export default function HeroSection({
  onOpenProjectModal,
  onOpenChatModal,
}: HeroSectionProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [isVideoReady, setIsVideoReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.readyState >= 2) {
      setIsVideoReady(true);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  const handleStageMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 7, ry: px * 7 });
  };

  const resetStageTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <section
      id="hero"
      className="relative min-h-screen flex flex-col justify-between pt-28 pb-10 sm:pt-32 sm:pb-12 overflow-hidden bg-transparent"
    >
      {/* Architectural Hairline Grid & Dual-Core Atmospheric Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hairline-grid opacity-70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-32 w-[560px] h-[560px] rounded-full bg-[#FF3858]/10 blur-[160px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 -right-32 w-[620px] h-[620px] rounded-full bg-[#00E5FF]/10 blur-[170px]"
      />

      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 w-full my-auto relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: High-Craft Editorial Typography & CTAs */}
          <div className="lg:col-span-6 space-y-6 sm:space-y-7 text-left">
            {/* Editorial Lab Eyebrow */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.1] backdrop-blur-xl"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#18E6CC] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#18E6CC]" />
              </span>
              <span className="text-[10px] sm:text-[11px] font-mono tracking-[0.2em] text-slate-300 uppercase">
                LABORATORIO DE IMAGINACIÓN E INGENIERÍA · MX
              </span>
            </motion.div>

            {/* Editorial Display Headline (Space Grotesk + Instrument Serif Italic Contrast) */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-4xl sm:text-5xl md:text-6xl xl:text-[68px] font-bold tracking-[-0.03em] text-white leading-[1.03]"
            >
              Donde la{" "}
              <span className="font-editorial italic font-normal text-[1.14em] bg-gradient-to-r from-[#FF3858] via-[#FF7A00] to-[#FFD166] bg-clip-text text-transparent pr-1">
                imaginación
              </span>
              <br />
              se convierte en{" "}
              <span className="font-editorial italic font-normal text-[1.14em] bg-gradient-to-r from-[#00E5FF] via-[#18E6CC] to-[#A855F7] bg-clip-text text-transparent pr-1">
                tecnología.
              </span>
            </motion.h1>

            {/* Crisp Editorial Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="text-sm sm:text-base md:text-[17px] text-slate-300/90 font-normal leading-relaxed max-w-xl"
            >
              No desarrollamos tecnología por desarrollar: construimos soluciones que transforman negocios. Conectamos identidad de marca, estrategia, plataformas web, apps e Inteligencia Artificial en un mismo ecosistema.
            </motion.p>

            {/* High-Contrast Dual Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <button
                type="button"
                onClick={onOpenProjectModal}
                className="shimmer-sweep px-7 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-[#05070B] font-mono font-bold text-xs tracking-[0.14em] uppercase flex items-center gap-2.5 transition-all shadow-[0_0_32px_rgba(255,255,255,0.16)] cursor-pointer"
              >
                <span>Comenzar Proyecto</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenChatModal}
                className="px-6 py-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.14] hover:border-[#00E5FF]/55 text-white font-mono font-semibold text-xs tracking-[0.12em] uppercase flex items-center gap-2.5 transition-all backdrop-blur-xl cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-[#00E5FF]" />
                <span>Preguntar a Sofía &amp; Iván</span>
              </button>
            </motion.div>

            {/* Architectural Dual-Core Signature Line */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.34 }}
              className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-mono text-slate-400"
            >
              <span className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF3858]" />
                <strong className="text-slate-200 font-semibold">SOFÍA</strong>
                <span>Diseño &amp; Emoción</span>
              </span>
              <span className="text-slate-600">×</span>
              <span className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00E5FF]" />
                <strong className="text-slate-200 font-semibold">IVÁN</strong>
                <span>Arquitectura &amp; IA</span>
              </span>
            </motion.div>
          </div>

          {/* Right Column: Interactive 3D-Tilt 4K Cinematic Video Stage */}
          <div className="lg:col-span-6 relative flex justify-center items-center">
            <motion.div
              ref={stageRef}
              onMouseMove={handleStageMove}
              onMouseLeave={resetStageTilt}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-[400px] sm:max-w-[480px] lg:max-w-[540px] aspect-square flex items-center justify-center"
              style={{ perspective: "1200px" }}
            >
              {/* Crisp Architectural Frame with Smooth 3D Tilt — 100% Pure Black Seamless Stage */}
              <div
                className="relative z-10 w-full h-full rounded-[28px] bg-black border border-white/[0.12] p-2.5 sm:p-3 shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] transition-transform duration-200 ease-out"
                style={{
                  transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                }}
              >
                {/* Hairline Corner Markers (Architectural Precision Detail) */}
                <span className="pointer-events-none absolute -top-px left-8 right-8 h-px bg-gradient-to-r from-transparent via-[#00E5FF]/55 to-transparent" />
                <span className="pointer-events-none absolute -bottom-px left-8 right-8 h-px bg-gradient-to-r from-transparent via-[#FF3858]/55 to-transparent" />

                {/* 4K Looping Video Viewport — Pure #000000 so video blends seamlessly with zero bands */}
                <div className="relative w-full h-full rounded-[20px] overflow-hidden bg-black flex flex-col justify-between p-3">
                  <div className="absolute inset-0 flex items-center justify-center bg-black">
                    <video
                      ref={videoRef}
                      src="/videos/hero_floating_astronaut.mp4"
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="auto"
                      disablePictureInPicture
                      onLoadedData={() => setIsVideoReady(true)}
                      onCanPlay={() => setIsVideoReady(true)}
                      onPlaying={() => setIsVideoReady(true)}
                      className={`w-full h-full object-contain transition-opacity duration-700 ${
                        isVideoReady ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  </div>

                  {/* Premium Futuristic LOADING Overlay while Video Buffers */}
                  <div
                    aria-hidden={isVideoReady}
                    className={`absolute inset-0 z-[5] flex flex-col items-center justify-center bg-black transition-opacity duration-500 pointer-events-none ${
                      isVideoReady ? "opacity-0" : "opacity-100"
                    }`}
                  >
                    <div className="absolute inset-0 hairline-grid opacity-35" />
                    <div className="relative flex flex-col items-center gap-5">
                      {/* Dual-Core Orbital Ring + Infinity Core */}
                      <div className="relative w-24 h-24 flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full border border-white/10" />
                        <div
                          className="absolute inset-0 rounded-full border-2 border-transparent animate-spin"
                          style={{
                            borderTopColor: "#00E5FF",
                            borderRightColor: "#FF3858",
                            animationDuration: "1.6s",
                          }}
                        />
                        <div
                          className="absolute inset-2.5 rounded-full border border-transparent animate-spin"
                          style={{
                            borderBottomColor: "#18E6CC",
                            borderLeftColor: "#A855F7",
                            animationDuration: "2.4s",
                            animationDirection: "reverse",
                          }}
                        />
                        <svg viewBox="0 0 64 32" className="w-10 h-5">
                          <defs>
                            <linearGradient id="heroLoaderInf" x1="0%" y1="0%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor="#FF3858" />
                              <stop offset="50%" stopColor="#A855F7" />
                              <stop offset="100%" stopColor="#00E5FF" />
                            </linearGradient>
                          </defs>
                          <path
                            d="M18,6 C10,6 4,11 4,16 C4,21 10,26 18,26 C26,26 31,19 32,16 C33,19 38,26 46,26 C54,26 60,21 60,16 C60,11 54,6 46,6 C38,6 33,13 32,16 C31,13 26,6 18,6 Z"
                            fill="none"
                            stroke="url(#heroLoaderInf)"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>

                      {/* Loading Telemetry Text */}
                      <div className="flex flex-col items-center gap-2 text-center">
                        <span className="font-mono text-xs sm:text-sm font-bold tracking-[0.38em] text-white uppercase pl-[0.38em]">
                          LOADING
                        </span>
                        <div className="w-32 h-[2px] rounded-full bg-white/10 overflow-hidden">
                          <div className="w-1/2 h-full rounded-full bg-gradient-to-r from-[#FF3858] via-[#00E5FF] to-[#18E6CC] animate-pulse" />
                        </div>
                        <span className="font-mono text-[9px] tracking-[0.22em] text-slate-400 uppercase">
                          INICIALIZANDO CORE 4K
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Subtle Cinematic Vignette (Pure Black) */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 pointer-events-none" />

                  {/* Top Minimal Telemetry Row */}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="text-[9.5px] font-mono font-semibold px-2.5 py-1 rounded-md bg-black/85 border border-white/[0.12] text-slate-200 backdrop-blur-md flex items-center gap-2 tracking-[0.14em] uppercase">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#18E6CC]" />
                      <span>CORE 4K · EN VIVO</span>
                    </span>
                    <span className="text-[9.5px] font-mono font-semibold px-2.5 py-1 rounded-md bg-black/85 border border-white/[0.12] text-slate-300 backdrop-blur-md tracking-[0.14em] uppercase">
                      DUAL CORE v4.0
                    </span>
                  </div>

                  {/* Bottom Architectural Telemetry Dock */}
                  <div className="relative z-10">
                    <div className="w-full bg-black/90 border border-white/[0.12] rounded-xl px-3.5 py-2.5 flex items-center justify-between backdrop-blur-xl">
                      <div className="text-left">
                        <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-[0.14em] text-white uppercase block">
                          SOFÍA IMAGINA · IVÁN CONSTRUYE
                        </span>
                        <span className="text-[9px] text-slate-400 font-mono tracking-wider hidden sm:block">
                          INNOCENTIA TECH ARCHITECTURE STUDIO
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#00E5FF]/15 text-[#7CEFFF] border border-[#00E5FF]/30 shrink-0">
                        60 FPS
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Subtle Soft Aura Behind Stage */}
              <div className="pointer-events-none absolute -inset-6 bg-gradient-to-tr from-[#FF3858]/14 via-purple-600/10 to-[#00E5FF]/16 rounded-[44px] blur-3xl -z-10" />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Bottom Capacity Metrics Bar (360°, ∞, 2, 1 — Datos reales que transmiten capacidad) */}
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 w-full relative z-10 mt-10 pt-7 border-t border-white/[0.08]">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-6 items-start lg:items-center">
          {[
            {
              value: "360°",
              color: "from-[#FF3858] to-[#FF8800]",
              title: "Soluciones integrales",
              desc: "De la identidad a la infraestructura digital.",
            },
            {
              value: "∞",
              color: "from-[#00E5FF] to-[#18E6CC]",
              title: "Posibilidades de creación",
              desc: "Tecnología adaptable a cada idea.",
            },
            {
              value: "2",
              color: "from-[#FF3858] via-[#A855F7] to-[#00E5FF]",
              title: "Hemisferios creativos y técnicos",
              desc: "Imaginación e ingeniería en sincronía.",
            },
            {
              value: "1",
              color: "from-[#18E6CC] to-[#38BDF8]",
              title: "Ecosistema digital",
              desc: "Diseño, estrategia y desarrollo.",
            },
          ].map((stat) => (
            <div key={stat.title} className="text-left space-y-1">
              <span
                className={`font-display text-2xl sm:text-3xl font-bold tracking-tight bg-gradient-to-r ${stat.color} bg-clip-text text-transparent block leading-none`}
              >
                {stat.value}
              </span>
              <span className="text-xs sm:text-[13px] font-semibold text-white block leading-snug">
                {stat.title}
              </span>
              <span className="text-[11px] text-slate-400 block leading-snug">
                {stat.desc}
              </span>
            </div>
          ))}

          <button
            type="button"
            onClick={() => {
              document
                .getElementById("estandar-innocentia")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
            className="col-span-2 lg:col-span-1 flex items-center justify-start lg:justify-end gap-2 text-[10px] font-mono tracking-[0.2em] uppercase text-slate-300 hover:text-white transition-colors cursor-pointer group lg:self-center"
          >
            <span>DESCUBRE LO QUE CONSTRUIMOS</span>
            <ChevronDown className="w-4 h-4 text-[#18E6CC] group-hover:translate-y-0.5 transition-transform shrink-0" />
          </button>
        </div>
      </div>
    </section>
  );
}
