"use client";

import React from "react";
import { Users, BookOpen, MessageSquare, Compass } from "../../lib/icons";
import SpotlightCard from "../common/SpotlightCard";

export default function CommunitySection() {
  const perks = [
    {
      num: "01",
      title: "Playground Ilimitado",
      desc: "Prueba constructores de IA en tiempo real sin restricciones de simulación.",
      icon: Users,
    },
    {
      num: "02",
      title: "Roadmap Transparente",
      desc: "Accede y vota las nuevas capacidades de Sofía e Iván antes de su lanzamiento.",
      icon: Compass,
    },
    {
      num: "03",
      title: "Documentación & Guías",
      desc: "Guías de arquitectura moderna, prompts avanzados e integración de APIs.",
      icon: BookOpen,
    },
    {
      num: "04",
      title: "Canal Directo de Ingeniería",
      desc: "Acceso directo con el equipo de arquitectos y diseñadores de Innocentia Tech.",
      icon: MessageSquare,
    },
  ];

  return (
    <section
      id="comunidad"
      className="relative py-20 sm:py-24 bg-transparent overflow-hidden border-t border-white/[0.08]"
    >
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 relative z-10 space-y-12">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08] text-left">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-3 text-[11px] font-mono tracking-[0.22em] text-[#FF8800] uppercase">
              <span className="w-6 h-px bg-[#FF8800]" />
              <span>ECOSISTEMA INNOCENTIA</span>
            </div>
            <h2 className="font-editorial text-4xl sm:text-5xl text-white tracking-tight leading-[1.04]">
              Comunidad y <span className="italic text-slate-300">futuro.</span>
            </h2>
          </div>

          <p className="text-slate-400 font-normal text-sm sm:text-base max-w-md leading-relaxed">
            Forma parte de la nueva generación de creadores, fundadores y empresas impulsadas por software propio e IA.
          </p>
        </div>

        {/* Perks Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
          {perks.map((p) => {
            const Icon = p.icon;
            return (
              <SpotlightCard
                key={p.title}
                spotlightColor="rgba(0, 229, 255, 0.14)"
                borderGlowColor="rgba(255, 255, 255, 0.18)"
                className="p-6 sm:p-7 rounded-2xl bg-[#090D14]/90 border border-white/[0.08] transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between"
              >
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-[#00E5FF]/10 border border-[#00E5FF]/25 flex items-center justify-center text-[#00E5FF]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 font-semibold">
                      {p.num}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white tracking-tight">
                    {p.title}
                  </h3>
                  <p className="text-xs text-slate-400 font-normal leading-relaxed">
                    {p.desc}
                  </p>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
