"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, MessageSquare } from "../../lib/icons";
import Image from "next/image";

interface PromptCTASectionProps {
  onOpenProjectModal?: () => void;
}

export default function PromptCTASection({ onOpenProjectModal }: PromptCTASectionProps) {
  const [userPrompt, setUserPrompt] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onOpenProjectModal) {
      onOpenProjectModal();
      return;
    }
    const promptText = userPrompt.trim() || "Quiero iniciar un nuevo proyecto con Innocentia";
    setSubmitted(true);

    const encodedMessage = encodeURIComponent(
      `Hola Innocentia! Me gustaría construir el siguiente proyecto: ${promptText}`
    );
    window.open(`https://wa.me/529601771556?text=${encodedMessage}`, "_blank");
  };

  return (
    <section
      id="cta"
      className="relative py-24 sm:py-28 bg-transparent overflow-hidden border-t border-white/[0.08]"
    >
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 relative z-10">
        <div className="relative rounded-[28px] bg-[#090E16] border border-white/[0.12] p-8 sm:p-14 overflow-hidden shadow-[0_32px_90px_-24px_rgba(0,0,0,0.9)]">
          {/* Luminous Top Hairline Accent */}
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#00E5FF]/70 to-transparent"
          />
          <div
            aria-hidden="true"
            className="absolute -top-32 -right-24 w-96 h-96 bg-[#FF3858]/14 rounded-full blur-[130px] pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-32 -left-24 w-96 h-96 bg-[#00E5FF]/14 rounded-full blur-[130px] pointer-events-none"
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative z-10">
            {/* Left Editorial Pitch */}
            <div className="lg:col-span-6 space-y-4 text-left">
              <div className="inline-flex items-center gap-3 text-[11px] font-mono tracking-[0.22em] text-[#18E6CC] uppercase">
                <span className="w-6 h-px bg-[#18E6CC]" />
                <span>INICIA TU PROYECTO HOY</span>
              </div>
              <h2 className="font-editorial text-4xl sm:text-5xl lg:text-[54px] text-white tracking-tight leading-[1.03]">
                ¿Listo para transformar tu idea en{" "}
                <span className="italic text-slate-300">tecnología?</span>
              </h2>
              <p className="text-sm sm:text-base text-slate-400 font-normal leading-relaxed max-w-lg">
                Cuéntanos tu visión. Sofía (Diseño &amp; UX) e Iván (Ingeniería &amp; Cloud) están listos para diseñar y construir tu arquitectura.
              </p>
            </div>

            {/* Right Interactive Input & Direct WhatsApp Bridge */}
            <div className="lg:col-span-6 space-y-4">
              {!submitted ? (
                <form
                  onSubmit={handleSubmit}
                  className="w-full flex flex-col sm:flex-row items-stretch sm:items-center relative gap-3 sm:gap-0"
                >
                  <input
                    type="text"
                    value={userPrompt}
                    onChange={(e) => setUserPrompt(e.target.value)}
                    placeholder="Escribe tu idea aquí... Ej: Web + App con pagos y IA"
                    className="w-full px-5 py-4 sm:py-4.5 sm:pl-6 sm:pr-56 rounded-2xl bg-[#05070B] border border-white/[0.15] text-white placeholder-slate-500 text-sm focus:outline-none focus:border-[#00E5FF]/70 transition-all text-left"
                  />
                  <button
                    type="submit"
                    className="shimmer-sweep w-full sm:w-auto sm:absolute sm:right-2 px-6 py-3.5 sm:py-3 rounded-xl bg-white hover:bg-slate-100 text-[#05070B] font-mono font-bold text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <span className="whitespace-nowrap">Crear proyecto</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </form>
              ) : (
                <div className="w-full p-5 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-sm font-medium flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <span className="text-left">
                      ¡Idea enviada! Sofía e Iván están procesando tu propuesta en WhatsApp.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-4 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-mono font-bold uppercase cursor-pointer border border-emerald-500/35"
                  >
                    Otra idea
                  </button>
                </div>
              )}

              {/* Characters Illustration Signature */}
              <div className="flex items-center justify-between px-1 pt-2">
                <span className="text-[11px] font-mono text-slate-400 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#00E5FF]" />
                  <span>Conexión directa con Sofía e Iván</span>
                </span>

                <div className="relative w-14 h-10 shrink-0">
                  <Image
                    src="/images/sofia_ivan_chars.png"
                    alt="Sofía & Iván"
                    width={64}
                    height={46}
                    className="object-contain"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
