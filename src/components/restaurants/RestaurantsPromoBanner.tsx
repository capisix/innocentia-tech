"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2, ExternalLink, Flame, Sparkles } from "../../lib/icons";

export default function RestaurantsPromoBanner() {
  const waMsg = encodeURIComponent(
    "Hola Innocentia Tech, quiero información y demo del Sistema POS para Restaurantes desde $2,000/mes o $20,000/año."
  );

  return (
    <section
      id="restaurantes"
      className="relative py-20 sm:py-24 bg-transparent overflow-hidden border-t border-white/[0.08]"
    >
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 relative z-10">
        <div className="relative rounded-[28px] bg-gradient-to-br from-[#190B12]/95 via-[#090D14]/95 to-[#15100A]/95 border border-white/[0.12] hover:border-[#FF3858]/50 p-6 sm:p-10 shadow-[0_28px_80px_-24px_rgba(0,0,0,0.85)] transition-all duration-500 overflow-hidden backdrop-blur-2xl">
          {/* Ambient Glows */}
          <div className="absolute -top-28 -left-24 w-96 h-96 bg-[#FF3858]/20 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute -bottom-28 -right-24 w-96 h-96 bg-[#FF8800]/20 rounded-full blur-[120px] pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Content (7 cols) */}
            <div className="lg:col-span-7 space-y-5 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FF3858]/20 border border-[#FF3858]/60 text-[#FF8FA3] text-[10px] sm:text-[11px] font-mono font-black uppercase tracking-wider">
                  <Flame className="w-3.5 h-3.5 text-[#FF8800]" />
                  <span>PROMOCIÓN GASTRONÓMICA • AHORRA 33% VS. SISTEMAS DE $3,000/MES</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono font-bold uppercase">
                  <Sparkles className="w-3 h-3" />
                  <span>Setup $0 en Plan Anual</span>
                </span>
              </div>

              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.08]">
                ¿Tienes restaurante, taquería o cafetería?{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF3858] via-[#FF8800] to-[#FACC15]">
                  Sistema POS 360° desde $2,000/mes
                </span>
              </h2>

              <p className="text-sm sm:text-base text-gray-200 font-light leading-relaxed max-w-2xl">
                Deja de pagar <span className="text-gray-400 line-through">$3,000/mes ($30,000/año)</span> o regalar el 30% a apps de reparto. Lanza el mismo sistema operativo en la nube de{" "}
                <strong className="text-white">Taquería Larry</strong> en cualquier tablet o celular:{" "}
                <strong className="text-amber-300">$2,000 MXN/mes</strong> o{" "}
                <strong className="text-emerald-300">$20,000 MXN/año</strong> (2 meses gratis + implementación sin costo).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-gray-200 pt-1">
                {[
                  "POS táctil rápido + corte de caja en 5 minutos",
                  "Inventario de cocina y alertas de mermas / bodegas",
                  "Menú digital QR y pedidos directos (0% comisiones)",
                  "Tesorería multi-cuenta (Efectivo, BBVA, Albo, Spin)",
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-black/45 border border-white/10"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#FF8800] shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  href="/restaurantes"
                  className="btn-sofia-gradient px-6 py-3.5 rounded-2xl text-xs uppercase tracking-wider inline-flex items-center gap-2 transition-all"
                >
                  <span>Ver Planes ($2,000/mes · $20,000/año)</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <a
                  href={`https://wa.me/529601771556?text=${waMsg}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3.5 rounded-2xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/50 text-emerald-300 hover:text-white font-mono font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 transition-all"
                >
                  <span>Pedir Demo por WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Right Visual Card (5 cols) */}
            <div className="lg:col-span-5 space-y-3">
              <Link
                href="/restaurantes"
                className="block rounded-3xl overflow-hidden bg-[#0a0c12] border border-white/15 hover:border-[#FF8800]/70 transition-all shadow-2xl group"
              >
                <div className="px-4 py-2.5 bg-black/85 border-b border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold text-[#FF8800] uppercase">
                    🍽️ SISTEMA EN PRODUCCIÓN • POS 360°
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300 font-bold">
                    Ahorra $10,000/año
                  </span>
                </div>
                <div className="relative w-full aspect-[16/10] bg-[#08090e] overflow-hidden">
                  <Image
                    src="/images/apps/app_tacoslarry.png"
                    alt="Sistema POS 360° para Restaurantes Innocentia Tech"
                    fill
                    className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </div>
                <div className="p-4 bg-black/85 border-t border-white/10 grid grid-cols-2 gap-3 text-left">
                  <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
                    <span className="text-[10px] font-mono text-gray-400 block">DESDE MENSUAL</span>
                    <strong className="text-lg font-black text-white">$2,000</strong>
                    <span className="text-[10px] font-mono text-gray-400"> MXN/mes</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FF3858]/15 border border-[#FF3858]/50">
                    <span className="text-[10px] font-mono text-amber-300 font-bold block">
                      ANUAL (2 MESES GRATIS)
                    </span>
                    <strong className="text-lg font-black text-white">$20,000</strong>
                    <span className="text-[10px] font-mono text-emerald-300"> + Setup $0</span>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
