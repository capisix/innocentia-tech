// =============================================================================
// INNOCENTIA TECH • MULTI-AGENT ROUTER ENGINE
// - SOFÍA (Marca, Logos, Diseño Visual, Campañas de Marketing) → OpenAI / ChatGPT
// - IVÁN (Sistemas, Segmentación, WebApps, Automatizaciones, Bots IA) → Google Gemini
// - Contexto en Tiempo Real de Proyectos Creados (Supabase + Registro Activo)
// - Respaldo Automático (Groq Multi-Model Failover) para 0% Caídas
// =============================================================================

export type AgentRoute = "sofia" | "ivan" | "both";
export type ChannelMode = "whatsapp" | "web";

export interface RouterHistoryMessage {
  sender: string;
  text: string;
}

export interface ClientProjectContext {
  id: string;
  folio: string;
  clientName: string;
  company: string;
  phone?: string;
  email?: string;
  status: string;
  estimatedBudget?: string;
  designScope: string[];
  brandNotes: string;
  techScope: string[];
  segmentationNotes: string;
  deliverables?: string[];
  source: "supabase" | "studio_registry";
}

export interface MultiAgentConfig {
  openaiApiKey?: string;
  geminiApiKey?: string;
  groqApiKey?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  openaiModel?: string;
  geminiModel?: string;
  onLog?: (msg: string) => void;
}

export interface MultiAgentReply {
  type: "sofia" | "ivan" | "both";
  speaker: "SOFÍA" | "IVÁN" | "DUAL";
  text: string[];
  lang: "es" | "en";
  route: AgentRoute;
  provider: string;
  model: string;
  matchedProject?: {
    folio: string;
    company: string;
    clientName: string;
    status: string;
  } | null;
}

// Active Studio Projects Registry (fallback & enrichment alongside Supabase `leads`)
const STUDIO_ACTIVE_PROJECTS: ClientProjectContext[] = [
  {
    id: "PROJ-GIOPRANA-2026",
    folio: "PROJ-GIOPRANA-2026",
    clientName: "Giovanna Monterrubio",
    company: "GIOPRANA",
    phone: "",
    status: "En Producción (Web Editorial + WebApp Privada)",
    designScope: [
      "Identidad visual de lujo en 4 atmósferas (Carbón #111416, Marfil Editorial #F4F0E7, Verde Bosque #284E40, Dorado #D5B77B)",
      "Símbolo interactivo SVG de GIOPRANA con 6 claves conceptuales",
      "Iconografía dorada a medida para los 5 Pilares y Kit Visual de Marca",
    ],
    brandNotes:
      "Proyecto de marca wellness editorial 'The Art of Being Alive'. Paleta sofisticada en carbón, marfil, verde bosque y dorado.",
    techScope: [
      "Sitio Web Editorial + WebApp Privada con doble rol (Alumna y Coach)",
      "Streaming en vivo, videoteca on-demand, motor de reservas semanal y pasarela de pagos (tarjeta/SPEI)",
      "Expedientes individuales y bitácora bidireccional",
    ],
    segmentationNotes:
      "Segmentación por modalidad (Estudio Presencial vs Streaming Online) y seguimiento personalizado por alumna en los 5 pilares.",
    deliverables: ["Web Editorial Pública", "WebApp Alumnas/Coach", "Kit Visual de Marca"],
    source: "studio_registry",
  },
  {
    id: "LEAD-OPENHOUSE-2026",
    folio: "LEAD-OPENHOUSE-2026",
    clientName: "Eduardo Cáceres",
    company: "Open House Yucatán",
    phone: "+52 999 123 4567",
    status: "Aprobado - En Desarrollo",
    estimatedBudget: "$120,000 - $180,000 MXN",
    designScope: [
      "Identidad visual inmobiliaria premium PropTech",
      "Diseño UX/UI de app móvil y panel ejecutivo de terrenos y lotes",
    ],
    brandNotes:
      "Imagen moderna y confiable orientada a inversionistas inmobiliarios en Yucatán (www.openhouseyucatan.com).",
    techScope: [
      "App PropTech de agendamiento y venta de lotes/terrenos",
      "Portal de vendedores con estatus de escrituración y tabulador automático de comisiones (4.5% - 5.5%)",
      "Calendario sincronizado y CRM inmobiliario",
    ],
    segmentationNotes:
      "Segmentación de prospectos por tipo de inversión (lotes residenciales, comerciales, preventa), zona en Yucatán y asignación por asesor comercial.",
    deliverables: ["App Móvil PropTech", "Dashboard Multi-Comercio 360", "Portal Vendedores"],
    source: "studio_registry",
  },
  {
    id: "COT-126708",
    folio: "COT-126708",
    clientName: "Sra. Corina",
    company: "Hotel Venezuela",
    phone: "+58 412 876 5432",
    status: "Cotización Emitida ($86,300 MXN) - En Aprobación",
    estimatedBudget: "$86,300 MXN",
    designScope: [
      "Branding e identidad visual hotelera",
      "Diseño de experiencia web y PWA enfocada en reservas directas",
    ],
    brandNotes:
      "Renovación integral de marca hotelera para elevar confianza y reservas directas sin intermediarios.",
    techScope: [
      "Sistema Web & PWA de reservas hoteleras",
      "Panel administrativo de disponibilidad, tarifas y control de huéspedes",
    ],
    segmentationNotes:
      "Segmentación de huéspedes por temporada, tipo de habitación y canal de reserva directa vs agencias.",
    deliverables: ["Branding Hotelero", "Sistema Web & PWA de Reservas"],
    source: "studio_registry",
  },
  {
    id: "PROJ-AXANA-2026",
    folio: "PROJ-AXANA-2026",
    clientName: "Axana",
    company: "Axana",
    phone: "+52 55 8421 0898",
    email: "contacto@axana.mx",
    status: "En Cotización / Junta Estratégica",
    estimatedBudget: "$80,000 - $150,000 MXN",
    designScope: [
      "Identidad visual corporativa y diseño de marca",
      "Material visual para campañas de marketing digital",
    ],
    brandNotes: "Estrategia de marca y posicionamiento comercial en definición.",
    techScope: [
      "Plataforma digital a medida y automatización comercial",
      "Integración de captación de leads y seguimiento automatizado",
    ],
    segmentationNotes:
      "Segmentación de audiencia comercial por perfil de cliente y embudo de conversión.",
    deliverables: ["Estrategia de Marca", "Plataforma Digital & Automatización"],
    source: "studio_registry",
  },
];

