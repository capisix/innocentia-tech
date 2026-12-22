"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, MessageSquare, Sparkles } from "../../lib/icons";

interface TransformGoalSelectorProps {
  onOpenProjectModal?: () => void;
  onStartAdvisorWithGoal?: (prompt: string) => void;
}

interface GoalOption {
  id: string;
  label: string;
  proposal: string;
  deliverable: string;
  prompt: string;
}

const GOAL_OPTIONS: GoalOption[] = [
  {
    id: "brand",
    label: "Crear o renovar mi marca",
    proposal:
      "Diseñamos tu identidad visual completa, dirección de arte, sistema de diseño y presencia web para que tu marca proyecte autoridad y conecte emocionalmente.",
    deliverable: "Identidad visual + Design System + Sitio web editorial",
    prompt:
      "Hola Sofía e Iván, mi objetivo es crear o renovar mi marca. Busco una identidad visual profesional y presencia digital de alto nivel.",
  },
  {
    id: "sales",
    label: "Aumentar mis ventas",
    proposal:
      "Conectamos tu marca, campañas de segmentación, comercio electrónico, cobros directos sin comisiones y seguimiento de clientes en un mismo sistema.",
    deliverable: "Embudo comercial + E-commerce / Reservas + Seguimiento CRM",
    prompt:
      "Hola Sofía e Iván, mi objetivo principal es aumentar mis ventas conectando mi marca, campañas, plataforma web y seguimiento de clientes.",
  },
  {
    id: "automate",
    label: "Automatizar mi negocio",
    proposal:
      "Eliminamos procesos manuales con agentes de Inteligencia Artificial, cotizadores en tiempo real, WhatsApp Business Cloud y tableros operativos en vivo.",
    deliverable: "Agentes IA + Automatización WhatsApp + Dashboard en tiempo real",
    prompt:
      "Hola Sofía e Iván, quiero automatizar mi negocio con inteligencia artificial, flujos de WhatsApp y tableros de control en tiempo real.",
  },
  {
    id: "app",
    label: "Desarrollar una aplicación",
    proposal:
      "Construimos tu aplicación móvil iOS/Android o WebApp privada a 60 FPS, con roles de usuario, pagos integrados y arquitectura cloud escalable.",
    deliverable: "App iOS/Android o WebApp Dual + Panel Administrativo",
    prompt:
      "Hola Sofía e Iván, quiero desarrollar una aplicación a medida para mi negocio con diseño fluido e infraestructura escalable.",
  },
  {
    id: "idea",
    label: "Materializar una idea",
    proposal:
      "Aterrizamos tu concepto junto a Sofía (UX y prototipo interactivo) e Iván (arquitectura e ingeniería) para llevarlo de una idea a un producto real en producción.",
    deliverable: "Sesión de arquitectura + Prototipo navegable + Producto MVP",
    prompt:
      "Hola Sofía e Iván, tengo una idea que quiero materializar en un producto digital funcional. ¿Cómo empezamos?",
  },
];

export default function TransformGoalSelector({
  onOpenProjectModal,
  onStartAdvisorWithGoal,
}: TransformGoalSelectorProps) {
  const [selectedId, setSelectedId] = useState<string>("sales");

  const activeGoal =
    GOAL_OPTIONS.find((item) => item.id === selectedId) || GOAL_OPTIONS[1];

  return (
    <section
      id="objetivo"
      className="relative py-24 sm:py-28 bg-transparent overflow-hidden border-t border-white/[0.08]"
    >
      <div className="max-w-[1040px] mx-auto px-5 sm:px-8 relative z-10 space-y-8">
        {/* Contenedor de cristal arquitectónico */}
        <div className="relative rounded-[28px] bg-[#080C15]/78 backdrop-blur-2xl border border-white/[0.11] p-6 sm:p-10 lg:p-12 shadow-[0_30px_90px_-24px_rgba(0,0,0,0.8)] overflow-hidden">
          {/* Top hairline glow */}
          <div
            aria-hidden="true"
            className="absolute top-0 inset-x-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#00E5FF]/60 to-transparent"
          />

          <div className="space-y-7 text-left">
            {/* Header */}
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2.5 text-[10px] sm:text-[11px] font-mono font-bold tracking-[0.22em] uppercase text-[#FF3858]">
                <span className="w-5 h-px bg-[#FF3858]" />
                <span>TODO COMIENZA CON UNA IDEA</span>
              </div>
              <h2 className="font-editorial text-4xl sm:text-5xl text-white tracking-tight leading-[1.04]">
                ¿Qué te gustaría{" "}
                <span className="italic bg-gradient-to-r from-[#00E5FF] to-[#18E6CC] bg-clip-text text-transparent">
                  transformar?
                </span>
              </h2>
              <p className="text-sm text-slate-400 font-normal">
                Selecciona tu objetivo y te mostramos cómo conectamos diseño, estrategia e ingeniería para lograrlo.
              </p>
            </div>

            {/* 5 Interactive Radio Rows */}
            <div className="space-y-2.5">
              {GOAL_OPTIONS.map((option) => {
                const isSelected = option.id === selectedId;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSelectedId(option.id)}
                    className={`w-full px-5 py-4 rounded-2xl border text-left flex items-center justify-between gap-4 transition-all duration-250 cursor-pointer ${
                      isSelected
                        ? "bg-[#00E5FF]/[0.09] border-[#00E5FF]/65 text-white shadow-[0_0_28px_rgba(0,229,255,0.14)]"
                        : "bg-white/[0.025] border-white/[0.08] text-slate-300 hover:bg-white/[0.05] hover:border-white/20 hover:text-white"
                    }`}
                  >
                    <span className="font-display text-sm sm:text-base font-medium tracking-tight">
                      {option.label}
                    </span>

                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${
                        isSelected
                          ? "bg-[#00E5FF] text-[#05070B] shadow-[0_0_12px_#00E5FF]"
                          : "border border-white/25 bg-transparent"
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Dynamic Proposal Panel */}
            <div className="rounded-2xl bg-[#050912]/90 border border-[#00E5FF]/25 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold tracking-[0.18em] uppercase text-[#00E5FF] flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Nuestra propuesta para ti</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400 px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08]">
                  {activeGoal.deliverable}
                </span>
              </div>

              <p className="text-sm sm:text-base text-slate-200 leading-relaxed font-normal">
                {activeGoal.proposal}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onStartAdvisorWithGoal?.(activeGoal.prompt)}
                  className="shimmer-sweep px-5 py-3 rounded-xl bg-white hover:bg-slate-100 text-[#05070B] font-mono font-bold text-[11px] uppercase tracking-[0.14em] inline-flex items-center gap-2 transition-all cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Hablar con Sofía e Iván sobre esto</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenProjectModal}
                  className="px-5 py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.14] hover:border-[#00E5FF]/50 text-white font-mono font-semibold text-[11px] uppercase tracking-[0.14em] inline-flex items-center gap-2 transition-all cursor-pointer"
                >
                  <span>Cotizar mi proyecto</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#00E5FF]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
