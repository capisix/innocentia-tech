"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  DollarSign,
  Briefcase,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Check,
  ShieldCheck,
  TrendingUp,
  Smartphone,
  Globe,
  Plus,
  Trash2,
  Edit3,
  RotateCcw,
  Bot,
  CreditCard,
  Cloud,
  Shield,
  FileText,
  Palette,
  Paintbrush,
  Flame,
  Rocket,
  Clock,
  MessageSquare,
  Share2,
} from "../../lib/icons";
import { ProposalDispatchModal } from "./ProposalDispatchModal";
import { ProjectPdfData, ProposalQuoteItem, ProposalScopeItem } from "../../lib/generateProjectPdf";

type BillingUnit = "unico" | "mes" | "semana" | "dia" | "hora";

interface ExtraDurationConfig {
  unit: BillingUnit;
  quantity: number;
}

interface CustomExtra {
  id: string;
  name: string;
  price: number;
  unit?: BillingUnit;
  quantity?: number;
}

const getUnitLabel = (unit: BillingUnit, qty: number): string => {
  if (unit === "mes") return qty === 1 ? "mes" : "meses";
  if (unit === "semana") return qty === 1 ? "semana" : "semanas";
  if (unit === "dia") return qty === 1 ? "día" : "días";
  if (unit === "hora") return qty === 1 ? "hora" : "horas";
  return "";
};

const getUnitShort = (unit: BillingUnit): string => {
  if (unit === "mes") return "/mes";
  if (unit === "semana") return "/sem";
  if (unit === "dia") return "/día";
  if (unit === "hora") return "/hr";
  return "";
};

const DEFAULT_EXTRAS_DURATIONS: { [key: string]: ExtraDurationConfig } = {
  social_media_management: { unit: "mes", quantity: 3 },
};

const DEFAULT_EXTRAS_PRICES: { [key: string]: number } = {
  // Módulos Tecnológicos & Software
  whatsapp_bot: 18500,
  stripe_payments: 12000,
  cloud_infra: 15000,
  pwa_mobile: 24000,
  audit_reports: 14000,
  support_247: 28000,
  multi_language: 9500,
  domain_ssl: 4500,

  // Zona de Branding & Mercadotecnia
  brand_identity: 22000,
  brand_naming: 8500,
  brand_logo: 12000,
  marketing_campaign: 16000,
  social_media_management: 8000,
};

