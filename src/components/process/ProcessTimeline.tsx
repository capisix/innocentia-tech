"use client";

import React, { useState } from "react";
import {
  Lightbulb,
  Paintbrush,
  Cpu,
  Code,
  ShieldCheck,
  Rocket,
  TrendingUp,
  CheckCircle2,
} from "../../lib/icons";

export default function ProcessTimeline() {
  const [activeStep, setActiveStep] = useState(0);

  const steps = [
    {
      title: "01. DESCUBRIMIENTO",
      subtitle: "Comprensión & Visión Estratégica",
      desc: "Analizamos tus objetivos comerciales y necesidades para definir el alcance exacto del producto. Escuchamos, comprendemos y descubrimos aquello que realmente se quiere construir antes de escribir la primera línea de código.",
      deliverables: [
        "Definición de requerimientos",
        "Análisis de viabilidad técnica",
        "Alcance y roadmap del proyecto",
        "Estrategia de arquitectura inicial",
      ],
      icon: Lightbulb,
      color: "#F59E0B",
      assigned: "Sofía & Iván (Sesión de Análisis)",
      badge: "FASE 01 · ENTENDIMIENTO",
    },
    {
      title: "02. DISEÑO & UX",
      subtitle: "Sofía UX & Design System",
      desc: "Sofía transforma las ideas en prototipos interactivos de alta fidelidad, paletas editoriales, arquitectura de información y experiencias naturales que priorizan a las personas antes que a la tecnología.",
      deliverables: [
        "Prototipo interactivo 60fps",
        "Design System & Branding",
        "Pruebas de navegabilidad UX",
        "Microanimaciones vectoriales",
      ],
      icon: Paintbrush,
      color: "#FF3858",
      assigned: "Sofía (Diseño & Experiencia)",
      badge: "FASE 02 · DISEÑO DE IMPACTO",
    },
    {
      title: "03. ARQUITECTURA CLOUD",
      subtitle: "Iván Logic & Cloud Spec",
      desc: "Iván estructura el esquema de base de datos relacional, la seguridad cifrada, los endpoints de API y la infraestructura serverless para garantizar que el sistema escale sin límites.",
      deliverables: [
        "Esquema PostgreSQL / Supabase",
        "Especificación de API endpoints",
        "Infraestructura Serverless AWS",
        "Protocolos de seguridad & Cifrado",
      ],
      icon: Cpu,
      color: "#A855F7",
      assigned: "Iván (Arquitectura de Datos)",
      badge: "FASE 03 · INGENIERÍA ROBUSTA",
    },
    {
      title: "04. DESARROLLO NATIVO",
      subtitle: "Código Limpio & Modular",
      desc: "Construimos la solución utilizando las tecnologías más potentes del mercado (Next.js, React 19, Node.js, Python, Flutter) siguiendo estándares internacionales de desarrollo software.",
      deliverables: [
        "Código fuente 100% a medida",
        "Integración de Inteligencia Artificial",
        "Módulos de backend asíncronos",
        "APIs & Webhooks conectados",
      ],
      icon: Code,
      color: "#00E5FF",
      assigned: "Iván & Equipo Dev",
      badge: "FASE 04 · DESARROLLO A MEDIDA",
    },
    {
      title: "05. COMPROBACIÓN & QA",
      subtitle: "Pruebas de Carga & Seguridad",
      desc: "Probamos rigurosamente funcionalidades, rendimiento, estabilidad, seguridad antibot y experiencia de usuario en diferentes dispositivos y escenarios extremos de uso.",
      deliverables: [
        "Auditoría de seguridad y cifrado",
        "Pruebas de carga masiva de usuarios",
        "Verificación de estabilidad 99.9%",
        "Optimización de velocidad < 100ms",
      ],
      icon: ShieldCheck,
      color: "#18E6CC",
      assigned: "Iván & QA Engineers",
      badge: "FASE 05 · CONTROL DE CALIDAD",
    },
    {
      title: "06. ENTREGA & DESPLIEGUE",
      subtitle: "Lanzamiento en Edge Global",
      desc: "Implementamos la solución en producción con Cloudflare Edge Workers / AWS, entregamos documentación completa y transferimos la propiedad intelectual al cliente.",
      deliverables: [
        "Despliegue oficial en producción",
        "Documentación técnica completa",
        "Transferencia de código y licencias",
        "Capacitación de uso al equipo",
      ],
      icon: Rocket,
      color: "#EC4899",
      assigned: "Sofía & Iván (Lanzamiento)",
      badge: "FASE 06 · DESPLIEGUE OFICIAL",
    },
    {
      title: "07. EVOLUCIÓN CONTINUA",
      subtitle: "Soporte, IA & Escalamiento",
      desc: "Acompañamos el crecimiento de la plataforma con mantenimiento evolutivo, nuevas funcionalidades, integración de agentes de IA y expansión internacional.",
      deliverables: [
        "Soporte y mantenimiento activo",
        "Telemetría de uso en vivo",
        "Nuevos módulos & Integraciones",
        "Optimización continua de IA",
      ],
      icon: TrendingUp,
      color: "#38BDF8",
      assigned: "Innocentia Support Core",
      badge: "FASE 07 · CRECIMIENTO FUTURO",
    },
  ];

  const current = steps[activeStep];
  const CurrentIcon = current.icon;

  return (
    <section
      id="proceso"
      className="relative py-24 sm:py-28 bg-transparent overflow-hidden border-t border-white/[0.08]"
    >
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 relative z-10 space-y-12">
        {/* Editorial Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08] text-left">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-3 text-[11px] font-mono tracking-[0.22em] text-[#00E5FF] uppercase">
              <span className="w-6 h-px bg-[#00E5FF]" />
              <span>METODOLOGÍA &amp; PIPELINE DE INGENIERÍA</span>
            </div>

            <h2 className="font-editorial text-4xl sm:text-5xl lg:text-[58px] text-white tracking-tight leading-[1.03]">
              Nuestro proceso de{" "}
              <span className="italic text-slate-300">desarrollo.</span>
            </h2>
          </div>

          <p className="text-slate-400 text-sm sm:text-base font-normal max-w-md leading-relaxed">
            Siete etapas auditables que garantizan dirección de arte impecable, arquitectura sólida y despliegues sin sorpresas.
          </p>
        </div>

        {/* Horizontal Architectural Phase Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            const isActive = activeStep === idx;
            return (
              <button
                key={step.title}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`p-3.5 rounded-xl border text-left transition-all duration-300 flex flex-col justify-between gap-3 cursor-pointer ${
                  isActive
                    ? "bg-white/[0.07] text-white"
                    : "bg-[#090D14]/80 border-white/[0.07] hover:border-white/20 text-slate-400 hover:text-slate-200"
                }`}
                style={{
                  borderColor: isActive ? `${step.color}88` : undefined,
                  boxShadow: isActive ? `0 12px 32px -16px ${step.color}66` : "none",
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-semibold text-slate-500">
                    0{idx + 1}
                  </span>
                  <Icon className="w-4 h-4" style={{ color: step.color }} />
                </div>
                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider leading-tight">
                  {step.title.split(". ")[1]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Phase Architectural Stage */}
        <div className="bg-[#090D14]/90 border border-white/[0.09] rounded-3xl p-6 sm:p-10 backdrop-blur-2xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Column: Stage Text & Deliverables */}
          <div className="lg:col-span-7 space-y-6 text-left flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${current.color}18`,
                    color: current.color,
                    border: `1px solid ${current.color}40`,
                  }}
                >
                  <CurrentIcon className="w-5 h-5" />
                </div>
                <div>
                  <span
                    className="text-[10px] font-mono font-bold tracking-[0.18em] uppercase block"
                    style={{ color: current.color }}
                  >
                    {current.badge}
                  </span>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    {current.title}
                  </h3>
                </div>
              </div>

              <p className="text-slate-300 text-sm sm:text-base font-normal leading-relaxed">
                {current.desc}
              </p>
            </div>

            {/* Deliverables Grid */}
            <div className="space-y-3 pt-5 border-t border-white/[0.08]">
              <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-[0.18em] block">
                ENTREGABLES CERTIFICADOS · FASE 0{activeStep + 1}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {current.deliverables.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2.5 text-xs text-slate-200 bg-white/[0.03] px-3.5 py-2.5 rounded-xl border border-white/[0.07]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#18E6CC] shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Telemetry Spec Sheet */}
          <div className="lg:col-span-5 bg-[#05080F] border border-white/[0.09] rounded-2xl p-6 space-y-5 text-left font-mono text-xs flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
              <span className="text-slate-400 font-semibold uppercase tracking-[0.16em] text-[10px]">
                SPEC RECORD · FASE 0{activeStep + 1}
              </span>
              <span className="px-2.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold border border-emerald-500/30 text-[10px] uppercase">
                AUDITADO
              </span>
            </div>

            <div className="space-y-3.5 text-[11px]">
              <div className="flex justify-between gap-3 py-1 border-b border-white/[0.05]">
                <span className="text-slate-500">Supervisión</span>
                <span className="text-white font-semibold text-right">{current.assigned}</span>
              </div>
              <div className="flex justify-between gap-3 py-1 border-b border-white/[0.05]">
                <span className="text-slate-500">Cadencia</span>
                <span className="text-slate-200 text-right">Sprints semanales</span>
              </div>
              <div className="flex justify-between gap-3 py-1 border-b border-white/[0.05]">
                <span className="text-slate-500">Control de Calidad</span>
                <span className="text-[#00E5FF] font-semibold text-right">QA 100% Verificado</span>
              </div>
              <div className="flex justify-between gap-3 py-1">
                <span className="text-slate-500">Motor</span>
                <span className="text-[#FF8AA0] font-semibold text-right">Innocentia Core v4.0</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-2.5">
              <div className="flex justify-between text-[10px] uppercase tracking-wider">
                <span className="text-slate-400">Progreso del Pipeline</span>
                <span className="text-white font-bold">
                  0{activeStep + 1} / 07
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${((activeStep + 1) / 7) * 100}%`,
                    backgroundColor: current.color,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