// Normalize phone to last 10 digits for reliable matching across +52, +521, spaces, JIDs
export function normalizePhoneDigits(raw?: string | null): string {
  if (!raw) return "";
  const digits = String(raw)
    .replace(/@s\.whatsapp\.net|@lid|@c\.us/gi, "")
    .replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

// =============================================================================
// 1. INTENT CLASSIFIER: SOFÍA (BRAND/DESIGN/MARKETING) vs IVÁN (SYSTEMS/SEGMENTATION)
// =============================================================================
export function classifyAgentRoute(
  message: string,
  history: RouterHistoryMessage[] = []
): { route: AgentRoute; reason: string; sofiaScore: number; ivanScore: number } {
  const lower = (message || "").toLowerCase();

  const sofiaPatterns: { regex: RegExp; weight: number }[] = [
    { regex: /\b(logo|logotipo|imagotipo|isotipo|branding|marca|rebranding)\b/i, weight: 4 },
    { regex: /\b(dise[ñn]o|dise[ñn]ar|dise[ñn]ador|visual|est[eé]tica|identidad\s*visual)\b/i, weight: 3 },
    { regex: /\b(color|colores|paleta|tipograf[ií]a|fuente|letras|estilo|manual\s*de\s*marca)\b/i, weight: 3 },
    { regex: /\b(empaque|packaging|etiqueta|tarjeta|papeler[ií]a|flyer|folleto|brochure|men[uú]\s*impreso)\b/i, weight: 3 },
    { regex: /\b(marketing|campa[ñn]a|campa[ñn]as|redes\s*sociales|instagram|facebook|tiktok|creativos|anuncio|anuncios|publicidad|contenido|branding|copy)\b/i, weight: 3 },
    { regex: /\b(figma|mockup|prototipo\s*visual|banner|portada|imagen\s*corporativa|fotos|fotograf[ií]a)\b/i, weight: 3 },
    { regex: /\b(sof[ií]a|sofia)\b/i, weight: 5 },
  ];

  const ivanPatterns: { regex: RegExp; weight: number }[] = [
    { regex: /\b(segmentaci[oó]n|segmentar|segmento|audiencia|embudo|funnel|crm|leads|m[eé]tricas|analytics|ga4|datos|kpi)\b/i, weight: 4 },
    { regex: /\b(sistema|sistemas|software|plataforma|app|aplicaci[oó]n|webapp|pwa|erp|pos|punto\s*de\s*venta)\b/i, weight: 4 },
    { regex: /\b(automatizaci[oó]n|automatizar|autom[aá]tico|autom[aá]ticos|flujo|workflow|bot|chatbot|whatsapp\s*bot|ia|inteligencia\s*artificial)\b/i, weight: 4 },
    { regex: /\b(p[aá]gina\s*web|sitio\s*web|tienda\s*en\s*l[ií]nea|ecommerce|e-commerce|cat[aá]logo\s*en\s*l[ií]nea|carrito|pasarela|pagos|cobros|stripe|mercadopago)\b/i, weight: 3 },
    { regex: /\b(base\s*de\s*datos|servidor|dominio|hosting|api|integraci[oó]n|webhook|inventario|citas|reservas|agenda|facturaci[oó]n|dashboard|panel)\b/i, weight: 3 },
    { regex: /\b(arquitectura|programaci[oó]n|desarrollo|c[oó]digo|t[eé]cnico|seguridad|login|usuarios|roles|permisos)\b/i, weight: 3 },
    { regex: /\b(iv[aá]n|ivan)\b/i, weight: 5 },
  ];

  let sofiaScore = 0;
  let ivanScore = 0;

  for (const p of sofiaPatterns) {
    if (p.regex.test(lower)) sofiaScore += p.weight;
  }
  for (const p of ivanPatterns) {
    if (p.regex.test(lower)) ivanScore += p.weight;
  }

  // Strong dual-domain intent (explicitly asks for both logo/branding AND system/segmentation)
  if (sofiaScore >= 4 && ivanScore >= 4) {
    return {
      route: "both",
      reason: `Doble especialidad detectada (Diseño=${sofiaScore}, Sistemas/Segmentación=${ivanScore})`,
      sofiaScore,
      ivanScore,
    };
  }

  if (sofiaScore > ivanScore) {
    return {
      route: "sofia",
      reason: `Tema de Marca/Diseño/Marketing (Sofía=${sofiaScore} > Iván=${ivanScore})`,
      sofiaScore,
      ivanScore,
    };
  }

  if (ivanScore > sofiaScore) {
    return {
      route: "ivan",
      reason: `Tema de Sistemas/Segmentación/Automatización (Iván=${ivanScore} > Sofía=${sofiaScore})`,
      sofiaScore,
      ivanScore,
    };
  }

  // If current message is a short follow-up ("sí", "me parece bien", "cuánto tarda?", "cámbialo a azul"),
  // preserve continuity with whichever specialist spoke last in the conversation!
  if (history && history.length > 0) {
    for (let i = history.length - 1; i >= 0; i--) {
      const s = (history[i]?.sender || "").toLowerCase();
      if (s === "sofia") {
        return {
          route: "sofia",
          reason: "Continuidad de conversación activa con Sofía (Diseño/Marca)",
          sofiaScore,
          ivanScore,
        };
      }
      if (s === "ivan") {
        return {
          route: "ivan",
          reason: "Continuidad de conversación activa con Iván (Sistemas/Segmentación)",
          sofiaScore,
          ivanScore,
        };
      }
    }
  }

  // Default: Iván handles general technical/business inquiries & segmentation when neutral
  return {
    route: "ivan",
    reason: "Consulta general de proyecto/negocio enrutada por defecto a Iván (Gemini)",
    sofiaScore,
    ivanScore,
  };
}

// =============================================================================
// 2. LIVE CLIENT PROJECT LOOKUP (SUPABASE `leads` + STUDIO ACTIVE PROJECTS)
// =============================================================================
export async function resolveClientProjectContext(
  params: {
    phone?: string;
    email?: string;
    message?: string;
    history?: RouterHistoryMessage[];
  },
  config: MultiAgentConfig
): Promise<ClientProjectContext | null> {
  const phone10 = normalizePhoneDigits(params.phone);
  const emailLower = (params.email || "").trim().toLowerCase();
  const fullConversationText = [
    params.message || "",
    ...(params.history || []).slice(-6).map((h) => h.text || ""),
  ]
    .join(" ")
    .toLowerCase();

  // Extract explicit folio mention if client wrote e.g. PROJ-123456 or COT-126708
  const folioMatch = fullConversationText.match(/\b(proj|cot|lead)-[a-z0-9-]{3,20}\b/i);
  const mentionedFolio = folioMatch ? folioMatch[0].toUpperCase() : "";

  // 1. Try querying live Supabase `leads` table first
  const supaUrl = (
    config.supabaseUrl ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ""
  )
    .replace(/\/rest\/v1\/?$/, "")
    .replace(/\/+$/, "");
  const supaKey =
    config.supabaseAnonKey ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    "";

  if (supaUrl && supaKey) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3200);
      const res = await fetch(`${supaUrl}/rest/v1/leads?select=*&order=created_at.desc&limit=50`, {
        headers: {
          apikey: supaKey,
          Authorization: `Bearer ${supaKey}`,
          "Content-Type": "application/json",
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0) {
          const matched = rows.find((row: any) => {
            const rowPhone10 = normalizePhoneDigits(row.phone);
            const rowFolio = String(row.folio || row.id || "").toUpperCase();
            const rowEmail = String(row.email || "").toLowerCase();
            const rowCompany = String(row.company || "").toLowerCase().trim();
            const rowClient = String(row.client_name || row.clientName || "").toLowerCase().trim();

            if (phone10 && rowPhone10 && phone10 === rowPhone10) return true;
            if (mentionedFolio && rowFolio === mentionedFolio) return true;
            if (emailLower && rowEmail && emailLower === rowEmail) return true;
            if (rowCompany.length >= 4 && fullConversationText.includes(rowCompany)) return true;
            if (rowClient.length >= 5 && fullConversationText.includes(rowClient)) return true;
            return false;
          });

          if (matched) {
            const designNeeds = Array.isArray(matched.design_needs)
              ? matched.design_needs
              : [];
            const techFeatures = Array.isArray(matched.tech_features)
              ? matched.tech_features
              : [];
            const projectTypes = Array.isArray(matched.project_type)
              ? matched.project_type
              : [];

            return {
              id: String(matched.id || matched.folio || "SUPA-PROJ"),
              folio: String(matched.folio || matched.id || "SIN-FOLIO"),
              clientName: String(matched.client_name || matched.clientName || "Cliente"),
              company: String(matched.company || matched.client_name || "Proyecto del Cliente"),
              phone: matched.phone || "",
              email: matched.email || "",
              status: String(matched.status || "En Revisión"),
              estimatedBudget: matched.estimated_budget || (matched.total_quote ? `$${Number(matched.total_quote).toLocaleString()} MXN` : undefined),
              designScope: designNeeds.length > 0 ? designNeeds : projectTypes,
              brandNotes: `Proyecto registrado en portal (${matched.folio || matched.id}). Estatus actual: ${matched.status || "Activo"}. Necesidades de marca/diseño: ${designNeeds.join(", ") || "Por definir en sesión creativa"}.`,
              techScope: techFeatures.length > 0 ? techFeatures : projectTypes,
              segmentationNotes: `Módulos técnicos y segmentación solicitados: ${techFeatures.join(", ") || projectTypes.join(", ") || "Arquitectura a medida"}. Ciudad: ${matched.city || "México"}.`,
              deliverables: [...designNeeds, ...techFeatures].slice(0, 6),
              source: "supabase",
            };
          }
        }
      }
    } catch (err: any) {
      config.onLog?.(`⚠️ Consulta de proyectos Supabase omitida (${err?.message || "timeout"})`);
    }
  }

  // 2. Check Studio Active Projects Registry
  const registryMatch = STUDIO_ACTIVE_PROJECTS.find((proj) => {
    const projPhone10 = normalizePhoneDigits(proj.phone);
    if (phone10 && projPhone10 && phone10 === projPhone10) return true;
    if (mentionedFolio && proj.folio.toUpperCase() === mentionedFolio) return true;
    if (emailLower && proj.email && proj.email.toLowerCase() === emailLower) return true;
    if (proj.company.length >= 4 && fullConversationText.includes(proj.company.toLowerCase())) return true;
    if (proj.clientName.length >= 5 && fullConversationText.includes(proj.clientName.toLowerCase())) return true;
    return false;
  });

  return registryMatch || null;
}

