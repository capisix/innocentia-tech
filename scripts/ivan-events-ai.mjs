// =============================================================================
// EXPERIENCE SAFELY EVENTS • IVÁN CONCIERGE AI ENGINE (INTEGRADO EN INNOCENTIA BOT)
// - Motor de Iván (Google Gemini primario + respaldo automático Groq + Fallback en vivo)
// - Sincronización en tiempo real con /api/events y /api/events/:slug de Experience Safely
// - Detección automática de chats provenientes de enlaces/eventos de Experience Safely
// - Precios por fase de preventa, mesas disponibles en croquis, lineup, SPEI y políticas
// - Bilingüe automático (Español / Inglés)
// =============================================================================

const DEFAULT_API_BASE = (
  process.env.EVENTS_API_BASE_URL ||
  "https://www.experiencesafely.com"
).replace(/\/+$/, "");

const DEFAULT_CACHE_TTL_MS = Math.max(
  10_000,
  Number(process.env.EVENTS_CACHE_TTL_MS || 45_000)
);

const DEFAULT_TZ_OFFSET = "-06:00";

const FALLBACK_CINEMABEAT = {
  id: "evt-cinemabeat-2026",
  slug: "cinemabeat",
  title: "CINEMABEAT | CINEMATIC NIGHT",
  subtitle: "Películas famosas que nos dejaron un mensaje",
  description:
    "Noche de música electrónica en Mérida inspirada en películas famosas que nos dejaron un mensaje. En la cabina: Dohko, Kπ Six y Tribi Tarab.",
  themeQuestion: "¿Qué película te dejó un mensaje que todavía llevas contigo?",
  eventDate: "2026-12-26",
  startTime: "10:00 PM",
  endTime: "04:00 AM",
  venueName: "Casona Montejo",
  venueAddress: "C. 56, manzana núm. 483 entre 41 y 39, Paseo Montejo",
  city: "Mérida, Yucatán",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Casona+Montejo+Calle+56+Paseo+Montejo+Merida+Yucatan",
  accessMode: "private_approval",
  capacity: 180,
  lineup: [
    { name: "Dohko", role: "Resident Icon · Melodic & Indie Dance", setTime: "10:00 PM – 12:00 AM" },
    { name: "Kπ Six", role: "Headliner · Cinematic Electronic", setTime: "12:00 AM – 02:00 AM" },
    { name: "Tribi Tarab", role: "Closing Icon · Deep & Progressive", setTime: "02:00 AM – 04:00 AM" },
  ],
  tiers: [
    {
      id: "guest-list",
      name: "Guest List · Acceso General",
      description: "Invitación individual para disfrutar de la pista principal en Casona Montejo.",
      price: 200,
      currency: "MXN",
      type: "pass",
      maxGuests: 10,
      capacity: 120,
      perks: ["Acceso verificado con Pase QR", "Experiencia audiovisual temática"],
    },
    {
      id: "mesa-pista",
      name: "Preventa Mesa Pista / Lateral (5 personas)",
      description: "Mesa reservada con 5 covers, 1 servicio y botellas incluidas.",
      price: 4000,
      currency: "MXN",
      type: "table",
      maxGuests: 5,
      capacity: 8,
      perks: ["5 covers incluidos", "1 servicio", "1 botella Premium o 2 Clásicas"],
    },
    {
      id: "mesa-vip",
      name: "Preventa Mesa VIP · DJ Booth (5 personas)",
      description: "Mesa VIP pegada al DJ Booth con 5 covers, 1 servicio y botellas Premium.",
      price: 6000,
      currency: "MXN",
      type: "table",
      maxGuests: 5,
      capacity: 4,
      perks: ["5 covers incluidos", "1 servicio", "2 botellas Premium o 3 Clásicas"],
    },
  ],
  dressCode: "All Black / Cinematic Chic",
  ageRestriction: "18+ · Evento Privado",
  whatsappContact: "529601771556",
  paymentInstructions:
    "Al aprobarse tu invitación recibirás tu Pase QR personal por WhatsApp/correo. Puedes liquidar en puerta (efectivo o tarjeta) o por transferencia SPEI.",
  refundPolicyText:
    "Puedes solicitar reembolso del 100% hasta 24 horas antes del inicio del evento. Dentro de las 24 horas previas puedes transferir tu pase a otro invitado.",
  termsText:
    "Acceso exclusivo 18+ con identificación oficial vigente. Dress code sugerido: All Black / Cinematic Chic.",
  floorplan: { enabled: false, tables: [] },
  reservedTables: {},
  stats: { tierUsage: {}, approvedGuests: 0, totalRequests: 0 },
  paymentConfig: {
    door: { enabled: true, label: "Pago en puerta (Efectivo / Tarjeta)" },
    spei: { enabled: true },
    whatsappCoordination: { enabled: true },
  },
  status: "published",
  featured: true,
};

// -----------------------------------------------------------------------------
// 1. LIVE EVENTS CACHE & API SYNC
// -----------------------------------------------------------------------------
const eventsCache = {
  fetchedAt: 0,
  events: [],
  source: "uninitialized",
  lastError: null,
};

export function getEventsCacheStatus() {
  return {
    source: eventsCache.source,
    fetchedAt: eventsCache.fetchedAt ? new Date(eventsCache.fetchedAt).toISOString() : null,
    count: eventsCache.events.length,
    slugs: eventsCache.events.map((e) => e.slug),
    lastError: eventsCache.lastError,
    apiBase: DEFAULT_API_BASE,
  };
}

