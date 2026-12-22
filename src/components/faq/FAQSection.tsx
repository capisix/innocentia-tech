"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Terminal } from "../../lib/icons";

const EDITORIAL_FAQS = [
  {
    q: "¿Qué garantiza el estándar Dual Core de Innocentia Tech?",
    a: "Cada proyecto combina dos equipos en sincronía: Sofía lidera la dirección visual, branding y experiencia de usuario a 60 FPS, mientras Iván construye la arquitectura cloud, base de datos, pagos directos y automatización con IA. El resultado es código 100% tuyo, cero plantillas genéricas y velocidad Edge.",
  },
  {
    q: "¿El código fuente, dominio y base de datos son 100% de mi empresa?",
    a: "Sí. Al entregar tu proyecto transferimos el repositorio Git completo, documentación técnica y control total de tu infraestructura (Vercel, AWS, Cloudflare o Supabase). Nunca quedas atado a licencias ocultas ni intermediarios.",
  },
  {
    q: "¿Cuánto tiempo toma lanzar una plataforma web, app móvil o ecosistema dual?",
    a: "Un sitio web editorial de alta gama o cotizador inteligente se lanza en 2 a 4 semanas. Una plataforma SaaS, ecosistema Dual (Web Pública + WebApp Privada como GIOPRANA o IKAL) o aplicación móvil iOS/Android toma entre 4 y 10 semanas con avances navegables cada semana.",
  },
  {
    q: "¿Pueden integrar pagos directos con tarjeta, SPEI y WhatsApp sin comisiones abusivas?",
    a: "Totalmente. Conectamos Stripe, Mercado Pago, transferencia SPEI y WhatsApp Business Cloud API directo a tus cuentas bancarias para que conserves el 100% de tus márgenes sin regalar el 30% a plataformas externas.",
  },
  {
    q: "¿Cómo funciona el Sistema POS 360° para Restaurantes desde $2,000 MXN/mes?",
    a: "Incluye punto de venta táctil en la nube, cortes de caja en 5 minutos, control de inventario de cocina, menú digital QR con pedidos directos sin comisiones y tesorería multi-cuenta. En el plan anual ($20,000 MXN) ahorras 2 meses y la implementación cuesta $0.",
  },
  {
    q: "¿Trabajan únicamente en Mérida o atienden proyectos en todo México y EE.UU.?",
    a: "Nuestra sede creativa y de ingeniería está en Mérida, Yucatán, pero desarrollamos y operamos plataformas en producción para empresas en todo México, Riviera Maya, Estados Unidos y Latinoamérica con soporte continuo 24/7.",
  },
];

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="preguntas"
      className="relative py-24 sm:py-28 bg-transparent border-t border-white/[0.08]"
    >
      <div className="max-w-[1320px] mx-auto px-5 sm:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Left Editorial Sticky Column (Matching Reference Video Frame 00:04) */}
          <div className="lg:col-span-4 space-y-5 text-left lg:sticky lg:top-28">
            <div className="inline-flex items-center gap-3 text-[11px] font-mono tracking-[0.22em] text-[#18E6CC] uppercase">
              <span className="w-6 h-px bg-[#18E6CC]" />
              <span>CENTRO DE RESPUESTAS</span>
            </div>

            <h2 className="font-editorial text-4xl sm:text-5xl text-white leading-[1.04] tracking-tight">
              Preguntas <span className="italic text-slate-300">frecuentes</span>
            </h2>

            <p className="text-sm text-slate-400 leading-relaxed font-normal max-w-sm">
              Todo lo que necesitas saber sobre nuestro estándar de ingeniería, tiempos de entrega, propiedad intelectual, pagos e Inteligencia Artificial.
            </p>

            <div className="pt-2">
              <Link
                href="/faq"
                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.12] hover:border-[#00E5FF]/50 text-xs font-mono font-semibold text-white uppercase tracking-[0.14em] transition-all"
              >
                <Terminal className="w-3.5 h-3.5 text-[#00E5FF]" />
                <span>Ver las 22 preguntas</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </Link>
            </div>
          </div>

          {/* Right Clean Hairline Accordion List */}
          <div className="lg:col-span-8 divide-y divide-white/[0.08] border-y border-white/[0.08] text-left">
            {EDITORIAL_FAQS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q} className="group">
                  <button
                    type="button"
                    onClick={() => toggle(idx)}
                    aria-expanded={isOpen}
                    className="w-full py-6 flex items-center justify-between gap-6 text-left cursor-pointer"
                  >
                    <span className="font-display text-base sm:text-lg font-medium text-white group-hover:text-[#7CEFFF] transition-colors leading-snug">
                      {item.q}
                    </span>
                    <span
                      className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-all duration-300 ${
                        isOpen
                          ? "border-[#18E6CC]/60 bg-[#18E6CC]/15 text-[#18E6CC] rotate-45"
                          : "border-white/15 bg-white/[0.02] text-slate-400 group-hover:border-white/30 group-hover:text-white"
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                    </span>
                  </button>

                  <div
                    className={`grid transition-all duration-300 ease-out ${
                      isOpen ? "grid-rows-[1fr] opacity-100 pb-6" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="text-sm text-slate-400 leading-relaxed pr-8 sm:pr-12">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