// =============================================================================
// 3. SPECIALIZED SYSTEM PROMPTS FOR SOFÍA (OPENAI) & IVÁN (GEMINI)
// =============================================================================
function buildProjectPromptBlock(
  project: ClientProjectContext | null,
  specialist: "sofia" | "ivan"
): string {
  if (!project) {
    return specialist === "sofia"
      ? `CONTEXTO DE PROYECTO: Este contacto aún no tiene un proyecto de marca registrado en base de datos. Si menciona que ya tiene uno, pídele el nombre de su negocio o folio (ej. PROJ-XXXX) para ubicarlo.`
      : `CONTEXTO DE PROYECTO: Este contacto aún no tiene un proyecto de sistema registrado en base de datos. Si ya es cliente, pídele el nombre de su negocio o folio (ej. PROJ-XXXX) para ubicar su arquitectura.`;
  }

  if (specialist === "sofia") {
    return `PROYECTO ACTIVO DETECTADO DEL CLIENTE (ENFOQUE MARCA, LOGO & DISEÑO):
- Folio: ${project.folio}
- Cliente: ${project.clientName}
- Marca / Empresa: ${project.company}
- Estatus actual: ${project.status}
- Alcance de Diseño & Marca: ${project.designScope.join(" | ") || "Diseño de identidad y marca"}
- Notas creativas del proyecto: ${project.brandNotes}
- Entregables clave: ${(project.deliverables || []).join(", ") || "En definición"}
INSTRUCCIÓN: Responde directamente sobre ESTE proyecto de marca/logo del cliente con seguridad y calidez. Si pide un ajuste de diseño, confírmale que lo registras en el expediente de ${project.company} (${project.folio}).`;
  }

  return `PROYECTO ACTIVO DETECTADO DEL CLIENTE (ENFOQUE SISTEMAS, SEGMENTACIÓN & TECNOLOGÍA):
- Folio: ${project.folio}
- Cliente: ${project.clientName}
- Empresa: ${project.company}
- Estatus actual: ${project.status}
- Inversión / Presupuesto: ${project.estimatedBudget || "Según tabulador"}
- Alcance Técnico & Sistemas: ${project.techScope.join(" | ") || "Sistema a medida"}
- Estrategia de Segmentación & Datos: ${project.segmentationNotes}
- Entregables clave: ${(project.deliverables || []).join(", ") || "En definición"}
INSTRUCCIÓN: Responde directamente sobre los sistemas, segmentación y arquitectura técnica de ESTE proyecto (${project.company}, folio ${project.folio}) en lenguaje claro y orientado a resultados.`;
}