export async function fetchLiveEvents({ force = false, apiBase = DEFAULT_API_BASE, onLog } = {}) {
  const now = Date.now();
  if (!force && eventsCache.events.length > 0 && now - eventsCache.fetchedAt < DEFAULT_CACHE_TTL_MS) {
    return eventsCache.events;
  }

  try {
    const listUrl = `${apiBase}/api/events`;
    const listRes = await fetch(listUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(9000),
    });

    if (!listRes.ok) {
      throw new Error(`HTTP ${listRes.status} al consultar ${listUrl}`);
    }

    const listData = await listRes.json();
    const rawEvents = Array.isArray(listData?.events) ? listData.events : [];

    const detailedEvents = await Promise.all(
      rawEvents.slice(0, 6).map(async (evt) => {
        try {
          const detailRes = await fetch(`${apiBase}/api/events/${encodeURIComponent(evt.slug)}`, {
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(8000),
          });
          if (detailRes.ok) {
            const detailData = await detailRes.json();
            if (detailData?.event) return detailData.event;
          }
        } catch {
          // Keep summary event
        }
        return evt;
      })
    );

    if (detailedEvents.length > 0) {
      eventsCache.events = detailedEvents;
      eventsCache.fetchedAt = now;
      eventsCache.source = "live_api";
      eventsCache.lastError = null;
      onLog?.(
        `🎬 Eventos Experience Safely sincronizados (${detailedEvents.length}: ${detailedEvents
          .map((e) => e.slug)
          .join(", ")})`
      );
      return detailedEvents;
    }
  } catch (err) {
    eventsCache.lastError = err?.message || String(err);
    onLog?.(`⚠️ Error sincronizando eventos Experience Safely (${eventsCache.lastError}).`);
  }

  if (eventsCache.events.length > 0) return eventsCache.events;

  eventsCache.events = [FALLBACK_CINEMABEAT];
  eventsCache.fetchedAt = now;
  eventsCache.source = "fallback_snapshot";
  return eventsCache.events;
}

// -----------------------------------------------------------------------------
// 2. EVENT ROUTE CLASSIFIER (SEPARATES EXPERIENCE SAFELY EVENTS FROM INNOCENTIA)
// -----------------------------------------------------------------------------
export function isExplicitAgencySwitch(text = "") {
  const norm = String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return /\b(innocentia|innocentia\s*tech|pagina\s*web|sitio\s*web|tienda\s*en\s*linea|diseno\s*de\s*logo|logotipo|branding|punto\s*de\s*venta|bot\s*de\s*whatsapp|cotizar\s*(pagina|sistema|logo|app)|crear-proyecto)\b/i.test(
    norm
  );
}

