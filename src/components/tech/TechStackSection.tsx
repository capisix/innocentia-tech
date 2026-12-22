"use client";

import React, { useState } from "react";
import SpotlightCard from "../common/SpotlightCard";

export default function TechStackSection() {
  const [filter, setFilter] = useState("TODOS");

  const stack = [
    { name: "React / Next.js", category: "FRONTEND", color: "#00E5FF", desc: "Frameworks web de máxima velocidad y renderizado Edge de vanguardia." },
    { name: "Flutter", category: "MOBILE", color: "#38BDF8", desc: "Aplicaciones nativas a 60 FPS para iOS y Android." },
    { name: "Node.js", category: "BACKEND", color: "#18E6CC", desc: "Microservicios asíncronos y APIs de baja latencia." },
    { name: "Python", category: "AI CORE", color: "#F59E0B", desc: "Pipelines de ciencia de datos, machine learning e IA avanzada." },
    { name: "Docker", category: "INFRA", color: "#3B82F6", desc: "Contenedores y despliegues aislados de alta portabilidad." },
    { name: "OpenAI API", category: "AI CORE", color: "#10B981", desc: "Modelos avanzados y procesamiento sintáctico en tiempo real." },
    { name: "Anthropic Claude", category: "AI CORE", color: "#F97316", desc: "Razonamiento lógico complejo y análisis documental masivo." },
    { name: "Google Gemini", category: "AI CORE", color: "#A855F7", desc: "Modelos multimodales de texto, imagen, video y código." },
    { name: "Supabase", category: "DATABASE", color: "#10B981", desc: "Backend con PostgreSQL, Auth y websockets Realtime." },
    { name: "PostgreSQL", category: "DATABASE", color: "#38BDF8", desc: "Base de datos relacional transaccional de grado empresarial." },
    { name: "AWS Cloud", category: "INFRA", color: "#FF8800", desc: "Infraestructura serverless, almacenamiento S3 y CDN global." },
    { name: "Cloudflare", category: "INFRA", color: "#FF3858", desc: "Protección DDoS, Edge Workers y aceleración DNS." },
  ];

  const categories = ["TODOS", "FRONTEND", "MOBILE", "BACKEND", "AI CORE", "DATABASE", "INFRA"];

  const filteredStack = filter === "TODOS" ? stack : stack.filter((s) => s.category === filter);

  return (
    <section
      id="tech"
      className="relative py-24 sm:py-28 bg-transparent overflow-hidden border-t border-white/[0.08]"
    >
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 relative z-10 space-y-12">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08] text-left">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-3 text-[11px] font-mono tracking-[0.22em] text-[#00E5FF] uppercase">
              <span className="w-6 h-px bg-[#00E5FF]" />
              <span>TECNOLOGÍA &amp; INFRAESTRUCTURA</span>
            </div>

            <h2 className="font-editorial text-4xl sm:text-5xl lg:text-[58px] text-white tracking-tight leading-[1.03]">
              Stack de <span className="italic text-slate-300">vanguardia.</span>
            </h2>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`px-3.5 py-1.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-[0.14em] transition-all cursor-pointer ${
                  filter === cat
                    ? "bg-white text-[#05070B]"
                    : "bg-white/[0.04] border border-white/[0.09] text-slate-400 hover:text-white hover:border-white/25"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Stack Spotlight Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 text-left">
          {filteredStack.map((item) => (
            <SpotlightCard
              key={item.name}
              spotlightColor={`${item.color}1E`}
              borderGlowColor={`${item.color}50`}
              className="p-6 rounded-2xl bg-[#090D14]/90 border border-white/[0.08] transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between"
            >
              <div className="relative z-10 space-y-3.5">
                <span
                  className="inline-block text-[9.5px] font-mono font-bold px-2.5 py-0.5 rounded uppercase tracking-[0.14em] border"
                  style={{
                    backgroundColor: `${item.color}14`,
                    color: item.color,
                    borderColor: `${item.color}36`,
                  }}
                >
                  {item.category}
                </span>
                <h3 className="font-display text-lg font-semibold text-white tracking-tight">
                  {item.name}
                </h3>
                <p className="text-xs text-slate-400 font-normal leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </section>
  );
}
