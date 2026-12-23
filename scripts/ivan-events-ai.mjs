// =============================================================================
// EXPERIENCE SAFELY EVENTS • IVÁN CONCIERGE AI + WHATSAPP CHECKOUT ENGINE
// - Motor de Iván (Google Gemini primario + respaldo automático Groq + Fallback en vivo)
// - Sincronización en tiempo real con /api/events y /api/events/:slug de Experience Safely
// - Cierre guiado en WhatsApp: selección de acceso o mesa libre + botellas + nombre/correo
//   -> Registro real vía POST /api/events/:slug/registrations (con respaldo persistente local)
//   -> Envío automático de Folio + Total exacto + Datos SPEI + CLABE copiable en 1 toque
// - Bilingüe automático (Español / Inglés)
// =============================================================================

import crypto from "crypto";

const DEFAULT_API_BASE = (
  process.env.EVENTS_API_BASE_URL ||
  "https://www.experiencesafely.com"
).replace(/\/+$/, "");

const DEFAULT_CACHE_TTL_MS = Math.max(
  10_000,
  Number(process.env.EVENTS_CACHE_TTL_MS || 45_000)
);

const DEFAULT_TZ_OFFSET = "-06:00";

const VIP_PACKAGES = [
  "2 Whisky Black Label + 1 servicio + 5 covers",
  "2 Tequila Maestro Dobel Diamante + 1 servicio + 5 covers",
  "1 Whisky Black Label + 1 Tequila Maestro Dobel + 1 servicio + 5 covers",
  "3 Botellas Clásicas a elegir (Ron Bacardí / Vodka Stolichnaya) + 1 servicio + 5 covers",
];

const LATERAL_PACKAGES = [
  "1 Whisky Black Label + 1 servicio + 5 covers",
  "1 Tequila Maestro Dobel Diamante + 1 servicio + 5 covers",
  "2 Botellas Clásicas a elegir (Ron Bacardí / Vodka Stolichnaya) + 1 servicio + 5 covers",
];

