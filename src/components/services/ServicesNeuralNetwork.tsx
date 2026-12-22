"use client";

import React, { useState } from "react";
import {
  BrainCircuit,
  Smartphone,
  Globe,
  Zap,
  BarChart3,
  Cloud,
  Network,
  Users,
  ArrowRight,
} from "../../lib/icons";
import Image from "next/image";
import SpotlightCard from "../common/SpotlightCard";
import CapabilityDetailModal, { CapabilityItem } from "./CapabilityDetailModal";

interface ServicesNeuralNetworkProps {
  onOpenProjectModal?: () => void;
}

export default function ServicesNeuralNetwork({ onOpenProjectModal }: ServicesNeuralNetworkProps) {
  const [selectedCapability, setSelectedCapability] = useState<CapabilityItem | null>(null);

  const services: CapabilityItem[] = [
    {
      id: "ai",
      title: "Inteligencia Artificial con Propósito",
      subtitle: "Asistentes, Agentes & LLMs",
      desc: "Modelos personalizados de IA para automatización de respuestas, análisis predictivo y agentes autónomos.",
      icon: BrainCircuit,
      color: "#A855F7",
      badge: "01 · AGENTES & IA",
      sofiaInsight: "Diseñamos la personalidad del agente, la fluidez conversacional y una interfaz intuitiva para que los usuarios sientan una interacción natural, empática y memorable.",
      ivanInsight: "Implementamos RAG vectorial con embeddings, orquestación de agentes con LangChain/LlamaIndex, guardrails de seguridad y optimización de tokens para latencia mínima.",
      keyDeliverables: [
        "Chatbots inteligentes en web y WhatsApp",
        "Sistemas RAG conectados a tus documentos",
        "Automatización de soporte 24/7 sin errores",
        "Análisis semántico y reportes predictivos"
      ],
      recommendedStack: ["OpenAI / Anthropic", "LangChain", "Pinecone", "Python", "FastAPI"]
    },
    {
      id: "web",
      title: "Plataformas Web Vivas",
      subtitle: "Next.js, React & Cloud Native",
      desc: "Plataformas web de alta velocidad, arquitectura serverless y experiencias interactivas sin fricción.",
      icon: Globe,
      color: "#00E5FF",
      badge: "02 · WEB STUDIO",
      sofiaInsight: "Creamos experiencias visuales inmersivas a 60fps, microanimaciones fluidas, tipografías con carácter y diseño responsive de alta gama que cautiva desde el primer segundo.",
      ivanInsight: "Arquitectura Serverless y Edge Rendering con Next.js 15, optimización Core Web Vitals 100/100, pipelines de CI/CD automatizados y bases de datos distribuidas con réplicas de lectura.",
      keyDeliverables: [
        "Portales Web y SaaS de alto rendimiento",
        "Paneles de administración y dashboards",
        "E-commerce con pasarelas de pago globales",
        "Arquitectura Cloud escalable a millones de visitas"
      ],
      recommendedStack: ["Next.js 15", "React 19", "Tailwind CSS", "TypeScript", "Vercel / AWS"]
    },
    {
      id: "mobile",
      title: "Experiencias Móviles Intuitivas",
      subtitle: "iOS, Android & Multiplataforma",
      desc: "Aplicaciones móviles nativas con Flutter y React Native con diseño de experiencia táctil intuitiva.",
      icon: Smartphone,
      color: "#FF3858",
      badge: "03 · MOBILE ENGINE",
      sofiaInsight: "Construimos flujos de navegación táctil diseñados con ergonomía para el pulgar, retroalimentación háptica, modo oscuro dinámico y transiciones orgánicas nativas.",
      ivanInsight: "Desarrollo en Flutter y React Native con soporte Offline-First, sincronización en segundo plano con SQLite/WatermelonDB, notificaciones Push segmentadas y cifrado biométrico.",
      keyDeliverables: [
        "Apps nativas publicadas en App Store y Google Play",
        "Sincronización sin conexión a internet (Offline First)",
        "Integración con cámaras, sensores y biometría",
        "Notificaciones Push inteligentes en tiempo real"
      ],
      recommendedStack: ["Flutter", "React Native", "Swift", "Kotlin", "Firebase"]
    },
    {
      id: "cloud",
      title: "Arquitectura Cloud Escalable",
      subtitle: "AWS, Cloudflare & Serverless",
      desc: "Infraestructura global con escalamiento automático, seguridad antibot y máxima disponibilidad.",
      icon: Cloud,
      color: "#38BDF8",
      badge: "04 · CLOUD INFRA",
      sofiaInsight: "Monitoreo visual intuitivo y alertas en tiempo real diseñadas para que los directores de tecnología comprendan el estado de su infraestructura sin fricción técnica.",
      ivanInsight: "Infraestructura como Código (IaC) con Terraform/Docker, balanceadores de carga globales, protección Cloudflare WAF, backups automáticos multi-región y SLA 99.99%.",
      keyDeliverables: [
        "Configuración de clusters Kubernetes / Docker",
        "Políticas de Auto-Scaling y protección DDoS",
        "Redundancia geográfica y recuperación ante desastres",
        "Reducción de costos de servidores hasta un 60%"
      ],
      recommendedStack: ["AWS", "Google Cloud", "Cloudflare", "Docker", "Terraform"]
    },
    {
      id: "apis",
      title: "Ecosistemas & APIs Conectadas",
      subtitle: "Webhooks & Integraciones",
      desc: "Conexión fluida con sistemas de pago, CRM, WhatsApp, correo y bases de datos relacionales.",
      icon: Network,
      color: "#18E6CC",
      badge: "05 · CONNECTIVITY",
      sofiaInsight: "Documentación interactiva y diagramas de flujo claros para que desarrolladores y clientes visualicen exactamente cómo viajan sus datos entre plataformas.",
      ivanInsight: "APIs RESTful y GraphQL con rate limiting, autenticación OAuth2 / JWT, colas de mensajes con Redis/RabbitMQ y webhooks resilientes con reintentos automáticos.",
      keyDeliverables: [
        "Integración con Stripe, Mercado Pago y PayPal",
        "Conexión con WhatsApp Business Cloud API",
        "Sincronización bidireccional con CRMs y ERPs",
        "Middleware para unificar sistemas heredados"
      ],
      recommendedStack: ["Node.js", "Go", "GraphQL", "Redis", "PostgreSQL"]
    },
    {
      id: "dashboards",
      title: "Dashboards que Inspiran Decisiones",
      subtitle: "Telemetría en Tiempo Real",
      desc: "Paneles administrativos interactivos que transforman datos complejos en conocimiento estratégico.",
      icon: BarChart3,
      color: "#F59E0B",
      badge: "06 · DATA VISUALS",
      sofiaInsight: "Jerarquía de información visual de precisión, paletas de alto contraste y gráficos interactivos que facilitan la toma de decisiones ejecutivas al instante.",
      ivanInsight: "Procesamiento de flujos de datos en tiempo real con WebSockets y ClickHouse, agregaciones en memoria y exportación instantánea a PDF/Excel con firmas digitales.",
      keyDeliverables: [
        "Métricas financieras y KPIs en tiempo real",
        "Alertas automáticas por anomalías en ventas",
        "Filtros multidimensionales y analítica avanzada",
        "Acceso seguro con roles y permisos jerárquicos"
      ],
      recommendedStack: ["ClickHouse", "Chart.js / Recharts", "WebSockets", "Supabase", "Next.js"]
    },
    {
      id: "crm",
      title: "Sistemas de Gestión a Medida",
      subtitle: "CRM, ERP & Cotizadores",
      desc: "Sistemas de administración empresarial a medida para controlar operaciones, ventas y distribuidores.",
      icon: Users,
      color: "#EC4899",
      badge: "07 · ENTERPRISE",
      sofiaInsight: "Eliminamos las pantallas aburridas de los ERPs tradicionales creando interfaces limpias, tableros Kanban intuitivos y formularios asistidos que aceleran el trabajo del equipo.",
      ivanInsight: "Modelado relacional ACID en PostgreSQL, control de auditoría de cambios en cada registro, motores de cotización en tiempo real y facturación electrónica automatizada.",
      keyDeliverables: [
        "Cotizadores automáticos con cálculo de márgenes y fletes",
        "Gestión de inventarios multisede en tiempo real",
        "Módulos de comisiones y seguimiento de agentes",
        "Generador de presupuestos en PDF con marca de agua"
      ],
      recommendedStack: ["PostgreSQL", "Prisma ORM", "Next.js 15", "PDF Engine", "WhatsApp Cloud"]
    },
    {
      id: "auto",
      title: "Automatización de Procesos",
      subtitle: "Flujos de Trabajo & Bots",
      desc: "Eliminación de tareas repetitivas mediante bots de software y pipelines de integración continua.",
      icon: Zap,
      color: "#FF8800",
      badge: "08 · WORKFLOWS",
      sofiaInsight: "Mapeo visual de los procesos humanos del negocio para identificar cuellos de botella y diseñar la transición a flujos automáticos sin resistencia operativa.",
      ivanInsight: "Pipelines de eventos desacoplados, webhooks reactivos, scripts de sincronización idempotentes y alertas inmediatas ante fallos para asegurar 100% de confiabilidad.",
      keyDeliverables: [
        "Ahorro de hasta 25 horas semanales por empleado",
        "Notificaciones y alertas automatizadas a clientes",
        "Sincronización automática de inventario y pedidos",
        "Generación automática de contratos y reportes"
      ],
      recommendedStack: ["Temporal.io", "Python", "Node.js", "Redis Queues", "Webhook Engine"]
    },
  ];

  return (
    <section
      id="servicios"
      className="relative py-24 sm:py-28 bg-transparent overflow-hidden border-t border-white/[0.08]"
    >
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 relative z-10 space-y-14">
        {/* Editorial Section Header */}
        <div className="flex flex-col lg:flex-row items-start lg:items-end justify-between gap-8 pb-8 border-b border-white/[0.08]">
          <div className="space-y-4 max-w-2xl text-left">
            <div className="inline-flex items-center gap-3 text-[11px] font-mono tracking-[0.22em] text-[#00E5FF] uppercase">
              <span className="w-6 h-px bg-[#00E5FF]" />
              <span>NUESTRAS CAPACIDADES</span>
            </div>
            <h2 className="font-editorial text-4xl sm:text-5xl lg:text-[58px] text-white tracking-tight leading-[1.03]">
              Si puedes imaginarlo,{" "}
              <span className="italic text-slate-300">podemos construirlo.</span>
            </h2>
            <p className="text-slate-400 text-sm sm:text-base font-normal leading-relaxed">
              Creamos identidades que conectan, conectamos marcas con personas, convertimos ideas en sistemas y automatizamos lo complejo.
            </p>
          </div>

          {/* Central Brand Core Architectural Stamp */}
          <div className="flex items-center gap-4 bg-white/[0.025] border border-white/[0.09] rounded-2xl px-4 py-3 backdrop-blur-xl">
            <Image
              src="/images/sofia_ivan_chars.png"
              alt="Innocentia Core"
              width={62}
              height={44}
              className="object-contain"
            />
            <div className="text-left">
              <span className="text-[11px] font-bold font-mono tracking-[0.16em] text-white block uppercase">
                INNOCENTIA CORE
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                SOFÍA IMAGINA · IVÁN CONSTRUYE
              </span>
            </div>
          </div>
        </div>

        {/* 8 Interactive Spotlight Capability Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
          {services.map((service) => {
            const Icon = service.icon;
            return (
              <SpotlightCard
                key={service.id}
                spotlightColor={`${service.color}22`}
                borderGlowColor={`${service.color}55`}
                onClick={() => setSelectedCapability(service)}
                className="group p-6 rounded-2xl bg-[#090D14]/90 border border-white/[0.08] transition-all duration-300 hover:-translate-y-1 flex flex-col justify-between cursor-pointer"
              >
                <div className="relative z-10 space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
                      style={{
                        backgroundColor: `${service.color}16`,
                        color: service.color,
                        border: `1px solid ${service.color}38`,
                      }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className="text-[9.5px] font-mono font-semibold tracking-[0.15em] uppercase px-2 py-0.5 rounded border"
                      style={{
                        backgroundColor: `${service.color}12`,
                        color: service.color,
                        borderColor: `${service.color}30`,
                      }}
                    >
                      {service.badge}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-semibold text-white tracking-tight leading-snug">
                      {service.title}
                    </h3>
                    <span className="text-[11px] font-mono text-slate-500 block">
                      {service.subtitle}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 font-normal leading-relaxed">
                    {service.desc}
                  </p>
                </div>

                <div className="relative z-10 pt-5 border-t border-white/[0.07] mt-6 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCapability(service);
                    }}
                    className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold text-slate-300 group-hover:text-white transition-colors uppercase tracking-[0.14em] cursor-pointer"
                  >
                    <span>Explorar ficha</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#00E5FF] group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </div>

      {/* Interactive Capability Detail Modal */}
      <CapabilityDetailModal
        capability={selectedCapability}
        isOpen={Boolean(selectedCapability)}
        onClose={() => setSelectedCapability(null)}
        onOpenProjectModal={() => {
          setSelectedCapability(null);
          onOpenProjectModal?.();
        }}
      />
    </section>
  );
}
