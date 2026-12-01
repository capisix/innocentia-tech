"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Globe,
  Smartphone,
  Layers,
  CheckCircle2,
  ExternalLink,
  Share2,
  Check,
  Zap,
  ShieldCheck,
} from "../../../lib/icons";

type ViewMode = "integracion" | "webapp_simulator" | "web_live";
type WarehouseRole = "cliente" | "bodega";

const SUBSTRATES = [
  { id: "drywall", label: "Drywall / Tablaroca (1.0 mm)", minM2: 13, maxM2: 15 },
  { id: "masilla", label: "Masilla / Superficie lisa (2.0 mm)", minM2: 8.5, maxM2: 10 },
  { id: "alberca", label: "Revoco / Stucco / Alberca (4.5 mm)", minM2: 4.5, maxM2: 6 },
];

const TONES = [
  { name: "Natural", sku: "KIT-NAT-001", priceMxn: 1300, priceUsd: 300, hex: "#D5C9AC" },
  { name: "Gris", sku: "KIT-GRS-002", priceMxn: 1300, priceUsd: 300, hex: "#90958E" },
  { name: "Palo de Rosa", sku: "KIT-PDR-003", priceMxn: 1350, priceUsd: 312, hex: "#CDA999" },
  { name: "Azul Maya", sku: "KIT-AZM-004", priceMxn: 1350, priceUsd: 312, hex: "#448A94" },
  { name: "Verde Jade", sku: "KIT-VJD-005", priceMxn: 1350, priceUsd: 312, hex: "#839D83" },
  { name: "Amarillo Hacienda", sku: "KIT-AMH-006", priceMxn: 1350, priceUsd: 312, hex: "#CBA354" },
  { name: "Pixoy Rojo", sku: "KIT-PXR-007", priceMxn: 1400, priceUsd: 330, hex: "#A55D4D" },
  { name: "Negro", sku: "KIT-NGR-008", priceMxn: 1500, priceUsd: 350, hex: "#363D39" },
  { name: "Tierra", sku: "KIT-TRA-009", priceMxn: 1500, priceUsd: 350, hex: "#876E58" },
];