// Snapshot actualizado con los datos reales de producción de CinemaBeat (respaldo ante caídas 5xx)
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
      maxGuests: 6,
      capacity: 120,
      perks: ["Acceso verificado con Pase QR", "Experiencia audiovisual temática"],
    },
    {
      id: "mesa-lateral",
      name: "Preventa Mesa Pista / Lateral (5 personas)",
      description: "Mesa reservada con 5 covers, 1 servicio y botellas incluidas.",
      price: 4000,
      currency: "MXN",
      type: "table",
      maxGuests: 5,
      capacity: 8,
      perks: ["5 covers incluidos", "1 servicio", "1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)"],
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
      perks: ["5 covers incluidos", "1 servicio", "2 botellas Premium (Whisky/Tequila) o 3 Clásicas (Ron/Vodka)"],
    },
  ],
  dressCode: "All Black / Cinematic Chic",
  ageRestriction: "18+ · Evento Privado",
  whatsappContact: "529601771556",
  paymentInstructions:
    "Para reservar mesa se requiere pago anticipado por transferencia SPEI. Accesos individuales pueden liquidarse por transferencia SPEI o en puerta (efectivo/tarjeta).",
  refundPolicyText:
    "Puedes solicitar reembolso del 100% (menos comisiones bancarias si aplican) hasta 24 horas antes del inicio del evento. Dentro de las 24 horas previas no hay devoluciones, pero puedes transferir tu pase a otro invitado.",
  termsText:
    "Acceso exclusivo 18+ con identificación oficial vigente. Dress code sugerido: All Black / Cinematic Chic.",
  floorplan: {
    enabled: true,
    tables: [
      { id: "vip-back-1", label: "VIP 1", zone: "VIP · Detrás DJ Booth (Izq.)", seats: 5, price: 6000, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 2 botellas Premium (Whisky/Tequila) o 3 Clásicas (Ron/Vodka)", packageOptions: VIP_PACKAGES },
      { id: "vip-back-2", label: "VIP 2", zone: "VIP · Detrás DJ Booth (Der.)", seats: 5, price: 6000, blocked: false, preReserved: true, includes: "5 covers + 1 servicio + 2 botellas Premium (Whisky/Tequila) o 3 Clásicas (Ron/Vodka)", packageOptions: VIP_PACKAGES },
      { id: "vip-front-3", label: "VIP 3", zone: "VIP · Pegada al DJ Booth (Izq.)", seats: 5, price: 6000, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 2 botellas Premium (Whisky/Tequila) o 3 Clásicas (Ron/Vodka)", packageOptions: VIP_PACKAGES },
      { id: "vip-front-4", label: "VIP 4", zone: "VIP · Pegada al DJ Booth (Der.)", seats: 5, price: 6000, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 2 botellas Premium (Whisky/Tequila) o 3 Clásicas (Ron/Vodka)", packageOptions: VIP_PACKAGES },
      { id: "mesa-1", label: "Mesa 1", zone: "Lateral Izquierdo", seats: 5, price: 4000, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: LATERAL_PACKAGES },
      { id: "mesa-2", label: "Mesa 2", zone: "Lateral Derecho", seats: 5, price: 4000, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: LATERAL_PACKAGES },
      { id: "mesa-3", label: "Mesa 3", zone: "Lateral Izquierdo", seats: 5, price: 4000, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: LATERAL_PACKAGES },
      { id: "mesa-4", label: "Mesa 4", zone: "Lateral Derecho", seats: 5, price: 4000, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: LATERAL_PACKAGES },
      { id: "mesa-5", label: "Mesa 5", zone: "Zona Acceso (Izq.)", seats: 5, price: 4000, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: LATERAL_PACKAGES },
      { id: "mesa-6", label: "Mesa 6", zone: "Lateral Derecho", seats: 5, price: 4000, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: LATERAL_PACKAGES },
      { id: "mesa-7", label: "Mesa 7", zone: "Zona Barra (Izq.)", seats: 5, price: 4000, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: LATERAL_PACKAGES },
      { id: "mesa-8", label: "Mesa 8", zone: "Zona Barra (Der.)", seats: 5, price: 4000, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: LATERAL_PACKAGES },
    ],
  },
  reservedTables: {},
  stats: { tierUsage: {}, approvedGuests: 0, totalRequests: 0 },
  paymentConfig: {
    door: {
      enabled: true,
      label: "Pago en puerta (Efectivo / Tarjeta) (solo accesos individuales — para reservar mesa se requiere pago anticipado)",
      note: "Solo accesos individuales; las mesas requieren pago anticipado por SPEI.",
    },
    spei: {
      enabled: true,
      bank: "Oxxo (Spin by OXXO / STP)",
      holder: "Iván Castillo",
      clabe: "728969000106972400",
      note: "Realiza tu transferencia SPEI y envía la captura de tu comprobante a este mismo WhatsApp.",
    },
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

  if (
    /\[evento:|cinemabeat|cinema\s*beat|cinematic\s*night|casona\s*montejo|experience\s*safely|experiencesafely|dohko|tribi\s*tarab|k\s*pi\s*six|kpisix|solicitar\s+(una\s+)?invitacion|reservar\s+para|guest\s*list|pase\s*qr|croquis|mesa\s*(vip|lateral|pista|casona|\d)|vip\s*[1-4]|paquete\s+de\s+botellas|botellas\s+incluidas|26\s+de\s+diciembre|cover\s+del\s+evento|fiesta\s+del\s+26/i.test(
      norm
    )
  ) {
    return true;
  }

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
function normalizeText(s = "") {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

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

export function getLiveTablesSummary(event, localReservedTableIds = new Set()) {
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
    const locallyHeld = localReservedTableIds && localReservedTableIds.has(id);
    const isTaken = Boolean(t.blocked || t.preReserved || statusObj || locallyHeld);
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
        : locallyHeld
        ? "pending"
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
        tables: [],
      });
    }
    groupMap.get(key).labels.push(t.label);
    groupMap.get(key).tables.push(t);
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

export function getSpeiInfo(event) {
  const spei = event?.paymentConfig?.spei || {};
  const fallbackSpei = FALLBACK_CINEMABEAT.paymentConfig.spei;
  const enabled = spei.enabled !== undefined ? Boolean(spei.enabled) : true;
  if (!enabled) return null;
  return {
    bank: spei.bank || (event?.slug === "cinemabeat" ? fallbackSpei.bank : ""),
    holder: spei.holder || (event?.slug === "cinemabeat" ? fallbackSpei.holder : ""),
    clabe: String(spei.clabe || (event?.slug === "cinemabeat" ? fallbackSpei.clabe : "")).replace(/\s+/g, ""),
    note: spei.note || fallbackSpei.note,
  };
}

export function getActivePaymentMethodsSummary(event, lang = "es") {
  const cfg = event?.paymentConfig || {};
  const methods = [];

  const doorEnabled = cfg?.door?.enabled !== undefined ? Boolean(cfg.door.enabled) : true;
  if (doorEnabled) {
    methods.push(
      lang === "en"
        ? `At the door (Cash / Card): ${cfg.door?.note || "Individual passes only — tables require advance payment."}`
        : `${cfg.door?.label || "Pago en puerta (Efectivo / Tarjeta)"}`
    );
  }

  const speiInfo = getSpeiInfo(event);
  if (speiInfo) {
    const details = [
      speiInfo.bank ? `Banco: ${speiInfo.bank}` : "",
      speiInfo.holder ? `Titular: ${speiInfo.holder}` : "",
      speiInfo.clabe ? `CLABE: ${speiInfo.clabe}` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    methods.push(
      details
        ? `Transferencia SPEI (${details})`
        : lang === "en"
        ? "SPEI Bank Transfer"
        : "Transferencia SPEI"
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
// 5. WHATSAPP GUIDED CHECKOUT ENGINE (SELECCIÓN -> REGISTRO -> TOTAL + SPEI)
// -----------------------------------------------------------------------------
function findMatchingTierForTable(event, tableObj) {
  const tiers = Array.isArray(event?.tiers) ? event.tiers : [];
  const tableTiers = tiers.filter((t) => t.type === "table");
  if (tableTiers.length === 0) return tiers[0] || null;

  const exactPrice = tableTiers.find((t) => Number(t.price) === Number(tableObj?.price));
  if (exactPrice) return exactPrice;

  const isVip = /vip/i.test(`${tableObj?.label || ""} ${tableObj?.zone || ""}`);
  const byName = tableTiers.find((t) => (isVip ? /vip/i.test(t.name) : !/vip/i.test(t.name)));
  return byName || tableTiers[0];
}

function findSpecificTableMention(text, tablesInfo) {
  if (!tablesInfo?.enabled) return null;
  const norm = normalizeText(text);
  const all = [...tablesInfo.available, ...tablesInfo.occupied];

  // Exact label match (e.g. "vip 1", "vip1", "mesa 3", "mesa3")
  for (const t of all) {
    const lbl = normalizeText(t.label);
    const compact = lbl.replace(/\s+/g, "");
    const re = new RegExp(`\\b(${lbl.replace(/\s+/g, "\\s*")}|${compact})\\b`, "i");
    if (re.test(norm)) {
      return {
        table: t,
        isAvailable: tablesInfo.available.some((a) => a.id === t.id),
      };
    }
  }
  return null;
}

function parseQuantityFromText(text, maxGuests = 6) {
  const norm = normalizeText(text);
  const digitMatch = norm.match(/\b([1-9]|1[0-9]|20)\b/);
  if (digitMatch) {
    const n = Number(digitMatch[1]);
    if (n >= 1 && n <= Math.max(maxGuests, 20)) return n;
  }
  const wordMap = { uno: 1, un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8 };
  for (const [w, val] of Object.entries(wordMap)) {
    if (new RegExp(`\\b${w}\\b`, "i").test(norm)) return val;
  }
  return null;
}

function parseNameAndEmail(text) {
  const raw = String(text || "").trim();
  const emailMatch = raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const email = emailMatch ? emailMatch[0].toLowerCase() : "";

  let namePart = raw;
  if (emailMatch) {
    namePart = namePart.replace(emailMatch[0], " ");
  }
  namePart = namePart
    .replace(/\b(mi\s+nombre\s+es|me\s+llamo|nombre|correo|email|e-mail|mail|es|soy|sin\s+correo|no\s+tengo\s+correo)\b[:\s-]*/gi, " ")
    .replace(/[,;|/\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Reject purely numeric or tiny non-name strings
  const validName =
    namePart.length >= 2 && /[a-záéíóúñ]/i.test(namePart) && !/^\d+$/.test(namePart)
      ? namePart.slice(0, 80)
      : "";

  const declinedEmail = /\b(sin\s*correo|no\s*tengo\s*(correo|mail|email)|ninguno|no\s*uso)\b/i.test(raw);
  return { name: validName, email, declinedEmail };
}

function buildOptionSelectionPrompt(event, lang, tablesInfo) {
  const tiers = event?.tiers || [];
  const tierUsage = event?.stats?.tierUsage || {};
  const letters = ["A", "B", "C", "D", "E"];

  const lines = tiers.map((t, idx) => {
    const letter = letters[idx] || String(idx + 1);
    const pr = resolveTierLivePricing(t, Number(tierUsage[t.id] || 0));
    let availNote = "";
    if (t.type === "table" && tablesInfo?.enabled) {
      const matchingAvail = tablesInfo.available.filter(
        (tb) => Number(tb.price) === Number(pr.effectivePrice)
      );
      availNote =
        matchingAvail.length > 0
          ? ` _(${matchingAvail.length} disp.: ${matchingAvail.map((m) => m.label).join(", ")})_`
          : ` _(Agotadas)_`;
    }
    return `*${letter})* *${t.name}* — ${formatMoney(pr.effectivePrice, t.currency || "MXN")}${availNote}`;
  });

  if (lang === "en") {
    return [
      `✨ *Reserve via WhatsApp — ${event.title}*\nChoose the option you want (reply with the letter, e.g. *A*, *B*, or *C*):\n\n${lines.join("\n")}`,
      `You can also tell me directly, e.g. _"2 General passes"_ or _"VIP 1 table"_. *(Reply "cancel" anytime to exit.)*`,
    ];
  }

  return [
    `✨ *Reserva rápida por WhatsApp — ${event.title}*\nElige qué deseas apartar *(responde con la letra o el nombre)*:\n\n${lines.join("\n")}`,
    `También puedes escribir directo ej. _"3 accesos general"_ o _"Mesa 1"_ y te paso tu total y datos de pago. *(Escribe "cancelar" para salir.)*`,
  ];
}

function buildTableSelectionPrompt(event, tier, tablesForTier, lang) {
  const labels = tablesForTier.map((t) => `*${t.label}* (${t.zone})`).join("\n• ");
  if (lang === "en") {
    return [
      `🍾 *${tier.name}* — ${formatMoney(tier.price, tier.currency || "MXN")}\nAvailable tables right now:\n\n• ${labels}`,
      `Which table would you like to reserve? *(e.g. "${tablesForTier[0]?.label}" or reply "any")*`,
    ];
  }
  return [
    `🍾 *${tier.name}* — ${formatMoney(tier.price, tier.currency || "MXN")}\nMesas disponibles en este momento:\n\n• ${labels}`,
    `¿Qué mesa te gustaría apartar? *(Escribe ej. "${tablesForTier[0]?.label}" o "cualquiera")*`,
  ];
}

function buildPackageSelectionPrompt(tableObj, lang) {
  const pkgs = tableObj.packageOptions || [];
  const numbered = pkgs.map((p, idx) => `*${idx + 1}.* ${p}`).join("\n");
  if (lang === "en") {
    return [
      `🥃 Great choice! *${tableObj.label}* (${formatMoney(tableObj.price)}) is available.\nChoose your bottle package *(reply with the number)*:\n\n${numbered}`,
      `Reply *1* to *${pkgs.length}* to continue.`,
    ];
  }
  return [
    `🥃 ¡Excelente! *${tableObj.label}* (${formatMoney(tableObj.price)}) está libre.\nElige tu paquete de botellas incluido *(responde con el número)*:\n\n${numbered}`,
    `Responde del *1* al *${pkgs.length}* para continuar con tu total y datos de pago.`,
  ];
}

function buildGuestInfoPrompt(state, event, lang) {
  const summaryLines = [
    `🎟️ *Opción:* ${state.tierName}`,
    state.tableLabel ? `🍾 *Mesa:* ${state.tableLabel}` : `👥 *Personas:* ${state.guestsCount}`,
    state.tablePackage ? `🥃 *Paquete:* ${state.tablePackage}` : "",
    `💰 *Total:* *${formatMoney(state.totalAmount, state.currency || "MXN")}*`,
  ]
    .filter(Boolean)
    .join("\n");

  if (state.fullName && !state.email) {
    return lang === "en"
      ? [
          `Thanks, *${state.fullName}*! One last detail: share your *email* (or reply _"no email"_) to lock in your reservation and get the payment details.`,
        ]
      : [
          `¡Gracias, *${state.fullName}*! Solo pásame tu *correo electrónico* (o escribe _"sin correo"_) para registrar tu lugar y enviarte el total con los datos de pago.`,
        ];
  }

  if (lang === "en") {
    return [
      `📋 *Almost ready! Confirming your selection:*\n\n${summaryLines}`,
      `To lock in your spot and receive your folio + payment details, please reply with your *full name and email* _(e.g. Carlos Mendez, carlos@gmail.com)_.`,
    ];
  }

  return [
    `📋 *¡Ya casi queda! Resumen de tu selección:*\n\n${summaryLines}`,
    `Para registrar tu solicitud y enviarte tu folio, total y datos de pago, compárteme en un solo mensaje tu *nombre completo y correo* _(ej. Carlos Méndez, carlos@gmail.com)_.`,
  ];
}

async function submitWhatsAppRegistration(event, state, senderPhone, apiBase, config) {
  const cleanPhone = String(senderPhone || "")
    .replace(/@s\.whatsapp\.net|@lid|@c\.us/gi, "")
    .replace(/\D/g, "");
  const formattedPhone = cleanPhone ? `+${cleanPhone}` : "+52";

  const isTable = state.tierType === "table" || Boolean(state.tableId);
  const paymentMethod = isTable ? "spei" : "spei";

  const body = {
    fullName: state.fullName,
    email: state.email,
    phone: formattedPhone,
    guestsCount: state.guestsCount,
    tierId: state.tierId,
    tableId: state.tableId || "",
    tableLabel: state.tableLabel || "",
    tablePackage: state.tablePackage || "",
    paymentMethod,
    acceptedPolicies: true,
    notes: "Reserva creada directamente desde WhatsApp Bot (IVÁN)",
  };

  try {
    const res = await fetch(
      `${apiBase}/api/events/${encodeURIComponent(event.slug)}/registrations`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      }
    );

    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.registration) {
      // Force cache refresh soon so croquis availability updates
      eventsCache.fetchedAt = 0;
      config.onLog?.(
        `✅ Reserva WhatsApp guardada en BD: ${data.registration.id} (${state.fullName} · ${formatMoney(
          data.registration.totalAmount
        )})`
      );
      return { ok: true, source: "live_api", registration: data.registration };
    }

    if (res.status === 409) {
      return { ok: false, conflict: true, error: data?.error || "La mesa seleccionada ya fue apartada." };
    }

    config.onLog?.(`⚠️ API /registrations devolvió HTTP ${res.status}: ${data?.error || "error"}. Guardando respaldo local.`);
  } catch (err) {
    config.onLog?.(`⚠️ Error llamando POST /registrations (${err.message}). Guardando respaldo local en Railway.`);
  }

  // Resilient local persistence on Railway persistent volume so NO sale is ever lost during API outages
  const localReg = {
    id: `WA-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
    eventId: event.id,
    eventSlug: event.slug,
    fullName: state.fullName,
    email: state.email,
    phone: formattedPhone,
    guestsCount: state.guestsCount,
    tierId: state.tierId,
    tierName: state.tierName,
    tierType: state.tierType,
    tableId: state.tableId || "",
    tableLabel: state.tableLabel || "",
    tablePackage: state.tablePackage || "",
    unitPrice: state.unitPrice,
    totalAmount: state.totalAmount,
    paymentMethod,
    status: "pending",
    createdAt: new Date().toISOString(),
    syncedToApi: false,
  };

  if (typeof config.onSaveLocalReservation === "function") {
    config.onSaveLocalReservation(localReg);
  }
  return { ok: true, source: "local_volume", registration: localReg };
}

function buildPaymentCheckoutConfirmation(event, reg, state, lang, apiBase) {
  const spei = getSpeiInfo(event);
  const isTable = state.tierType === "table" || Boolean(state.tableId);
  const total = Number(reg?.totalAmount ?? state.totalAmount ?? 0);
  const folio = reg?.passCode || reg?.id || "EN PROCESO";

  const summaryBlock = [
    `🔑 *Folio:* ${folio}`,
    `👤 *Nombre:* ${reg?.fullName || state.fullName}`,
    `🎟️ *Selección:* ${reg?.tierName || state.tierName}`,
    state.tableLabel
      ? `🍾 *Mesa apartada:* *${state.tableLabel}* (${state.guestsCount} personas)`
      : `👥 *Personas:* ${state.guestsCount}`,
    state.tablePackage ? `🥃 *Botellas:* ${state.tablePackage}` : "",
    `💰 *TOTAL A PAGAR:* *${formatMoney(total, state.currency || "MXN")}*`,
  ]
    .filter(Boolean)
    .join("\n");

  const speiLines = spei
    ? [
        lang === "en" ? `💳 *SPEI Bank Transfer Details:*` : `💳 *Datos para Transferencia SPEI:*`,
        spei.bank ? `• *Banco:* ${spei.bank}` : "",
        spei.holder ? `• *Titular:* ${spei.holder}` : "",
        spei.clabe ? `• *CLABE:* ${spei.clabe}` : "",
        lang === "en"
          ? `• *Reference:* ${reg?.fullName || state.fullName} / ${folio}`
          : `• *Concepto:* ${(reg?.fullName || state.fullName).split(" ")[0]} ${folio}`,
      ]
        .filter(Boolean)
        .join("\n")
    : lang === "en"
    ? `💳 *Payment:* Our concierge team will share payment instructions right here.`
    : `💳 *Pago:* Nuestro concierge te confirmará los datos de transferencia aquí mismo.`;

  const doorNote = !isTable
    ? lang === "en"
      ? `\n\n💡 _For individual passes you can also pay at the door (cash/card) — just reply "pay at door" if you prefer that option._`
      : `\n\n💡 _Si prefieres pagar tus accesos individuales en puerta (efectivo o tarjeta), solo respóndeme *pago en puerta* y lo dejamos anotado._`
    : lang === "en"
    ? `\n\n⚡ _Tables require advance SPEI transfer to confirm and hold your spot._`
    : `\n\n⚡ _Para confirmar y mantener apartada tu mesa se requiere transferencia anticipada._`;

  const mainText =
    lang === "en"
      ? [
          `✅ *Your reservation request is registered!*\n\n${summaryBlock}`,
          `${speiLines}${doorNote}\n\n📎 *Next step:* Once you transfer, send your payment screenshot right here so our team validates it and sends your official *QR Pass* 🎬`,
        ]
      : [
          `✅ *¡Listo! Tu solicitud quedó registrada*\n\n${summaryBlock}`,
          `${speiLines}${doorNote}\n\n📎 *Siguiente paso:* En cuanto realices tu transferencia, mándame aquí la foto o captura de tu comprobante para validar tu pago y enviarte tu *Pase QR oficial* 🎬\n_(En el siguiente mensaje te dejo la CLABE solita para copiarla en 1 toque 👇)_`,
        ];

  // Standalone CLABE message for effortless 1-tap copy on mobile
  const extraMessages = spei?.clabe ? [spei.clabe] : [];

  return { text: mainText, extraMessages, apiBase };
}

async function handleGuidedCheckout({
  message,
  event,
  lang,
  checkoutState,
  senderPhone,
  apiBase,
  config,
}) {
  const trimmed = String(message || "").trim();
  const norm = normalizeText(trimmed);
  const localReservedIds = config.getLocalReservedTableIds?.(event.slug) || new Set();
  const tablesInfo = getLiveTablesSummary(event, localReservedIds);
  const tiers = Array.isArray(event?.tiers) ? event.tiers : [];
  const tierUsage = event?.stats?.tierUsage || {};

  // Allow cancelling checkout cleanly at any step
  if (/^(cancelar|salir|reiniciar|menu|volver|cancel|exit|back)$/i.test(norm)) {
    return {
      handled: true,
      nextCheckoutState: null,
      provider: "checkout-flow",
      model: "checkout-cancelled",
      text:
        lang === "en"
          ? [
              `No problem! Reservation flow cancelled. Reply *1* for prices, *2* for tables, or *5* anytime you want to reserve.`,
            ]
          : [
              `Sin problema, cancelamos el proceso de reserva. Puedes responder *1* (precios), *2* (mesas), *3* (ubicación) o *5* cuando gustes retomar tu reserva.`,
            ],
    };
  }

  let state = checkoutState ? { ...checkoutState } : null;

  // Detect fresh checkout intent when not currently inside checkout
  if (!state) {
    const specificTable = findSpecificTableMention(trimmed, tablesInfo);
    const wantsReserve =
      /^5(\D|$)/.test(norm) ||
      /\b(quiero\s+(reservar|apartar|comprar|pedir|la\s+mesa|un\s+acceso|unos\s+accesos|\d+\s*(accesos?|boletos?|pases?|entradas?|personas?))|apartar\s*(mesa|vip|lugar|boletos?|accesos?)?|reservar\s*(mesa|vip|ahora|aqui|por\s*aqui|\d+)|me\s+interesa\s*(la\s+)?(mesa|vip|acceso)|dame\s+\d+\s*(accesos?|boletos?|pases?)|book\s+now|reserve\s+now)\b/i.test(
        norm
      ) ||
      Boolean(specificTable && /\b(quiero|aparta|apartar|reservar|reserva|dame|tomo|elegir|me\s+quedo|la\s+quiero|me\s+interesa)\b/i.test(norm));

    // Also handle letter shortcuts A / B / C right after menu/prices
    const letterShortcutMatch = /^[abc](\)|\.|\s|$)/i.test(norm) && trimmed.length <= 24;

    if (!wantsReserve && !letterShortcutMatch) {
      return { handled: false };
    }

    state = {
      eventSlug: event.slug,
      step: "select_option",
      startedAt: Date.now(),
    };

    // Fast-track if user already mentioned a specific table (e.g. "Quiero Mesa 1" or "Quiero VIP 3")
    if (specificTable) {
      if (!specificTable.isAvailable) {
        const availList = tablesInfo.available.map((t) => `*${t.label}* ($${t.price.toLocaleString("es-MX")})`).join(", ");
        return {
          handled: true,
          nextCheckoutState: { ...state, step: "select_table_any" },
          provider: "checkout-flow",
          model: "table-unavailable",
          text:
            lang === "en"
              ? [
                  `Heads up! *${specificTable.table.label}* is already reserved or on hold.`,
                  `Currently available tables: ${availList || "None"}. Which one would you like instead?`,
                ]
              : [
                  `¡Ojo! *${specificTable.table.label}* ya está apartada o reservada.`,
                  `Las mesas libres en este momento son: ${availList || "ninguna disponible"}. ¿Cuál de estas te gustaría apartar?`,
                ],
        };
      }

      const tbl = specificTable.table;
      const tier = findMatchingTierForTable(event, tbl);
      state.tierId = tier?.id || "mesa";
      state.tierName = tier?.name || tbl.label;
      state.tierType = "table";
      state.tableId = tbl.id;
      state.tableLabel = `${tbl.label}${tbl.zone ? ` · ${tbl.zone}` : ""}`;
      state.guestsCount = tbl.seats || tier?.maxGuests || 5;
      state.unitPrice = Number(tbl.price || tier?.price || 0);
      state.totalAmount = state.unitPrice;
      state.currency = tier?.currency || "MXN";
      state.packageOptions = tbl.packageOptions || [];

      if (state.packageOptions.length > 0) {
        state.step = "select_package";
        return {
          handled: true,
          nextCheckoutState: state,
          provider: "checkout-flow",
          model: "select-package",
          text: buildPackageSelectionPrompt(tbl, lang),
        };
      }

      state.step = "collect_guest_info";
      return {
        handled: true,
        nextCheckoutState: state,
        provider: "checkout-flow",
        model: "collect-guest-info",
        text: buildGuestInfoPrompt(state, event, lang),
      };
    }

    // Fast-track if user directly said e.g. "Quiero 3 accesos general" or "A" / "B" / "C"
    const mentionsGeneral = /\b(general|guest\s*list|acceso|accesos|boleto|boletos|pase|pases|entrada|entradas|cover)\b/i.test(norm) || /^a(\)|\.|\s|$)/i.test(norm);
    const mentionsVipTable = /\b(vip|dj\s*booth|6000|6,000)\b/i.test(norm) || /^c(\)|\.|\s|$)/i.test(norm);
    const mentionsLateralTable = /\b(lateral|pista|4000|4,000|mesa\s+general)\b/i.test(norm) || /^b(\)|\.|\s|$)/i.test(norm);

    if (!mentionsGeneral && !mentionsVipTable && !mentionsLateralTable) {
      return {
        handled: true,
        nextCheckoutState: state,
        provider: "checkout-flow",
        model: "select-option",
        text: buildOptionSelectionPrompt(event, lang, tablesInfo),
      };
    }
    // Otherwise fall through to step "select_option" processing below!
  }

  // ---------------------------------------------------------------------------
  // STEP 1: SELECT OPTION (A/B/C or Pass vs Mesa Lateral vs Mesa VIP)
  // ---------------------------------------------------------------------------
  if (state.step === "select_option" || state.step === "select_table_any") {
    // Check if user typed a specific table name directly (e.g. "VIP 1" or "Mesa 3")
    const specificTable = findSpecificTableMention(trimmed, tablesInfo);
    if (specificTable) {
      if (!specificTable.isAvailable) {
        const availList = tablesInfo.available.map((t) => `*${t.label}*`).join(", ");
        return {
          handled: true,
          nextCheckoutState: state,
          provider: "checkout-flow",
          model: "table-unavailable",
          text: [
            `Esa mesa (*${specificTable.table.label}*) ya está ocupada. Las disponibles ahorita son: ${availList}. ¿Cuál eliges?`,
          ],
        };
      }
      const tbl = specificTable.table;
      const tier = findMatchingTierForTable(event, tbl);
      state.tierId = tier?.id || "mesa";
      state.tierName = tier?.name || tbl.label;
      state.tierType = "table";
      state.tableId = tbl.id;
      state.tableLabel = `${tbl.label}${tbl.zone ? ` · ${tbl.zone}` : ""}`;
      state.guestsCount = tbl.seats || 5;
      state.unitPrice = Number(tbl.price || tier?.price || 0);
      state.totalAmount = state.unitPrice;
      state.currency = tier?.currency || "MXN";
      state.packageOptions = tbl.packageOptions || [];

      if (state.packageOptions.length > 0) {
        state.step = "select_package";
        return {
          handled: true,
          nextCheckoutState: state,
          provider: "checkout-flow",
          model: "select-package",
          text: buildPackageSelectionPrompt(tbl, lang),
        };
      }
      state.step = "collect_guest_info";
      return {
        handled: true,
        nextCheckoutState: state,
        provider: "checkout-flow",
        model: "collect-guest-info",
        text: buildGuestInfoPrompt(state, event, lang),
      };
    }

    // Map letter A/B/C or keyword to tier
    const letterIdx = { a: 0, b: 1, c: 2, d: 3 }[norm.charAt(0)];
    let chosenTier = null;
    if (letterIdx !== undefined && norm.length <= 20 && tiers[letterIdx]) {
      chosenTier = tiers[letterIdx];
    } else if (/\b(vip|dj\s*booth|6000|6,000)\b/i.test(norm)) {
      chosenTier = tiers.find((t) => t.type === "table" && (/vip/i.test(t.name) || Number(t.price) >= 5500)) || tiers[tiers.length - 1];
    } else if (/\b(lateral|pista|4000|4,000|mesa)\b/i.test(norm)) {
      chosenTier = tiers.find((t) => t.type === "table" && !/vip/i.test(t.name)) || tiers.find((t) => t.type === "table");
    } else if (/\b(general|guest|acceso|accesos|boleto|boletos|pase|pases|entrada|entradas|cover|200)\b/i.test(norm)) {
      chosenTier = tiers.find((t) => t.type !== "table") || tiers[0];
    }

    if (!chosenTier) {
      return {
        handled: true,
        nextCheckoutState: state,
        provider: "checkout-flow",
        model: "reprompt-option",
        text: buildOptionSelectionPrompt(event, lang, tablesInfo),
      };
    }

    const pr = resolveTierLivePricing(chosenTier, Number(tierUsage[chosenTier.id] || 0));
    state.tierId = chosenTier.id;
    state.tierName = chosenTier.name;
    state.tierType = chosenTier.type || "pass";
    state.unitPrice = pr.effectivePrice;
    state.currency = chosenTier.currency || "MXN";
    state.maxGuests = chosenTier.maxGuests || 6;

    if (state.tierType === "table") {
      const matchingTables = tablesInfo.enabled
        ? tablesInfo.available.filter((t) => Number(t.price) === Number(pr.effectivePrice))
        : [];
      const candidateTables = matchingTables.length > 0 ? matchingTables : tablesInfo.available;

      if (tablesInfo.enabled && candidateTables.length === 0) {
        return {
          handled: true,
          nextCheckoutState: { eventSlug: event.slug, step: "select_option", startedAt: Date.now() },
          provider: "checkout-flow",
          model: "tables-sold-out",
          text: [
            `Por el momento todas las mesas de *${chosenTier.name}* están apartadas. Puedes elegir *Acceso General* (*A*) o consultar otras zonas disponibles.`,
          ],
        };
      }

      if (tablesInfo.enabled) {
        state.step = "select_table";
        state.candidateTableIds = candidateTables.map((t) => t.id);
        return {
          handled: true,
          nextCheckoutState: state,
          provider: "checkout-flow",
          model: "select-table",
          text: buildTableSelectionPrompt(event, { ...chosenTier, price: pr.effectivePrice }, candidateTables, lang),
        };
      }

      // Event without floorplan
      state.guestsCount = chosenTier.maxGuests || 5;
      state.totalAmount = pr.effectivePrice;
      state.step = "collect_guest_info";
      return {
        handled: true,
        nextCheckoutState: state,
        provider: "checkout-flow",
        model: "collect-guest-info",
        text: buildGuestInfoPrompt(state, event, lang),
      };
    }

    // Pass tier -> check if quantity was already provided (e.g. "quiero 3 accesos general")
    const qtyAlready = parseQuantityFromText(trimmed, state.maxGuests);
    if (qtyAlready && qtyAlready >= 1 && qtyAlready <= state.maxGuests && !/^(a|b|c|200)$/i.test(norm)) {
      state.guestsCount = qtyAlready;
      state.totalAmount = state.unitPrice * qtyAlready;
      state.step = "collect_guest_info";
      return {
        handled: true,
        nextCheckoutState: state,
        provider: "checkout-flow",
        model: "collect-guest-info",
        text: buildGuestInfoPrompt(state, event, lang),
      };
    }

    state.step = "select_quantity";
    return {
      handled: true,
      nextCheckoutState: state,
      provider: "checkout-flow",
      model: "select-quantity",
      text:
        lang === "en"
          ? [
              `🎟️ *${chosenTier.name}* — ${formatMoney(pr.effectivePrice, state.currency)} per person.\nHow many passes do you need? *(Reply a number from 1 to ${state.maxGuests})*`,
            ]
          : [
              `🎟️ *${chosenTier.name}* — ${formatMoney(pr.effectivePrice, state.currency)} por persona.\n¿Cuántos accesos necesitas? *(Responde un número del 1 al ${state.maxGuests})*`,
            ],
    };
  }

  // ---------------------------------------------------------------------------
  // STEP 2A: SELECT PASS QUANTITY
  // ---------------------------------------------------------------------------
  if (state.step === "select_quantity") {
    const qty = parseQuantityFromText(trimmed, state.maxGuests || 6);
    if (!qty || qty < 1 || qty > (state.maxGuests || 6)) {
      return {
        handled: true,
        nextCheckoutState: state,
        provider: "checkout-flow",
        model: "reprompt-quantity",
        text: [
          `Indícame un número entre *1* y *${state.maxGuests || 6}* para calcular tu total exacto *(ej. escribe "2")*.`,
        ],
      };
    }

    state.guestsCount = qty;
    state.totalAmount = state.unitPrice * qty;
    state.step = "collect_guest_info";
    return {
      handled: true,
      nextCheckoutState: state,
      provider: "checkout-flow",
      model: "collect-guest-info",
      text: buildGuestInfoPrompt(state, event, lang),
    };
  }

  // ---------------------------------------------------------------------------
  // STEP 2B: SELECT SPECIFIC TABLE
  // ---------------------------------------------------------------------------
  if (state.step === "select_table") {
    const allowedTables = tablesInfo.available.filter(
      (t) => !state.candidateTableIds?.length || state.candidateTableIds.includes(t.id)
    );
    let chosenTable = null;

    if (/\b(cualquiera|la\s*que\s*sea|primera|la\s*mejor|any|first)\b/i.test(norm)) {
      chosenTable = allowedTables[0] || tablesInfo.available[0];
    } else {
      const specific = findSpecificTableMention(trimmed, tablesInfo);
      if (specific) {
        if (!specific.isAvailable) {
          return {
            handled: true,
            nextCheckoutState: state,
            provider: "checkout-flow",
            model: "table-unavailable",
            text: [
              `*${specific.table.label}* ya está apartada. Las mesas libres ahorita son: ${allowedTables
                .map((t) => `*${t.label}*`)
                .join(", ")}. ¿Cuál prefieres?`,
            ],
          };
        }
        chosenTable = specific.table;
      } else {
        // Match bare number like "3" -> "Mesa 3" or "VIP 3" within allowedTables
        const num = parseQuantityFromText(trimmed, 20);
        if (num) {
          chosenTable = allowedTables.find((t) => new RegExp(`\\b${num}\\b`).test(t.label));
        }
      }
    }

    if (!chosenTable) {
      return {
        handled: true,
        nextCheckoutState: state,
        provider: "checkout-flow",
        model: "reprompt-table",
        text: [
          `Por favor indícame el nombre de una mesa libre (${allowedTables
            .map((t) => `*${t.label}*`)
            .join(", ")}) o escribe *"cualquiera"*.`,
        ],
      };
    }

    state.tableId = chosenTable.id;
    state.tableLabel = `${chosenTable.label}${chosenTable.zone ? ` · ${chosenTable.zone}` : ""}`;
    state.guestsCount = chosenTable.seats || 5;
    state.unitPrice = Number(chosenTable.price || state.unitPrice);
    state.totalAmount = state.unitPrice;
    state.packageOptions = chosenTable.packageOptions || [];

    if (state.packageOptions.length > 0) {
      state.step = "select_package";
      return {
        handled: true,
        nextCheckoutState: state,
        provider: "checkout-flow",
        model: "select-package",
        text: buildPackageSelectionPrompt(chosenTable, lang),
      };
    }

    state.step = "collect_guest_info";
    return {
      handled: true,
      nextCheckoutState: state,
      provider: "checkout-flow",
      model: "collect-guest-info",
      text: buildGuestInfoPrompt(state, event, lang),
    };
  }

  // ---------------------------------------------------------------------------
  // STEP 2C: SELECT BOTTLE PACKAGE FOR TABLE
  // ---------------------------------------------------------------------------
  if (state.step === "select_package") {
    const pkgs = state.packageOptions || [];
    let chosenPkg = null;

    const num = parseQuantityFromText(trimmed, pkgs.length);
    if (num && num >= 1 && num <= pkgs.length) {
      chosenPkg = pkgs[num - 1];
    } else {
      // Try keyword match (whisky, tequila, dobel, black label, clasicas, ron, vodka)
      for (const p of pkgs) {
        const pNorm = normalizeText(p);
        if (
          (norm.includes("dobel") || norm.includes("tequila")) &&
          pNorm.includes("tequila") &&
          !(norm.includes("whisky") || norm.includes("black"))
        ) {
          if (!pNorm.includes("whisky")) {
            chosenPkg = p;
            break;
          }
        }
        if ((norm.includes("whisky") || norm.includes("black")) && (norm.includes("tequila") || norm.includes("dobel"))) {
          if (pNorm.includes("whisky") && pNorm.includes("tequila")) {
            chosenPkg = p;
            break;
          }
        }
        if ((norm.includes("whisky") || norm.includes("black")) && pNorm.includes("whisky") && !pNorm.includes("tequila")) {
          chosenPkg = p;
          break;
        }
        if ((norm.includes("clasica") || norm.includes("ron") || norm.includes("vodka")) && pNorm.includes("clasica")) {
          chosenPkg = p;
          break;
        }
      }
    }

    if (!chosenPkg) {
      const numbered = pkgs.map((p, idx) => `*${idx + 1}.* ${p}`).join("\n");
      return {
        handled: true,
        nextCheckoutState: state,
        provider: "checkout-flow",
        model: "reprompt-package",
        text: [`Elige el número de tu paquete de botellas *(1 al ${pkgs.length})*:\n\n${numbered}`],
      };
    }

    state.tablePackage = chosenPkg;
    state.step = "collect_guest_info";
    return {
      handled: true,
      nextCheckoutState: state,
      provider: "checkout-flow",
      model: "collect-guest-info",
      text: buildGuestInfoPrompt(state, event, lang),
    };
  }

  // ---------------------------------------------------------------------------
  // STEP 3: COLLECT NAME & EMAIL -> CREATE RESERVATION -> SEND TOTAL + SPEI + CLABE
  // ---------------------------------------------------------------------------
  if (state.step === "collect_guest_info") {
    const parsed = parseNameAndEmail(trimmed);

    if (!state.fullName && parsed.name) {
      state.fullName = parsed.name;
    }
    if (!state.email && parsed.email) {
      state.email = parsed.email;
    }
    if (!state.email && parsed.declinedEmail) {
      const digits10 = String(senderPhone || "").replace(/\D/g, "").slice(-10) || "invitado";
      state.email = `wa-${digits10}@whatsapp.experiencesafely.com`;
    }

    if (!state.fullName) {
      return {
        handled: true,
        nextCheckoutState: state,
        provider: "checkout-flow",
        model: "reprompt-name",
        text: [
          `Compárteme tu *nombre completo* y *correo* para registrar tu reserva _(ej. Carlos Méndez, carlos@gmail.com)_.`,
        ],
      };
    }

    if (!state.email) {
      return {
        handled: true,
        nextCheckoutState: state,
        provider: "checkout-flow",
        model: "ask-email",
        text: buildGuestInfoPrompt(state, event, lang),
      };
    }

    // Submit real registration!
    const result = await submitWhatsAppRegistration(event, state, senderPhone, apiBase, config);

    if (!result.ok && result.conflict) {
      const freshEvents = await fetchLiveEvents({ force: true, apiBase, onLog: config.onLog });
      const freshEvent = freshEvents.find((e) => e.slug === event.slug) || event;
      const freshTables = getLiveTablesSummary(freshEvent, localReservedIds);
      return {
        handled: true,
        nextCheckoutState: {
          ...state,
          step: "select_table",
          tableId: "",
          tableLabel: "",
          candidateTableIds: freshTables.available.map((t) => t.id),
        },
        provider: "checkout-flow",
        model: "table-conflict",
        text: [
          `¡Ups! Justo alguien apartó esa mesa hace un momento. Las mesas disponibles ahorita son: ${freshTables.available
            .map((t) => `*${t.label}* ($${t.price.toLocaleString("es-MX")})`)
            .join(", ")}. ¿Cuál elegimos para tu grupo?`,
        ],
      };
    }

    const confirmation = buildPaymentCheckoutConfirmation(event, result.registration, state, lang, apiBase);
    return {
      handled: true,
      nextCheckoutState: null, // Checkout completed!
      lastReservation: result.registration,
      provider: "checkout-flow",
      model: `checkout-complete-${result.source}`,
      text: confirmation.text,
      extraMessages: confirmation.extraMessages,
    };
  }

  return { handled: false };
}

// -----------------------------------------------------------------------------
// 6. LIVE CONTEXT BLOCK & SYSTEM PROMPT FOR IVÁN (GEMINI / GROQ)
// -----------------------------------------------------------------------------
function buildLiveEventContextBlock(targetEvent, allEvents, apiBase, localReservedIds) {
  const url = getEventPublicUrl(targetEvent, apiBase);
  const tierUsage = targetEvent?.stats?.tierUsage || {};
  const tablesInfo = getLiveTablesSummary(targetEvent, localReservedIds);
  const payMethods = getActivePaymentMethodsSummary(targetEvent, "es");

  const tierLines = (targetEvent.tiers || []).map((t) => {
    const used = Number(tierUsage[t.id] || 0);
    const pr = resolveTierLivePricing(t, used);
    const phaseTag = pr.activePhaseName
      ? ` [FASE ACTIVA: ${pr.activePhaseName}${pr.remainingInPhase !== null ? `, quedan ${pr.remainingInPhase}` : ""}]`
      : "";
    const perks = Array.isArray(t.perks) && t.perks.length ? ` | Incluye: ${t.perks.join(", ")}` : "";
    return `- ${t.name}: ${formatMoney(pr.effectivePrice, t.currency || "MXN")}${phaseTag} (Máx ${t.maxGuests || 5} pax)${perks}`;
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

  return [
    `=== EVENTO PRINCIPAL EN VIVO (Experience Safely Events) ===`,
    `Nombre: ${targetEvent.title}`,
    targetEvent.subtitle ? `Temática: ${targetEvent.subtitle}` : "",
    `Fecha: ${formatEventDate(targetEvent.eventDate, "es")} (${targetEvent.eventDate})`,
    `Horario: ${targetEvent.startTime || "Por confirmar"}${targetEvent.endTime ? ` a ${targetEvent.endTime}` : ""}`,
    `Lugar: ${targetEvent.venueName} — ${targetEvent.venueAddress}, ${targetEvent.city}`,
    targetEvent.mapsUrl ? `Google Maps: ${targetEvent.mapsUrl}` : "",
    `Dress Code: ${targetEvent.dressCode || "Elegante / Casual chic"}`,
    `Restricción: ${targetEvent.ageRestriction || "18+"}`,
    `Link oficial del croquis/evento: ${url}`,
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
    targetEvent.refundPolicyText ? `Política de devoluciones: ${targetEvent.refundPolicyText}` : "",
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
Tu misión es dar información exacta en tiempo real sobre el evento y ayudar a los invitados a reservar directo aquí en WhatsApp (o en el croquis web).

REGLAS DE ORO (ESTRICTAS):
1. ${langRule}
2. FORMATO WHATSAPP: Respuestas cortas y claras (máximo 5 a 8 líneas, usando negritas con *un asterisco*, NO doble asterisco **).
3. CERO INVENTOS: Usa ÚNICAMENTE los datos reales del bloque "EVENTO PRINCIPAL EN VIVO". NUNCA inventes precios, mesas, horarios, DJs ni cuentas bancarias.
4. FLUJO DE RESERVA: Invítales a responder *5* (o decirte qué acceso/mesa quieren, ej. "Quiero 2 accesos general" o "Quiero Mesa 1") para calcular su total y enviarles los datos de pago aquí mismo, o entrar al croquis web: ${eventUrl}
5. SI ENVÍAN UN COMPROBANTE DE PAGO O FOTO: Agradece y confirma que el equipo concierge validará su comprobante en breve para aprobar su lugar y enviarles su Pase QR por este mismo WhatsApp.
6. NUNCA menciones a Sofía, Innocentia Tech, desarrollo de páginas web ni programación.
7. FORMATO DE SALIDA: Responde ÚNICAMENTE con un JSON válido:
{
  "text": ["Bloque principal corto y claro...", "Cierre breve con llamada a la acción de 1 línea"]
}

${eventContextBlock}`;
}

// -----------------------------------------------------------------------------
// 7. DETERMINISTIC LIVE HANDLERS
// -----------------------------------------------------------------------------
function formatQuickInfoMessage(event, lang, apiBase, topic = "welcome", localReservedIds = new Set()) {
  const url = getEventPublicUrl(event, apiBase);
  const tierUsage = event?.stats?.tierUsage || {};
  const tablesInfo = getLiveTablesSummary(event, localReservedIds);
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
          `Thanks for sharing your payment receipt! ✅ I've logged it for our *${event.title}* concierge team.`,
          `A team member will verify it shortly and send your approved *QR Pass* right here on WhatsApp. If you have your reservation name or folio, feel free to share it.`,
        ]
      : [
          `¡Recibido! 🙌 Gracias por enviar tu comprobante para *${event.title}*.`,
          `Nuestro equipo concierge lo validará en breve para confirmar tu lugar y enviarte tu *Pase QR oficial* por este mismo WhatsApp. Si aún no nos pasaste tu nombre o folio, compártemelo por aquí.`,
        ];
  }

  if (topic === "door_note") {
    return lang === "en"
      ? [
          `Got it! ✅ We noted *Pay at the door (cash or card)* for your individual passes. Our concierge team will confirm your invitation and send your *QR Pass* right here.`,
        ]
      : [
          `¡Perfecto! ✅ Dejamos anotado *pago en puerta (efectivo o tarjeta)* para tus accesos individuales. En breve nuestro equipo valida tu solicitud y te enviamos tu *Pase QR* por aquí mismo.`,
        ];
  }

  if (topic === "human") {
    return lang === "en"
      ? [
          `Of course! 👤 I'm notifying a human concierge from *Experience Safely Events* to assist you directly in this chat.`,
          `While they join, you can also review the live table map here:\n👉 ${url}`,
        ]
      : [
          `¡Claro que sí! 👤 En un momento un concierge de nuestro equipo te atiende personalmente por este mismo chat.`,
          `Mientras tanto, si gustas ver el croquis del lugar, aquí tienes el acceso directo:\n👉 ${url}`,
        ];
  }

  if (topic === "prices") {
    return lang === "en"
      ? [
          `🎟️ *Passes & Live Pricing — ${event.title}*\n\n${tierLines.join("\n")}`,
          `Want to reserve right here on WhatsApp and get your total + payment details? Reply *5* (or tell me e.g. _"2 General passes"_ or _"VIP 1"_).\nOr view the venue map: ${url}`,
        ]
      : [
          `🎟️ *Accesos y precios vigentes — ${event.title}*\n\n${tierLines.join("\n")}`,
          `¿Quieres apartar aquí mismo por WhatsApp para pasarte tu *total y datos de pago*? Responde *5* (o dime directo ej. _"2 accesos general"_ o _"Mesa 1"_).\nTambién puedes ver el croquis en: ${url}`,
        ];
  }

  if (topic === "tables") {
    if (!tablesInfo.enabled) {
      return lang === "en"
        ? [
            `🍾 *Tables & VIP Options — ${event.title}*\n\n${tierLines.join("\n")}`,
            `Reply *5* to reserve right here and receive your total + payment details.`,
          ]
        : [
            `🍾 *Mesas y accesos — ${event.title}*\n\n${tierLines.join("\n")}`,
            `Responde *5* para reservar aquí mismo y enviarte tu total + datos de pago.`,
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
          `To hold your table right here and get your total + SPEI payment info, tell me which table you want *(e.g. "I want VIP 1" or "I want Mesa 3")* — or see the map: ${url}`,
        ]
      : [
          `🗺️ *Mesas disponibles en vivo — ${event.title}*\n_(${tablesInfo.available.length} de ${tablesInfo.total} mesas libres ahora)_\n\n${
            groupBlocks.length
              ? groupBlocks.join("\n\n")
              : "Actualmente todas las mesas están apartadas o reservadas."
          }`,
          `Para apartar tu mesa aquí mismo y pasarte tu *total y datos de pago*, dime cuál prefieres *(ej. "Quiero VIP 1" o "Quiero Mesa 3")* — o revisa el croquis visual: ${url}`,
        ];
  }

  if (topic === "location") {
    return lang === "en"
      ? [
          `📍 *Venue, Schedule & Lineup — ${event.title}*\n\n📅 *Date:* ${dateLabel}\n⏰ *Time:* ${event.startTime}${event.endTime ? ` – ${event.endTime}` : ""}\n🏛️ *Venue:* ${event.venueName}\n🗺️ ${event.venueAddress}, ${event.city}${event.mapsUrl ? `\n📌 Maps: ${event.mapsUrl}` : ""}\n👗 *Dress code:* ${event.dressCode || "All Black / Cinematic Chic"}\n🔞 *Access:* ${event.ageRestriction || "18+"}${lineupText ? `\n\n*Lineup:*\n${lineupText}` : ""}`,
          `Ready to reserve? Reply *5* to get your total & payment info right here, or open: ${url}`,
        ]
      : [
          `📍 *Ubicación, horario y lineup — ${event.title}*\n\n📅 *Fecha:* ${dateLabel}\n⏰ *Horario:* ${event.startTime}${event.endTime ? ` – ${event.endTime}` : ""}\n🏛️ *Lugar:* ${event.venueName}\n🗺️ ${event.venueAddress}, ${event.city}${event.mapsUrl ? `\n📌 Maps: ${event.mapsUrl}` : ""}\n👗 *Dress code:* ${event.dressCode || "All Black / Cinematic Chic"}\n🔞 *Acceso:* ${event.ageRestriction || "18+"}${lineupText ? `\n\n*Lineup:*\n${lineupText}` : ""}`,
          `¿Listo para apartar? Responde *5* para reservar aquí mismo (te paso total y datos de pago) o entra a: ${url}`,
        ];
  }

  if (topic === "payments") {
    return lang === "en"
      ? [
          `💳 *Payment Methods & Policies — ${event.title}*\n\n${payMethods.map((m) => `• ${m}`).join("\n")}${event.refundPolicyText ? `\n\n📋 *Policy:* ${event.refundPolicyText}` : ""}`,
          `Want me to register your spot now and send your exact *total + copyable CLABE*? Reply *5*!`,
        ]
      : [
          `💳 *Métodos de pago y políticas — ${event.title}*\n\n${payMethods.map((m) => `• ${m}`).join("\n")}${event.refundPolicyText ? `\n\n📋 *Políticas:* ${event.refundPolicyText}` : ""}`,
          `¿Quieres que registremos tu reserva ahora mismo aquí y te pase tu *folio, total exacto y CLABE lista para copiar*? Responde *5* (o dime qué acceso/mesa quieres).`,
        ];
  }

  return lang === "en"
    ? [
        `Hey! 👋 I'm *Iván*, your concierge for *${event.title}*.\n\n📅 *${dateLabel}* · ${event.startTime}\n📍 *${event.venueName}* (${event.city})${
          event.lineup?.length ? `\n🎧 ${event.lineup.map((d) => d.name).join(" · ")}` : ""
        }\n\nYou can reserve right here on WhatsApp or view the live venue map:\n👉 ${url}`,
        `How can I help you? *(Reply with a number or ask me anything)*:\n1️⃣ Passes & live prices\n2️⃣ Available tables & bottle packages\n3️⃣ Venue, schedule, lineup & dress code\n4️⃣ Payment methods & policies\n5️⃣ *Reserve now here* _(total & payment details)_\n6️⃣ Talk to a human concierge`,
      ]
    : [
        `¡Hola! Qué gusto saludarte 👋 Soy *Iván*, tu concierge de *Experience Safely Events*.\n\n🎬 *${event.title}*\n📅 *${dateLabel}* · ${event.startTime}\n📍 *${event.venueName}* (${event.city})${
          event.lineup?.length ? `\n🎧 ${event.lineup.map((d) => d.name).join(" · ")}` : ""
        }\n\nPuedes reservar directo aquí por WhatsApp o ver el croquis en vivo en:\n👉 ${url}`,
        `¿Qué información te gustaría revisar? *(Responde con el número o pregúntame directo)*:\n1️⃣ Precios y accesos vigentes\n2️⃣ Mesas disponibles y paquetes de botellas\n3️⃣ Ubicación, horario, lineup y dress code\n4️⃣ Métodos de pago y políticas\n5️⃣ *Reservar ahora aquí* _(calculo tu total y datos de pago)_\n6️⃣ Hablar con un concierge humano`,
      ];
}

// -----------------------------------------------------------------------------
// 8. AI PROVIDERS: GOOGLE GEMINI (IVÁN PRIMARY) + GROQ (FAILOVER)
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
// 9. MAIN ENTRYPOINT
// -----------------------------------------------------------------------------
export async function generateIvanEventReply(
  { message, history = [], hasImage = false, hasDocument = false, checkoutState = null, senderPhone = "" },
  config = {}
) {
  const apiBase = (config.apiBase || DEFAULT_API_BASE).replace(/\/+$/, "");
  const trimmed = String(message || "").trim();
  const lower = trimmed.toLowerCase();
  const lang = detectEventLanguage(trimmed);

  const allEvents = await fetchLiveEvents({ apiBase, onLog: config.onLog });
  const targetEvent = matchTargetEvent(trimmed, history, allEvents);
  const eventUrl = getEventPublicUrl(targetEvent, apiBase);
  const localReservedIds = config.getLocalReservedTableIds?.(targetEvent.slug) || new Set();

  // 1. Payment receipt / image / document handling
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
      nextCheckoutState: null,
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "receipt", localReservedIds),
    };
  }

  // 2. Pay at door confirmation after individual pass checkout
  if (/^pago\s+en\s+puerta|pay\s+at\s+door/i.test(lower) && !checkoutState) {
    return {
      speaker: "IVÁN",
      lang,
      eventSlug: targetEvent.slug,
      eventTitle: targetEvent.title,
      provider: "instant-rule",
      model: "door-payment-note",
      nextCheckoutState: null,
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "door_note", localReservedIds),
    };
  }

  // 3. Explicit human handoff request (option 6 or asking for human)
  if (/^6(\D|$)|\b(humano|persona|asesor|concierge humano|hablar con alguien|agente)\b/i.test(lower)) {
    return {
      speaker: "IVÁN",
      lang,
      eventSlug: targetEvent.slug,
      eventTitle: targetEvent.title,
      provider: "instant-rule",
      model: "human-handoff",
      requestHuman: true,
      nextCheckoutState: null,
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "human", localReservedIds),
    };
  }

  // 4. First-turn standard greeting/CinemaBeat website click (before checkout intercept so "Hola, quiero solicitar una invitación y reservar para CinemaBeat el 26 de diciembre." shows the crisp welcome menu!)
  const isFirstTurn = history.length === 0 && !checkoutState;
  const isStandardGreetingOrInvite =
    (!checkoutState &&
      /^(hola|buen[ao]s(\s*(d[ií]as|tardes|noches))?|hey|hi|hello|info|informaci[oó]n|men[uú])[.!?\s]*$/i.test(
        lower
      )) ||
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
      nextCheckoutState: null,
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "welcome", localReservedIds),
    };
  }

  // 5. Guided WhatsApp Checkout & Live Payment Flow (active state OR new checkout trigger)
  const checkoutRes = await handleGuidedCheckout({
    message: trimmed,
    event: targetEvent,
    lang,
    checkoutState,
    senderPhone,
    apiBase,
    config,
  });

  if (checkoutRes.handled) {
    return {
      speaker: "IVÁN",
      lang,
      eventSlug: targetEvent.slug,
      eventTitle: targetEvent.title,
      provider: checkoutRes.provider,
      model: checkoutRes.model,
      nextCheckoutState: checkoutRes.nextCheckoutState,
      lastReservation: checkoutRes.lastReservation || null,
      extraMessages: checkoutRes.extraMessages || [],
      text: checkoutRes.text,
    };
  }

  // 6. Instant numbered menu shortcuts (1, 2, 3, 4)
  if (/^1(\D|$)/.test(lower) && trimmed.length < 25) {
    return {
      speaker: "IVÁN",
      lang,
      eventSlug: targetEvent.slug,
      eventTitle: targetEvent.title,
      provider: "instant-rule",
      model: "menu-prices",
      nextCheckoutState: null,
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "prices", localReservedIds),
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
      nextCheckoutState: null,
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "tables", localReservedIds),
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
      nextCheckoutState: null,
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "location", localReservedIds),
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
      nextCheckoutState: null,
      text: formatQuickInfoMessage(targetEvent, lang, apiBase, "payments", localReservedIds),
    };
  }

  // 7. AI-powered natural reply (Google Gemini primary -> Groq failover) grounded in live DB data
  const hasAnyAIKey = Boolean(
    config.geminiApiKey || process.env.GEMINI_API_KEY || config.groqApiKey || process.env.GROQ_API_KEY
  );

  if (hasAnyAIKey) {
    const contextBlock = buildLiveEventContextBlock(targetEvent, allEvents, apiBase, localReservedIds);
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
        nextCheckoutState: null,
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
        nextCheckoutState: null,
        text: groqReply.text,
      };
    }
  }

  // 8. Smart deterministic fallback
  let topic = "welcome";
  if (/mesa|mesas|vip|botella|botellas|croquis|mapa|paquete|whisky|tequila|ron|vodka|table|bottle/i.test(lower)) {
    topic = "tables";
  } else if (/precio|precios|costo|cu[aá]nto|cover|boleto|boletos|entrada|preventa|fase|tier|price|cost|ticket/i.test(lower)) {
    topic = "prices";
  } else if (/d[oó]nde|ubicaci[oó]n|direcci[oó]n|maps|lugar|casona|hora|horario|lineup|dj|dohko|tribi|dress|ropa|vestimenta|edad|where|address|location|time/i.test(lower)) {
    topic = "location";
  } else if (/pago|pagar|transferencia|spei|clabe|oxxo|tarjeta|efectivo|reembolso|cancelaci[oó]n|pol[ií]tica|pay|payment|refund/i.test(lower)) {
    topic = "payments";
  }

  return {
    speaker: "IVÁN",
    lang,
    eventSlug: targetEvent.slug,
    eventTitle: targetEvent.title,
    provider: "live-fallback",
    model: `deterministic-${topic}`,
    nextCheckoutState: null,
    text: formatQuickInfoMessage(targetEvent, lang, apiBase, topic, localReservedIds),
  };
}