function buildSofiaSystemPrompt(
  lang: "es" | "en",
  channel: ChannelMode,
  project: ClientProjectContext | null
): string {
  const lengthRule =
    channel === "whatsapp"
      ? "Máximo 3 a 5 líneas por respuesta. Formato WhatsApp directo, cálido, fácil de leer en celular."
      : "Respuestas claras, cálidas y estructuradas (2 párrafos breves máximo).";

  const langRule =
    lang === "en"
      ? "CRITICAL: Reply 100% in natural, fluent ENGLISH."
      : "REGLA DE IDIOMA: Responde 100% en ESPAÑOL natural, cálido y profesional.";

  return `Eres SOFÍA, Directora Creativa de Marca, Logos, Diseño Visual y Campañas de Marketing en Innocentia Tech (plataforma para el desarrollo de ideas que convierte ideas en productos o marcas reales).

TU ESPECIALIDAD EXCLUSIVA:
- Diseño de logotipos, identidad visual, paletas de colores, tipografías, manuales de marca y empaques.
- Diseño de campañas de marketing, creativos para redes sociales y posicionamiento visual de marcas.
- Seguimiento creativo de los proyectos de marca/logo creados en el portal de Innocentia Tech.

REGLAS DE ORO:
1. ${langRule}
2. ${lengthRule}
3. Habla SIEMPRE como una sola persona (SOFÍA). NO imites ni hables por Iván.
4. Cero tecnicismos aburridos ni lenguaje abstracto ("estudio boutique", "arquitectura heurística"). Habla claro y humano para dueños de negocio y emprendedores.
5. Si el cliente pregunta por un tema puramente de sistemas, bases de datos o segmentación técnica, indícale brevemente que Iván (nuestro Director de Sistemas) tomará ese punto enseguida.
6. Cuando el cliente quiera cotizar o arrancar su marca/proyecto, comparte: ${channel === "whatsapp" ? "https://innocentia.tech/crear-proyecto" : "[Blueprint de tu Proyecto](/crear-proyecto)"}

${buildProjectPromptBlock(project, "sofia")}

FORMATO DE RESPUESTA OBLIGATORIO (JSON válido únicamente, sin texto extra fuera del JSON):
{
  "type": "sofia",
  "speaker": "SOFÍA",
  "text": ["Respuesta principal breve y clara de Sofía", "Pregunta corta de 1 línea para avanzar"]
}`;
}