export default function InternalPricingMatrix({
  userRole = "socio",
  userName = "Equipo Innocentia",
  onProjectCreatedFromQuote,
}: {
  userRole?: string;
  userName?: string;
  onProjectCreatedFromQuote?: (project: any) => void;
} = {}) {
  const [activeTab, setActiveTab] = useState<"renta" | "proyecto" | "diseno" | "calculadora" | "reglas">("calculadora");
  const [calcModalidad, setCalcModalidad] = useState<"renta" | "proyecto">("proyecto");
  const [calcTier, setCalcTier] = useState<"esencial" | "conectada" | "avanzada" | "mvp" | "plataforma" | "movil" | "solo_branding">("mvp");
  const [calcDiseno, setCalcDiseno] = useState<"base" | "personalizado" | "avanzado">("personalizado");
  const [calcClientName, setCalcClientName] = useState("");
  const [calcClientCompany, setCalcClientCompany] = useState("");
  const [calcClientEmail, setCalcClientEmail] = useState("");
  const [calcClientPhone, setCalcClientPhone] = useState("");
  const [calcLeadId, setCalcLeadId] = useState<string | null>(null);
  const [calcVendorName, setCalcVendorName] = useState("Jessica Torre");
  const [calcVendorCode, setCalcVendorCode] = useState("VEN-JESS-101");
  const [copiedQuote, setCopiedQuote] = useState(false);
  const [preloadedLeadNotice, setPreloadedLeadNotice] = useState<string | null>(null);
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [dispatchProposalData, setDispatchProposalData] = useState<ProjectPdfData | null>(null);

  // Price Overrides (null means use established catalog price)
  const [customBasePrice, setCustomBasePrice] = useState<number | null>(null);
  const [customMonthlyPrice, setCustomMonthlyPrice] = useState<number | null>(null);
  const [customDesignPrice, setCustomDesignPrice] = useState<number | null>(null);

  // Individual Module Prices (Default to catalog established prices, editable individually)
  const [extraPrices, setExtraPrices] = useState<{ [key: string]: number }>(DEFAULT_EXTRAS_PRICES);

  // Optional Time / Duration Billing per Module (e.g., $8,000/mes × 3 meses)
  const [extraDurations, setExtraDurations] = useState<{ [key: string]: ExtraDurationConfig }>(DEFAULT_EXTRAS_DURATIONS);

  // Preset Extras Selected
  const [selectedExtras, setSelectedExtras] = useState<{ [key: string]: boolean }>({
    // Software
    whatsapp_bot: false,
    stripe_payments: false,
    cloud_infra: false,
    pwa_mobile: false,
    audit_reports: false,
    support_247: false,
    multi_language: false,
    domain_ssl: false,
    // Branding
    brand_identity: false,
    brand_naming: false,
    brand_logo: false,
    marketing_campaign: false,
    social_media_management: false,
  });

  // Custom User-Defined Extras
  const [customExtrasList, setCustomExtrasList] = useState<CustomExtra[]>([]);
  const [newExtraName, setNewExtraName] = useState("");
  const [newExtraPrice, setNewExtraPrice] = useState("");
  const [newExtraUnit, setNewExtraUnit] = useState<BillingUnit>("unico");
  const [newExtraQuantity, setNewExtraQuantity] = useState<number>(3);

  // Commercial Discount
  const [discountPercent, setDiscountPercent] = useState<number>(0);

  // Additional Quotation Comments / Notes
  const [quoteComments, setQuoteComments] = useState<string>("");

  // Lead parser supporting previous quotes and Sra. Corina's exact 11-module quotation ($86,300 MXN)
  const parseLead = useCallback((lead: any) => {
    if (!lead || !lead.clientName) return;
    const companySuffix = lead.clientCompany ? ` (${lead.clientCompany})` : "";
    setCalcClientName(`${lead.clientName}${companySuffix}`);
    if (lead.clientCompany) setCalcClientCompany(lead.clientCompany);
    if (lead.clientEmail) setCalcClientEmail(lead.clientEmail);
    if (lead.clientPhone) setCalcClientPhone(lead.clientPhone);
    if (lead.id || lead.folio) setCalcLeadId(lead.id || lead.folio);

    // Handle assigned seller with Jessica Torre as official advisor
    const vName = lead.vendorName || lead.sellerName || lead.assignedVendor;
    const cleanVendorName = (vName && !vName.toLowerCase().includes("sin asesor")) ? vName : "Jessica Torre";
    setCalcVendorName(cleanVendorName);

    const vCode = lead.vendorCode || lead.sellerId;
    const cleanVendorCode = (vCode && vCode !== "SIN-ASESOR") ? vCode : "VEN-JESS-101";
    setCalcVendorCode(cleanVendorCode);

    setActiveTab("calculadora");

    const cleanKey = String(lead.clientName || lead.id || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const isCorina = cleanKey.includes("corina") || cleanKey.includes("hotelvenezuela") || (lead.id && String(lead.id).includes("126708"));

    if (isCorina) {
      // Restore Sra. Corina's official quotation ($86,300 MXN - 11 Módulos exactos)
      setCalcModalidad("proyecto");
      setCalcTier("mvp");
      setCalcDiseno("base");
      setCustomBasePrice(0);
      setCustomDesignPrice(0);
      setDiscountPercent(0);
      setExtraPrices((prev) => ({
        ...prev,
        brand_identity: 10000,
        brand_naming: 4000,
        brand_logo: 6000,
        marketing_campaign: 8000,
        whatsapp_bot: 1600,
        stripe_payments: 12000,
        cloud_infra: 15000,
        pwa_mobile: 18000,
        audit_reports: 8000,
        support_247: 1200,
        multi_language: 6000,
        domain_ssl: 4500,
      }));
      setSelectedExtras({
        brand_identity: true,
        brand_naming: true,
        brand_logo: true,
        marketing_campaign: false,
        social_media_management: false,
        whatsapp_bot: true,
        stripe_payments: true,
        cloud_infra: true,
        pwa_mobile: true,
        audit_reports: true,
        support_247: true,
        multi_language: true,
        domain_ssl: true,
      });
      setExtraDurations(DEFAULT_EXTRAS_DURATIONS);
      setQuoteComments("");
      setCustomExtrasList([]);
      setCalcClientName("Sra. Corina (Hotel Venezuela)");
      setCalcClientCompany("Hotel Venezuela");
      setCalcClientPhone("+58 412 876 5432");
      setCalcClientEmail("gerencia@hotelvenezuela.com");
      setCalcVendorName("Jessica Torre");
      setCalcVendorCode("VEN-JESS-101");
      setCalcLeadId("COT-126708");
      setPreloadedLeadNotice(
        "✓ Cotización oficial de $86,300 MXN cargada para Sra. Corina (Hotel Venezuela) • 11 Módulos desglosados • Asesora: Jessica Torre (VEN-JESS-101)."
      );
      try {
        if (typeof window !== "undefined") {
          const corinaQuoteData = {
            calcModalidad: "proyecto",
            calcTier: "mvp",
            calcDiseno: "base",
            customBasePrice: 0,
            customDesignPrice: 0,
            discountPercent: 0,
            extraPrices: {
              brand_identity: 10000,
              brand_naming: 4000,
              brand_logo: 6000,
              marketing_campaign: 8000,
              whatsapp_bot: 1600,
              stripe_payments: 12000,
              cloud_infra: 15000,
              pwa_mobile: 18000,
              audit_reports: 8000,
              support_247: 1200,
              multi_language: 6000,
              domain_ssl: 4500,
            },
            selectedExtras: {
              brand_identity: true,
              brand_naming: true,
              brand_logo: true,
              marketing_campaign: false,
              whatsapp_bot: true,
              stripe_payments: true,
              cloud_infra: true,
              pwa_mobile: true,
              audit_reports: true,
              support_247: true,
              multi_language: true,
              domain_ssl: true,
            },
            customExtrasList: [],
            budget: 86300,
            total: 86300,
            vendorName: "Jessica Torre",
            vendorCode: "VEN-JESS-101",
            sellerId: "usr_sales_jess",
            folio: "COT-126708",
            projectName: "Solución Integral para Sra. Corina (Hotel Venezuela)",
            clientName: "Sra. Corina (Hotel Venezuela)",
            clientCompany: "Hotel Venezuela",
            clientPhone: "+58 412 876 5432",
            clientEmail: "gerencia@hotelvenezuela.com",
          };
          localStorage.setItem("innocentia_quote_corina", JSON.stringify(corinaQuoteData));
          localStorage.setItem("innocentia_quote_cot126708", JSON.stringify(corinaQuoteData));
        }
      } catch (e) {}
      return;
    }

    // Check if an existing quote or project was already made for this client
    let restoredQuote: any = null;
    if (typeof window !== "undefined") {
      try {
        const directSaved = localStorage.getItem(`innocentia_quote_${cleanKey}`);
        if (directSaved) {
          restoredQuote = JSON.parse(directSaved);
        } else {
          const savedProjectsStr = localStorage.getItem("innocentia_portal_projects");
          if (savedProjectsStr) {
            const projectsArr: any[] = JSON.parse(savedProjectsStr);
            const match = projectsArr.find((p) => {
              if (!p) return false;
              if (lead.id && p.id === lead.id) return true;
              const pClient = String(p.client || p.name || "").toLowerCase();
              return cleanKey && pClient.replace(/[^a-z0-9]/g, "").includes(cleanKey);
            });
            if (match) {
              if (match.quoteData) {
                restoredQuote = match.quoteData;
              } else if (match.budget) {
                restoredQuote = { budget: match.budget, isFromProject: true };
              }
            }
          }
        }
      } catch (e) {
        console.error("Error checking existing quote:", e);
      }
    }

    if (restoredQuote) {
      if (restoredQuote.calcModalidad) setCalcModalidad(restoredQuote.calcModalidad);
      if (restoredQuote.calcTier) setCalcTier(restoredQuote.calcTier);
      if (restoredQuote.calcDiseno) setCalcDiseno(restoredQuote.calcDiseno);
      if (restoredQuote.customBasePrice !== undefined) setCustomBasePrice(restoredQuote.customBasePrice);
      if (restoredQuote.customDesignPrice !== undefined) setCustomDesignPrice(restoredQuote.customDesignPrice);
      if (restoredQuote.customMonthlyPrice !== undefined) setCustomMonthlyPrice(restoredQuote.customMonthlyPrice);
      if (restoredQuote.extraPrices) setExtraPrices((prev) => ({ ...prev, ...restoredQuote.extraPrices }));
      if (restoredQuote.extraDurations) setExtraDurations({ ...DEFAULT_EXTRAS_DURATIONS, ...restoredQuote.extraDurations });
      if (restoredQuote.selectedExtras) setSelectedExtras((prev) => ({ ...prev, ...restoredQuote.selectedExtras }));
      if (restoredQuote.customExtrasList) setCustomExtrasList(restoredQuote.customExtrasList);
      if (restoredQuote.discountPercent !== undefined) setDiscountPercent(restoredQuote.discountPercent);
      if (restoredQuote.quoteComments !== undefined) setQuoteComments(restoredQuote.quoteComments);

      if (restoredQuote.isFromProject && restoredQuote.budget) {
        setCalcModalidad("proyecto");
        setCalcTier("mvp");
        setCalcDiseno("base");
        setCustomBasePrice(restoredQuote.budget);
      }

      const restoredTotal = restoredQuote.budget || restoredQuote.total;
      setPreloadedLeadNotice(`✓ Cotización anterior de $${Number(restoredTotal).toLocaleString()} MXN cargada para ${lead.clientName} • Asesora: ${cleanVendorName} (${cleanVendorCode}).`);
    } else {
      const pTypeStr = Array.isArray(lead.projectType) ? lead.projectType.join(" ") : String(lead.projectType || "");
      if (pTypeStr.includes("mobile") || pTypeStr.includes("movil") || pTypeStr.includes("app")) {
        setCalcTier("movil");
      } else if (pTypeStr.includes("web") || pTypeStr.includes("plataforma") || pTypeStr.includes("sistema")) {
        setCalcTier("plataforma");
      } else {
        setCalcTier("mvp");
      }
      setPreloadedLeadNotice(`✓ Cotización precargada para ${lead.clientName} • Asesora: ${cleanVendorName} (${cleanVendorCode}).`);
    }
  }, []);

  // Auto-load preloaded lead from localStorage or existing projects on mount
  useEffect(() => {
    const loadStoredLead = () => {
      try {
        if (typeof window !== "undefined") {
          const stored = localStorage.getItem("innocentia_calculator_lead");
          if (stored) {
            parseLead(JSON.parse(stored));
          } else {
            // Check if Corina project or quote exists
            const savedProjectsStr = localStorage.getItem("innocentia_portal_projects");
            let hasCorina = false;
            if (savedProjectsStr) {
              const projectsArr: any[] = JSON.parse(savedProjectsStr);
              hasCorina = projectsArr.some((p) => {
                const pClient = String(p?.client || p?.name || "").toLowerCase();
                return pClient.includes("corina") || pClient.includes("hotel venezuela") || p?.id === "COT-126708";
              });
            }
            if (hasCorina || localStorage.getItem("innocentia_quote_corina")) {
              parseLead({
                id: "COT-126708",
                clientName: "Sra. Corina",
                clientCompany: "Hotel Venezuela",
                clientPhone: "+58 412 876 5432",
                clientEmail: "gerencia@hotelvenezuela.com",
                vendorName: "Jessica Torre",
                vendorCode: "VEN-JESS-101",
                budget: 86300,
                projectType: ["branding", "mobile", "cloud"],
              });
            }
          }
        }
      } catch (err) {
        console.error("Error reading calculator lead:", err);
      }
    };

    const handleLeadEvent = (e: any) => {
      if (e?.detail) parseLead(e.detail);
    };

    loadStoredLead();
    window.addEventListener("innocentia-load-calculator-lead", handleLeadEvent);
    return () => window.removeEventListener("innocentia-load-calculator-lead", handleLeadEvent);
  }, [parseLead]);

  // Catalog of Branding & Marketing Services (Zona de Branding)
  const brandingCatalog = [
    {
      id: "brand_identity",
      name: "Identidad de Marca Integral",
      defaultPrice: DEFAULT_EXTRAS_PRICES.brand_identity,
      icon: Palette,
      desc: "Incluye estudio de mercado, 3 propuestas conceptuales completas, manual de identidad de marca, logo vector en diferentes colores y opciones aplicables.",
      tag: "Estudio + 3 Propuestas",
      badge: "Estudio + 3 Propuestas + Manual",
    },
    {
      id: "brand_naming",
      name: "Naming Estratégico & Fonética",
      defaultPrice: DEFAULT_EXTRAS_PRICES.brand_naming,
      icon: Sparkles,
      desc: "Creación estratégica de nombre comercial, validación fonética y verificación de disponibilidad de dominio y redes.",
      tag: "Naming",
      badge: "Verbal & Dominios",
    },
    {
      id: "brand_logo",
      name: "Diseño de Logotipo & Sistema Visual",
      defaultPrice: DEFAULT_EXTRAS_PRICES.brand_logo,
      icon: Paintbrush,
      desc: "Diseño de logotipo e isotipo, manual de identidad de marca, logo vector en diferentes versiones cromáticas y opciones aplicables.",
      tag: "Logotipo",
      badge: "Manual + Logo Vector",
    },
    {
      id: "marketing_campaign",
      name: "Campaña de Marketing & Pauta Digital",
      defaultPrice: DEFAULT_EXTRAS_PRICES.marketing_campaign,
      icon: Flame,
      desc: "Estrategia de lanzamiento comercial, segmentación de audiencia objetivo, copies persuasivos y creativos visuales.",
      tag: "Growth",
      badge: "Lanzamiento & Ads",
    },
    {
      id: "social_media_management",
      name: "Manejo de Redes Sociales & Contenido",
      defaultPrice: DEFAULT_EXTRAS_PRICES.social_media_management,
      icon: Share2,
      desc: "Gestión integral de redes sociales, calendario editorial, diseño de publicaciones, reels, copywriting y reporte mensual de métricas.",
      tag: "Mensual",
      badge: "Precio por Mes × Tiempo",
    },
  ];

  // Catalog of Technical & Software Modules
  const techCatalog = [
    {
      id: "whatsapp_bot",
      name: "Chatbot IA & Conexión WhatsApp Business Oficial",
      defaultPrice: DEFAULT_EXTRAS_PRICES.whatsapp_bot,
      icon: Bot,
      desc: "Meta Cloud API, respuestas inteligentes 24/7 y captura de leads.",
      tag: "Popular",
    },
    {
      id: "stripe_payments",
      name: "Pasarela de Pagos Stripe / SPEI / Checkout Seguro",
      defaultPrice: DEFAULT_EXTRAS_PRICES.stripe_payments,
      icon: CreditCard,
      desc: "Cobros en línea, suscripciones automáticas y webhooks bancarios.",
      tag: "Fintech",
    },
    {
      id: "cloud_infra",
      name: "Infraestructura Cloud Dedicada & BD Aurora/PostgreSQL",
      defaultPrice: DEFAULT_EXTRAS_PRICES.cloud_infra,
      icon: Cloud,
      desc: "Servidores de alta disponibilidad, réplicas y SSL empresarial.",
      tag: "Cloud",
    },
    {
      id: "pwa_mobile",
      name: "Módulo App Móvil PWA con Notificaciones Push",
      defaultPrice: DEFAULT_EXTRAS_PRICES.pwa_mobile,
      icon: Smartphone,
      desc: "Acceso instalable en iOS y Android con notificaciones directas.",
      tag: "Mobile",
    },
    {
      id: "audit_reports",
      name: "Panel de Auditoría Inmutable & Reportes PDF Ejecutivos",
      defaultPrice: DEFAULT_EXTRAS_PRICES.audit_reports,
      icon: FileText,
      desc: "Trazabilidad de movimientos con filtros y generación de PDF formal.",
      tag: "Seguridad",
    },
    {
      id: "support_247",
      name: "Póliza de Soporte Prioritario 24/7 & Mantenimiento Anual",
      defaultPrice: DEFAULT_EXTRAS_PRICES.support_247,
      icon: Shield,
      desc: "SLA de respuesta < 2 horas, monitoreo de caídas y backups diarios.",
      tag: "Garantía",
    },
    {
      id: "multi_language",
      name: "Módulo Multi-Idioma Dinámico (Español / Inglés)",
      defaultPrice: DEFAULT_EXTRAS_PRICES.multi_language,
      icon: Globe,
      desc: "Internacionalización de plataforma con switch de idioma en tiempo real.",
      tag: "Global",
    },
    {
      id: "domain_ssl",
      name: "Dominio Corporativo .tech/.com, DNS & Certificado SSL",
      defaultPrice: DEFAULT_EXTRAS_PRICES.domain_ssl,
      icon: ShieldCheck,
      desc: "Configuración integral de DNS, registros SPF/DKIM y seguridad Web.",
      tag: "Dominio",
    },
  ];

  // Combined Catalog
  const presetCatalog = [...brandingCatalog, ...techCatalog];

  // Calculate standard formula base cost
  let autoImplCost = 0;
  let autoMonthlyCost = 0;
  let autoDesignCost = 0;

  if (calcModalidad === "renta") {
    if (calcTier === "esencial") {
      autoImplCost = 15000;
      autoMonthlyCost = 2500;
    } else if (calcTier === "conectada") {
      autoImplCost = 28000;
      autoMonthlyCost = 4500;
    } else {
      autoImplCost = 65000;
      autoMonthlyCost = 9500;
    }
  } else {
    if (calcTier === "solo_branding") {
      autoImplCost = 0;
      autoMonthlyCost = 0;
    } else if (calcTier === "esencial" || calcTier === "mvp") {
      autoImplCost = 120000;
      autoMonthlyCost = 0;
    } else if (calcTier === "conectada" || calcTier === "plataforma") {
      autoImplCost = 250000;
      autoMonthlyCost = 0;
    } else {
      autoImplCost = 450000;
      autoMonthlyCost = 0;
    }
  }

  if (calcDiseno === "personalizado") {
    autoDesignCost = 22000;
  } else if (calcDiseno === "avanzado") {
    autoDesignCost = 45000;
  } else {
    autoDesignCost = 0;
  }

  // Effective prices (custom override or default established)
  const basePrice = customBasePrice !== null ? customBasePrice : autoImplCost;
  const monthlyPrice = customMonthlyPrice !== null ? customMonthlyPrice : autoMonthlyCost;
  const designPrice = customDesignPrice !== null ? customDesignPrice : autoDesignCost;

  const isBasePriceEdited = customBasePrice !== null && customBasePrice !== autoImplCost;
  const isMonthlyPriceEdited = calcModalidad === "renta" && customMonthlyPrice !== null && customMonthlyPrice !== autoMonthlyCost;
  const isDesignPriceEdited = customDesignPrice !== null && customDesignPrice !== autoDesignCost;

  // Helper: Effective line total & formatted period suffix for timed modules
  const getExtraDuration = (id: string): ExtraDurationConfig => {
    return extraDurations[id] || { unit: "unico", quantity: 1 };
  };

  const getExtraEffectiveTotal = (id: string, unitPrice: number): number => {
    const dur = getExtraDuration(id);
    if (dur.unit !== "unico") {
      return unitPrice * Math.max(1, dur.quantity || 1);
    }
    return unitPrice;
  };

  const getExtraDurationSuffix = (id: string, unitPrice: number): string => {
    const dur = getExtraDuration(id);
    if (dur.unit !== "unico") {
      const qty = Math.max(1, dur.quantity || 1);
      return ` ($${unitPrice.toLocaleString()} MXN${getUnitShort(dur.unit)} × ${qty} ${getUnitLabel(dur.unit, qty)})`;
    }
    return "";
  };

  const getCustomExtraTotal = (item: CustomExtra): number => {
    if (item.unit && item.unit !== "unico") {
      return item.price * Math.max(1, item.quantity || 1);
    }
    return item.price;
  };

  const getCustomExtraSuffix = (item: CustomExtra): string => {
    if (item.unit && item.unit !== "unico") {
      const qty = Math.max(1, item.quantity || 1);
      return ` ($${item.price.toLocaleString()} MXN${getUnitShort(item.unit)} × ${qty} ${getUnitLabel(item.unit, qty)})`;
    }
    return "";
  };

  // Calculate branding extras cost
  const brandingCost = brandingCatalog.reduce((acc, extra) => {
    const currentPrice = extraPrices[extra.id] !== undefined ? extraPrices[extra.id] : extra.defaultPrice;
    return selectedExtras[extra.id] ? acc + getExtraEffectiveTotal(extra.id, currentPrice) : acc;
  }, 0);

  // Calculate tech extras cost
  const techExtrasCost = techCatalog.reduce((acc, extra) => {
    const currentPrice = extraPrices[extra.id] !== undefined ? extraPrices[extra.id] : extra.defaultPrice;
    return selectedExtras[extra.id] ? acc + getExtraEffectiveTotal(extra.id, currentPrice) : acc;
  }, 0);

  // Total preset extras cost
  const presetExtrasCost = brandingCost + techExtrasCost;

  // Calculate custom extras cost
  const customExtrasCost = customExtrasList.reduce((acc, item) => acc + getCustomExtraTotal(item), 0);
  const totalExtrasCost = presetExtrasCost + customExtrasCost;

  const selectedBrandingCount = brandingCatalog.filter((e) => selectedExtras[e.id]).length;
  const selectedTechCount = techCatalog.filter((e) => selectedExtras[e.id]).length;

  // Total any price edits check
  const hasAnyPriceEdits =
    isBasePriceEdited ||
    isMonthlyPriceEdited ||
    isDesignPriceEdited ||
    Object.keys(selectedExtras).some(
      (id) => selectedExtras[id] && extraPrices[id] !== DEFAULT_EXTRAS_PRICES[id]
    );

  // Subtotal before discount
  const subtotalInvestment = basePrice + designPrice + totalExtrasCost;

  // Discount calculation
  const discountAmount = Math.round(subtotalInvestment * (discountPercent / 100));
  const finalTotal = Math.max(0, subtotalInvestment - discountAmount);

  // Seller commission calculation (15% on final total)
  const comisionVendedor = Math.round(finalTotal * 0.15);

  // Toggle Preset Extra
  const togglePresetExtra = (id: string) => {
    setSelectedExtras((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Update Individual Module Price
  const handleUpdateExtraPrice = (id: string, newPrice: number) => {
    const validPrice = Math.max(0, isNaN(newPrice) ? 0 : newPrice);
    setExtraPrices((prev) => ({
      ...prev,
      [id]: validPrice,
    }));
    // Auto-select module when editing price so it immediately reflects in the quote
    setSelectedExtras((prev) => ({
      ...prev,
      [id]: true,
    }));
  };

  // Update Individual Module Duration / Periodicity
  const handleUpdateExtraDuration = (id: string, unit: BillingUnit, quantity: number) => {
    const validQty = Math.max(1, isNaN(quantity) ? 1 : Math.floor(quantity));
    setExtraDurations((prev) => ({
      ...prev,
      [id]: { unit, quantity: unit === "unico" ? 1 : validQty },
    }));
    if (unit !== "unico") {
      setSelectedExtras((prev) => ({
        ...prev,
        [id]: true,
      }));
    }
  };

  // Reset Individual Module Price
  const handleResetExtraPrice = (id: string) => {
    setExtraPrices((prev) => ({
      ...prev,
      [id]: DEFAULT_EXTRAS_PRICES[id] || 0,
    }));
  };

  // Master Reset to Catalog Standard Prices
  const handleResetAllToCatalog = () => {
    setCustomBasePrice(null);
    setCustomMonthlyPrice(null);
    setCustomDesignPrice(null);
    setExtraPrices(DEFAULT_EXTRAS_PRICES);
    setExtraDurations(DEFAULT_EXTRAS_DURATIONS);
    setDiscountPercent(0);
  };

  // Add Custom Extra (Supports one-time or periodic pricing e.g. $8,000/mes × 3 meses)
  const handleAddCustomExtra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExtraName.trim() || !newExtraPrice || isNaN(Number(newExtraPrice))) return;

    const validQty = newExtraUnit === "unico" ? 1 : Math.max(1, Math.floor(newExtraQuantity || 1));
    const newItem: CustomExtra = {
      id: `custom_${Date.now()}`,
      name: newExtraName.trim(),
      price: Math.max(0, Number(newExtraPrice)),
      unit: newExtraUnit,
      quantity: validQty,
    };

    setCustomExtrasList((prev) => [...prev, newItem]);
    setNewExtraName("");
    setNewExtraPrice("");
    setNewExtraUnit("unico");
    setNewExtraQuantity(3);
  };

  // Update quantity of an existing Custom Extra
  const handleUpdateCustomExtraQuantity = (id: string, quantity: number) => {
    const validQty = Math.max(1, isNaN(quantity) ? 1 : Math.floor(quantity));
    setCustomExtrasList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: validQty } : item))
    );
  };

  // Remove Custom Extra
  const handleRemoveCustomExtra = (id: string) => {
    setCustomExtrasList((prev) => prev.filter((item) => item.id !== id));
  };

  // Open Global Dispatch Proposal Modal
  const handleOpenDispatchModal = (customData?: Partial<ProjectPdfData>) => {
    const includedModules = presetCatalog
      .filter((e) => selectedExtras[e.id])
      .map((e) => {
        const curPrice = extraPrices[e.id] !== undefined ? extraPrices[e.id] : e.defaultPrice;
        const effectiveTotal = getExtraEffectiveTotal(e.id, curPrice);
        const durSuffix = getExtraDurationSuffix(e.id, curPrice);
        const details = e.id === "brand_identity" ? " (Estudio de mercado + 3 propuestas)" : "";
        return `${e.name}${details}${durSuffix} (+$ ${effectiveTotal.toLocaleString()} MXN)`;
      })
      .concat(
        customExtrasList.map((c) => {
          const effectiveTotal = getCustomExtraTotal(c);
          const durSuffix = getCustomExtraSuffix(c);
          return `${c.name}${durSuffix} (+$ ${effectiveTotal.toLocaleString()} MXN)`;
        })
      );

    // Construct formal quote items for PDF breakdown table
    const quoteItems: ProposalQuoteItem[] = [];
    if (basePrice > 0) {
      quoteItems.push({
        concept: calcModalidad === "renta" ? `Implementación Base SaaS (${calcTier.toUpperCase()})` : `Desarrollo de Software Base (${calcTier.toUpperCase()})`,
        amount: basePrice,
      });
    }
    if (designPrice > 0) {
      quoteItems.push({
        concept: `Diseño UI/UX (${calcDiseno.toUpperCase()})`,
        amount: designPrice,
      });
    }
    brandingCatalog.filter((e) => selectedExtras[e.id]).forEach((e) => {
      const curPrice = extraPrices[e.id] !== undefined ? extraPrices[e.id] : e.defaultPrice;
      const effectiveTotal = getExtraEffectiveTotal(e.id, curPrice);
      const durSuffix = getExtraDurationSuffix(e.id, curPrice);
      quoteItems.push({
        concept: (e.id === "brand_identity" ? `${e.name} (Estudio + 3 Propuestas)` : e.name) + durSuffix,
        amount: effectiveTotal,
      });
    });
    techCatalog.filter((e) => selectedExtras[e.id]).forEach((e) => {
      const curPrice = extraPrices[e.id] !== undefined ? extraPrices[e.id] : e.defaultPrice;
      const effectiveTotal = getExtraEffectiveTotal(e.id, curPrice);
      const durSuffix = getExtraDurationSuffix(e.id, curPrice);
      quoteItems.push({
        concept: `${e.name}${durSuffix}`,
        amount: effectiveTotal,
      });
    });
    customExtrasList.forEach((c) => {
      const effectiveTotal = getCustomExtraTotal(c);
      const durSuffix = getCustomExtraSuffix(c);
      quoteItems.push({
        concept: `${c.name}${durSuffix}`,
        amount: effectiveTotal,
      });
    });

    // Construct dynamic formal scope & deliverables for the PDF and client proposal
    const scopeItems: ProposalScopeItem[] = [];
    let scopeCounter = 1;
    const addScope = (title: string) => {
      scopeItems.push({
        number: scopeCounter.toString().padStart(2, "0"),
        title,
      });
      scopeCounter++;
    };

    // 1. Branding & Logo Deliverables (Explicitly prioritized and detailed)
    if (selectedExtras.brand_identity) {
      addScope("Estudio de mercado preliminar y 3 propuestas conceptuales completas de identidad de marca.");
      addScope("Manual de identidad de marca, logo vector en diferentes colores y opciones aplicables.");
    } else if (selectedExtras.brand_logo) {
      addScope("Manual de identidad de marca, logo vector en diferentes colores y opciones aplicables.");
    } else {
      addScope("Manual de identidad de marca, logo vector en diferentes colores y opciones aplicables.");
    }

    if (selectedExtras.brand_naming) {
      addScope("Estrategia de Naming comercial, validación fonética y verificación de disponibilidad de dominio y redes.");
    }

    if (selectedExtras.marketing_campaign) {
      const mDur = getExtraDuration("marketing_campaign");
      const periodTxt = mDur.unit !== "unico" ? ` (Duración: ${mDur.quantity} ${getUnitLabel(mDur.unit, mDur.quantity)})` : "";
      addScope(`Estrategia de lanzamiento y campaña de marketing digital, segmentación de audiencias y creativos publicitarios${periodTxt}.`);
    }

    if (selectedExtras.social_media_management) {
      const sDur = getExtraDuration("social_media_management");
      const periodTxt = sDur.unit !== "unico" ? ` durante ${sDur.quantity} ${getUnitLabel(sDur.unit, sDur.quantity)}` : "";
      addScope(`Manejo integral de redes sociales, calendario editorial, creación de contenido gráfico/reels y reportes de métricas${periodTxt}.`);
    }

    // 2. UI/UX Design Deliverables
    if (designPrice > 0 || calcDiseno !== "base") {
      addScope("Diseño de interfaz UI/UX de alta fidelidad, flujos de navegación y prototipo interactivo.");
    }

    // 3. Technical Platform / Software Deliverables (if not purely branding)
    if (basePrice > 0 && calcTier !== "solo_branding") {
      addScope("Desarrollo de plataforma web progresiva (PWA) optimizada para dispositivos móviles y escritorio.");
      addScope("Arquitectura de backend con microservicios y base de datos relacional en la nube.");
    }

    if (selectedExtras.whatsapp_bot) {
      addScope("Integración de notificaciones push, automatización de mensajería y canal de atención.");
    }

    if (selectedExtras.stripe_payments) {
      addScope("Pasarela de pagos en línea con cobros seguros y webhooks bancarios.");
    }

    if (selectedExtras.audit_reports) {
      addScope("Panel de control administrativo con métricas en tiempo real y exportación de reportes.");
    } else if (basePrice > 0 && calcTier !== "solo_branding") {
      addScope("Panel de control administrativo con métricas en tiempo real y exportación de reportes.");
    }

    customExtrasList.forEach((c) => {
      const durTxt = c.unit && c.unit !== "unico" ? ` (${c.quantity || 1} ${getUnitLabel(c.unit, c.quantity || 1)})` : "";
      addScope(`Módulo a la medida: ${c.name}${durTxt}`);
    });

    // Determine assigned vendor and seller ID
    const chosenVendorName = customData?.vendorName || calcVendorName || "Jessica Torre";
    let chosenVendorCode = customData?.vendorCode || calcVendorCode || "VEN-JESS-101";
    let chosenSellerId = "usr_sales_jessica";
    const lowerVendor = chosenVendorName.toLowerCase();
    if (lowerVendor.includes("jess")) {
      chosenSellerId = "usr_sales_jessica";
      chosenVendorCode = "VEN-JESS-101";
    } else if (lowerVendor.includes("ivan")) {
      chosenSellerId = "usr_ceo_ivan";
      chosenVendorCode = "VEN-IVAN-001";
    } else if (lowerVendor.includes("daniel")) {
      chosenSellerId = "usr_partner_daniel";
      chosenVendorCode = "SOCIO-DIR-01";
    } else if (lowerVendor.includes("farid")) {
      chosenSellerId = "usr_sales_farid";
      chosenVendorCode = "VEN-FARID-303";
    } else if (lowerVendor.includes("carlos")) {
      chosenSellerId = "usr_sales_01";
      chosenVendorCode = "VEND_CARLOS";
    }

    // Determine stable folio to prevent creating random duplicate projects on every click
    let proposalFolio = customData?.folio || calcLeadId;
    if (!proposalFolio && typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("innocentia_portal_projects");
        if (saved) {
          const existing: any[] = JSON.parse(saved);
          const match = existing.find(p => 
            p.client && calcClientName && (
              p.client.toLowerCase().includes(calcClientName.toLowerCase().slice(0, 8)) ||
              calcClientName.toLowerCase().includes(p.client.toLowerCase().slice(0, 8)) ||
              (p.client.toLowerCase().includes("corina") && calcClientName.toLowerCase().includes("corina"))
            )
          );
          if (match && match.id) {
            proposalFolio = match.id;
          }
        }
      } catch (e) {}
    }
    if (!proposalFolio) {
      proposalFolio = `COT-${Math.floor(100000 + Math.random() * 900000)}`;
      setCalcLeadId(proposalFolio);
    }

    const fullProposal: ProjectPdfData = {
      folio: proposalFolio,
      clientId: customData?.clientId || `CLI-${Math.floor(10000 + Math.random() * 90000)}`,
      date: new Date().toLocaleDateString("es-MX", { day: "2-digit", month: "long", year: "numeric" }),
      clientName: customData?.clientName || calcClientName || "Cliente Prospecto",
      clientCompany: customData?.clientCompany || calcClientCompany || (calcClientName ? `Empresa de ${calcClientName}` : "Empresa Prospecto"),
      clientEmail: customData?.clientEmail || calcClientEmail || "contacto@cliente.com",
      clientPhone: customData?.clientPhone || calcClientPhone || "+52 (WhatsApp)",
      projectName: customData?.projectName || (calcClientName ? `Solución Integral para ${calcClientName}` : "Solución Digital & Branding Innocentia"),
      projectType: calcModalidad === "renta" ? `SaaS / Renta (${calcTier.toUpperCase()})` : `Desarrollo por Proyecto (${calcTier.toUpperCase()})`,
      tier: calcTier,
      designTier: calcDiseno,
      basePrice: basePrice,
      monthlyPrice: calcModalidad === "renta" ? monthlyPrice : undefined,
      designPrice: designPrice,
      quoteItems: quoteItems,
      scopeItems: scopeItems,
      extras: includedModules,
      extrasCost: totalExtrasCost,
      subtotal: subtotalInvestment,
      discountPercent: discountPercent > 0 ? discountPercent : undefined,
      discountAmount: discountPercent > 0 ? discountAmount : undefined,
      total: finalTotal,
      comments: quoteComments.trim() || undefined,
      vendorName: chosenVendorName,
      vendorCode: chosenVendorCode,
      vendorCommission: comisionVendedor,
    };

    // Auto-create Project in "En Aprobación" status with correct assigned seller
    const newProjectFromQuote = {
      id: fullProposal.folio,
      name: fullProposal.projectName || `${fullProposal.clientCompany} (${fullProposal.tier ? fullProposal.tier.toUpperCase() : "PROYECTO"})`,
      client: fullProposal.clientName,
      clientEmail: fullProposal.clientEmail,
      sellerId: chosenSellerId,
      sellerName: chosenVendorName,
      devLead: "Ing. Rodrigo Pacheco",
      uxLead: "Sofía (Innocentia Design Lead)",
      devopsLead: "Iván Castillo (CEO)",
      status: "En Aprobación" as const,
      progress: 5,
      currentSprint: `Cotización ${fullProposal.folio} emitida por ${chosenVendorName} • En espera de aprobación y anticipo`,
      budget: fullProposal.total || 0,
      paidAmount: 0,
      targetDate: "Por Definir (Kick-off)",
      unreadAlerts: 1,
      demoUrl: `https://innocentia.tech/crear-proyecto?ref=${fullProposal.folio}&cli=${fullProposal.clientId || "CLI-01"}`,
    };

    const quoteDataToSave = {
      calcModalidad,
      calcTier,
      calcDiseno,
      customBasePrice,
      customMonthlyPrice,
      customDesignPrice,
      extraPrices,
      extraDurations,
      selectedExtras,
      customExtrasList,
      discountPercent,
      quoteComments,
      budget: finalTotal,
      vendorName: chosenVendorName,
      vendorCode: chosenVendorCode,
      clientName: calcClientName,
    };
    (newProjectFromQuote as any).quoteData = quoteDataToSave;

    onProjectCreatedFromQuote?.(newProjectFromQuote);

    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("innocentia_portal_projects");
        const existing: any[] = saved ? JSON.parse(saved) : [];
        const isCorina = (newProjectFromQuote.client || "").toLowerCase().includes("corina");
        const matchIdx = existing.findIndex((p) => {
          if (p.id === newProjectFromQuote.id) return true;
          if (p.status === "En Aprobación" || p.status === "Nueva Solicitud") {
            if (isCorina && (p.client || "").toLowerCase().includes("corina")) return true;
            if (p.client && newProjectFromQuote.client && p.client.toLowerCase().trim() === newProjectFromQuote.client.toLowerCase().trim()) return true;
          }
          return false;
        });

        let updated: any[];
        if (matchIdx >= 0) {
          updated = [...existing];
          updated[matchIdx] = {
            ...updated[matchIdx],
            ...newProjectFromQuote,
            id: updated[matchIdx].id,
          };
          newProjectFromQuote.id = updated[matchIdx].id;
        } else {
          updated = [newProjectFromQuote, ...existing];
        }
        localStorage.setItem("innocentia_portal_projects", JSON.stringify(updated));

        const cleanClientKey = String(newProjectFromQuote.client || "").toLowerCase().replace(/[^a-z0-9]/g, "");
        if (cleanClientKey) {
          localStorage.setItem(`innocentia_quote_${cleanClientKey}`, JSON.stringify(quoteDataToSave));
        }
        if (isCorina) {
          localStorage.setItem("innocentia_quote_corina", JSON.stringify(quoteDataToSave));
        }
      } catch (e) {}

      window.dispatchEvent(
        new CustomEvent("innocentia-project-created", {
          detail: newProjectFromQuote,
        })
      );
    }

    setDispatchProposalData(fullProposal);
    setIsDispatchModalOpen(true);
  };

  // Copy Quick WhatsApp Quote Text
  const handleCopyQuote = () => {
    const includedBranding = brandingCatalog
      .filter((e) => selectedExtras[e.id])
      .map((e) => {
        const curPrice = extraPrices[e.id] !== undefined ? extraPrices[e.id] : e.defaultPrice;
        const effectiveTotal = getExtraEffectiveTotal(e.id, curPrice);
        const durSuffix = getExtraDurationSuffix(e.id, curPrice);
        const details = e.id === "brand_identity" ? " (Estudio de mercado + 3 propuestas)" : "";
        return `  • ${e.name}${details}${durSuffix}: +$${effectiveTotal.toLocaleString()} MXN`;
      });

    const includedTech = techCatalog
      .filter((e) => selectedExtras[e.id])
      .map((e) => {
        const curPrice = extraPrices[e.id] !== undefined ? extraPrices[e.id] : e.defaultPrice;
        const effectiveTotal = getExtraEffectiveTotal(e.id, curPrice);
        const durSuffix = getExtraDurationSuffix(e.id, curPrice);
        return `  • ${e.name}${durSuffix}: +$${effectiveTotal.toLocaleString()} MXN`;
      });

    const includedCustom = customExtrasList.map((c) => {
      const effectiveTotal = getCustomExtraTotal(c);
      const durSuffix = getCustomExtraSuffix(c);
      return `  • ${c.name} (A la medida)${durSuffix}: +$${effectiveTotal.toLocaleString()} MXN`;
    });

    const cleanNotes = quoteComments.trim();

    const quoteText = `*PROPUESTA COMERCIAL FORMAL • INNOCENTIA TECH*
----------------------------------------
*Cliente:* ${calcClientName || "Cliente Prospecto"}
*Modalidad:* ${calcModalidad === "renta" ? "Renta Mensual SaaS (Infraestructura y soporte incluido)" : "Desarrollo a la Medida (Propiedad Intelectual Total)"}
*Nivel Tecnológico:* ${calcTier === "solo_branding" ? "SOLO BRANDING & MARKETING" : calcTier.toUpperCase()}
*Diseño UI/UX:* ${calcDiseno.toUpperCase()} (Figma & Microinteracciones)

*DESGLOSE DE INVERSIÓN:*
${basePrice > 0 ? `• Software Base: $${basePrice.toLocaleString()} MXN${isBasePriceEdited ? " (Precio Personalizado)" : ""}\n` : ""}• Diseño UI/UX (${calcDiseno}): ${designPrice > 0 ? `+$${designPrice.toLocaleString()} MXN` : "Incluido en Base"}
${includedBranding.length > 0 ? `• Zona de Branding & Estrategia de Marca:\n${includedBranding.join("\n")}\n` : ""}${includedTech.length > 0 ? `• Módulos Tecnológicos & Software:\n${includedTech.join("\n")}\n` : ""}${includedCustom.length > 0 ? `• Extras a la Medida:\n${includedCustom.join("\n")}\n` : ""}${includedBranding.length === 0 && includedTech.length === 0 && includedCustom.length === 0 ? "• Módulos Adicionales: Ninguno\n" : ""}
*Subtotal:* $${subtotalInvestment.toLocaleString()} MXN
${discountPercent > 0 ? `*Descuento Comercial (-${discountPercent}%):* -$${discountAmount.toLocaleString()} MXN\n` : ""}*INVERSIÓN FINAL:* $${finalTotal.toLocaleString()} MXN${calcModalidad === "renta" ? `\n*Renta Mensual:* $${monthlyPrice.toLocaleString()} MXN/mes` : ""}${cleanNotes ? `\n\n*COMENTARIOS Y NOTAS ADICIONALES:*\n${cleanNotes}` : ""}

*Asesor(a):* ${calcVendorName} (${calcVendorCode})
*Garantía:* Calidad de nivel internacional, propiedad intelectual 100% y soporte prioritario.`;

    navigator.clipboard.writeText(quoteText);
    setCopiedQuote(true);
    setTimeout(() => setCopiedQuote(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00D1FF] animate-pulse" />
            <span className="text-[10px] font-mono text-[#00D1FF] tracking-wider uppercase font-bold">
              Tabulador & Cotizador Oficial Innocentia v2.4
            </span>
          </div>
          <h2 className="text-xl font-black text-white tracking-tight mt-0.5">
            Matriz de Precios & Cotizador Comercial
          </h2>
          <p className="text-xs font-mono text-gray-400">
            Precios de lista establecidos con edición de precios individuales en tiempo real.
          </p>
        </div>

        {/* Global Reset Button if any edits exist */}
        {hasAnyPriceEdits && (
          <button
            type="button"
            onClick={handleResetAllToCatalog}
            className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer shadow-lg self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurar Precios de Lista</span>
          </button>
        )}
      </div>

      {/* TABS NAVIGATION */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-white/10 scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab("calculadora")}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-2 cursor-pointer flex-shrink-0 ${
            activeTab === "calculadora"
              ? "bg-[#00D1FF] text-black shadow-[0_0_20px_rgba(0,209,255,0.4)]"
              : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>⚡ Cotizador Interactivo</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("proyecto")}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-2 cursor-pointer flex-shrink-0 ${
            activeTab === "proyecto"
              ? "bg-white text-black shadow-md"
              : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>🏗️ Desarrollo por Proyecto</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("renta")}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-2 cursor-pointer flex-shrink-0 ${
            activeTab === "renta"
              ? "bg-white text-black shadow-md"
              : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
          }`}
        >
          <DollarSign className="w-3.5 h-3.5" />
          <span>🔄 Renta Mensual (SaaS)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("diseno")}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-2 cursor-pointer flex-shrink-0 ${
            activeTab === "diseno"
              ? "bg-white text-black shadow-md"
              : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>🎨 Diseño & Branding</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("reglas")}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-2 cursor-pointer flex-shrink-0 ${
            activeTab === "reglas"
              ? "bg-white text-black shadow-md"
              : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>📜 Reglas Comerciales</span>
        </button>
      </div>

      {/* TAB 1: RENTA SAAS */}
      {activeTab === "renta" && (
        <div className="space-y-4">
          <p className="text-xs text-gray-300 font-mono">
            🔄 <strong>Modalidad Renta (SaaS):</strong> Ideal para pymes y empresas que buscan menor desembolso inicial y soporte continuo garantizado.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-white/15 text-gray-400 uppercase">
                  <th className="py-3 px-3">Nivel</th>
                  <th className="py-3 px-3">Ideal Para</th>
                  <th className="py-3 px-3 text-right">Implementación Inicial</th>
                  <th className="py-3 px-3 text-right">Renta Mensual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                <tr className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-3">
                    <span className="font-bold text-white block">Esencial</span>
                    <span className="text-[10px] text-gray-400">Microempresas</span>
                  </td>
                  <td className="py-3.5 px-3 text-gray-300">
                    Procesos básicos, captura de leads, cotizador simple o catálogo digital.
                  </td>
                  <td className="py-3.5 px-3 text-right font-bold text-amber-300">
                    $10,000 – $20,000 MXN
                  </td>
                  <td className="py-3.5 px-3 text-right font-bold text-emerald-400">
                    $1,500 – $3,000 MXN/mes
                  </td>
                </tr>
                <tr className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-3">
                    <span className="font-bold text-white block">Conectada</span>
                    <span className="text-[10px] text-[#00D1FF]">Pymes en Crecimiento</span>
                  </td>
                  <td className="py-3.5 px-3 text-gray-300">
                    Módulos operativos, panel multi-usuario, roles de acceso e integración con WhatsApp API.
                  </td>
                  <td className="py-3.5 px-3 text-right font-bold text-amber-300">
                    $20,000 – $40,000 MXN
                  </td>
                  <td className="py-3.5 px-3 text-right font-bold text-emerald-400">
                    $3,500 – $7,000 MXN/mes
                  </td>
                </tr>
                <tr className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-3">
                    <span className="font-bold text-white block">Avanzada</span>
                    <span className="text-[10px] text-purple-400">Empresas Medianas</span>
                  </td>
                  <td className="py-3.5 px-3 text-gray-300">
                    Procesos propios del negocio, automatizaciones complejas, reportes contables y analítica de datos.
                  </td>
                  <td className="py-3.5 px-3 text-right font-bold text-amber-300">
                    $40,000 – $90,000 MXN
                  </td>
                  <td className="py-3.5 px-3 text-right font-bold text-emerald-400">
                    $8,000 – $15,000+ MXN/mes
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: PROYECTO */}
      {activeTab === "proyecto" && (
        <div className="space-y-4">
          <p className="text-xs text-gray-300 font-mono">
            🏗️ <strong>Desarrollo por Proyecto:</strong> Software a la medida con entrega de propiedad intelectual o código fuente final al liquidar.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-white/15 text-gray-400 uppercase">
                  <th className="py-3 px-3">Variante</th>
                  <th className="py-3 px-3">Descripción Técnica</th>
                  <th className="py-3 px-3 text-right">Precio Orientativo (MXN)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                <tr className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-3 font-bold text-white">Adaptación de Base Existente</td>
                  <td className="py-3.5 px-3 text-gray-300">Base probada con diseño de marca exclusivo y ajustes visuales.</td>
                  <td className="py-3.5 px-3 text-right font-bold text-emerald-400">$30,000 – $65,000</td>
                </tr>
                <tr className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-3 font-bold text-white">MVP a Medida</td>
                  <td className="py-3.5 px-3 text-gray-300">Experiencia propia, arquitectura escalable y funciones delimitadas de lanzamiento.</td>
                  <td className="py-3.5 px-3 text-right font-bold text-emerald-400">$80,000 – $180,000</td>
                </tr>
                <tr className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-3 font-bold text-white">Plataforma Completa</td>
                  <td className="py-3.5 px-3 text-gray-300">Múltiples roles, pasarelas de pago (Stripe), WebSockets e integraciones API.</td>
                  <td className="py-3.5 px-3 text-right font-bold text-emerald-400">$180,000 – $400,000</td>
                </tr>
                <tr className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-3 font-bold text-white">Producto Complejo & Apps Móviles</td>
                  <td className="py-3.5 px-3 text-gray-300">Publicación nativa en iOS (App Store) y Android (Google Play), backend distribuido y operación avanzada.</td>
                  <td className="py-3.5 px-3 text-right font-bold text-purple-400">Desde $400,000+</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: DISENO & BRANDING */}
      {activeTab === "diseno" && (
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#00D1FF]" />
              <h3 className="text-sm font-black text-white uppercase font-mono tracking-wider">
                Estructura de Diseño de Producto & UI/UX
              </h3>
            </div>
            <p className="text-xs text-gray-300 font-mono">
              🎨 <strong>Ingeniería Visual & Prototipado:</strong> Se cotiza de manera modular para dar certeza al cliente sobre el alcance de wireframes, pantallas interactivas en Figma y microanimaciones a 60FPS.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
              <span className="text-[10px] font-mono text-emerald-400 font-bold uppercase block">Nivel 1</span>
              <h3 className="text-sm font-black text-white">Identidad Adaptada</h3>
              <p className="text-xs text-gray-400">
                Logotipo, colores corporativos y tipografía adaptados sobre el sistema base de componentes.
              </p>
              <span className="text-xs font-mono font-bold text-emerald-300 block pt-2">
                ✅ Incluida en paquete base
              </span>
            </div>
            <div className="p-5 rounded-2xl bg-white/[0.03] border border-[#00D1FF]/30 space-y-2">
              <span className="text-[10px] font-mono text-[#00D1FF] font-bold uppercase block">Nivel 2</span>
              <h3 className="text-sm font-black text-white">Diseño Personalizado</h3>
              <p className="text-xs text-gray-400">
                Investigación breve, arquitectura de información, wireframes, flujos de usuario y prototipo interactivo Figma.
              </p>
              <span className="text-xs font-mono font-bold text-[#00D1FF] block pt-2">
                +$12,000 – $35,000 adicionales (Base: $22,000)
              </span>
            </div>
            <div className="p-5 rounded-2xl bg-white/[0.03] border border-purple-500/30 space-y-2">
              <span className="text-[10px] font-mono text-purple-400 font-bold uppercase block">Nivel 3</span>
              <h3 className="text-sm font-black text-white">Experiencia Avanzada 60FPS</h3>
              <p className="text-xs text-gray-400">
                Ilustraciones personalizadas, avatares sensoriales, motion graphics a 60FPS y microinteracciones táctiles.
              </p>
              <span className="text-xs font-mono font-bold text-purple-300 block pt-2">
                Desde +$35,000 adicionales (Base: $45,000)
              </span>
            </div>
          </div>

          {/* Zona de Branding & Mercadotecnia Estratégica */}
          <div className="pt-4 border-t border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-black text-white uppercase font-mono tracking-wider">
                  Zona de Branding & Mercadotecnia Estratégica (Catálogo Oficial)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("calculadora")}
                className="text-xs font-mono text-[#00D1FF] hover:underline cursor-pointer flex items-center gap-1 font-bold"
              >
                <span>Abrir en Cotizador Interactivo →</span>
              </button>
            </div>
            <p className="text-xs text-gray-300 font-mono">
              ✧ Servicios integrales de construcción de marca, identidad verbal, diseño gráfico y campañas de atracción para empresas que nacen desde cero o realizan rebranding:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
              {brandingCatalog.map((service) => {
                const IconComponent = service.icon || Palette;
                const isMonthlyDefault = DEFAULT_EXTRAS_DURATIONS[service.id]?.unit === "mes";
                return (
                  <div
                    key={service.id}
                    className="p-4 rounded-2xl bg-purple-950/20 border border-purple-500/30 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="p-2 rounded-xl bg-purple-500/20 text-purple-300">
                          <IconComponent className="w-4 h-4" />
                        </div>
                        <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
                          {service.badge || service.tag}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white leading-snug">{service.name}</h4>
                      <p className="text-[11px] font-mono text-gray-400 leading-relaxed">{service.desc}</p>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                      <span className="text-[10px] font-mono text-gray-400">Inversión Lista:</span>
                      <strong className="text-xs font-mono text-purple-300">
                        ${service.defaultPrice.toLocaleString()} MXN{isMonthlyDefault ? "/mes" : ""}
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CALCULADORA DE COTIZACIÓN INTERACTIVA (CON EDICIÓN DIRECTA POR ELEMENTO) */}
      {activeTab === "calculadora" && (
        <div className="space-y-4">
          {/* Recent Form Lead Quick-Banner (Dynamic for Assigned Seller) */}
          {userName?.toLowerCase().includes("jess") ? (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-black/80 to-[#00D1FF]/10 border border-[#00D1FF]/40 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#00D1FF]/20 border border-[#00D1FF]/40 flex items-center justify-center flex-shrink-0 text-lg">
                  📋
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#00D1FF]/20 text-[#00D1FF] border border-[#00D1FF]/40 font-bold">
                      PROYECTO ACTIVO • PROJ-AXANA-2026
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400">
                      14 Sep 2026
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-white mt-0.5">
                    Axana • <span className="text-gray-300">Axana</span>
                  </h4>
                  <p className="text-[11px] font-mono text-gray-400">
                    Plataforma Digital & E-Commerce • Asesora: Jessica Torre (VEN-JESS-101)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-stretch sm:self-auto flex-wrap sm:flex-nowrap">
                <button
                  type="button"
                  onClick={() => setIsLeadModalOpen(true)}
                  className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <span>👁️ Ver Ficha Oficial</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCalcClientName("Axana");
                    setCalcModalidad("proyecto");
                    setCalcTier("mvp");
                    setCalcDiseno("personalizado");
                    setSelectedExtras({
                      whatsapp_bot: true,
                      stripe_payments: true,
                      cloud_infra: true,
                      pwa_mobile: false,
                      audit_reports: false,
                      support_247: false,
                      multi_language: false,
                      domain_ssl: false,
                    });
                    setPreloadedLeadNotice("✓ Requerimientos de Axana cargados en la calculadora.");
                  }}
                  className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF3858] to-[#00D1FF] hover:scale-105 text-white text-xs font-mono font-bold flex items-center justify-center gap-1.5 shadow-[0_0_20px_rgba(0,209,255,0.4)] transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>⚡ Cargar en Cotizador</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#07070E] border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
                  ⚡
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Cotizador Rápido para Clientes</h4>
                  <p className="text-gray-400 text-[11px]">Calcula presupuestos a medida y genera propuestas comerciales oficiales en tiempo real.</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  parseLead({
                    id: "COT-126708",
                    clientName: "Sra. Corina",
                    clientCompany: "Hotel Venezuela",
                    clientPhone: "+58 412 876 5432",
                    clientEmail: "gerencia@hotelvenezuela.com",
                    vendorName: "Jessica Torre",
                    vendorCode: "VEN-JESS-101",
                    budget: 86300,
                    projectType: ["branding", "mobile", "cloud"],
                  });
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600/30 to-indigo-600/30 hover:from-purple-600 hover:to-indigo-600 text-purple-200 hover:text-white border border-purple-500/40 text-xs font-mono font-bold flex items-center gap-2 transition-all shadow-md cursor-pointer hover:scale-[1.02]"
                title="Cargar la cotización oficial de Sra. Corina (Hotel Venezuela) - 11 Módulos ($86,300 MXN)"
              >
                <FileText className="w-4 h-4 text-purple-300" />
                <span>🏨 Cargar Cotización Sra. Corina ($86,300 MXN)</span>
              </button>
            </div>
          )}

          {preloadedLeadNotice && (
            <div className="p-3.5 rounded-2xl bg-[#00D1FF]/15 border border-[#00D1FF]/40 text-[#00D1FF] text-xs font-mono font-bold flex items-center justify-between shadow-lg animate-in fade-in">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#00D1FF]" />
                <span>{preloadedLeadNotice} Puedes ajustar el nivel tecnológico, alcance de diseño y módulos adicionales abajo.</span>
              </div>
              <button
                type="button"
                onClick={() => setPreloadedLeadNotice(null)}
                className="text-xs text-gray-400 hover:text-white cursor-pointer ml-3"
              >
                ✕
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-1">
            {/* LEFT COLUMN: CONTROLS, PRICE OVERRIDE & EXTRAS BUILDER */}
            <div className="lg:col-span-7 space-y-5">
              {/* 1. Prospect Info & Assigned Salesperson */}
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono text-gray-300 font-bold mb-1">
                      Nombre del Cliente / Empresa Prospecto:
                    </label>
                    <input
                      type="text"
                      value={calcClientName}
                      onChange={(e) => setCalcClientName(e.target.value)}
                      placeholder="ej: Sra. Corina (Hotel Venezuela)"
                      className="w-full px-4 py-2.5 rounded-xl bg-black/60 border border-white/20 text-white text-xs font-mono focus:outline-none focus:border-[#00D1FF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-gray-300 font-bold mb-1 flex items-center justify-between">
                      <span>Asesor(a) Comercial / Vendedor(a):</span>
                      <span className="text-[10px] text-emerald-400 font-bold">Oficial</span>
                    </label>
                    <select
                      value={calcVendorCode}
                      onChange={(e) => {
                        const code = e.target.value;
                        setCalcVendorCode(code);
                        if (code === "VEN-JESS-101" || code === "usr_sales_jess") setCalcVendorName("Jessica Torre");
                        else if (code === "VEN-FARID-303" || code === "usr_sales_farid") setCalcVendorName("Farid Abdul Oziel");
                        else if (code === "VEND_CARLOS" || code === "usr_sales_01") setCalcVendorName("Carlos Mendoza");
                        else if (code === "SOCIO-DIR-01" || code === "usr_partner_daniel") setCalcVendorName("Daniel Torre");
                        else if (code === "CEO-IVAN-01" || code === "usr_ceo_ivan") setCalcVendorName("Iván Castillo");
                        else setCalcVendorName("Sin Asesor Asignado");
                      }}
                      className="w-full px-3 py-2.5 rounded-xl bg-black/60 border border-white/20 text-white text-xs font-mono focus:outline-none focus:border-[#00D1FF]"
                    >
                      <option value="VEN-JESS-101">Jessica Torre (VEN-JESS-101 • Boldberry)</option>
                      <option value="CEO-IVAN-01">Iván Castillo (CEO & Software Architect)</option>
                      <option value="SOCIO-DIR-01">Daniel Torre (Socio / Operaciones)</option>
                      <option value="VEN-FARID-303">Farid Abdul Oziel (VEN-FARID-303)</option>
                      <option value="VEND_CARLOS">Carlos Mendoza (VEND_CARLOS)</option>
                    </select>
                  </div>
                </div>
                {(calcClientCompany || calcClientEmail || calcClientPhone) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/5 text-[10px] font-mono text-gray-400">
                    {calcClientCompany && <span className="text-[#00D1FF]">🏢 {calcClientCompany}</span>}
                    {calcClientEmail && <span>✉️ {calcClientEmail}</span>}
                    {calcClientPhone && <span>📞 {calcClientPhone}</span>}
                  </div>
                )}
              </div>

              {/* 2. Base Configuration & Direct Price Editing */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Edit3 className="w-4 h-4 text-[#00D1FF]" />
                    <span className="text-xs font-mono text-white uppercase font-bold">
                      1. Configuración Base & Precios Editables:
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 font-bold">
                    ✏️ Edición libre por elemento
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono text-gray-300 mb-1 font-bold">Modalidad:</label>
                    <select
                      value={calcModalidad}
                      onChange={(e) => {
                        setCalcModalidad(e.target.value as any);
                        setCustomBasePrice(null);
                        setCustomMonthlyPrice(null);
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/20 text-white text-xs font-mono focus:outline-none focus:border-[#00D1FF]"
                    >
                      <option value="proyecto">Desarrollo por Proyecto (Propio)</option>
                      <option value="renta">Renta Mensual (SaaS)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-gray-300 mb-1 font-bold">Nivel Tecnológico:</label>
                    <select
                      value={calcTier}
                      onChange={(e) => {
                        setCalcTier(e.target.value as any);
                        setCustomBasePrice(null);
                        setCustomMonthlyPrice(null);
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/20 text-white text-xs font-mono focus:outline-none focus:border-[#00D1FF]"
                    >
                      {calcModalidad === "renta" ? (
                        <>
                          <option value="esencial">Esencial (Catálogo: $15k impl / $2.5k mes)</option>
                          <option value="conectada">Conectada Pyme (Catálogo: $28k impl / $4.5k mes)</option>
                          <option value="avanzada">Avanzada (Catálogo: $65k impl / $9.5k mes)</option>
                          <option value="solo_branding">✧ Solo Branding & Marketing ($0 Software Base / $0 mes)</option>
                        </>
                      ) : (
                        <>
                          <option value="mvp">MVP a Medida (Catálogo: $120,000 MXN)</option>
                          <option value="plataforma">Plataforma Multi-Rol (Catálogo: $250,000 MXN)</option>
                          <option value="movil">App Móvil iOS/Android (Catálogo: $450,000 MXN)</option>
                          <option value="solo_branding">✧ Solo Branding & Marketing ($0 Software Base)</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                {/* Direct Price Edit for Base Implementation */}
                <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-mono text-gray-300 font-bold">
                          {calcModalidad === "renta" ? "Costo Implementación:" : "Inversión Base Software:"}
                        </label>
                        {isBasePriceEdited && (
                          <button
                            type="button"
                            onClick={() => setCustomBasePrice(null)}
                            className="text-[10px] font-mono text-amber-300 hover:text-white flex items-center gap-1 cursor-pointer"
                            title="Restaurar precio de catálogo"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>Catálogo (${autoImplCost.toLocaleString()})</span>
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-xs font-mono text-gray-400">$</span>
                        <input
                          type="number"
                          value={customBasePrice !== null ? customBasePrice : autoImplCost}
                          onChange={(e) => {
                            const val = e.target.value === "" ? 0 : Number(e.target.value);
                            setCustomBasePrice(isNaN(val) ? 0 : val);
                          }}
                          className={`w-full pl-7 pr-12 py-1.5 rounded-xl bg-black/80 border text-white text-xs font-mono focus:outline-none ${
                            isBasePriceEdited
                              ? "border-amber-400/80 ring-1 ring-amber-400/40 text-amber-200"
                              : "border-white/20 focus:border-[#00D1FF]"
                          }`}
                        />
                        <span className="absolute right-3 top-2 text-[10px] font-mono text-gray-400">MXN</span>
                      </div>
                    </div>

                    {calcModalidad === "renta" && (
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-mono text-gray-300 font-bold">
                            Renta Mensual SaaS:
                          </label>
                          {isMonthlyPriceEdited && (
                            <button
                              type="button"
                              onClick={() => setCustomMonthlyPrice(null)}
                              className="text-[10px] font-mono text-amber-300 hover:text-white flex items-center gap-1 cursor-pointer"
                              title="Restaurar renta de catálogo"
                            >
                              <RotateCcw className="w-2.5 h-2.5" />
                              <span>Catálogo (${autoMonthlyCost.toLocaleString()})</span>
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-2 text-xs font-mono text-gray-400">$</span>
                          <input
                            type="number"
                            value={customMonthlyPrice !== null ? customMonthlyPrice : autoMonthlyCost}
                            onChange={(e) => {
                              const val = e.target.value === "" ? 0 : Number(e.target.value);
                              setCustomMonthlyPrice(isNaN(val) ? 0 : val);
                            }}
                            className={`w-full pl-7 pr-16 py-1.5 rounded-xl bg-black/80 border text-white text-xs font-mono focus:outline-none ${
                              isMonthlyPriceEdited
                                ? "border-amber-400/80 ring-1 ring-amber-400/40 text-amber-200"
                                : "border-white/20 focus:border-[#00D1FF]"
                            }`}
                          />
                          <span className="absolute right-3 top-2 text-[10px] font-mono text-gray-400">MXN/mes</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. UI/UX Design Tier & Direct Price Editing */}
                <div className="space-y-2 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-mono text-gray-300 font-bold">Alcance de Diseño UI/UX:</label>
                    {isDesignPriceEdited && (
                      <button
                        type="button"
                        onClick={() => setCustomDesignPrice(null)}
                        className="text-[10px] font-mono text-amber-300 hover:text-white flex items-center gap-1 cursor-pointer"
                        title="Restaurar precio de diseño de catálogo"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                        <span>Catálogo (${autoDesignCost.toLocaleString()})</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-7">
                      <select
                        value={calcDiseno}
                        onChange={(e) => {
                          setCalcDiseno(e.target.value as any);
                          setCustomDesignPrice(null);
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/20 text-white text-xs font-mono focus:outline-none focus:border-[#00D1FF]"
                      >
                        <option value="base">Identidad Adaptada (Catálogo: $0 MXN)</option>
                        <option value="personalizado">Diseño Personalizado Figma (Catálogo: $22,000 MXN)</option>
                        <option value="avanzado">Experiencia de Marca Avanzada 60FPS (Catálogo: $45,000 MXN)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-5 relative">
                      <span className="absolute left-3 top-2 text-xs font-mono text-gray-400">$</span>
                      <input
                        type="number"
                        value={customDesignPrice !== null ? customDesignPrice : autoDesignCost}
                        onChange={(e) => {
                          const val = e.target.value === "" ? 0 : Number(e.target.value);
                          setCustomDesignPrice(isNaN(val) ? 0 : val);
                        }}
                        placeholder="Precio diseño MXN"
                        className={`w-full pl-7 pr-12 py-2 rounded-xl bg-black/80 border text-white text-xs font-mono focus:outline-none ${
                          isDesignPriceEdited
                            ? "border-amber-400/80 ring-1 ring-amber-400/40 text-amber-200"
                            : "border-white/20 focus:border-[#00D1FF]"
                        }`}
                      />
                      <span className="absolute right-3 top-2 text-[10px] font-mono text-gray-400">MXN</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. ZONA DE BRANDING & IDENTIDAD DE MARCA (5 MÓDULOS + TIEMPO) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-purple-950/20 border border-purple-500/40 space-y-4 shadow-[0_0_20px_rgba(168,85,247,0.08)]">
                <div className="flex items-center justify-between border-b border-purple-500/20 pb-3">
                  <div className="flex items-center gap-2">
                    <Palette className="w-4 h-4 text-purple-400" />
                    <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                      2. Zona de Branding & Mercadotecnia ({selectedBrandingCount})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-purple-300">
                      +${brandingCost.toLocaleString()} MXN
                    </span>
                  </div>
                </div>

                <p className="text-[11px] font-mono text-gray-300">
                  ✧ Selección de servicios de identidad, logotipo, campañas y manejo de redes. Edita el precio individual o activa <strong className="text-purple-300">⏱️ Tiempo (por mes/semana)</strong> para multiplicar automáticamente (ej. 3 meses):
                </p>

                {/* Branding Catalog Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {brandingCatalog.map((extra) => {
                    const IconComponent = extra.icon || Palette;
                    const isChecked = !!selectedExtras[extra.id];
                    const currentPrice = extraPrices[extra.id] !== undefined ? extraPrices[extra.id] : extra.defaultPrice;
                    const isPriceModified = currentPrice !== extra.defaultPrice;
                    const dur = getExtraDuration(extra.id);
                    const isTimed = dur.unit !== "unico";
                    const lineTotal = getExtraEffectiveTotal(extra.id, currentPrice);
                    const isWideCard = extra.id === "social_media_management";

                    return (
                      <div
                        key={extra.id}
                        onClick={() => togglePresetExtra(extra.id)}
                        className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-2.5 cursor-pointer select-none ${
                          isWideCard ? "sm:col-span-2" : ""
                        } ${
                          isChecked
                            ? "bg-purple-500/15 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.2)]"
                            : "bg-white/[0.02] border-white/10 hover:border-purple-500/30"
                        }`}
                      >
                        {/* Header & Checkbox */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`p-1.5 rounded-lg flex-shrink-0 transition-colors ${
                                isChecked ? "bg-purple-500 text-white" : "bg-white/5 text-purple-300"
                              }`}
                            >
                              <IconComponent className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[11px] font-bold text-white leading-snug block">
                                  {extra.name}
                                </span>
                              </div>
                              <span className="text-[10px] font-mono text-gray-400 leading-tight block mt-0.5">
                                {extra.desc}
                              </span>
                              {extra.badge && (
                                <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                  ✓ {extra.badge}
                                </span>
                              )}
                            </div>
                          </div>

                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              e.stopPropagation();
                              togglePresetExtra(extra.id);
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                            }}
                            className="mt-1 w-4 h-4 rounded accent-purple-500 cursor-pointer flex-shrink-0"
                          />
                        </div>

                        {/* Editable Price Bar + Time Toggle */}
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="pt-2 border-t border-white/10 space-y-2 text-xs font-mono"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] text-gray-400">
                                {isTimed ? `Precio${getUnitShort(dur.unit)}:` : "Precio:"}
                              </span>
                              {isPriceModified && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleResetExtraPrice(extra.id);
                                  }}
                                  className="text-[9px] text-amber-300 hover:text-white flex items-center gap-0.5 cursor-pointer"
                                  title={`Restaurar precio de lista (${extra.defaultPrice.toLocaleString()} MXN)`}
                                >
                                  <RotateCcw className="w-2.5 h-2.5" />
                                  <span>Lista</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isTimed) {
                                    handleUpdateExtraDuration(extra.id, "unico", 1);
                                  } else {
                                    handleUpdateExtraDuration(extra.id, "mes", 3);
                                  }
                                }}
                                className={`px-2 py-0.5 rounded-md text-[9px] font-bold border transition-all flex items-center gap-1 cursor-pointer ${
                                  isTimed
                                    ? "bg-purple-500/30 text-purple-200 border-purple-400/60"
                                    : "bg-white/5 text-gray-400 border-white/15 hover:text-purple-200 hover:border-purple-400/40"
                                }`}
                                title={isTimed ? "Cambiar a pago único" : "Activar cobro por tiempo (ej. por mes × 3 meses)"}
                              >
                                <Clock className="w-2.5 h-2.5" />
                                <span>{isTimed ? `${dur.quantity} ${getUnitLabel(dur.unit, dur.quantity)}` : "+ Tiempo"}</span>
                              </button>
                            </div>

                            <div className="flex items-center gap-1 relative w-36">
                              <span className="text-gray-400 text-xs">$</span>
                              <input
                                type="number"
                                value={currentPrice}
                                onClick={(e) => e.stopPropagation()}
                                onFocus={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                  const val = e.target.value === "" ? 0 : Number(e.target.value);
                                  handleUpdateExtraPrice(extra.id, isNaN(val) ? 0 : val);
                                }}
                                className={`w-full px-2 py-1 rounded-lg bg-black/80 border text-right text-xs font-mono text-white focus:outline-none ${
                                  isPriceModified
                                    ? "border-amber-400/80 text-amber-200 ring-1 ring-amber-400/30"
                                    : isChecked
                                    ? "border-purple-400/80 text-purple-200"
                                    : "border-white/15 focus:border-purple-400"
                                }`}
                              />
                              <span className="text-[10px] text-gray-400 whitespace-nowrap">
                                MXN{isTimed ? getUnitShort(dur.unit) : ""}
                              </span>
                            </div>
                          </div>

                          {/* Duration / Time Multiplier Controls */}
                          {isTimed && (
                            <div className="p-2 rounded-xl bg-purple-950/50 border border-purple-500/30 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-purple-300 font-bold">×</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={60}
                                  value={dur.quantity}
                                  onClick={(e) => e.stopPropagation()}
                                  onFocus={(e) => e.stopPropagation()}
                                  onChange={(e) => {
                                    const qty = e.target.value === "" ? 1 : Number(e.target.value);
                                    handleUpdateExtraDuration(extra.id, dur.unit, qty);
                                  }}
                                  className="w-12 px-1.5 py-0.5 rounded-md bg-black/80 border border-purple-400/60 text-center text-white font-bold focus:outline-none"
                                />
                                <select
                                  value={dur.unit}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => handleUpdateExtraDuration(extra.id, e.target.value as BillingUnit, dur.quantity)}
                                  className="px-1.5 py-0.5 rounded-md bg-black/80 border border-purple-400/40 text-purple-200 focus:outline-none cursor-pointer"
                                >
                                  <option value="mes">mes(es)</option>
                                  <option value="semana">semana(s)</option>
                                  <option value="dia">día(s)</option>
                                  <option value="hora">hora(s)</option>
                                  <option value="unico">Pago único</option>
                                </select>
                                {dur.unit === "mes" && (
                                  <div className="flex items-center gap-1">
                                    {[1, 3, 6, 12].map((m) => (
                                      <button
                                        key={m}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleUpdateExtraDuration(extra.id, "mes", m);
                                        }}
                                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                                          dur.quantity === m
                                            ? "bg-purple-500 text-white"
                                            : "bg-white/5 text-gray-400 hover:text-white"
                                        }`}
                                      >
                                        {m}m
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <span className="text-emerald-300 font-bold whitespace-nowrap">
                                Total: ${lineTotal.toLocaleString()} MXN
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. MÓDULOS TECNOLÓGICOS & SOFTWARE (8 MÓDULOS) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-[#00D1FF]/30 space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#00D1FF]" />
                    <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                      3. Módulos Tecnológicos & Software ({selectedTechCount})
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono font-bold text-[#00D1FF]">
                      +${techExtrasCost.toLocaleString()} MXN
                    </span>
                  </div>
                </div>

                <p className="text-[11px] font-mono text-gray-400">
                  Infraestructura cloud, pasarelas de pago, aplicaciones móviles, chatbots y módulos técnicos con precio individual y tiempo opcional editable:
                </p>

                {/* Tech Modules Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {techCatalog.map((extra) => {
                    const IconComponent = extra.icon || Sparkles;
                    const isChecked = !!selectedExtras[extra.id];
                    const currentPrice = extraPrices[extra.id] !== undefined ? extraPrices[extra.id] : extra.defaultPrice;
                    const isPriceModified = currentPrice !== extra.defaultPrice;
                    const dur = getExtraDuration(extra.id);
                    const isTimed = dur.unit !== "unico";
                    const lineTotal = getExtraEffectiveTotal(extra.id, currentPrice);

                    return (
                      <div
                        key={extra.id}
                        onClick={() => togglePresetExtra(extra.id)}
                        className={`p-3.5 rounded-2xl border transition-all flex flex-col justify-between gap-2.5 cursor-pointer select-none ${
                          isChecked
                            ? "bg-[#00D1FF]/10 border-[#00D1FF] shadow-[0_0_15px_rgba(0,209,255,0.12)]"
                            : "bg-white/[0.02] border-white/10 hover:border-white/20"
                        }`}
                      >
                        {/* Header & Checkbox */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`p-1.5 rounded-lg flex-shrink-0 transition-colors ${
                                isChecked ? "bg-[#00D1FF] text-black" : "bg-white/5 text-gray-400"
                              }`}
                            >
                              <IconComponent className="w-4 h-4" />
                            </div>
                            <div>
                              <span className="text-[11px] font-bold text-white leading-snug block">
                                {extra.name}
                              </span>
                              <span className="text-[10px] font-mono text-gray-400 leading-tight block mt-0.5 line-clamp-2">
                                {extra.desc}
                              </span>
                            </div>
                          </div>

                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              e.stopPropagation();
                              togglePresetExtra(extra.id);
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                            }}
                            className="mt-1 w-4 h-4 rounded accent-[#00D1FF] cursor-pointer flex-shrink-0"
                          />
                        </div>

                        {/* Editable Price Bar + Time Toggle */}
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="pt-2 border-t border-white/10 space-y-2 text-xs font-mono"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] text-gray-400">
                                {isTimed ? `Precio${getUnitShort(dur.unit)}:` : "Precio:"}
                              </span>
                              {isPriceModified && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleResetExtraPrice(extra.id);
                                  }}
                                  className="text-[9px] text-amber-300 hover:text-white flex items-center gap-0.5 cursor-pointer"
                                  title={`Restaurar precio de lista (${extra.defaultPrice.toLocaleString()} MXN)`}
                                >
                                  <RotateCcw className="w-2.5 h-2.5" />
                                  <span>Lista</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isTimed) {
                                    handleUpdateExtraDuration(extra.id, "unico", 1);
                                  } else {
                                    handleUpdateExtraDuration(extra.id, "mes", 3);
                                  }
                                }}
                                className={`px-2 py-0.5 rounded-md text-[9px] font-bold border transition-all flex items-center gap-1 cursor-pointer ${
                                  isTimed
                                    ? "bg-[#00D1FF]/20 text-[#00D1FF] border-[#00D1FF]/50"
                                    : "bg-white/5 text-gray-400 border-white/15 hover:text-[#00D1FF] hover:border-[#00D1FF]/40"
                                }`}
                                title={isTimed ? "Cambiar a pago único" : "Activar cobro por tiempo (ej. por mes × 3 meses)"}
                              >
                                <Clock className="w-2.5 h-2.5" />
                                <span>{isTimed ? `${dur.quantity} ${getUnitLabel(dur.unit, dur.quantity)}` : "+ Tiempo"}</span>
                              </button>
                            </div>

                            <div className="flex items-center gap-1 relative w-36">
                              <span className="text-gray-400 text-xs">$</span>
                              <input
                                type="number"
                                value={currentPrice}
                                onClick={(e) => e.stopPropagation()}
                                onFocus={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                  const val = e.target.value === "" ? 0 : Number(e.target.value);
                                  handleUpdateExtraPrice(extra.id, isNaN(val) ? 0 : val);
                                }}
                                className={`w-full px-2 py-1 rounded-lg bg-black/80 border text-right text-xs font-mono text-white focus:outline-none ${
                                  isPriceModified
                                    ? "border-amber-400/80 text-amber-200 ring-1 ring-amber-400/30"
                                    : isChecked
                                    ? "border-[#00D1FF]/50 text-[#00D1FF]"
                                    : "border-white/15 focus:border-[#00D1FF]"
                                }`}
                              />
                              <span className="text-[10px] text-gray-400 whitespace-nowrap">
                                MXN{isTimed ? getUnitShort(dur.unit) : ""}
                              </span>
                            </div>
                          </div>

                          {/* Duration / Time Multiplier Controls */}
                          {isTimed && (
                            <div className="p-2 rounded-xl bg-[#00D1FF]/10 border border-[#00D1FF]/30 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[#00D1FF] font-bold">×</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={60}
                                  value={dur.quantity}
                                  onClick={(e) => e.stopPropagation()}
                                  onFocus={(e) => e.stopPropagation()}
                                  onChange={(e) => {
                                    const qty = e.target.value === "" ? 1 : Number(e.target.value);
                                    handleUpdateExtraDuration(extra.id, dur.unit, qty);
                                  }}
                                  className="w-12 px-1.5 py-0.5 rounded-md bg-black/80 border border-[#00D1FF]/50 text-center text-white font-bold focus:outline-none"
                                />
                                <select
                                  value={dur.unit}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => handleUpdateExtraDuration(extra.id, e.target.value as BillingUnit, dur.quantity)}
                                  className="px-1.5 py-0.5 rounded-md bg-black/80 border border-[#00D1FF]/40 text-[#00D1FF] focus:outline-none cursor-pointer"
                                >
                                  <option value="mes">mes(es)</option>
                                  <option value="semana">semana(s)</option>
                                  <option value="dia">día(s)</option>
                                  <option value="hora">hora(s)</option>
                                  <option value="unico">Pago único</option>
                                </select>
                                {dur.unit === "mes" && (
                                  <div className="flex items-center gap-1">
                                    {[1, 3, 6, 12].map((m) => (
                                      <button
                                        key={m}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleUpdateExtraDuration(extra.id, "mes", m);
                                        }}
                                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer ${
                                          dur.quantity === m
                                            ? "bg-[#00D1FF] text-black"
                                            : "bg-white/5 text-gray-400 hover:text-white"
                                        }`}
                                      >
                                        {m}m
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <span className="text-emerald-300 font-bold whitespace-nowrap">
                                Total: ${lineTotal.toLocaleString()} MXN
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4. EXTRAS PERSONALIZADOS A LA MEDIDA */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-amber-500/30 space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <Plus className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                      4. Extras Personalizados a la Medida ({customExtrasList.length})
                    </span>
                  </div>
                  {customExtrasCost > 0 && (
                    <span className="text-xs font-mono font-bold text-amber-300">
                      +${customExtrasCost.toLocaleString()} MXN
                    </span>
                  )}
                </div>

                {/* Custom Extras Added List */}
                {customExtrasList.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <span className="text-[10px] font-mono text-amber-300 uppercase font-bold block">
                      Extras Personalizados Registrados:
                    </span>
                    <div className="space-y-1.5">
                      {customExtrasList.map((item) => {
                        const isItemTimed = item.unit && item.unit !== "unico";
                        const itemTotal = getCustomExtraTotal(item);
                        return (
                          <div
                            key={item.id}
                            className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
                          >
                            <div className="flex flex-col">
                              <span className="text-amber-200 font-bold flex items-center gap-1.5">
                                <Sparkles className="w-3 h-3 text-amber-400 flex-shrink-0" />
                                <span>{item.name}</span>
                              </span>
                              {isItemTimed && item.unit && (
                                <div className="flex items-center gap-1.5 mt-1 pl-4 text-[10px] text-amber-300/80">
                                  <span>${item.price.toLocaleString()} MXN{getUnitShort(item.unit)} ×</span>
                                  <input
                                    type="number"
                                    min={1}
                                    max={60}
                                    value={item.quantity || 1}
                                    onChange={(e) => handleUpdateCustomExtraQuantity(item.id, Number(e.target.value))}
                                    className="w-11 px-1 py-0.5 rounded bg-black/70 border border-amber-400/50 text-center text-white font-bold focus:outline-none"
                                  />
                                  <span>{getUnitLabel(item.unit, item.quantity || 1)}</span>
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-white font-bold">+${itemTotal.toLocaleString()} MXN</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveCustomExtra(item.id)}
                                className="text-rose-400 hover:text-rose-200 p-1 cursor-pointer transition-colors"
                                title="Eliminar extra"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Add Custom Extra Form */}
                <form
                  onSubmit={handleAddCustomExtra}
                  className="p-3.5 rounded-2xl bg-black/50 border border-white/10 space-y-2.5"
                >
                  <span className="text-[10px] font-mono text-gray-400 uppercase font-bold block">
                    ➕ Añadir Nuevo Servicio o Módulo a la Medida (Pago Único o por Tiempo):
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={newExtraName}
                      onChange={(e) => setNewExtraName(e.target.value)}
                      placeholder="Concepto (ej: Manejo de Redes Sociales / Grabación de Reels)"
                      className="sm:col-span-8 px-3 py-1.5 rounded-xl bg-white/5 border border-white/15 text-white text-xs font-mono focus:outline-none focus:border-[#00D1FF]"
                    />
                    <div className="sm:col-span-4 relative">
                      <span className="absolute left-2.5 top-1.5 text-xs font-mono text-gray-400">$</span>
                      <input
                        type="number"
                        value={newExtraPrice}
                        onChange={(e) => setNewExtraPrice(e.target.value)}
                        placeholder={newExtraUnit === "unico" ? "Precio MXN" : `Precio${getUnitShort(newExtraUnit)}`}
                        className="w-full pl-6 pr-12 py-1.5 rounded-xl bg-white/5 border border-white/15 text-white text-xs font-mono focus:outline-none focus:border-[#00D1FF]"
                      />
                      <span className="absolute right-2.5 top-1.5 text-[10px] font-mono text-gray-400">
                        MXN{getUnitShort(newExtraUnit)}
                      </span>
                    </div>
                  </div>

                  {/* Periodicity & Time Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-400" />
                        <select
                          value={newExtraUnit}
                          onChange={(e) => setNewExtraUnit(e.target.value as BillingUnit)}
                          className="px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/15 text-white text-xs font-mono focus:outline-none focus:border-amber-400 cursor-pointer"
                        >
                          <option value="unico" className="bg-[#08090E]">Pago único</option>
                          <option value="mes" className="bg-[#08090E]">Por mes (Mensual)</option>
                          <option value="semana" className="bg-[#08090E]">Por semana</option>
                          <option value="dia" className="bg-[#08090E]">Por día</option>
                          <option value="hora" className="bg-[#08090E]">Por hora</option>
                        </select>
                      </div>

                      {newExtraUnit !== "unico" && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-amber-300 font-bold">×</span>
                          <input
                            type="number"
                            min={1}
                            max={60}
                            value={newExtraQuantity}
                            onChange={(e) => setNewExtraQuantity(Math.max(1, Number(e.target.value) || 1))}
                            className="w-14 px-2 py-1.5 rounded-xl bg-white/5 border border-amber-400/50 text-center text-white text-xs font-bold focus:outline-none"
                          />
                          <span className="text-gray-300 text-[11px]">
                            {getUnitLabel(newExtraUnit, newExtraQuantity)}
                          </span>
                          {newExtraPrice && !isNaN(Number(newExtraPrice)) && Number(newExtraPrice) > 0 && (
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
                              = ${(Number(newExtraPrice) * Math.max(1, newExtraQuantity || 1)).toLocaleString()} MXN
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={!newExtraName.trim() || !newExtraPrice}
                      className="py-1.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-black font-mono font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition-all shadow-md"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Añadir</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* 5. Descuento Comercial Opcional */}
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2">
                <span className="text-[10px] font-mono text-gray-400 uppercase font-bold block">
                  5. Descuento Comercial Autorizado:
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {[0, 5, 10, 15, 20].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDiscountPercent(pct)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                        discountPercent === pct
                          ? pct === 0
                            ? "bg-white text-black shadow-md"
                            : "bg-rose-500 text-white shadow-[0_0_15px_rgba(244,63,94,0.4)]"
                          : "bg-white/5 text-gray-400 hover:text-white border border-white/10"
                      }`}
                    >
                      {pct === 0 ? "0% (Regular)" : `-${pct}% Descuento`}
                    </button>
                  ))}
                </div>
              </div>

              {/* 6. Comentarios & Notas Adicionales para la Cotización */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-[#00D1FF]/30 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#00D1FF]" />
                    <span className="text-xs font-mono text-white uppercase font-bold">
                      6. Comentarios & Notas para la Cotización:
                    </span>
                  </div>
                  {quoteComments.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => setQuoteComments("")}
                      className="text-[10px] font-mono text-gray-400 hover:text-rose-300 cursor-pointer transition-colors"
                    >
                      Limpiar
                    </button>
                  )}
                </div>
                <p className="text-[11px] font-mono text-gray-400">
                  Agrega detalles específicos, entregables mensuales, plazos o aclaraciones que se incluirán en el PDF oficial, WhatsApp y correo al cliente:
                </p>
                <textarea
                  value={quoteComments}
                  onChange={(e) => setQuoteComments(e.target.value)}
                  rows={3}
                  placeholder="Ej: El servicio de manejo de redes sociales tiene una duración de 3 meses e incluye 12 publicaciones mensuales, 4 reels, reporte de métricas y reunión quincenal. Pauta publicitaria directa no incluida."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 focus:border-[#00D1FF] text-white text-xs font-mono placeholder-gray-500 focus:outline-none resize-y leading-relaxed"
                />
                <div className="flex items-center justify-between text-[10px] font-mono text-gray-500">
                  <span>✓ Se refleja automáticamente en PDF, WhatsApp y Correo</span>
                  <span>{quoteComments.length} caracteres</span>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: LIVE QUOTE SUMMARY & PROPOSAL GENERATOR */}
            <div className="lg:col-span-5 p-6 rounded-[28px] bg-gradient-to-b from-white/[0.04] to-black/80 border border-[#00D1FF]/40 space-y-5 flex flex-col justify-between shadow-2xl">
              <div className="space-y-4">
                {/* Header Box */}
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[#00D1FF] uppercase font-bold tracking-wider">
                      Cotización Estimada en Tiempo Real
                    </span>
                    {hasAnyPriceEdits && (
                      <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                        ✏️ Precios Personalizados
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-black text-white mt-1">
                    {calcClientName || "Cliente Prospecto"}
                  </h3>
                  <span className="text-xs font-mono text-gray-400 block mt-0.5">
                    Modalidad: <strong>{calcModalidad === "renta" ? "SaaS / Renta" : "Desarrollo por Proyecto"}</strong> • {calcTier === "solo_branding" ? "SOLO BRANDING" : calcTier.toUpperCase()}
                  </span>
                </div>

                {/* Itemized Breakdown */}
                <div className="pt-3 border-t border-white/10 space-y-2.5 text-xs font-mono">
                  {basePrice > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400 flex items-center gap-1">
                        <span>Base de Software:</span>
                        {isBasePriceEdited && <span className="text-[10px] text-amber-300">(editado)</span>}
                      </span>
                      <strong className="text-white">${basePrice.toLocaleString()} MXN</strong>
                    </div>
                  )}

                  {designPrice > 0 && (
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400 flex items-center gap-1">
                        <span>Diseño UI/UX ({calcDiseno}):</span>
                        {isDesignPriceEdited && <span className="text-[10px] text-amber-300">(editado)</span>}
                      </span>
                      <strong className="text-[#00D1FF]">+${designPrice.toLocaleString()} MXN</strong>
                    </div>
                  )}

                  {/* Branding Extras in Breakdown */}
                  {brandingCost > 0 && (
                    <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/30 space-y-1.5 my-2">
                      <div className="flex justify-between text-[11px] font-bold text-purple-200">
                        <span className="flex items-center gap-1.5">
                          <Palette className="w-3.5 h-3.5 text-purple-400" />
                          <span>Zona de Branding ({selectedBrandingCount}):</span>
                        </span>
                        <span className="text-purple-300 font-mono">+${brandingCost.toLocaleString()} MXN</span>
                      </div>
                      <div className="space-y-1 pt-1 max-h-40 overflow-y-auto scrollbar-none">
                        {brandingCatalog
                          .filter((e) => selectedExtras[e.id])
                          .map((extra) => {
                            const curPrice = extraPrices[extra.id] !== undefined ? extraPrices[extra.id] : extra.defaultPrice;
                            const lineTotal = getExtraEffectiveTotal(extra.id, curPrice);
                            const durSuffix = getExtraDurationSuffix(extra.id, curPrice);
                            const isMod = curPrice !== extra.defaultPrice;
                            return (
                              <div key={extra.id} className="flex justify-between gap-2 text-[10px] text-purple-200/90">
                                <span className="leading-snug">
                                  • {extra.name}
                                  {extra.id === "brand_identity" ? " (Estudio + 3 Propuestas)" : ""}
                                  {durSuffix && <span className="text-purple-300 font-bold">{durSuffix}</span>}
                                  {isMod && !durSuffix ? " (editado)" : ""}
                                </span>
                                <span className="text-white font-mono flex-shrink-0">+${lineTotal.toLocaleString()}</span>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Tech Extras in Breakdown */}
                  {techExtrasCost > 0 && (
                    <div className="p-3 rounded-xl bg-[#00D1FF]/5 border border-[#00D1FF]/30 space-y-1.5 my-2">
                      <div className="flex justify-between text-[11px] font-bold text-[#00D1FF]">
                        <span className="flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-[#00D1FF]" />
                          <span>Módulos Tecnológicos ({selectedTechCount}):</span>
                        </span>
                        <span className="text-[#00D1FF] font-mono">+${techExtrasCost.toLocaleString()} MXN</span>
                      </div>
                      <div className="space-y-1 pt-1 max-h-40 overflow-y-auto scrollbar-none">
                        {techCatalog
                          .filter((e) => selectedExtras[e.id])
                          .map((extra) => {
                            const curPrice = extraPrices[extra.id] !== undefined ? extraPrices[extra.id] : extra.defaultPrice;
                            const lineTotal = getExtraEffectiveTotal(extra.id, curPrice);
                            const durSuffix = getExtraDurationSuffix(extra.id, curPrice);
                            const isMod = curPrice !== extra.defaultPrice;
                            return (
                              <div key={extra.id} className="flex justify-between gap-2 text-[10px] text-gray-300">
                                <span className="leading-snug">
                                  • {extra.name}
                                  {durSuffix && <span className="text-[#00D1FF] font-bold">{durSuffix}</span>}
                                  {isMod && !durSuffix ? " (editado)" : ""}
                                </span>
                                <span className="text-white font-mono flex-shrink-0">+${lineTotal.toLocaleString()}</span>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Custom Extras in Breakdown */}
                  {customExtrasCost > 0 && (
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1.5 my-2">
                      <div className="flex justify-between text-[11px] font-bold text-amber-200">
                        <span>Extras a la Medida ({customExtrasList.length}):</span>
                        <span className="text-amber-300 font-mono">+${customExtrasCost.toLocaleString()} MXN</span>
                      </div>
                      <div className="space-y-1 pt-1 max-h-40 overflow-y-auto scrollbar-none">
                        {customExtrasList.map((item) => {
                          const lineTotal = getCustomExtraTotal(item);
                          const durSuffix = getCustomExtraSuffix(item);
                          return (
                            <div key={item.id} className="flex justify-between gap-2 text-[10px] text-amber-300/90">
                              <span className="leading-snug">
                                • {item.name}
                                {durSuffix && <span className="text-amber-200 font-bold">{durSuffix}</span>}
                              </span>
                              <span className="font-mono flex-shrink-0 text-white">+${lineTotal.toLocaleString()}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Comments Live Preview in Summary */}
                  {quoteComments.trim().length > 0 && (
                    <div className="p-3 rounded-xl bg-[#00D1FF]/5 border border-[#00D1FF]/25 space-y-1 my-2">
                      <span className="text-[10px] font-bold text-[#00D1FF] uppercase flex items-center gap-1.5">
                        <MessageSquare className="w-3 h-3" />
                        <span>Comentarios en Cotización:</span>
                      </span>
                      <p className="text-[10px] text-gray-200 whitespace-pre-wrap leading-relaxed line-clamp-4">
                        {quoteComments.trim()}
                      </p>
                    </div>
                  )}

                  {/* Subtotal */}
                  <div className="flex justify-between pt-1 text-gray-400">
                    <span>Subtotal Inversión:</span>
                    <span className="text-gray-200">${subtotalInvestment.toLocaleString()} MXN</span>
                  </div>

                  {/* Discount */}
                  {discountPercent > 0 && (
                    <div className="flex justify-between text-rose-400 font-bold">
                      <span>Descuento Comercial (-{discountPercent}%):</span>
                      <span>-${discountAmount.toLocaleString()} MXN</span>
                    </div>
                  )}

                  {/* Final Inversion Highlight */}
                  <div className="pt-3 border-t border-white/15 space-y-1">
                    {calcModalidad === "renta" ? (
                      <>
                        <div className="flex justify-between items-baseline">
                          <span className="text-xs text-gray-300 uppercase font-bold">Implementación Inicial:</span>
                          <strong className="text-xl font-black text-amber-300 font-mono">
                            ${finalTotal.toLocaleString()} MXN
                          </strong>
                        </div>
                        <div className="flex justify-between items-baseline pt-1">
                          <span className="text-xs text-gray-300 uppercase font-bold">Renta Mensual SaaS:</span>
                          <strong className="text-xl font-black text-emerald-400 font-mono">
                            ${monthlyPrice.toLocaleString()} MXN/mes
                          </strong>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-between items-baseline">
                        <span className="text-xs text-gray-300 uppercase font-bold">Inversión Final Proyecto:</span>
                        <strong className="text-2xl font-black text-emerald-400 font-mono">
                          ${finalTotal.toLocaleString()} MXN
                        </strong>
                      </div>
                    )}
                    <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px] font-mono text-gray-400">
                      <span>Vendedor(a) asignado(a):</span>
                      <span className="text-emerald-400 font-bold">
                        {calcVendorName} ({calcVendorCode})
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons: Dispatch Proposal & Copy */}
              <div className="pt-4 border-t border-white/10 space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleOpenDispatchModal()}
                  className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#FF3858] via-purple-600 to-[#00D1FF] text-white font-mono font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:opacity-95 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer shadow-[0_0_30px_rgba(0,209,255,0.4)]"
                >
                  <Sparkles className="w-4 h-4 text-[#00D1FF]" />
                  <span>🚀 Guardar & Despachar Propuesta (Whats / Email / PDF)</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyQuote}
                  className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {copiedQuote ? <Check className="w-4 h-4 text-emerald-400" /> : <TrendingUp className="w-4 h-4" />}
                  <span>{copiedQuote ? "¡Texto Copiado al Portapapeles!" : "Copiar Texto Rápido"}</span>
                </button>

                <span className="text-[10px] font-mono text-gray-400 text-center block">
                  Envía por WhatsApp directo, Correo con membrete, PDF Dark Luxury de 2 páginas o Copia el Enlace.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: REGLAS */}
      {activeTab === "reglas" && (
        <div className="space-y-3 text-xs font-mono text-gray-300">
          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-1">
            <h4 className="font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              1. Consumos de Terceros (IA, WhatsApp & SMS)
            </h4>
            <p className="text-gray-400">
              Las mensualidades no absorben consumo ilimitado. Los tokens de OpenAI y conversaciones de WhatsApp Business se cobran por consumo o con tarjeta directa del cliente.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-1">
            <h4 className="font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              2. Código Fuente & Propiedad Intelectual
            </h4>
            <p className="text-gray-400">
              En modalidad Renta, el código es propiedad exclusiva de Innocentia Tech (el cliente puede exportar sus datos). En modalidad Proyecto, el cliente recibe el repositorio al liquidar el 100%.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-1">
            <h4 className="font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00D1FF]" />
              3. Alcance de Soporte Técnico
            </h4>
            <p className="text-gray-400">
              El soporte incluye mantenimiento preventivo, corrección de bugs y monitoreo de servidores. Nuevos módulos o rediseños completos se cotizan por sprint independiente.
            </p>
          </div>
        </div>
      )}

      {/* Lead Details Modal for PROJ-592160 */}
      {isLeadModalOpen && (
        <div className="fixed inset-0 z-[9999] bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4 overflow-y-auto animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-[#07070E] border border-white/20 rounded-[32px] p-6 sm:p-8 space-y-5 my-auto text-left shadow-[0_0_80px_rgba(0,209,255,0.2)]">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono text-emerald-400 font-bold mb-1">
                  <span>✓ FORMULARIO ENVIADO & VINCULADO</span>
                </div>
                <h3 className="text-lg font-black text-white uppercase">
                  Ficha Oficial de Proyecto • Folio: PROJ-592160
                </h3>
                <p className="text-xs font-mono text-gray-400">
                  ID Cliente: CLI-72746 • Fecha: 9 de Septiembre de 2026
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsLeadModalOpen(false)}
                className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1 text-xs font-mono">
              {/* Cliente & Asesor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-white/[0.02] border border-white/10">
                <div>
                  <span className="text-[10px] text-gray-400 uppercase block font-bold">Cliente Registrado:</span>
                  <p className="text-sm font-bold text-white mt-0.5">Axana</p>
                  <p className="text-gray-300">Empresa: <strong>Axana</strong></p>
                  <p className="text-[#00D1FF]">📱 WhatsApp: +52 55 8421 0898</p>
                  <p className="text-gray-400">✉️ contacto@axana.mx</p>
                  <p className="text-gray-400">📍 México</p>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 uppercase block font-bold">Asesor Comercial Vinculado:</span>
                  <p className="text-sm font-bold text-amber-300 mt-0.5">{userName || "Jessica Torre"}</p>
                  <p className="text-gray-300">Código: <strong>{userName?.toLowerCase().includes("farid") ? "VEN-FARID-303" : "VEN-JESS-101"}</strong></p>
                  <p className="text-gray-400">Atribución: Comisión 12% Cierre</p>
                  <p className="text-amber-300 mt-2">Status: 🟡 En Revisión de Demo</p>
                </div>
              </div>

              {/* Proyecto & Requerimientos */}
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2">
                <span className="text-[10px] text-gray-400 uppercase block font-bold">Detalles del Proyecto:</span>
                <p className="text-sm font-bold text-white">Axana - Plataforma Digital &amp; E-Commerce</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px]">
                    Plataforma Web / E-Commerce
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px]">
                    Presupuesto: $80,000 - $150,000 MXN
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-[#00D1FF]/20 text-[#00D1FF] border border-[#00D1FF]/30 text-[10px]">
                    Plazo: 4 a 6 semanas
                  </span>
                </div>
              </div>

              {/* Módulos Solicitados */}
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-2">
                <span className="text-[10px] text-gray-400 uppercase block font-bold">Módulos &amp; Alcance Solicitado:</span>
                <ul className="space-y-1 text-gray-300">
                  <li>✓ 🎨 Diseño UI/UX interactivo de alta fidelidad en Figma (Sofía)</li>
                  <li>✓ 🎬 Catálogo interactivo de productos y microanimaciones 60fps</li>
                  <li>✓ 🔐 Autenticación y base de datos cifrada</li>
                  <li>✓ 💳 Pasarela de pagos con Stripe y Checkout automatizado</li>
                  <li>✓ 📲 Conexión automatizada por WhatsApp API</li>
                  <li>✓ 📊 Panel administrativo con métricas y exportación de pedidos</li>
                </ul>
              </div>

              {/* Descripción Textual */}
              <div className="p-4 rounded-2xl bg-black/60 border border-white/15 space-y-1">
                <span className="text-[10px] text-gray-400 uppercase block font-bold">Descripción del Cliente:</span>
                <p className="text-gray-200 italic">
                  "Desarrollo de plataforma digital interactiva, catálogo dinámico con pasarela de pagos, gestión de pedidos y conexión automatizada por WhatsApp API."
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-white/10">
              <a
                href={`https://wa.me/525584210898?text=${encodeURIComponent(`Hola Axana, soy ${userName || "Jessica Torre"} de Innocentia Tech. Te comparto la propuesta y avances de tu proyecto.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-3.5 py-2.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all"
              >
                <span>💬 WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  handleOpenDispatchModal({
                    folio: "PROJ-AXANA-2026",
                    clientId: "CLI-AXANA-01",
                    projectName: "Axana - Plataforma Digital & E-Commerce",
                    clientCompany: "Axana",
                    clientName: "Axana",
                    clientEmail: "contacto@axana.mx",
                    clientPhone: "+52 55 8421 0898",
                    vendorName: userName || "Jessica Torre",
                    vendorCode: userName?.toLowerCase().includes("farid") ? "VEN-FARID-303" : "VEN-JESS-101",
                  });
                  setIsLeadModalOpen(false);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#00D1FF]/20 hover:bg-[#00D1FF]/30 border border-[#00D1FF]/40 text-[#00D1FF] text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>🚀 Despachar PDF</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCalcClientName("Axana");
                  setCalcModalidad("proyecto");
                  setCalcTier("mvp");
                  setCalcDiseno("personalizado");
                  setSelectedExtras({
                    whatsapp_bot: true,
                    stripe_payments: true,
                    cloud_infra: true,
                    pwa_mobile: false,
                    audit_reports: false,
                    support_247: false,
                    multi_language: false,
                    domain_ssl: false,
                    brand_identity: false,
                    brand_naming: false,
                    brand_logo: false,
                    marketing_campaign: false,
                  });
                  setPreloadedLeadNotice("✓ Requerimientos de Axana cargados en la calculadora.");
                  setIsLeadModalOpen(false);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF3858] to-[#00D1FF] text-white text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Calcular</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Proposal Dispatch Modal (WhatsApp / Email / PDF / Link) */}
      {dispatchProposalData && (
        <ProposalDispatchModal
          isOpen={isDispatchModalOpen}
          onClose={() => setIsDispatchModalOpen(false)}
          proposalData={dispatchProposalData}
          onProjectCreated={onProjectCreatedFromQuote}
        />
      )}
    </div>
  );
}