export function isEventsInquiry(text = "", liveEvents = eventsCache.events) {
  const raw = String(text || "");
  if (!raw.trim()) return false;
  if (isExplicitAgencySwitch(raw)) return false;

  const norm = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  // Direct triggers from Experience Safely Events website links & guest questions
  if (
    /\[evento:|cinemabeat|cinema\s*beat|cinematic\s*night|casona\s*montejo|experience\s*safely|experiencesafely|dohko|tribi\s*tarab|k\s*pi\s*six|kpisix|solicitar\s+(una\s+)?invitacion|reservar\s+para|guest\s*list|pase\s*qr|croquis|mesa\s*(vip|lateral|pista|casona)|paquete\s+de\s+botellas|botellas\s+incluidas|26\s+de\s+diciembre|cover\s+del\s+evento|fiesta\s+del\s+26/i.test(
      norm
    )
  ) {
    return true;
  }

  // Dynamic match against any published event slug, title keyword or venue from the live API
  for (const evt of liveEvents || []) {
    const slug = String(evt.slug || "").toLowerCase();
    const venue = String(evt.venueName || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    const titleToken = String(evt.title || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .split(/[\s|:-]+/)
      .find((w) => w.length >= 5);

    if (slug && slug.length >= 4 && norm.includes(slug)) return true;
    if (venue && venue.length >= 6 && norm.includes(venue)) return true;
    if (titleToken && norm.includes(titleToken)) return true;
  }

  return false;
}

// -----------------------------------------------------------------------------
// 3. PRICING, DATES, FLOORPLAN & PAYMENT FORMATTERS
// -----------------------------------------------------------------------------
function parsePhaseDateMs(dateStr) {
  if (!dateStr) return null;
  const raw = String(dateStr).trim();
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const ms = Date.parse(`${raw}T23:59:59${DEFAULT_TZ_OFFSET}`);
    return Number.isFinite(ms) ? ms : null;
  }
  if (/[zZ]$|[+-]\d{2}:\d{2}$/.test(raw)) {
    const ms = Date.parse(raw);
    return Number.isFinite(ms) ? ms : null;
  }
  const withSec = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw) ? `${raw}:59` : raw;
  const ms = Date.parse(`${withSec}${DEFAULT_TZ_OFFSET}`);
  return Number.isFinite(ms) ? ms : null;
}

export function resolveTierLivePricing(tier, soldUnits = 0, nowMs = Date.now()) {
  const basePrice = Math.max(0, Number(tier?.price || 0));
  const sold = Math.max(0, Number(soldUnits || 0));
  const phases = Array.isArray(tier?.pricePhases) ? tier.pricePhases : [];

  if (phases.length === 0) {
    return { effectivePrice: basePrice, basePrice, activePhaseName: null, remainingInPhase: null };
  }

  let cumulativeCap = 0;
  for (const phase of phases) {
    const maxUnits = Math.max(0, Math.floor(Number(phase?.maxUnits || 0)));
    const endsAt = String(phase?.endsAt || "").trim();
    const rawType = String(phase?.triggerType || "");
    const triggerType =
      rawType === "quantity" || rawType === "date" || rawType === "both"
        ? rawType
        : maxUnits > 0 && endsAt
        ? "both"
        : endsAt
        ? "date"
        : "quantity";

    const usesQty = (triggerType === "quantity" || triggerType === "both") && maxUnits > 0;
    const usesDate = (triggerType === "date" || triggerType === "both") && Boolean(endsAt);

    if (usesQty) cumulativeCap += maxUnits;
    const endsAtMs = usesDate ? parsePhaseDateMs(endsAt) : null;

    const closedByQty = usesQty && sold >= cumulativeCap;
    const closedByDate = endsAtMs !== null && nowMs >= endsAtMs;

    if (!closedByQty && !closedByDate) {
      return {
        effectivePrice: Math.max(0, Number(phase?.price ?? basePrice)),
        basePrice,
        activePhaseName: String(phase?.name || "Preventa"),
        remainingInPhase: usesQty ? Math.max(0, cumulativeCap - sold) : null,
      };
    }
  }

  return { effectivePrice: basePrice, basePrice, activePhaseName: null, remainingInPhase: null };
}

function formatMoney(amount, currency = "MXN") {
  const n = Number(amount || 0);
  if (n <= 0) return "Cortesía / Gratis";
  return `$${n.toLocaleString("es-MX")} ${currency}`;
}

function formatEventDate(dateStr, lang = "es") {
  if (!dateStr) return "";
  try {
    const [y, m, d] = String(dateStr).split("-").map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return dt.toLocaleDateString(lang === "en" ? "en-US" : "es-MX", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return String(dateStr);
  }
}

export function getLiveTablesSummary(event) {
  const tables = Array.isArray(event?.floorplan?.tables) ? event.floorplan.tables : [];
  if (!event?.floorplan?.enabled || tables.length === 0) {
    return { enabled: false, total: 0, available: [], occupied: [], byPrice: [] };
  }

  const reservedMap = event?.reservedTables || {};
  const available = [];
  const occupied = [];

  for (const t of tables) {
    const id = String(t.id || "");
    const statusObj = reservedMap[id];
    const isTaken = Boolean(t.blocked || t.preReserved || statusObj);
    const item = {
      id,
      label: String(t.label || id),
      zone: String(t.zone || ""),
      price: Number(t.price || 0),
      seats: Number(t.seats || 5),
      includes: String(t.includes || ""),
      packageOptions: Array.isArray(t.packageOptions) ? t.packageOptions : [],
      status: t.blocked
        ? "blocked"
        : t.preReserved
        ? "reserved"
        : statusObj?.status || "available",
    };
    if (isTaken) occupied.push(item);
    else available.push(item);
  }

  const groupMap = new Map();
  for (const t of available) {
    const key = `${t.price}|${t.includes}`;
    if (!groupMap.has(key)) {
      groupMap.set(key, {
        price: t.price,
        seats: t.seats,
        includes: t.includes,
        packageOptions: t.packageOptions,
        labels: [],
      });
    }
    groupMap.get(key).labels.push(t.label);
  }

  const byPrice = [...groupMap.values()].sort((a, b) => b.price - a.price);

  return {
    enabled: true,
    total: tables.length,
    available,
    occupied,
    byPrice,
  };
}

export function getActivePaymentMethodsSummary(event, lang = "es") {
  const cfg = event?.paymentConfig || {};
  const methods = [];

  const doorEnabled = cfg?.door?.enabled !== undefined ? Boolean(cfg.door.enabled) : true;
  if (doorEnabled) {
    const tablesNote = cfg?.door?.allowForTables
      ? ""
      : lang === "en"
      ? " (individual passes only — tables require advance payment)"
      : " (solo accesos individuales — para reservar mesa se requiere pago anticipado)";
    methods.push(
      lang === "en"
        ? `At the door (Cash / Card)${tablesNote}`
        : `${cfg.door?.label || "Pago en puerta (Efectivo / Tarjeta)"}${tablesNote}`
    );
  }

  const speiEnabled = cfg?.spei?.enabled !== undefined ? Boolean(cfg.spei.enabled) : true;
  if (speiEnabled) {
    const details = [
      cfg.spei?.bank ? `Banco: ${cfg.spei.bank}` : "",
      cfg.spei?.holder ? `Titular: ${cfg.spei.holder}` : "",
      cfg.spei?.clabe ? `CLABE: ${cfg.spei.clabe}` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    methods.push(
      details
        ? `Transferencia SPEI (${details})`
        : lang === "en"
        ? "SPEI Bank Transfer (details shown upon submitting reservation on the website)"
        : "Transferencia SPEI (al llenar tu reserva en la web te mostramos los datos y envías comprobante)"
    );
  }

  if (cfg?.oxxo?.enabled) {
    methods.push(
      cfg.oxxo?.cardNumber
        ? `Depósito OXXO (${cfg.oxxo.bank || "OXXO"} · Tarjeta: ${cfg.oxxo.cardNumber})`
        : "Depósito en OXXO"
    );
  }

  const gateways = Array.isArray(cfg?.gateways)
    ? cfg.gateways.filter((g) => g && g.enabled && g.url)
    : [];
  for (const gw of gateways) {
    methods.push(`${gw.name || gw.provider} (pago en línea con tarjeta)`);
  }

  const waCoordEnabled =
    cfg?.whatsappCoordination?.enabled !== undefined
      ? Boolean(cfg.whatsappCoordination.enabled)
      : true;
  if (waCoordEnabled) {
    methods.push(
      lang === "en"
        ? "Direct WhatsApp coordination with concierge"
        : "Coordinación directa por WhatsApp"
    );
  }

  return methods;
}

export function getEventPublicUrl(event, apiBase = DEFAULT_API_BASE) {
  return `${apiBase}/eventos/${event?.slug || "cinemabeat"}`;
}

// -----------------------------------------------------------------------------
// 4. LANGUAGE & TARGET EVENT DETECTION
// -----------------------------------------------------------------------------
export function detectEventLanguage(text = "") {
  const clean = text.toLowerCase().trim();
  if (/espa[ñn]ol/i.test(clean)) return "es";
  if (/\benglish\b/i.test(clean)) return "en";

  const enWords = [
    "hi", "hello", "hey", "how", "much", "tickets", "ticket", "table", "tables",
    "price", "prices", "cost", "where", "when", "what", "time", "address", "location",
    "reserve", "reservation", "book", "booking", "invite", "invitation", "event",
    "events", "bottle", "bottles", "lineup", "dress", "code", "payment", "pay", "please", "thanks",
  ];
  const esWords = [
    "hola", "buenas", "buenos", "quiero", "quisiera", "solicitar", "invitacion", "invitación",
    "reservar", "reserva", "reservacion", "reservación", "mesa", "mesas", "precio", "precios",
    "costo", "cuanto", "cuánto", "cover", "boletos", "boleto", "pase", "pases", "donde", "dónde",
    "ubicacion", "ubicación", "direccion", "dirección", "hora", "horario", "cuando", "cuándo",
    "pago", "pagar", "transferencia", "efectivo", "tarjeta", "botella", "botellas", "evento",
    "eventos", "info", "informacion", "información", "gracias", "diciembre", "casona", "para",
  ];

  const words = clean.replace(/[^\w\sáéíóúñü]/g, " ").split(/\s+/).filter(Boolean);
  let en = 0;
  let es = 0;
  for (const w of words) {
    if (enWords.includes(w)) en++;
    if (esWords.includes(w)) es++;
  }
  if (es > 0 && es >= en) return "es";
  if (en >= es + 2) return "en";
  return "es";
}

export function matchTargetEvent(text, history, events) {
  if (!Array.isArray(events) || events.length === 0) return FALLBACK_CINEMABEAT;
  if (events.length === 1) return events[0];

  const combined = [
    text || "",
    ...(history || []).slice(-4).map((h) => h.text || ""),
  ]
    .join(" ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  for (const evt of events) {
    const slug = String(evt.slug || "").toLowerCase();
    const titleNorm = String(evt.title || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    const firstWord = titleNorm.split(/[\s|:-]+/).find((w) => w.length >= 4) || "";
    if ((slug && combined.includes(slug)) || (firstWord && combined.includes(firstWord))) {
      return evt;
    }
  }

  return events.find((e) => e.featured) || events[0];
}

// -----------------------------------------------------------------------------
// 5. LIVE CONTEXT BLOCK & SYSTEM PROMPT FOR IVÁN (GEMINI / GROQ)
// -----------------------------------------------------------------------------
function buildLiveEventContextBlock(targetEvent, allEvents, apiBase) {
  const url = getEventPublicUrl(targetEvent, apiBase);
  const tierUsage = targetEvent?.stats?.tierUsage || {};
  const tablesInfo = getLiveTablesSummary(targetEvent);
  const payMethods = getActivePaymentMethodsSummary(targetEvent, "es");

  const tierLines = (targetEvent.tiers || []).map((t) => {
    const used = Number(tierUsage[t.id] || 0);
    const pr = resolveTierLivePricing(t, used);
    const phaseTag = pr.activePhaseName
      ? ` [FASE ACTIVA: ${pr.activePhaseName}${pr.remainingInPhase !== null ? `, quedan ${pr.remainingInPhase}` : ""}]`
      : "";
    const perks = Array.isArray(t.perks) && t.perks.length ? ` | Incluye: ${t.perks.join(", ")}` : "";
    return `- ${t.name}: ${formatMoney(pr.effectivePrice, t.currency || "MXN")}${phaseTag} (Máx ${t.maxGuests || 4} pax)${perks}`;
  });

  const lineupLines = (targetEvent.lineup || []).map(
    (dj) => `- ${dj.name}${dj.role ? ` (${dj.role})` : ""}${dj.setTime ? ` · ${dj.setTime}` : ""}`
  );

  let tablesBlock = "Este evento no tiene croquis interactivo de mesas activado.";
  if (tablesInfo.enabled) {
    const groupLines = tablesInfo.byPrice.map((g) => {
      const pkgText = g.packageOptions?.length
        ? `\n    Opciones de botellas: ${g.packageOptions.join(" | ")}`
        : "";
      return `  • ${formatMoney(g.price)} (${g.seats} personas) — Disponibles ahora (${g.labels.length}): ${g.labels.join(", ")}\n    Incluye: ${g.includes || "Mesa reservada y covers"}${pkgText}`;
    });
    tablesBlock = [
      `Total mesas: ${tablesInfo.total} | Disponibles AHORA: ${tablesInfo.available.length} | Ocupadas/Apartadas: ${tablesInfo.occupied.length}`,
      ...(groupLines.length > 0 ? groupLines : ["  • Todas las mesas están agotadas o apartadas actualmente."]),
    ].join("\n");
  }

  const otherEventsLines =
    allEvents.length > 1
      ? allEvents
          .filter((e) => e.slug !== targetEvent.slug)
          .map(
            (e) =>
              `- ${e.title} (${e.eventDate} · ${e.venueName}) -> ${getEventPublicUrl(e, apiBase)}`
          )
      : [];

  return [
    `=== EVENTO PRINCIPAL EN VIVO (Experience Safely Events) ===`,
    `Nombre: ${targetEvent.title}`,
    targetEvent.subtitle ? `Temática: ${targetEvent.subtitle}` : "",
    `Descripción: ${targetEvent.description || ""}`,
    `Fecha: ${formatEventDate(targetEvent.eventDate, "es")} (${targetEvent.eventDate})`,
    `Horario: ${targetEvent.startTime || "Por confirmar"}${targetEvent.endTime ? ` a ${targetEvent.endTime}` : ""}`,
    `Lugar: ${targetEvent.venueName} — ${targetEvent.venueAddress}, ${targetEvent.city}`,
    targetEvent.mapsUrl ? `Google Maps: ${targetEvent.mapsUrl}` : "",
    `Dress Code: ${targetEvent.dressCode || "Elegante / Casual chic"}`,
    `Restricción: ${targetEvent.ageRestriction || "18+"}`,
    `Link oficial para reservar / ver croquis interactivo: ${url}`,
    `Cartelera completa de eventos: ${apiBase}/eventos`,
    ``,
    `LINEUP:`,
    ...(lineupLines.length ? lineupLines : ["- Por anunciar"]),
    ``,
    `ACCESOS Y PRECIOS VIGENTES:`,
    ...(tierLines.length ? tierLines : ["- Consultar en el enlace oficial"]),
    ``,
    `MESAS Y BOTELLAS (DISPONIBILIDAD EN TIEMPO REAL):`,
    tablesBlock,
    ``,
    `MÉTODOS DE PAGO ACTIVOS:`,
    ...payMethods.map((m) => `- ${m}`),
    targetEvent.paymentInstructions ? `Instrucciones de pago: ${targetEvent.paymentInstructions}` : "",
    targetEvent.refundPolicyText ? `Política de devoluciones: ${targetEvent.refundPolicyText}` : "",
    targetEvent.termsText ? `Términos: ${targetEvent.termsText}` : "",
    otherEventsLines.length > 0 ? `\nOTROS EVENTOS PUBLICADOS:\n${otherEventsLines.join("\n")}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");
}

function buildIvanEventsSystemPrompt(lang, eventContextBlock, eventUrl) {
  const langRule =
    lang === "en"
      ? "CRITICAL: Reply 100% in natural, warm, concise ENGLISH."
      : "REGLA DE IDIOMA: Responde 100% en ESPAÑOL natural, cercano, elegante y directo (concierge VIP de eventos en Mérida).";

  return `Eres IVÁN, el asistente concierge oficial de *Experience Safely Events* por WhatsApp.
Tu misión es dar información exacta y en tiempo real sobre el evento y guiar a los invitados a completar su solicitud de invitación o reserva de mesa en el enlace oficial.

REGLAS DE ORO (ESTRICTAS):
1. ${langRule}
2. FORMATO WHATSAPP: Respuestas cortas y claras (máximo 5 a 8 líneas, usando negritas con *un asterisco*, NO doble asterisco **).
3. CERO INVENTOS: Usa ÚNICAMENTE los datos reales del bloque "EVENTO PRINCIPAL EN VIVO". NUNCA inventes precios, mesas, horarios, DJs, cuentas bancarias ni códigos.
4. FLUJO DE RESERVA: NO tomes reservaciones ni confirmes lugares por chat. Indica siempre que la solicitud de invitación, elección exacta de mesa en el croquis y Pase QR se completan en el enlace oficial: ${eventUrl}
5. SI ENVÍAN UN COMPROBANTE DE PAGO O CAPTURA: Agradece y confirma exactamente que lo vamos a revisar en el sistema y apenas se vea reflejado el pago les enviaremos su(s) boleto(s) QR por correo electrónico y WhatsApp.
6. MESAS SIN PAGO EN PUERTA: Para reservar mesa SIEMPRE es necesario pago anticipado (transferencia, depósito OXXO o link de pago); no hay pago en puerta para mesas.
7. SI PIDEN HABLAR CON UNA PERSONA / ASESOR HUMANO: Confirma que un concierge del equipo les atenderá en breve en este mismo chat.
8. NUNCA menciones a Sofía, Innocentia Tech, desarrollo de páginas web ni programación. Aquí eres exclusivamente *Iván · Experience Safely Events*.
9. FORMATO DE SALIDA: Responde ÚNICAMENTE con un JSON válido:
{
  "text": ["Bloque principal corto y claro...", "Cierre breve con llamada a la acción o pregunta de 1 línea"]
}

${eventContextBlock}`;
}

// -----------------------------------------------------------------------------
// 6. DETERMINISTIC LIVE HANDLERS
// -----------------------------------------------------------------------------
function formatQuickInfoMessage(event, lang, apiBase, topic = "welcome") {
  const url = getEventPublicUrl(event, apiBase);
  const tierUsage = event?.stats?.tierUsage || {};
  const tablesInfo = getLiveTablesSummary(event);
  const payMethods = getActivePaymentMethodsSummary(event, lang);
  const dateLabel = formatEventDate(event.eventDate, lang);

  const tierLines = (event.tiers || []).map((t) => {
    const pr = resolveTierLivePricing(t, Number(tierUsage[t.id] || 0));
    const phaseNote = pr.activePhaseName ? ` _(${pr.activePhaseName})_` : "";
    return `• *${t.name}*: ${formatMoney(pr.effectivePrice, t.currency || "MXN")}${phaseNote}`;
  });

  const lineupText = (event.lineup || [])
    .map((dj) => `🎧 *${dj.name}*${dj.setTime ? ` (${dj.setTime})` : ""}`)
    .join("\n");

  if (topic === "receipt") {
    return lang === "en"
      ? [
          `Thanks for sharing your payment receipt / screenshot! ✅ I've logged it for *${event.title}*.`,
          `We will verify it in the system and as soon as your payment reflects, we'll send your *QR Ticket(s)* by *email and WhatsApp*. If you haven't shared your reservation name or folio yet, please send it here.`,
        ]
      : [
          `¡Recibido! 🙌 Gracias por enviar tu comprobante / captura para *${event.title}*.`,
          `Lo vamos a revisar en el sistema y *apenas se vea reflejado el pago* te enviamos tu(s) *boleto(s) QR* por *correo electrónico y WhatsApp*. Si aún no nos pasaste tu nombre o folio de reserva, compártemelo por aquí.`,
        ];
  }

  if (topic === "human") {
    return lang === "en"
      ? [
          `Of course! 👤 I'm notifying a human concierge from *Experience Safely Events* to assist you directly in this chat.`,
          `While they join, you can also review live availability and the table map here:\n👉 ${url}`,
        ]
      : [
          `¡Claro que sí! 👤 En un momento un concierge de nuestro equipo te atiende personalmente por este mismo chat.`,
          `Mientras tanto, si gustas ir viendo el croquis o solicitar tu lugar, aquí tienes el acceso directo:\n👉 ${url}`,
        ];
  }

  if (topic === "prices") {
    return lang === "en"
      ? [
          `🎟️ *Passes & Live Pricing — ${event.title}*\n\n${tierLines.join("\n")}`,
          `You can request your invitation and lock in the current price directly here:\n👉 ${url}\n\nWant to see *available tables & bottle packages* right now? Reply *2*.`,
        ]
      : [
          `🎟️ *Accesos y precios vigentes — ${event.title}*\n\n${tierLines.join("\n")}`,
          `Solicita tu invitación y asegura el precio actual directo en nuestra página:\n👉 ${url}\n\n¿Quieres ver qué *mesas y paquetes de botellas* están disponibles en este momento? Responde *2*.`,
        ];
  }

  if (topic === "tables") {
    if (!tablesInfo.enabled) {
      return lang === "en"
        ? [
            `🍾 *Tables & VIP Options — ${event.title}*\n\n${tierLines.join("\n")}`,
            `Select your table and send your request here:\n👉 ${url}`,
          ]
        : [
            `🍾 *Mesas y accesos — ${event.title}*\n\n${tierLines.join("\n")}`,
            `Puedes revisar los detalles y apartar tu lugar aquí:\n👉 ${url}`,
          ];
    }

    const groupBlocks = tablesInfo.byPrice.map((g) => {
      const pkgs = g.packageOptions?.slice(0, 3).map((p) => `   · ${p}`).join("\n");
      if (lang === "en") {
        return `🍾 *${formatMoney(g.price)}* _(${g.seats} guests · ${g.labels.length} avail.)_\n   Available tables: *${g.labels.join(", ")}*\n   Includes: ${g.includes}${pkgs ? `\n${pkgs}` : ""}`;
      }
      return `🍾 *${formatMoney(g.price)}* _(${g.seats} pax · ${g.labels.length} disp.)_\n   Mesas libres: *${g.labels.join(", ")}*\n   Incluye: ${g.includes}${pkgs ? `\n${pkgs}` : ""}`;
    });

    return lang === "en"
      ? [
          `🗺️ *Live Table Availability — ${event.title}*\n_(${tablesInfo.available.length} of ${tablesInfo.total} tables available right now)_\n\n${
            groupBlocks.length ? groupBlocks.join("\n\n") : "All tables are currently reserved or on hold."
          }`,
          `Pick your exact table on the interactive venue map here:\n👉 ${url}`,
        ]
      : [
          `🗺️ *Mesas disponibles en vivo — ${event.title}*\n_(${tablesInfo.available.length} de ${tablesInfo.total} mesas libres ahora)_\n\n${
            groupBlocks.length
              ? groupBlocks.join("\n\n")
              : "Actualmente todas las mesas están apartadas o reservadas."
          }`,
          `Elige tu mesa exacta en el croquis interactivo y aparta aquí:\n👉 ${url}`,
        ];
  }

  if (topic === "location") {
    return lang === "en"
      ? [
          `📍 *Venue, Schedule & Lineup — ${event.title}*\n\n📅 *Date:* ${dateLabel}\n⏰ *Time:* ${event.startTime}${event.endTime ? ` – ${event.endTime}` : ""}\n🏛️ *Venue:* ${event.venueName}\n🗺️ ${event.venueAddress}, ${event.city}${event.mapsUrl ? `\n📌 Maps: ${event.mapsUrl}` : ""}\n👗 *Dress code:* ${event.dressCode || "All Black / Cinematic Chic"}\n🔞 *Access:* ${event.ageRestriction || "18+"}${lineupText ? `\n\n*Lineup:*\n${lineupText}` : ""}`,
          `Request your invitation here:\n👉 ${url}`,
        ]
      : [
          `📍 *Ubicación, horario y lineup — ${event.title}*\n\n📅 *Fecha:* ${dateLabel}\n⏰ *Horario:* ${event.startTime}${event.endTime ? ` – ${event.endTime}` : ""}\n🏛️ *Lugar:* ${event.venueName}\n🗺️ ${event.venueAddress}, ${event.city}${event.mapsUrl ? `\n📌 Maps: ${event.mapsUrl}` : ""}\n👗 *Dress code:* ${event.dressCode || "All Black / Cinematic Chic"}\n🔞 *Acceso:* ${event.ageRestriction || "18+"}${lineupText ? `\n\n*Lineup:*\n${lineupText}` : ""}`,
          `Solicita tu invitación o reserva tu mesa aquí:\n👉 ${url}`,
        ];
  }

  if (topic === "payments") {
    return lang === "en"
      ? [
          `💳 *Payment Methods & Policies — ${event.title}*\n\n${payMethods.map((m) => `• ${m}`).join("\n")}${event.refundPolicyText ? `\n\n📋 *Policy:* ${event.refundPolicyText}` : ""}`,
          `Submit your reservation here to view payment instructions and get your QR Pass:\n👉 ${url}`,
        ]
      : [
          `💳 *Métodos de pago y políticas — ${event.title}*\n\n${payMethods.map((m) => `• ${m}`).join("\n")}${event.refundPolicyText ? `\n\n📋 *Políticas:* ${event.refundPolicyText}` : ""}`,
          `Completa tu solicitud aquí para elegir tu forma de pago y recibir tu Pase QR:\n👉 ${url}`,
        ];
  }

  if (topic === "reserve") {
    return lang === "en"
      ? [
          `✨ *How to Reserve for ${event.title}*\n\n1️⃣ Open the official event page: ${url}\n2️⃣ Choose your pass or pick an exact table on the live venue map.\n3️⃣ Fill in your details & payment method.\n4️⃣ Once approved, you'll receive your personal *QR Pass* directly via WhatsApp.`,
          `If you'd like to check *prices (1)* or *available tables (2)* first, just reply with the number!`,
        ]
      : [
          `✨ *Cómo reservar para ${event.title}*\n\n1️⃣ Entra al enlace oficial del evento:\n👉 ${url}\n2️⃣ Elige tu tipo de acceso o selecciona tu mesa directo en el croquis en vivo.\n3️⃣ Registra tus datos y método de pago.\n4️⃣ Al aprobarse tu solicitud te enviamos tu *Pase QR* personal por WhatsApp.`,
          `¿Quieres consultar *precios (1)*, *mesas disponibles (2)* o *ubicación y lineup (3)*? Responde con el número o pregúntame lo que necesites.`,
        ];
  }

  return lang === "en"
    ? [
        `Hey! 👋 I'm *Iván*, your concierge for *${event.title}*.\n\n📅 *${dateLabel}* · ${event.startTime}\n📍 *${event.venueName}* (${event.city})${
          event.lineup?.length ? `\n🎧 ${event.lineup.map((d) => d.name).join(" · ")}` : ""
        }\n\nReserve your pass or pick a table on the live map here:\n👉 ${url}`,
        `How can I help you? *(Reply with a number or ask me anything)*:\n1️⃣ Passes & live prices\n2️⃣ Available tables & bottle packages\n3️⃣ Venue, schedule, lineup & dress code\n4️⃣ Payment methods & policies\n5️⃣ Talk to a human concierge`,
      ]
    : [
        `¡Hola! Qué gusto saludarte 👋 Soy *Iván*, tu concierge de *Experience Safely Events*.\n\n🎬 *${event.title}*\n📅 *${dateLabel}* · ${event.startTime}\n📍 *${event.venueName}* (${event.city})${
          event.lineup?.length ? `\n🎧 ${event.lineup.map((d) => d.name).join(" · ")}` : ""
        }\n\nPara solicitar tu invitación o elegir tu mesa en el croquis en vivo, entra directo aquí:\n👉 ${url}`,
        `¿Qué información te gustaría revisar? *(Responde con el número o pregúntame directo)*:\n1️⃣ Precios y accesos vigentes\n2️⃣ Mesas disponibles y paquetes de botellas\n3️⃣ Ubicación, horario, lineup y dress code\n4️⃣ Métodos de pago y políticas\n5️⃣ Hablar con un concierge humano`,
      ];
}

// -----------------------------------------------------------------------------
// 7. AI PROVIDERS: GOOGLE GEMINI (IVÁN PRIMARY) + GROQ (FAILOVER)
// -----------------------------------------------------------------------------
function extractJsonTextArray(raw) {
  if (!raw) return null;
  const cleaned = String(raw)
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  const match = cleaned.match(/\{[\s\S]*\}/);
  if (match) {
    try {
      const parsed = JSON.parse(match[0]);
      if (Array.isArray(parsed.text) && parsed.text.length > 0) {
        return parsed.text.map((t) => String(t).trim()).filter(Boolean);
      }
      if (typeof parsed.text === "string" && parsed.text.trim()) {
        return [parsed.text.trim()];
      }
    } catch {
      // fall through
    }
  }

  if (cleaned.length > 5 && !cleaned.startsWith("{")) {
    return [cleaned.replace(/^IV[AÁ]N:\s*/i, "").trim()];
  }
  return null;
}

async function callGemini(systemPrompt, userMessage, history, config) {
  const apiKey = config.geminiApiKey || process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const models = [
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

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
              temperature: 0.45,
              maxOutputTokens: 520,
              responseMimeType: "application/json",
            },
          }),
          signal: AbortSignal.timeout(12000),
        }
      );

      if (!res.ok) {
        const errTxt = await res.text();
        config.onLog?.(`⚠️ Gemini Eventos (${model}) HTTP ${res.status}: ${errTxt.slice(0, 120)}`);
        continue;
      }

      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const text = extractJsonTextArray(rawText);
      if (text) return { text, provider: "google-gemini", model };
    } catch (err) {
      config.onLog?.(`⚠️ Error Gemini Eventos (${model}): ${err?.message || err}`);
    }
  }
  return null;
}