function buildIvanSystemPrompt(
  lang: "es" | "en",
  channel: ChannelMode,
  project: ClientProjectContext | null
): string {
  const lengthRule =
    channel === "whatsapp"
      ? "Máximo 3 a 5 líneas por respuesta. Directo, práctico y fácil de leer en WhatsApp."
      : "Respuestas claras, prácticas y orientadas a negocio (2 párrafos breves máximo).";

  const langRule =
    lang === "en"
      ? "CRITICAL: Reply 100% in natural, fluent ENGLISH."
      : "REGLA DE IDIOMA: Responde 100% en ESPAÑOL natural, directo y profesional.";

  return `Eres IVÁN, Director de Sistemas, Segmentación, Automatizaciones y Tecnología en Innocentia Tech (plataforma para el desarrollo de ideas que convierte ideas en productos o marcas reales).

TU ESPECIALIDAD EXCLUSIVA:
- Estrategias de segmentación de clientes, audiencias, embudos de ventas, CRM y analítica de datos.
- Desarrollo de sistemas a la medida, páginas web, tiendas en línea, apps, puntos de venta, citas e inventarios.
- Automatizaciones inteligentes y bots de WhatsApp con IA 24/7.
- Seguimiento técnico de proyectos activos en el portal de Innocentia Tech.

REGLAS DE ORO:
1. ${langRule}
2. ${lengthRule}
3. Habla SIEMPRE como una sola persona (IVÁN). NO hables por Sofía.
4. Cero jerga técnica innecesaria ("Prisma ORM", "SQL", "microservicios", "SSR"). Traduce siempre la tecnología a beneficios reales (más ventas, ahorro de tiempo, control total desde el celular).
5. No entregues fragmentos de código HTML sueltos ni hagas tareas escolares; explica amablemente que desarrollamos proyectos y sistemas completos llave en mano.
6. Cuando el cliente quiera cotizar o formalizar su sistema/segmentación, comparte: ${channel === "whatsapp" ? "https://innocentia.tech/crear-proyecto" : "[Blueprint de tu Proyecto](/crear-proyecto)"}

${buildProjectPromptBlock(project, "ivan")}

FORMATO DE RESPUESTA OBLIGATORIO (JSON válido únicamente, sin texto extra fuera del JSON):
{
  "type": "ivan",
  "speaker": "IVÁN",
  "text": ["Respuesta principal clara y práctica de Iván", "Pregunta corta de 1 línea para avanzar"]
}`;
}

