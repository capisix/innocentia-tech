"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import Navbar from "../../components/navbar/Navbar";
import Footer from "../../components/footer/Footer";
import AmbientLivingCanvas from "../../components/common/AmbientLivingCanvas";
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Zap,
  Smartphone,
  Globe,
  ExternalLink,
  Clock,
  DollarSign,
  TrendingUp,
  ChevronRight,
  Users,
  Building2,
  Flame,
  Layers,
} from "../../lib/icons";

export default function RestaurantesClient() {
  const [billing, setBilling] = useState<"anual" | "mensual">("anual");
  const [branches, setBranches] = useState<number>(1);

  const competitorAnnual = branches * 30000;
  const innocentiaAnnual = branches * 20000;
  const annualSavings = competitorAnnual - innocentiaAnnual;

  const waUrl = (msg: string) =>
    `https://wa.me/529601771556?text=${encodeURIComponent(msg)}`;

  const plans = [
    {
      id: "esencial",
      name: "Plan Restaurante",
      badge: "DESDE $2,000/MES · 1 SUCURSAL",
      monthlyPrice: "$2,000",
      annualPrice: "$20,000",
      annualPerMonth: "$1,667/mes efectivo",
      setupNote:
        billing === "anual"
          ? "✓ Implementación y capacitación $0 GRATIS"
          : "Arranque único de menú y capacitación: $3,500 MXN",
      highlight: false,
      accentBorder: "border-white/15 hover:border-[#FF8800]/60",
      accentColor: "#FF8800",
      description:
        "Ideal para taquerías, cafeterías, dark kitchens y restaurantes de 1 sucursal que quieren control total sin pagar $3,000/mes.",
      features: [
        "1 sucursal con usuarios ilimitados (cajeros, meseros y cocina)",
        "Punto de Venta (POS) táctil en cualquier tablet, laptop o celular",
        "Corte de caja automático por turno y métodos de pago",
        "Control de inventario de cocina y alertas de stock bajo",
        "Menú digital QR para pedidos directos sin pagar 30% a apps",
        "Reportes de ventas por día, producto y horario pico",
        "Soporte directo en español por WhatsApp",
      ],
      ctaText:
        billing === "anual"
          ? "Contratar Plan Anual ($20,000)"
          : "Empezar Plan Mensual ($2,000/mes)",
      waMsg:
        billing === "anual"
          ? "Hola Innocentia Tech, quiero información del Plan Restaurante Anual ($20,000 MXN con implementación gratis) para mi negocio."
          : "Hola Innocentia Tech, quiero información del Plan Restaurante Mensual ($2,000 MXN/mes) para mi negocio.",
    },
    {
      id: "pro",
      name: "Plan Multi-Sucursal Pro",
      badge: "★ MÁS POPULAR • HASTA 3 SUCURSALES",
      monthlyPrice: "$2,900",
      annualPrice: "$29,000",
      annualPerMonth: "$2,417/mes efectivo",
      setupNote:
        billing === "anual"
          ? "✓ Implementación, migración y capacitación $0 GRATIS"
          : "Arranque multi-sucursal y carga de recetas: $4,500 MXN",
      highlight: true,
      accentBorder: "border-[#FF3858]/70 shadow-[0_25px_80px_rgba(255,56,88,0.22)]",
      accentColor: "#FF3858",
      description:
        "La misma arquitectura en producción de Taquería Larry: control de 3 bodegas, tesorería multi-cuenta, repartidores y asistente con IA.",
      features: [
        "Hasta 3 sucursales o puntos de venta sincronizados en tiempo real",
        "Todo lo incluido en el Plan Restaurante",
        "Inventario por recetas, control de mermas y hasta 3 bodegas",
        "Tesorería multi-cuenta bancaria (Efectivo, BBVA, Albo, Spin OXXO)",
        "Módulo de vendedores, repartidores, rutas de envío y comisiones",
        "Cuentas por cobrar (CxC), proveedores (CxP) y calendario de avisos",
        "Asistente IA integrado para consultas de ventas y exportación Excel",
      ],
      ctaText:
        billing === "anual"
          ? "Elegir Pro Anual ($29,000)"
          : "Elegir Pro Mensual ($2,900/mes)",
      waMsg:
        billing === "anual"
          ? "Hola Innocentia Tech, me interesa el Plan Multi-Sucursal Pro Anual ($29,000 MXN) para mis restaurantes."
          : "Hola Innocentia Tech, me interesa el Plan Multi-Sucursal Pro Mensual ($2,900 MXN/mes) para mis restaurantes.",
    },
    {
      id: "cadena",
      name: "Cadena & Franquicia",
      badge: "A MEDIDA • +4 SUCURSALES",
      monthlyPrice: "A medida",
      annualPrice: "A medida",
      annualPerMonth: "Descuento por volumen de sucursales",
      setupNote: "Incluye arquitecto técnico, migración completa y SLA dedicado",
      highlight: false,
      accentBorder: "border-[#00D1FF]/40 hover:border-[#00D1FF]",
      accentColor: "#00D1FF",
      description:
        "Para grupos restauranteros y franquicias que requieren marca blanca, app móvil propia o integraciones contables/SAT.",
      features: [
        "Sucursales y bodegas ilimitadas con tablero corporativo para socios",
        "Facturación electrónica CFDI / SAT automatizada desde el ticket",
        "App móvil propia con tu marca en iOS y Android para pedidos",
        "Permisos avanzados por socio, gerente regional y auditoría en vivo",
        "Conexión con ERP, contabilidad o pasarelas Stripe / Clip / MercadoPago",
        "Soporte prioritario 24/7 y desarrollos exclusivos a medida",
      ],
      ctaText: "Cotizar para mi Cadena →",
      waMsg:
        "Hola Innocentia Tech, tengo una cadena/grupo de restaurantes y quiero cotizar el Plan Cadena & Franquicia.",
    },
  ];

  const comparisons = [
    {
      feature: "Costo mensual por sucursal",
      traditional: "$3,000+ MXN / mes",
      innocentia: "Desde $2,000 MXN / mes (-33%)",
    },
    {
      feature: "Pago anual",
      traditional: "$30,000+ MXN / año",
      innocentia: "$20,000 MXN / año (ahorras $10,000)",
    },
    {
      feature: "Implementación y capacitación",
      traditional: "$5,000 a $12,000 MXN extra",
      innocentia: "$0 GRATIS en plan anual",
    },
    {
      feature: "Equipo / Hardware requerido",
      traditional: "Licencias Windows o terminales caras",
      innocentia: "Cualquier tablet, laptop o celular (100% nube)",
    },
    {
      feature: "Menú QR y pedidos a domicilio",
      traditional: "Módulo aparte o 25–30% a apps terceras",
      innocentia: "Incluido · 0% comisiones por pedido",
    },
    {
      feature: "Corte de caja y control bancario",
      traditional: "Conciliación lenta al cierre",
      innocentia: "Automático en 5 min (Efectivo, BBVA, Albo, Spin)",
    },
    {
      feature: "Asistente con IA y reportes",
      traditional: "No incluido",
      innocentia: "Incluido en Plan Pro (reportes en 1 clic)",
    },
  ];

  const modules = [
    {
      icon: Zap,
      color: "#FF3858",
      title: "Punto de Venta (POS) en 15s",
      desc: "Interfaz táctil modo noche para cobrar mesas, mostrador o para llevar sin filas ni errores en comandas.",
    },
    {
      icon: Layers,
      color: "#FF8800",
      title: "Inventario de Cocina & Bodegas",
      desc: "Descuenta automáticamente carne, bebidas e insumos por platillo vendido y evita fugas o mermas.",
    },
    {
      icon: DollarSign,
      color: "#10B981",
      title: "Corte de Caja & Multi-Cuenta",
      desc: "Concilia efectivo, tarjeta, transferencias BBVA, Albo y Spin OXXO en minutos con cero descuadres.",
    },
    {
      icon: Smartphone,
      color: "#00D1FF",
      title: "Menú Digital QR Sin Comisiones",
      desc: "Tus clientes piden directo desde su celular para recoger o a domicilio sin regalar el 30% a apps.",
    },
    {
      icon: Users,
      color: "#A855F7",
      title: "Vendedores, Meseros y Repartidores",
      desc: "Control de turnos, rutas de envío, propinas y cálculo automático de comisiones en tiempo real.",
    },
    {
      icon: Sparkles,
      color: "#FACC15",
      title: "Asistente IA & Supervisión Móvil",
      desc: "Consulta tus ventas del día desde el celular de socios y descarga reportes listos para Excel.",
    },
  ];

  return (
    <main className="relative min-h-screen bg-[#040407] text-[#F3F4F6] overflow-x-hidden selection:bg-[#FF3858]/30 selection:text-white">
      <AmbientLivingCanvas />
      <Navbar />

      <div className="pt-28 sm:pt-32 pb-24 px-4 sm:px-6 max-w-7xl mx-auto space-y-20 relative z-10 text-left">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-mono text-gray-400">
          <Link href="/" className="hover:text-[#00D1FF] transition-colors">
            Inicio
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-white font-bold">Sistema POS para Restaurantes</span>
        </nav>

        {/* ================================================================
            HERO SECTION
           ================================================================ */}
        <section className="relative rounded-[36px] bg-gradient-to-br from-[#1b0d14]/95 via-[#090910]/95 to-[#16100a]/95 border border-[#FF3858]/40 p-6 sm:p-10 lg:p-12 shadow-[0_25px_90px_rgba(255,56,88,0.16)] overflow-hidden backdrop-blur-2xl">
          <div className="absolute -top-28 -left-28 w-96 h-96 bg-[#FF3858]/20 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute -bottom-28 -right-28 w-96 h-96 bg-[#FF8800]/20 rounded-full blur-[120px] pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Pitch */}
            <div className="lg:col-span-6 space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FF3858]/20 border border-[#FF3858]/50 text-[#FF8FA3] text-[11px] font-mono font-black uppercase tracking-wider">
                  <Flame className="w-3.5 h-3.5 text-[#FF8800]" />
                  <span>AHORRA 33% VS. SISTEMAS DE $3,000/MES</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono font-bold uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Listo para operar hoy</span>
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-[1.08]">
                Sistema POS 360° para{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF3858] via-[#FF8800] to-[#FACC15]">
                  Restaurantes, Taquerías y Cafeterías
                </span>
              </h1>

              <p className="text-base sm:text-lg text-gray-300 font-light leading-relaxed">
                ¿Por qué pagar <strong className="text-gray-400 line-through">$3,000/mes o $30,000/año</strong> por un sistema viejo? Controla ventas, cocina, inventario, corte de caja y pedidos directos en la nube{" "}
                <strong className="text-white">desde $2,000 MXN/mes o $20,000 MXN/año</strong> (con 2 meses gratis e implementación sin costo).
              </p>

              {/* Price Anchor Pills */}
              <div className="grid grid-cols-2 gap-3 max-w-md">
                <div className="p-4 rounded-2xl bg-black/60 border border-[#FF8800]/40 space-y-0.5">
                  <span className="text-[10px] font-mono text-[#FF8800] uppercase font-bold block">
                    PLAN MENSUAL DESDE
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl sm:text-3xl font-black text-white">$2,000</span>
                    <span className="text-xs font-mono text-gray-400">MXN/mes</span>
                  </div>
                  <span className="text-[10px] text-gray-400 block">Por sucursal · Sin plazos forzosos</span>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-[#FF3858]/20 to-[#FF8800]/15 border border-[#FF3858]/60 space-y-0.5 relative">
                  <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-[#FF3858] text-white text-[9px] font-mono font-black uppercase">
                    2 MESES GRATIS
                  </span>
                  <span className="text-[10px] font-mono text-amber-300 uppercase font-bold block">
                    PLAN ANUAL DESDE
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl sm:text-3xl font-black text-white">$20,000</span>
                    <span className="text-xs font-mono text-gray-300">MXN/año</span>
                  </div>
                  <span className="text-[10px] text-emerald-300 font-semibold block">
                    + Implementación $0 GRATIS
                  </span>
                </div>
              </div>

              {/* Hero CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={waUrl(
                    "Hola Innocentia Tech, quiero agendar una demo del Sistema para Restaurantes (desde $2,000/mes o $20,000/año)."
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-sofia-gradient px-7 py-4 rounded-2xl text-xs sm:text-sm uppercase tracking-wider inline-flex items-center gap-2 transition-all"
                >
                  <span>Solicitar Demo por WhatsApp</span>
                  <ArrowRight className="w-4 h-4" />
                </a>

                <a
                  href="https://multicommerce-omega.vercel.app/tacoslarry"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-4 rounded-2xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/20 text-white font-mono font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 transition-all"
                >
                  <span>Probar Demo Real (Taquería Larry)</span>
                  <ExternalLink className="w-4 h-4 text-[#00D1FF]" />
                </a>
              </div>
            </div>

            {/* Right Real System Preview */}
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-3xl overflow-hidden bg-[#0a0c12] border border-white/15 shadow-2xl">
                <div className="px-4 py-2.5 bg-black/85 border-b border-white/10 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold text-[#FF8800] uppercase flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>SISTEMA REAL EN PRODUCCIÓN • TAQUERÍA LARRY</span>
                  </span>
                  <span className="text-[10px] font-mono text-gray-400">100% Web &amp; Móvil</span>
                </div>
                <div className="relative w-full aspect-[16/10] bg-[#08090e]">
                  <Image
                    src="/images/apps/app_tacoslarry.png"
                    alt="Panel General 360° Sistema POS para Restaurantes Innocentia Tech"
                    fill
                    className="object-cover object-top"
                    priority
                  />
                </div>
                <div className="p-4 bg-black/80 border-t border-white/10 grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-white/[0.03] border border-white/10">
                    <span className="text-base sm:text-lg font-black text-[#FF3858] block">-80%</span>
                    <span className="text-[10px] font-mono text-gray-300">Tiempo Corte de Caja</span>
                  </div>
                  <div className="p-2 rounded-xl bg-white/[0.03] border border-white/10">
                    <span className="text-base sm:text-lg font-black text-emerald-400 block">0%</span>
                    <span className="text-[10px] font-mono text-gray-300">Comisión por Pedido</span>
                  </div>
                  <div className="p-2 rounded-xl bg-white/[0.03] border border-white/10">
                    <span className="text-base sm:text-lg font-black text-[#00D1FF] block">100%</span>
                    <span className="text-[10px] font-mono text-gray-300">Control Inventario</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            PRICING PLANS SECTION (MENSUAL vs ANUAL)
           ================================================================ */}
        <section id="planes" className="space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF8800]/15 border border-[#FF8800]/40 text-[#FF8800] text-xs font-mono font-bold uppercase">
                <DollarSign className="w-3.5 h-3.5" />
                <span>PRECIOS TRANSPARENTES EN MXN</span>
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Elige el plan ideal para tu restaurante
              </h2>
              <p className="text-sm sm:text-base text-gray-300 font-light">
                Sin letras chiquitas ni equipos propietarios obligatorios. En pago anual te regalamos{" "}
                <strong className="text-emerald-300">2 meses gratis y la implementación completa ($0)</strong>.
              </p>
            </div>

            {/* Interactive Billing Toggle */}
            <div className="inline-flex items-center p-1.5 rounded-2xl bg-white/[0.05] border border-white/15 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setBilling("mensual")}
                className={`px-4 py-2.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                  billing === "mensual"
                    ? "bg-white text-black shadow-lg"
                    : "text-gray-300 hover:text-white"
                }`}
              >
                Pago Mensual
              </button>
              <button
                type="button"
                onClick={() => setBilling("anual")}
                className={`px-4 py-2.5 rounded-xl text-xs font-mono font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  billing === "anual"
                    ? "btn-sofia-gradient"
                    : "text-gray-300 hover:text-white"
                }`}
              >
                <span>Pago Anual</span>
                <span className="px-1.5 py-0.5 rounded bg-black/30 text-[10px]">-17% + Setup $0</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`relative rounded-[32px] p-6 sm:p-8 flex flex-col justify-between space-y-6 bg-gradient-to-b from-white/[0.06] via-black/85 to-black/95 border transition-all duration-300 hover:-translate-y-1 backdrop-blur-xl ${plan.accentBorder}`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-3 py-1 rounded-full text-[10px] font-mono font-black uppercase tracking-wider border"
                      style={{
                        color: plan.accentColor,
                        borderColor: `${plan.accentColor}66`,
                        backgroundColor: `${plan.accentColor}1a`,
                      }}
                    >
                      {plan.badge}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-2xl font-black text-white">{plan.name}</h3>
                    <p className="text-xs sm:text-sm text-gray-300 font-light leading-relaxed">
                      {plan.description}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-black/60 border border-white/10 space-y-1">
                    {plan.id === "cadena" ? (
                      <>
                        <span className="text-3xl font-black text-white block">Cotización</span>
                        <span className="text-xs font-mono text-[#00D1FF] block">
                          {plan.annualPerMonth}
                        </span>
                      </>
                    ) : billing === "anual" ? (
                      <>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-3xl sm:text-4xl font-black text-white">
                            {plan.annualPrice}
                          </span>
                          <span className="text-xs font-mono text-gray-400">MXN / año</span>
                        </div>
                        <span className="text-xs font-mono text-emerald-400 font-bold block">
                          Equivale a {plan.annualPerMonth} (2 meses gratis)
                        </span>
                      </>
                    ) : (
                      <>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-3xl sm:text-4xl font-black text-white">
                            {plan.monthlyPrice}
                          </span>
                          <span className="text-xs font-mono text-gray-400">MXN / mes</span>
                        </div>
                        <span className="text-xs font-mono text-gray-400 block">
                          O {plan.annualPrice} MXN/año con implementación gratis
                        </span>
                      </>
                    )}
                    <span className="text-[11px] font-mono text-amber-300 block pt-1">
                      {plan.setupNote}
                    </span>
                  </div>

                  <ul className="space-y-2.5">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-gray-200">
                        <CheckCircle2
                          className="w-4 h-4 shrink-0 mt-0.5"
                          style={{ color: plan.accentColor }}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={waUrl(plan.waMsg)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full py-3.5 px-5 rounded-2xl text-xs font-mono font-black uppercase tracking-wider text-center inline-flex items-center justify-center gap-2 transition-all ${
                    plan.highlight
                      ? "btn-sofia-gradient"
                      : plan.id === "cadena"
                      ? "btn-glass-cyan"
                      : "bg-white/10 hover:bg-white/20 border border-white/20 text-white"
                  }`}
                >
                  <span>{plan.ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* ================================================================
            SAVINGS CALCULATOR + DIRECT COMPARISON VS $3,000/MES
           ================================================================ */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive Savings Calculator */}
          <div className="lg:col-span-5 rounded-[32px] bg-gradient-to-b from-[#161018] via-black/90 to-black border border-[#FF8800]/40 p-6 sm:p-8 space-y-6 shadow-2xl">
            <div className="space-y-2">
              <span className="text-[11px] font-mono font-bold text-[#FF8800] uppercase">
                CALCULADORA DE AHORRO ANUAL
              </span>
              <h3 className="text-2xl font-black text-white">
                ¿Cuánto te ahorras frente a un sistema de $3,000/mes?
              </h3>
              <p className="text-xs text-gray-300 font-light">
                Ajusta el número de sucursales de tu restaurante y compara el gasto anual real:
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-gray-300">Número de sucursales:</span>
                <span className="px-3 py-1 rounded-full bg-[#FF8800]/20 border border-[#FF8800]/50 text-[#FF8800] font-black">
                  {branches} {branches === 1 ? "sucursal" : "sucursales"}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={6}
                step={1}
                value={branches}
                onChange={(e) => setBranches(Number(e.target.value))}
                className="w-full accent-[#FF3858] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-gray-500">
                <span>1</span>
                <span>2</span>
                <span>3</span>
                <span>4</span>
                <span>5</span>
                <span>6</span>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                <span className="text-xs text-gray-400">Competencia ($30,000/año × {branches})</span>
                <span className="text-sm font-mono font-bold text-gray-400 line-through">
                  ${competitorAnnual.toLocaleString("es-MX")} MXN
                </span>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FF3858]/15 border border-[#FF3858]/40">
                <span className="text-xs font-bold text-white">
                  Innocentia Restaurantes ($20,000/año × {branches})
                </span>
                <span className="text-base font-mono font-black text-white">
                  ${innocentiaAnnual.toLocaleString("es-MX")} MXN
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/50 text-center space-y-1">
                <span className="text-[10px] font-mono text-emerald-300 uppercase font-bold block">
                  TU AHORRO DIRECTO AL AÑO (+ SETUP GRATIS)
                </span>
                <span className="text-3xl font-black text-emerald-300 block">
                  ${annualSavings.toLocaleString("es-MX")} MXN
                </span>
              </div>
            </div>
          </div>

          {/* Comparison Table */}
          <div className="lg:col-span-7 rounded-[32px] bg-white/[0.03] border border-white/15 p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-bold text-[#00D1FF] uppercase">
                COMPARATIVA DIRECTA
              </span>
              <h3 className="text-2xl font-black text-white">
                Sistemas tradicionales vs. Innocentia Restaurantes 360°
              </h3>
            </div>

            <div className="divide-y divide-white/10">
              <div className="grid grid-cols-12 pb-3 text-[10px] font-mono uppercase text-gray-400 font-bold">
                <div className="col-span-4">Concepto</div>
                <div className="col-span-4">Otros ($3,000/mes)</div>
                <div className="col-span-4 text-emerald-300">Innocentia 360°</div>
              </div>
              {comparisons.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 py-3.5 gap-2 items-center text-xs"
                >
                  <div className="col-span-4 font-semibold text-white">{row.feature}</div>
                  <div className="col-span-4 text-gray-400">{row.traditional}</div>
                  <div className="col-span-4 text-emerald-300 font-bold">{row.innocentia}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================================================================
            6 CORE MODULES
           ================================================================ */}
        <section className="space-y-8">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-mono font-bold text-[#00D1FF] uppercase tracking-wider">
              TODO EN UNA SOLA PLATAFORMA
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-white">
              Diseñado para el ritmo real de una cocina en hora pico
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {modules.map((mod, idx) => {
              const Icon = mod.icon;
              return (
                <div
                  key={idx}
                  className="p-6 rounded-3xl bg-white/[0.03] border border-white/10 hover:border-white/25 transition-all space-y-3"
                >
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center border"
                    style={{
                      backgroundColor: `${mod.color}1a`,
                      borderColor: `${mod.color}55`,
                      color: mod.color,
                    }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-extrabold text-white">{mod.title}</h3>
                  <p className="text-xs sm:text-sm text-gray-300 font-light leading-relaxed">
                    {mod.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* ================================================================
            BOTTOM CTA
           ================================================================ */}
        <section className="p-8 sm:p-12 rounded-[36px] bg-gradient-to-r from-[#230e17] via-[#0d0d16] to-[#1a130b] border border-[#FF3858]/40 text-center space-y-6 shadow-2xl">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FF3858]/20 border border-[#FF3858]/50 text-[#FF8FA3] text-xs font-mono font-bold uppercase">
            <ShieldCheck className="w-4 h-4" />
            <span>ACTIVACIÓN EN MENOS DE 72 HORAS</span>
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-white max-w-3xl mx-auto">
            Deja de regalar $10,000+ al año en licencias caras o comisiones de apps
          </h2>
          <p className="text-sm sm:text-base text-gray-300 max-w-2xl mx-auto font-light">
            Te hacemos una demostración en vivo de 15 minutos con el menú de tu restaurante, taquería o cafetería sin compromiso.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <a
              href={waUrl(
                "Hola Innocentia Tech, quiero agendar mi demo de 15 minutos del Sistema POS para Restaurantes ($2,000/mes o $20,000/año)."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-sofia-gradient w-full sm:w-auto px-8 py-4 rounded-full text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all"
            >
              <span>Agendar Demo Gratis por WhatsApp</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <Link
              href="/proyectos/tacos-larry"
              className="w-full sm:w-auto px-8 py-4 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm uppercase tracking-wider transition-all"
            >
              Ver Caso de Éxito Taquería Larry →
            </Link>
          </div>
        </section>
      </div>

      <Footer />
    </main>
  );
}