async function callGroq(systemPrompt, userMessage, history, config) {
  const apiKey = config.groqApiKey || process.env.GROQ_API_KEY;
  if (!apiKey) return null;

  const models = [
    config.groqModel || process.env.GROQ_IVAN_MODEL || "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant",
  ];

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-8).map((m) => ({
      role: m.sender === "user" ? "user" : "assistant",
      content: m.text,
    })),
    { role: "user", content: userMessage },
  ];

  for (const model of models) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          response_format: { type: "json_object" },
          messages,
          temperature: 0.45,
          max_tokens: 520,
        }),
        signal: AbortSignal.timeout(12000),
      });

      if (!res.ok) {
        const errTxt = await res.text();
        config.onLog?.(`⚠️ Groq Eventos (${model}) HTTP ${res.status}: ${errTxt.slice(0, 120)}`);
        continue;
      }

      const data = await res.json();
      const rawText = data?.choices?.[0]?.message?.content || "";
      const text = extractJsonTextArray(rawText);
      if (text) return { text, provider: "groq", model };
    } catch (err) {
      config.onLog?.(`⚠️ Error Groq Eventos (${model}): ${err?.message || err}`);
    }
  }
  return null;
}

// -----------------------------------------------------------------------------
// 8. MAIN ENTRYPOINT
// -----------------------------------------------------------------------------
export async function generateIvanEventReply(
  { message, history = [], hasImage = false, hasDocument = false },
  config = {}
) {
  const apiBase = (config.apiBase || DEFAULT_API_BASE).replace(/\/+$/, "");
  const trimmed = String(message || "").trim();
  const lower = trimmed.toLowerCase();
  const lang = detectEventLanguage(trimmed);

  const allEvents = await fetchLiveEvents({ apiBase, onLog: config.onLog });
  const targetEvent = matchTargetEvent(trimmed, history, allEvents);
  const eventUrl = getEventPublicUrl(targetEvent, apiBase);

  if (
    (hasImage || hasDocument) &&
    (!trimmed ||
      /\[imagen adjunta\]|\[el usuario envi|\[documento adjunto\]|comprobante|transferencia|ticket|pago|oxxo|spei|recibo|baucher|voucher/i.test(
        lower
      ))
  ) {
    return {
      speaker: "IVÁN",
      lang,
      eventSlug: targetEvent.slug,
      eventTitle: targetEvent.title,
      provider: "instant-rule",
      model: "receipt-handler",
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "receipt"),
    };
  }

  if (/^5(\D|$)|\b(humano|persona|asesor|concierge humano|hablar con alguien|agente)\b/i.test(lower)) {
    return {
      speaker: "IVÁN",
      lang,
      eventSlug: targetEvent.slug,
      eventTitle: targetEvent.title,
      provider: "instant-rule",
      model: "human-handoff",
      requestHuman: true,
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "human"),
    };
  }

  if (/^1(\D|$)/.test(lower) && trimmed.length < 25) {
    return {
      speaker: "IVÁN",
      lang,
      eventSlug: targetEvent.slug,
      eventTitle: targetEvent.title,
      provider: "instant-rule",
      model: "menu-prices",
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "prices"),
    };
  }
  if (/^2(\D|$)/.test(lower) && trimmed.length < 25) {
    return {
      speaker: "IVÁN",
      lang,
      eventSlug: targetEvent.slug,
      eventTitle: targetEvent.title,
      provider: "instant-rule",
      model: "menu-tables",
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "tables"),
    };
  }
  if (/^3(\D|$)/.test(lower) && trimmed.length < 25) {
    return {
      speaker: "IVÁN",
      lang,
      eventSlug: targetEvent.slug,
      eventTitle: targetEvent.title,
      provider: "instant-rule",
      model: "menu-location",
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "location"),
    };
  }
  if (/^4(\D|$)/.test(lower) && trimmed.length < 25) {
    return {
      speaker: "IVÁN",
      lang,
      eventSlug: targetEvent.slug,
      eventTitle: targetEvent.title,
      provider: "instant-rule",
      model: "menu-payments",
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "payments"),
    };
  }

  const isFirstTurn = history.length === 0;
  const isStandardGreetingOrInvite =
    /^(hola|buen[ao]s(\s*(d[ií]as|tardes|noches))?|hey|hi|hello|info|informaci[oó]n|men[uú])[.!?\s]*$/i.test(
      lower
    ) ||
    (isFirstTurn &&
      /solicitar.*invitaci[oó]n|quiero.*reservar.*cinemabeat|informaci[oó]n sobre.*cinemabeat|info.*cinemabeat|quiero ir a cinemabeat|\[evento:/i.test(
        lower
      ));

  if (isStandardGreetingOrInvite) {
    return {
      speaker: "IVÁN",
      lang,
      eventSlug: targetEvent.slug,
      eventTitle: targetEvent.title,
      provider: "instant-rule",
      model: "welcome-live",
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "welcome"),
    };
  }

  const hasAnyAIKey = Boolean(
    config.geminiApiKey || process.env.GEMINI_API_KEY || config.groqApiKey || process.env.GROQ_API_KEY
  );

  if (hasAnyAIKey) {
    const contextBlock = buildLiveEventContextBlock(targetEvent, allEvents, apiBase);
    const systemPrompt = buildIvanEventsSystemPrompt(lang, contextBlock, eventUrl);

    const geminiReply = await callGemini(systemPrompt, trimmed, history, config);
    if (geminiReply) {
      return {
        speaker: "IVÁN",
        lang,
        eventSlug: targetEvent.slug,
        eventTitle: targetEvent.title,
        provider: geminiReply.provider,
        model: geminiReply.model,
        text: geminiReply.text,
      };
    }

    const groqReply = await callGroq(systemPrompt, trimmed, history, config);
    if (groqReply) {
      return {
        speaker: "IVÁN",
        lang,
        eventSlug: targetEvent.slug,
        eventTitle: targetEvent.title,
        provider: groqReply.provider,
        model: groqReply.model,
        text: groqReply.text,
      };
    }
  }

  let topic = "welcome";
  if (/mesa|mesas|vip|botella|botellas|croquis|mapa|paquete|whisky|tequila|ron|vodka|table|bottle/i.test(lower)) {
    topic = "tables";
  } else if (/precio|precios|costo|cu[aá]nto|cover|boleto|boletos|entrada|preventa|fase|tier|price|cost|ticket/i.test(lower)) {
    topic = "prices";
  } else if (/d[oó]nde|ubicaci[oó]n|direcci[oó]n|maps|lugar|casona|hora|horario|lineup|dj|dohko|tribi|dress|ropa|vestimenta|edad|where|address|location|time/i.test(lower)) {
    topic = "location";
  } else if (/pago|pagar|transferencia|spei|clabe|oxxo|tarjeta|efectivo|reembolso|cancelaci[oó]n|pol[ií]tica|pay|payment|refund/i.test(lower)) {
    topic = "payments";
  } else if (/reservar|reserva|invitaci[oó]n|pase|qr|link|enlace|c[oó]digo|book|reserve|invite/i.test(lower)) {
    topic = "reserve";
  }

  return {
    speaker: "IVÁN",
    lang,
    eventSlug: targetEvent.slug,
    eventTitle: targetEvent.title,
    provider: "live-fallback",
    model: `deterministic-${topic}`,
    text: formatQuickInfoMessage(targetEvent, lang, apiBase, topic),
  };
}