export default function IkalChukumDualDemoPage() {
  const [viewMode, setViewMode] = useState<ViewMode>("integracion");
  const [activeBridgeIdx, setActiveBridgeIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  // Interactive Dual Simulator State (Web Calculator -> WebApp Warehouse & Orders)
  const [role, setRole] = useState<WarehouseRole>("bodega");
  const [region, setRegion] = useState<"mx" | "usa">("mx");
  const [areaM2, setAreaM2] = useState(60);
  const [substrateId, setSubstrateId] = useState("drywall");
  const [toneSku, setToneSku] = useState("KIT-NAT-001");
  const [simulatedOrders, setSimulatedOrders] = useState([
    {
      folio: "COT-IK-2026-084",
      client: "Casa Playa · Costa Yucatán",
      warehouse: "Planta Mérida, Yuc.",
      tone: "Natural (KIT-NAT-001)",
      kits: 8,
      status: "En Ruta",
      statusColor: "text-cyan-300 bg-cyan-500/20 border-cyan-400/40",
    },
    {
      folio: "COT-US-2026-079",
      client: "Biscayne Design Studio",
      warehouse: "Bodega Miami, FL",
      tone: "Verde Jade (KIT-VJD-005)",
      kits: 5,
      status: "Listo en Bodega",
      statusColor: "text-emerald-300 bg-emerald-500/20 border-emerald-400/40",
    },
    {
      folio: "COT-IK-2026-073",
      client: "Villa Cenote Mocochá",
      warehouse: "Planta Mérida, Yuc.",
      tone: "Azul Maya (KIT-AZM-004)",
      kits: 12,
      status: "Entregado",
      statusColor: "text-[#A4BD91] bg-[#A4BD91]/20 border-[#A4BD91]/40",
    },
  ]);

  const liveWebUrl = "https://rad-cannoli-c6b3b6.netlify.app/";
  const liveAppUrl = "https://app.ikalchukum.com";

  const selectedSub = SUBSTRATES.find((s) => s.id === substrateId) || SUBSTRATES[0];
  const selectedTone = TONES.find((t) => t.sku === toneSku) || TONES[0];
  const minKits = Math.max(1, Math.ceil(areaM2 / selectedSub.maxM2));
  const recommendedKits = Math.max(1, Math.ceil(areaM2 / selectedSub.minM2));
  const totalSacks = recommendedKits * 3;
  const totalWaterL = recommendedKits * 20;
  const totalEstimate =
    region === "usa"
      ? `$${(recommendedKits * selectedTone.priceUsd).toLocaleString("en-US")} USD`
      : `$${(recommendedKits * selectedTone.priceMxn).toLocaleString("es-MX")} MXN`;

  const handleCopy = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(liveWebUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const handleDispatchToApp = () => {
    const nextNum = 85 + simulatedOrders.length;
    const newOrder = {
      folio: `${region === "usa" ? "COT-US" : "COT-IK"}-2026-0${nextNum}`,
      client: region === "usa" ? "Nuevo Proyecto U.S. (Web)" : "Nuevo Proyecto Web MX",
      warehouse: region === "usa" ? "Bodega Miami, FL" : "Planta Mérida, Yuc.",
      tone: `${selectedTone.name} (${selectedTone.sku})`,
      kits: recommendedKits,
      status: "Preparando en Bodega",
      statusColor: "text-amber-300 bg-amber-500/20 border-amber-400/40",
    };
    setSimulatedOrders((prev) => [newOrder, ...prev]);
  };

  const integrationEvents = [
    {
      id: "bridge_calc",
      webAction: "Arquitecto calcula 60 m² en Tablaroca (13–15 m²/kit) en el Sitio Web",
      badge: "COTIZADOR WEB → WEBAPP",
      appReaction:
        "El sistema dosifica automáticamente 5 Kits (15 sacos de 20 kg + 100 L de Agua de Chukum) y envía los datos listos a WhatsApp o a app.ikalchukum.com para emitir folio y PDF en 30 segundos.",
    },
    {
      id: "bridge_access",
      webAction: "Cliente o distribuidor hace clic en 'Ingresar a la App / Pedidos'",
      badge: "AISLAMIENTO PÚBLICO / PRIVADO",
      appReaction:
        "La página pública ikalchukum.com permanece 100% editorial y libre de paneles internos; al iniciar sesión se abre la WebApp privada con roles de Cliente, Asesor y Bodega.",
    },
    {
      id: "bridge_warehouse",
      webAction: "Bodega en Mérida o Miami actualiza estatus de despacho del pedido",
      badge: "BODEGA → NOTIFICACIÓN CLIENTE",
      appReaction:
        "Se descuenta stock exacto por SKU (KIT-NAT-001 a KIT-TRA-009), se actualiza la bitácora de entrega y el cliente recibe estatus en vivo por WhatsApp.",
    },
  ];

  const visualAssets = [
    {
      title: "Portada Editorial con Video Optimizado",
      category: "Front-Stage · 11.9 MB sin audio",
      spec: "Velo verde traslúcido + Barra cristalina",
      image: "/images/apps/ikal_web_live.jpg",
    },
    {
      title: "Albercas con Matices de Cenote",
      category: "Tono Natural · KIT-NAT-001",
      spec: "Curado 24–48 h + 7 días continuos",
      image: "/images/apps/ikal_piscina.jpg",
    },
    {
      title: "Sistema Completo 60 kg + 20 L",
      category: "Presentación Oficial",
      spec: "3 Sacos 20 kg + 1 Bidón 20 L + Llana",
      image: "/images/apps/ikal_kit.jpg",
    },
    {
      title: "WebApp Operativa & Control de Bodegas",
      category: "Back-Stage · app.ikalchukum.com",
      spec: "Cotizador 30s + Mérida & Miami",
      image: "/images/apps/ikal_webapp_dashboard.png",
    },
  ];

  return (
    <div className="min-h-screen bg-[#071210] text-[#F5F1E6] font-sans selection:bg-[#A4BD91]/30 selection:text-white">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-50 bg-[#081715]/95 backdrop-blur-2xl border-b border-[#A4BD91]/25 px-4 sm:px-8 py-3">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4">
          {/* Left: Back + Brand */}
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/proyectos/ikal-chukum"
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-mono text-gray-300 hover:text-white flex items-center gap-1.5 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#A4BD91]" />
              <span>Caso de Estudio</span>
            </Link>

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#F5F1E6] p-1 border border-[#A4BD91] flex items-center justify-center">
                <img
                  src="/images/apps/ikal_emblema.png"
                  alt="IKAL CHUKUM"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold tracking-[0.16em] text-sm sm:text-base text-[#A4BD91]">
                    IKAL CHUKUM
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#1D8088]/40 border border-[#A4BD91]/40 text-[9px] font-mono text-[#A4BD91] uppercase font-bold">
                    WEB + WEBAPP INTEGRADA
                  </span>
                </div>
                <span className="text-[10px] text-gray-400 block">
                  Belleza Artesanal · Alma Maya · México &amp; Estados Unidos
                </span>
              </div>
            </div>
          </div>

          {/* Center: 3-Mode Switcher */}
          <div className="flex items-center bg-black/60 p-1 rounded-2xl border border-[#A4BD91]/30 text-xs font-mono">
            <button
              type="button"
              onClick={() => setViewMode("integracion")}
              className={`px-3 sm:px-4 py-2 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === "integracion"
                  ? "bg-gradient-to-r from-[#A4BD91] to-[#1D8088] text-[#081715] shadow-[0_0_20px_rgba(164,189,145,0.4)]"
                  : "text-gray-300 hover:text-white"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>1. Arquitectura Web + WebApp</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode("webapp_simulator")}
              className={`px-3 sm:px-4 py-2 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === "webapp_simulator"
                  ? "bg-amber-500/90 text-black shadow-[0_0_20px_rgba(245,158,11,0.4)]"
                  : "text-gray-300 hover:text-white"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>2. Simulador Cotizador → Bodega</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode("web_live")}
              className={`px-3 sm:px-4 py-2 rounded-xl font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === "web_live"
                  ? "bg-[#1D8088] text-white border border-[#A4BD91]/50 shadow-[0_0_20px_rgba(29,128,136,0.5)]"
                  : "text-gray-300 hover:text-white"
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-[#A4BD91]" />
              <span>3. Navegar Web Demo en Vivo</span>
            </button>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-mono text-gray-200 flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-[#A4BD91]" />
              )}
              <span className="hidden sm:inline">{copied ? "¡Copiado!" : "Copiar Link"}</span>
            </button>

            <a
              href={liveWebUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-[#A4BD91] hover:bg-[#c0d6ae] text-[#081715] font-mono font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-lg transition-all"
            >
              <span>Abrir Web Demo</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* =====================================================================
          VIEW MODE 1: ARQUITECTURA DUAL (WEB EDITORIAL BILINGÜE + WEBAPP BODEGAS)
         ===================================================================== */}
      {viewMode === "integracion" && (
        <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 space-y-14">
          {/* Hero Explanation */}
          <section className="relative rounded-[32px] bg-gradient-to-br from-[#0c231f] via-[#091513] to-[#132215] border border-[#A4BD91]/35 p-6 sm:p-10 shadow-2xl overflow-hidden">
            <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#1D8088]/25 rounded-full blur-[120px] pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#A4BD91]/20 rounded-full blur-[120px] pointer-events-none" />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4 text-left">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#A4BD91]/15 border border-[#A4BD91]/40 text-xs font-mono text-[#A4BD91] font-bold uppercase">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>DEMO PRINCIPAL INNOCENTIA • ARQUITECTURA DUAL MX / USA</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-[1.1]">
                  IKAL CHUKUM:{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#A4BD91] via-[#F5F1E6] to-[#2ec4b6]">
                    Sitio Web Editorial Bilingüe + WebApp de Ventas y Bodegas
                  </span>
                </h1>

                <p className="text-sm sm:text-base text-gray-300 font-light leading-relaxed">
                  Un ecosistema real en producción diseñado por Innocentia Tech: por fuera, una{" "}
                  <strong className="text-white">Página Web Editorial pública</strong> (español e inglés) con video comprimido sin audio, visor Seco↔Agua, 9 matices reales con SKU, cotizador paramétrico y logística mundial; por dentro, una{" "}
                  <strong className="text-amber-300">WebApp Privada (app.ikalchukum.com)</strong> donde clientes, asesores y bodegas en Mérida y Miami emiten cotizaciones en 30 segundos y verifican estatus de entregas (+38% cierre de ventas).
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setViewMode("webapp_simulator")}
                    className="px-6 py-3.5 rounded-full bg-gradient-to-r from-[#A4BD91] to-[#1D8088] text-[#081715] font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-[0_0_25px_rgba(164,189,145,0.4)] hover:scale-105 transition-all cursor-pointer"
                  >
                    <Zap className="w-4 h-4" />
                    <span>Simular Flujo Cotizador → Bodega →</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewMode("web_live")}
                    className="px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-[#A4BD91]/40 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <Globe className="w-4 h-4 text-[#A4BD91]" />
                    <span>Navegar Sitio Demo Interactivo</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
                <div className="col-span-2 relative h-48 sm:h-56 rounded-2xl overflow-hidden border border-[#A4BD91]/40 shadow-2xl">
                  <Image
                    src="/images/apps/ikal_web_live.jpg"
                    alt="IKAL CHUKUM — Belleza artesanal. Alma Maya"
                    fill
                    className="object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-black/80 border border-[#A4BD91]/50 text-[#A4BD91]">
                      SITIO WEB EDITORIAL BILINGÜE
                    </span>
                    <span className="text-[10px] font-mono text-gray-200 bg-black/70 px-2 py-0.5 rounded-md">
                      MX / USA
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10 text-left space-y-1">
                  <span className="text-[10px] font-mono text-[#A4BD91] uppercase font-bold block">
                    PARTE 1 · FRONT-STAGE
                  </span>
                  <strong className="text-xs sm:text-sm text-white block">
                    Web Pública Editorial
                  </strong>
                  <span className="text-[11px] text-gray-400 block">
                    Video hero, 9 matices, visor Seco↔Agua, cotizador y videos PC/Celular.
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-black/50 border border-white/10 text-left space-y-1">
                  <span className="text-[10px] font-mono text-amber-300 uppercase font-bold block">
                    PARTE 2 · BACK-STAGE
                  </span>
                  <strong className="text-xs sm:text-sm text-white block">
                    WebApp Ventas &amp; Bodega
                  </strong>
                  <span className="text-[11px] text-gray-400 block">
                    app.ikalchukum.com · PDF 30s, folios, inventario Mérida &amp; Miami.
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* SIDE-BY-SIDE ARCHITECTURE */}
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-4">
              <div className="text-left space-y-1">
                <span className="text-xs font-mono text-[#A4BD91] uppercase tracking-widest font-bold block">
                  SEPARACIÓN E INTEGRACIÓN DE ENTORNOS
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-white">
                  ¿Cómo operan juntas la Web Pública y la WebApp de IKAL CHUKUM?
                </h2>
              </div>
              <span className="text-xs font-mono text-gray-400">
                Haz clic en los puentes centrales para ver la integración
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* LEFT: WEB PÚBLICA */}
              <div className="lg:col-span-5 rounded-[28px] bg-gradient-to-b from-[#0e201c] to-[#081210] border border-[#A4BD91]/40 p-6 flex flex-col justify-between space-y-5 shadow-xl text-left">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-[#A4BD91]/20 border border-[#A4BD91]/50 text-[#A4BD91] text-[10px] font-mono font-bold uppercase">
                      🌐 1. SITIO WEB PÚBLICO
                    </span>
                    <span className="text-[11px] font-mono text-gray-400">ikalchukum.com</span>
                  </div>

                  <div>
                    <h3 className="text-xl font-black text-white">
                      Presencia Editorial, Visor de Acabados &amp; Captación Global
                    </h3>
                    <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                      100% enfocada en inspirar arquitectos y clientes finales, sin código administrativo expuesto y optimizada para carga veloz en escritorio y móvil.
                    </p>
                  </div>

                  <div className="relative h-44 rounded-2xl overflow-hidden border border-white/15">
                    <Image
                      src="/images/apps/ikal_web_live.jpg"
                      alt="IKAL CHUKUM Web Editorial"
                      fill
                      className="object-cover object-top"
                    />
                  </div>

                  <div className="space-y-2 pt-1">
                    {[
                      "Portada con video comprimido (869 MB → 11.9 MB sin audio) y velo verde traslúcido.",
                      "Cortina interactiva Seco↔Agua con lupa macro 4× y control de luz solar.",
                      "Catálogo oficial de 9 matices reales con código SKU individual (KIT-NAT-001 a KIT-TRA-009).",
                      "Cotizador MX/USA calibrado: Tablaroca 13–15 m², Masilla 8.5–10 m² y Albercas 4.5–6 m².",
                      "Videos bilingües adaptativos (PC horizontal / Celular vertical) + Audio-Guía de 7 pasos.",
                      "Formulario de exportación mundial (MX) / envíos a todo el país (USA) + WhatsApp directo.",
                    ].map((item, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-start gap-2 text-xs text-gray-200"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#A4BD91] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setViewMode("web_live")}
                    className="w-full py-3 rounded-xl bg-[#A4BD91]/20 hover:bg-[#A4BD91] text-[#A4BD91] hover:text-[#081715] border border-[#A4BD91]/50 font-mono font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Navegar Web Pública en Vivo →
                  </button>
                </div>
              </div>

              {/* CENTER: BRIDGES */}
              <div className="lg:col-span-2 flex flex-col justify-center space-y-3">
                <div className="text-center py-2">
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono font-bold uppercase">
                    🔗 PUENTES WEB ↔ APP
                  </span>
                </div>

                {integrationEvents.map((ev, idx) => {
                  const isSelected = activeBridgeIdx === idx;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setActiveBridgeIdx(idx)}
                      className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer space-y-1.5 ${
                        isSelected
                          ? "bg-gradient-to-b from-[#A4BD91]/25 to-[#1D8088]/30 border-[#A4BD91] shadow-[0_0_25px_rgba(164,189,145,0.25)]"
                          : "bg-white/[0.03] border-white/10 hover:border-white/30"
                      }`}
                    >
                      <span className="text-[9px] font-mono font-bold text-[#A4BD91] uppercase block">
                        {ev.badge}
                      </span>
                      <p className="text-[11px] font-bold text-white leading-snug">
                        {ev.webAction}
                      </p>
                      <div className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 pt-1">
                        <span>Ver respuesta App</span>
                        <ArrowRight className="w-3 h-3" />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* RIGHT: WEBAPP PRIVADA */}
              <div className="lg:col-span-5 rounded-[28px] bg-gradient-to-b from-[#171612] to-[#0a1110] border border-amber-400/45 p-6 flex flex-col justify-between space-y-5 shadow-xl text-left">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-mono font-bold uppercase">
                      📦 2. WEBAPP OPERATIVA PRIVADA
                    </span>
                    <span className="text-[11px] font-mono text-emerald-400">
                      ● app.ikalchukum.com
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-black text-white">
                      Cotizador PDF en 30s, Folios, Clientes &amp; Control de Bodegas
                    </h3>
                    <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                      Solo cuando el cliente ingresa para comprar o el equipo inicia sesión se accede a la plataforma privada operativa de ventas y almacén.
                    </p>
                  </div>

                  <div className="relative h-44 rounded-2xl overflow-hidden border border-white/15">
                    <Image
                      src="/images/apps/ikal_webapp_dashboard.png"
                      alt="WebApp Operativa IKAL CHUKUM"
                      fill
                      className="object-cover object-top"
                    />
                  </div>

                  <div className="p-3.5 rounded-2xl bg-emerald-950/35 border border-emerald-500/40 space-y-1">
                    <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase block">
                      ⚡ RESPUESTA AUTOMÁTICA EN LA WEBAPP:
                    </span>
                    <p className="text-xs text-gray-200 leading-relaxed">
                      {integrationEvents[activeBridgeIdx].appReaction}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {[
                      { num: "01", title: "Cotizador Inteligente 30s", desc: "Emisión automática de PDF formal y cálculo exacto de fletes." },
                      { num: "02", title: "Verificación de Estatus de Entregas", desc: "Semáforo en vivo: Preparando → En Bodega → En Ruta → Entregado." },
                      { num: "03", title: "Inventario Mérida & Miami", desc: "Alertas críticas de stock por SKU y bitácora auditable de movimientos." },
                    ].map((m) => (
                      <div
                        key={m.num}
                        className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-start gap-2.5 text-xs"
                      >
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono font-bold text-[10px]">
                          {m.num}
                        </span>
                        <div>
                          <strong className="text-white block">{m.title}</strong>
                          <span className="text-[11px] text-gray-400">{m.desc}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/10 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setViewMode("webapp_simulator")}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-mono font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg"
                  >
                    Abrir Simulador →
                  </button>
                  <a
                    href={liveAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-mono font-bold text-xs uppercase"
                  >
                    Ir a App ↗
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* VISUAL ASSETS GALLERY */}
          <section className="space-y-6 pt-4 border-t border-white/10">
            <div className="text-left space-y-1">
              <span className="text-xs font-mono text-[#A4BD91] uppercase tracking-widest font-bold block">
                ENTREGABLES VISUALES &amp; SISTEMAS INTEGRADOS
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                Del Acabado Artesanal en Yucatán a la Operación Internacional
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {visualAssets.map((item, i) => (
                <div
                  key={i}
                  className="rounded-3xl bg-[#0c1917] border border-[#A4BD91]/25 hover:border-[#A4BD91]/70 overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 shadow-xl group"
                >
                  <div className="relative h-48 w-full bg-black/80 overflow-hidden">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3">
                      <span className="px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md border border-[#A4BD91]/40 text-[9px] font-mono font-bold text-[#A4BD91] uppercase">
                        {item.category}
                      </span>
                    </div>
                  </div>
                  <div className="p-4 text-left space-y-1">
                    <h3 className="text-sm font-bold text-white">{item.title}</h3>
                    <span className="text-xs font-mono text-[#A4BD91] block">{item.spec}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* =====================================================================
          VIEW MODE 2: SIMULADOR INTERACTIVO COTIZADOR WEB → WEBAPP BODEGAS
         ===================================================================== */}
      {viewMode === "webapp_simulator" && (
        <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-6">
          <div className="p-5 rounded-3xl bg-gradient-to-r from-[#0d221e] via-[#091513] to-[#1a1811] border border-[#A4BD91]/40 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="space-y-1 text-left">
              <span className="px-2.5 py-0.5 rounded-full bg-[#A4BD91]/20 text-[#A4BD91] text-[10px] font-mono font-bold uppercase">
                SIMULADOR EN VIVO · COTIZADOR WEB ⇄ WEBAPP BODEGAS
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                Prueba cómo un cálculo del Sitio Web genera un folio en la WebApp Operativa
              </h2>
            </div>

            <div className="flex items-center gap-2 bg-black/60 p-1.5 rounded-2xl border border-white/15">
              <button
                type="button"
                onClick={() => setRole("bodega")}
                className={`px-4 py-2 rounded-xl text-xs font-mono font-bold cursor-pointer ${
                  role === "bodega" ? "bg-[#A4BD91] text-[#081715]" : "text-gray-300 hover:text-white"
                }`}
              >
                📦 Vista Admin / Bodega
              </button>
              <button
                type="button"
                onClick={() => setRole("cliente")}
                className={`px-4 py-2 rounded-xl text-xs font-mono font-bold cursor-pointer ${
                  role === "cliente" ? "bg-amber-500 text-black" : "text-gray-300 hover:text-white"
                }`}
              >
                🏗️ Vista Cliente / Arquitecto
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Web Parametric Calculator */}
            <div className="lg:col-span-5 rounded-[28px] bg-[#0b1917] border border-[#A4BD91]/40 p-6 space-y-5 text-left">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-[#A4BD91] uppercase">
                  1. COTIZADOR DEL SITIO WEB
                </span>
                <div className="inline-flex p-1 rounded-full bg-black/60 border border-white/15 text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => setRegion("mx")}
                    className={`px-3 py-1 rounded-full font-bold cursor-pointer ${
                      region === "mx" ? "bg-[#A4BD91] text-black" : "text-gray-400"
                    }`}
                  >
                    🇲🇽 MX
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegion("usa")}
                    className={`px-3 py-1 rounded-full font-bold cursor-pointer ${
                      region === "usa" ? "bg-[#1D8088] text-white" : "text-gray-400"
                    }`}
                  >
                    🇺🇸 USA
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-mono text-gray-300 block mb-1.5">
                    Superficie del proyecto: <strong className="text-[#A4BD91]">{areaM2} m²</strong> ({Math.round(areaM2 * 10.7639)} sq ft)
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={250}
                    step={5}
                    value={areaM2}
                    onChange={(e) => setAreaM2(Number(e.target.value))}
                    className="w-full accent-[#A4BD91]"
                  />
                </div>

                <div>
                  <label className="text-xs font-mono text-gray-300 block mb-1.5">
                    Sustrato / Rendimiento oficial por Kit (60 kg + 20 L)
                  </label>
                  <select
                    value={substrateId}
                    onChange={(e) => setSubstrateId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/70 border border-white/20 text-xs text-white"
                  >
                    {SUBSTRATES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} · {s.minM2}–{s.maxM2} m²/kit
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-mono text-gray-300 block mb-1.5">
                    Matiz IKAL CHUKUM (9 SKUs oficiales)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {TONES.map((t) => (
                      <button
                        key={t.sku}
                        type="button"
                        onClick={() => setToneSku(t.sku)}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                          toneSku === t.sku
                            ? "border-[#A4BD91] bg-[#A4BD91]/15 text-white"
                            : "border-white/10 bg-white/[0.02] text-gray-400 hover:text-white"
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0 border border-white/30"
                          style={{ backgroundColor: t.hex }}
                        />
                        <span className="text-[10px] font-mono truncate">{t.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-black/60 border border-[#A4BD91]/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[#A4BD91] font-bold">
                      {recommendedKits} Kits recomendados (rango {minKits}–{recommendedKits})
                    </span>
                    <span className="text-sm font-black text-white">{totalEstimate}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[10px] font-mono text-gray-300 pt-1 border-t border-white/10">
                    <div>
                      <span className="text-gray-500 block">POLVO FINO</span>
                      <strong className="text-white">{totalSacks} sacos</strong>
                    </div>
                    <div>
                      <span className="text-gray-500 block">AGUA CHUKUM</span>
                      <strong className="text-white">{totalWaterL} L</strong>
                    </div>
                    <div>
                      <span className="text-gray-500 block">SKU</span>
                      <strong className="text-[#A4BD91]">{selectedTone.sku}</strong>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDispatchToApp}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#A4BD91] to-[#1D8088] text-[#081715] font-black text-xs uppercase tracking-wider shadow-lg hover:brightness-110 transition-all cursor-pointer"
                >
                  Enviar Cálculo y Generar Folio en WebApp →
                </button>
              </div>
            </div>

            {/* Right: WebApp Live Warehouse & Orders Feed */}
            <div className="lg:col-span-7 rounded-[28px] bg-[#0d1215] border border-amber-400/40 p-6 space-y-5 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <span className="text-[10px] font-mono font-bold text-amber-300 uppercase block">
                    2. PANEL OPERATIVO PRIVADO · APP.IKALCHUKUM.COM
                  </span>
                  <h3 className="text-lg font-black text-white">
                    {role === "bodega"
                      ? "Control de Folios, Entregas e Inventario Multi-Bodega"
                      : "Seguimiento en Vivo de Tus Pedidos & Entregas"}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold">
                  ● SINCRONIZADO EN TIEMPO REAL
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                  <span className="text-xl font-black text-[#A4BD91] block">{simulatedOrders.length}</span>
                  <span className="text-[10px] font-mono text-gray-400">Folios Activos</span>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                  <span className="text-xl font-black text-amber-300 block">30 seg</span>
                  <span className="text-[10px] font-mono text-gray-400">Emisión PDF</span>
                </div>
                <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10">
                  <span className="text-xl font-black text-emerald-400 block">+38%</span>
                  <span className="text-[10px] font-mono text-gray-400">Cierre Ventas</span>
                </div>
              </div>

              <div className="space-y-2.5">
                {simulatedOrders.map((o) => (
                  <div
                    key={o.folio}
                    className="p-3.5 rounded-2xl bg-black/55 border border-white/10 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black text-white">{o.folio}</span>
                        <span className="text-[10px] font-mono text-gray-400">· {o.warehouse}</span>
                      </div>
                      <p className="text-xs text-gray-200 font-semibold">{o.client}</p>
                      <span className="text-[11px] font-mono text-gray-400">
                        {o.kits} Kits · {o.tone}
                      </span>
                    </div>
                    <span className={`px-3 py-1 rounded-full border text-[10px] font-mono font-bold ${o.statusColor}`}>
                      {o.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-mono text-gray-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#A4BD91]" />
                  <span>Datos aislados de la web pública · Acceso por usuario</span>
                </span>
                <a
                  href={liveAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-black border border-amber-400/50 text-xs font-mono font-bold transition-all"
                >
                  Abrir app.ikalchukum.com ↗
                </a>
              </div>
            </div>
          </div>
        </main>
      )}

      {/* =====================================================================
          VIEW MODE 3: NAVEGACIÓN EN VIVO (IFRAME FULL)
         ===================================================================== */}
      {viewMode === "web_live" && (
        <main className="max-w-[1440px] mx-auto px-4 sm:px-8 py-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#0b1917] border border-[#A4BD91]/35">
            <div className="text-left">
              <span className="text-[10px] font-mono font-bold text-[#A4BD91] uppercase block">
                PREVISUALIZACIÓN INTERACTIVA EN VIVO · IKAL CHUKUM
              </span>
              <p className="text-xs text-gray-300">
                Explora el sitio web editorial bilingüe completo: cambia entre 🇲🇽 México y 🇺🇸 USA, prueba la cortina Seco↔Agua, los 9 matices y el cotizador.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={liveWebUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-[#A4BD91] text-[#081715] font-mono font-bold text-xs uppercase"
              >
                Abrir en Pestaña Nueva ↗
              </a>
              <a
                href={liveAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-white/10 border border-white/15 text-white font-mono font-bold text-xs uppercase"
              >
                Abrir WebApp ↗
              </a>
            </div>
          </div>

          <div className="w-full h-[78vh] rounded-[28px] overflow-hidden border-2 border-[#A4BD91]/45 bg-black shadow-2xl">
            <iframe
              src={liveWebUrl}
              title="IKAL CHUKUM Sitio Web Editorial Demo en Vivo"
              className="w-full h-full border-0"
              allow="autoplay; fullscreen"
            />
          </div>
        </main>
      )}
    </div>
  );
}