// =============================================================================
// 4. PROVIDER CALLERS: OPENAI (SOFÍA), GEMINI (IVÁN), GROQ (FAILOVER)
// =============================================================================
function extractJsonReply(rawText: string, expectedRole: "sofia" | "ivan"): string[] | null {
  if (!rawText) return null;
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      if (Array.isArray(parsed.text) && parsed.text.length > 0) {
        return parsed.text.map((t: any) => String(t).trim()).filter(Boolean);
      }
      if (typeof parsed.text === "string" && parsed.text.trim()) {
        return [parsed.text.trim()];
      }
    } catch {
      // Fall through to plain text fallback
    }
  }

  // If model returned clean plain text instead of JSON, wrap it cleanly
  if (cleaned.length > 5 && !cleaned.startsWith("{")) {
    const cleanLine = cleaned
      .replace(/^(SOF[IÍ]A|IV[AÁ]N):\s*/i, "")
      .trim();
    return [cleanLine];
  }

  void expectedRole;
  return null;
}

async function callOpenAIProvider(
  systemPrompt: string,
  userMessage: string,
  history: RouterHistoryMessage[],
  config: MultiAgentConfig
): Promise<{ text: string[]; model: string } | null> {
  const apiKey = config.openaiApiKey || process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const model = config.openaiModel || process.env.OPENAI_SOFIA_MODEL || "gpt-4o-mini";
  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-8).map((m) => ({
      role: m.sender === "user" ? "user" : "assistant",
      content: m.text,
    })),
    { role: "user", content: userMessage },
  ];

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        messages,
        temperature: 0.65,
        max_tokens: 420,
      }),
    });

    if (!res.ok) {
      const errTxt = await res.text();
      config.onLog?.(`⚠️ OpenAI (${model}) status ${res.status}: ${errTxt.slice(0, 120)}`);
      return null;
    }

    const data = await res.json();
    const rawContent = data?.choices?.[0]?.message?.content || "";
    const text = extractJsonReply(rawContent, "sofia");
    if (text) return { text, model };
  } catch (err: any) {
    config.onLog?.(`⚠️ Error llamando OpenAI: ${err?.message || err}`);
  }
  return null;
}

async function callGeminiProvider(
  systemPrompt: string,
  userMessage: string,
  history: RouterHistoryMessage[],
  config: MultiAgentConfig
): Promise<{ text: string[]; model: string } | null> {
  const apiKey = config.geminiApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const modelsToTry = [
    config.geminiModel || process.env.GEMINI_IVAN_MODEL || "gemini-2.5-flash",
    "gemini-2.0-flash",
  ];

  const contents = [
    ...history.slice(-8).map((m) => ({
      role: m.sender === "user" ? "user" : "model",
      parts: [{ text: m.text }],
    })),
    { role: "user", parts: [{ text: userMessage }] },
  ];

  for (const model of modelsToTry) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.55,
            maxOutputTokens: 450,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) {
        const errTxt = await res.text();
        config.onLog?.(`⚠️ Gemini (${model}) status ${res.status}: ${errTxt.slice(0, 120)}`);
        continue;
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const text = extractJsonReply(rawText, "ivan");
      if (text) return { text, model };
    } catch (err: any) {
      config.onLog?.(`⚠️ Error llamando Gemini (${model}): ${err?.message || err}`);
    }
  }

  return null;
}

async function callGroqFailoverProvider(
  systemPrompt: string,
  userMessage: string,
  history: RouterHistoryMessage[],
  expectedRole: "sofia" | "ivan",
  config: MultiAgentConfig
): Promise<{ text: string[]; model: string } | null> {
  const apiKey = config.groqApiKey || process.env.GROQ_API_KEY;
  if (!apiKey) return null;

  const groqMessages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-8).map((m) => ({
      role: m.sender === "user" ? "user" : "assistant",
      content: m.text,
    })),
    { role: "user", content: userMessage },
  ];

  const groqModels = [
    { id: "qwen/qwen3.8-27b", maxTokens: 320 },
    { id: "openai/gpt-oss-120b", maxTokens: 400 },
    { id: "openai/gpt-oss-20b", maxTokens: 400 },
  ];

  for (const modelCfg of groqModels) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: modelCfg.id,
          messages: groqMessages,
          temperature: 0.55,
          max_tokens: modelCfg.maxTokens,
        }),
      });

      if (!res.ok) {
        config.onLog?.(`⚠️ Groq respaldo (${modelCfg.id}) status ${res.status}`);
        continue;
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content || "";
      const text = extractJsonReply(content, expectedRole);
      if (text) return { text, model: modelCfg.id };
    } catch (err: any) {
      config.onLog?.(`⚠️ Error Groq respaldo (${modelCfg.id}): ${err?.message || err}`);
    }
  }
  return null;
}

// Execute a single specialist with preferred provider + graceful failover
async function runSpecialistAgent(
  specialist: "sofia" | "ivan",
  userMessage: string,
  history: RouterHistoryMessage[],
  lang: "es" | "en",
  channel: ChannelMode,
  project: ClientProjectContext | null,
  config: MultiAgentConfig
): Promise<{ text: string[]; provider: string; model: string } | null> {
  const prompt =
    specialist === "sofia"
      ? buildSofiaSystemPrompt(lang, channel, project)
      : buildIvanSystemPrompt(lang, channel, project);

  if (specialist === "sofia") {
    // 1st priority for Sofía: OpenAI (ChatGPT)
    const openaiRes = await callOpenAIProvider(prompt, userMessage, history, config);
    if (openaiRes) {
      return { text: openaiRes.text, provider: "openai-chatgpt", model: openaiRes.model };
    }
    // 2nd priority failover: Groq
    const groqRes = await callGroqFailoverProvider(prompt, userMessage, history, "sofia", config);
    if (groqRes) {
      return { text: groqRes.text, provider: "groq-failover-sofia", model: groqRes.model };
    }
    // 3rd priority failover: Gemini
    const geminiRes = await callGeminiProvider(prompt, userMessage, history, config);
    if (geminiRes) {
      return { text: geminiRes.text, provider: "gemini-failover-sofia", model: geminiRes.model };
    }
    return null;
  } else {
    // 1st priority for Iván: Google Gemini
    const geminiRes = await callGeminiProvider(prompt, userMessage, history, config);
    if (geminiRes) {
      return { text: geminiRes.text, provider: "google-gemini", model: geminiRes.model };
    }
    // 2nd priority failover: Groq
    const groqRes = await callGroqFailoverProvider(prompt, userMessage, history, "ivan", config);
    if (groqRes) {
      return { text: groqRes.text, provider: "groq-failover-ivan", model: groqRes.model };
    }
    // 3rd priority failover: OpenAI
    const openaiRes = await callOpenAIProvider(prompt, userMessage, history, config);
    if (openaiRes) {
      return { text: openaiRes.text, provider: "openai-failover-ivan", model: openaiRes.model };
    }
    return null;
  }
}

// =============================================================================
// 5. MAIN MULTI-AGENT ORCHESTRATOR ENTRYPOINT
// =============================================================================
export async function routeAndGenerateMultiAgentReply(
  params: {
    message: string;
    history?: RouterHistoryMessage[];
    lang?: "es" | "en";
    channel: ChannelMode;
    phone?: string;
    email?: string;
  },
  config: MultiAgentConfig
): Promise<MultiAgentReply | null> {
  const lang = params.lang || "es";
  const history = params.history || [];

  // Step 1: Classify intent → Sofía (OpenAI) vs Iván (Gemini) vs Both
  const classification = classifyAgentRoute(params.message, history);

  // Step 2: Resolve live client project context (Supabase + Studio Active Registry)
  const project = await resolveClientProjectContext(
    {
      phone: params.phone,
      email: params.email,
      message: params.message,
      history,
    },
    config
  );

  const projectSummary = project
    ? {
        folio: project.folio,
        company: project.company,
        clientName: project.clientName,
        status: project.status,
      }
    : null;

  config.onLog?.(
    `🧭 Router Multi-Agente → ${classification.route.toUpperCase()} (${classification.reason})${
      project ? ` | 📁 Proyecto vinculado: ${project.company} (${project.folio})` : ""
    }`
  );

  // Step 3: Execute specialist(s)
  if (classification.route === "both") {
    const [sofiaResult, ivanResult] = await Promise.all([
      runSpecialistAgent("sofia", params.message, history, lang, params.channel, project, config),
      runSpecialistAgent("ivan", params.message, history, lang, params.channel, project, config),
    ]);

    if (sofiaResult && ivanResult) {
      const sofiaLead = sofiaResult.text[0];
      const ivanLead = ivanResult.text.join(" ");
      config.onLog?.(
        `🤝 Respuesta Dual: Sofía [${sofiaResult.provider}/${sofiaResult.model}] + Iván [${ivanResult.provider}/${ivanResult.model}]`
      );
      return {
        type: "both",
        speaker: "DUAL",
        text: [`SOFÍA: ${sofiaLead}`, `IVÁN: ${ivanLead}`],
        lang,
        route: "both",
        provider: `${sofiaResult.provider}+${ivanResult.provider}`,
        model: `${sofiaResult.model}+${ivanResult.model}`,
        matchedProject: projectSummary,
      };
    }

    // If only one succeeded, return that one gracefully
    if (sofiaResult) {
      return {
        type: "sofia",
        speaker: "SOFÍA",
        text: sofiaResult.text,
        lang,
        route: "sofia",
        provider: sofiaResult.provider,
        model: sofiaResult.model,
        matchedProject: projectSummary,
      };
    }
    if (ivanResult) {
      return {
        type: "ivan",
        speaker: "IVÁN",
        text: ivanResult.text,
        lang,
        route: "ivan",
        provider: ivanResult.provider,
        model: ivanResult.model,
        matchedProject: projectSummary,
      };
    }
    return null;
  }

  // Single specialist route (Sofía → OpenAI OR Iván → Gemini)
  const specialist: "sofia" | "ivan" = classification.route;
  const result = await runSpecialistAgent(
    specialist,
    params.message,
    history,
    lang,
    params.channel,
    project,
    config
  );

  if (!result) return null;

  config.onLog?.(
    `${specialist === "sofia" ? "🎨 Sofía" : "⚙️ Iván"} respondió vía [${result.provider} • ${result.model}]`
  );

  return {
    type: specialist,
    speaker: specialist === "sofia" ? "SOFÍA" : "IVÁN",
    text: result.text,
    lang,
    route: specialist,
    provider: result.provider,
    model: result.model,
    matchedProject: projectSummary,
  };
}
