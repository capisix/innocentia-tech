// =============================================================================
// EXPERIENCE SAFELY — SELF-HOSTED EVENTS PLATFORM BACKEND (ON RAILWAY VOLUME)
// Atomic JSON persistence on Railway's mounted /app/.whatsapp_auth volume.
// Drop-in replacement for Netlify Functions + Postgres with zero cold starts.
// =============================================================================

import fs from "fs";
import path from "path";
import crypto from "crypto";

const DEFAULT_TZ_OFFSET = "-06:00";

function getOrganizerSecret() {
  return process.env.EVENTS_ORGANIZER_KEY || process.env.BOT_ADMIN_KEY || "nohayimposible2026";
}

function isOrganizerAuthorized(req) {
  const key = String(req.headers["x-organizer-key"] || req.headers["x-bot-key"] || "");
  return Boolean(key && key === getOrganizerSecret());
}

function generateId(prefix) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function generatePassCode(slug) {
  const cleanPrefix = String(slug || "ES")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 2)
    .padEnd(2, "E");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(6);
  let partA = "";
  let partB = "";
  for (let i = 0; i < 4; i++) partA += alphabet[bytes[i] % alphabet.length];
  for (let i = 4; i < 6; i++) partB += alphabet[bytes[i] % alphabet.length];
  return `${cleanPrefix}-${partA}-${partB}`;
}

function sanitizeSlug(input) {
  return String(input || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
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

function normalizePhaseEndsAt(dateStr) {
  if (!dateStr) return "";
  const raw = String(dateStr).trim();
  if (!raw) return "";
  if (/[zZ]$|[+-]\d{2}:\d{2}$/.test(raw)) return raw;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return `${raw}T23:59:59${DEFAULT_TZ_OFFSET}`;
  const withSec = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw) ? `${raw}:59` : raw;
  return `${withSec}${DEFAULT_TZ_OFFSET}`;
}

function normalizePricePhases(phases) {
  if (!Array.isArray(phases)) return [];
  return phases
    .filter((p) => p && typeof p === "object")
    .map((p, idx) => {
      const rawType = String(p.triggerType || "");
      const maxUnitsRaw = Number(p.maxUnits || 0);
      const endsAtRaw = String(p.endsAt || "").trim();
      const triggerType =
        rawType === "quantity" || rawType === "date" || rawType === "both"
          ? rawType
          : maxUnitsRaw > 0 && endsAtRaw
          ? "both"
          : endsAtRaw
          ? "date"
          : "quantity";
      return {
        id: String(p.id || `phase-${idx + 1}`).trim(),
        name: String(p.name || `Preventa Fase ${idx + 1}`).trim(),
        price: Math.max(0, Number(p.price || 0)),
        triggerType,
        maxUnits: triggerType === "date" ? 0 : Math.max(0, Math.floor(maxUnitsRaw)),
        endsAt: triggerType === "quantity" ? "" : normalizePhaseEndsAt(endsAtRaw),
      };
    });
}

function sanitizeTiersList(tiers) {
  if (!Array.isArray(tiers)) return [];
  return tiers
    .filter((t) => t && typeof t === "object")
    .map((t, idx) => ({
      id: String(t.id || `tier-${idx + 1}`).trim(),
      name: String(t.name || `Acceso ${idx + 1}`).trim(),
      description: String(t.description || ""),
      price: Math.max(0, Number(t.price || 0)),
      currency: String(t.currency || "MXN"),
      type: t.type === "table" ? "table" : "pass",
      maxGuests: Math.max(1, Number(t.maxGuests || 4)),
      capacity: Math.max(0, Number(t.capacity || 0)),
      perks: Array.isArray(t.perks)
        ? t.perks.map((p) => String(p).trim()).filter(Boolean)
        : [],
      pricePhases: normalizePricePhases(t.pricePhases),
      paymentLink: String(t.paymentLink || "").trim(),
    }));
}

function resolveTierPricing(tier, soldUnits = 0, nowMs = Date.now()) {
  const basePrice = Math.max(0, Number(tier?.price || 0));
  const sold = Math.max(0, Number(soldUnits || 0));
  const phases = normalizePricePhases(tier?.pricePhases);

  if (phases.length === 0) {
    return {
      hasPhases: false,
      activePhase: null,
      effectivePrice: basePrice,
      basePrice,
      recordedTierName: tier.name,
    };
  }

  let cumulativeCap = 0;
  for (const phase of phases) {
    const usesQty = (phase.triggerType === "quantity" || phase.triggerType === "both") && phase.maxUnits > 0;
    const usesDate = (phase.triggerType === "date" || phase.triggerType === "both") && Boolean(phase.endsAt);
    if (usesQty) cumulativeCap += phase.maxUnits;
    const phaseCumulativeCap = usesQty ? cumulativeCap : null;
    const endsAtMs = usesDate ? parsePhaseDateMs(phase.endsAt) : null;
    const closedByQty = phaseCumulativeCap !== null && sold >= phaseCumulativeCap;
    const closedByDate = endsAtMs !== null && nowMs >= endsAtMs;
    if (!closedByQty && !closedByDate) {
      return {
        hasPhases: true,
        activePhase: phase,
        effectivePrice: phase.price,
        basePrice,
        recordedTierName: `${tier.name} (${phase.name})`,
      };
    }
  }

  return {
    hasPhases: true,
    activePhase: null,
    effectivePrice: basePrice,
    basePrice,
    recordedTierName: tier.name,
  };
}

const VIP_PACKAGES = [
  "2 Whisky Black Label + 1 servicio + 5 covers",
  "2 Tequila Maestro Dobel Diamante + 1 servicio + 5 covers",
  "1 Whisky Black Label + 1 Tequila Maestro Dobel + 1 servicio + 5 covers",
  "3 Botellas Clásicas a elegir (Ron Bacardí / Vodka Stolichnaya) + 1 servicio + 5 covers",
];

const GENERAL_TABLE_PACKAGES = [
  "1 Whisky Black Label + 1 servicio + 5 covers",
  "1 Tequila Maestro Dobel Diamante + 1 servicio + 5 covers",
  "2 Botellas Clásicas a elegir (Ron Bacardí / Vodka Stolichnaya) + 1 servicio + 5 covers",
];

const SEED_CINEMABEAT_EVENT = {
  id: "evt-cinemabeat-2026",
  slug: "cinemabeat",
  title: "CINEMABEAT | CINEMATIC NIGHT",
  subtitle: "Películas famosas que nos dejaron un mensaje",
  description:
    "Ya podemos revelar la temática: películas famosas que nos dejaron un mensaje. Esas historias que seguimos pensando mucho después de que terminan los créditos serán el punto de partida de una noche de música electrónica en Mérida.\n\nEn la cabina se reúnen tres íconos de la escena electrónica de la ciudad: Dohko, Kπ Six y Tribi Tarab.",
  themeQuestion: "¿Qué película te dejó un mensaje que todavía llevas contigo?",
  eventDate: "2026-12-26",
  startTime: "10:00 PM",
  endTime: "04:00 AM",
  venueName: "Casona Montejo",
  venueAddress: "C. 56, manzana núm. 483 entre 41 y 39, Paseo Montejo",
  city: "Mérida, Yucatán",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Casona+Montejo+Calle+56+Paseo+Montejo+Merida+Yucatan",
  flyerUrl: "/images/events/cinemabeat-flyer.jpg",
  ticketBannerUrl: "/images/events/cinemabeat-flyer.jpg",
  drinkMenuUrl: "/images/events/cinemabeat-menu.jpg",
  accentColor: "#C41E2E",
  accessMode: "private_approval",
  inviteCodes: ["CINEMAVIP", "DOHKO", "KPISIX", "TRIBI"],
  capacity: 180,
  lineup: [
    { name: "Tribi Tarab", role: "Opening Icon · Deep & Progressive", setTime: "10:00 PM – 12:00 AM" },
    { name: "Kπ Six", role: "Headliner · Cinematic Electronic", setTime: "12:00 AM – 02:00 AM" },
    { name: "Dohko", role: "Closing Icon · Melodic & Indie Dance", setTime: "02:00 AM – 04:00 AM" },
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
      perks: ["Acceso verificado con Pase QR", "Experiencia audiovisual temática", "Pago en puerta o transferencia"],
      pricePhases: [],
      paymentLink: "",
    },
    {
      id: "mesa-general",
      name: "Preventa Mesa Pista / Lateral (5 personas)",
      description: "Elige tu mesa en el croquis. Incluye 1 botella Premium o 2 Clásicas + 1 servicio + 5 covers.",
      price: 4000,
      currency: "MXN",
      type: "table",
      maxGuests: 5,
      capacity: 8,
      perks: [
        "Ubicación elegible en croquis",
        "1 botella Premium (Black Label / Dobel) o 2 Clásicas (Bacardí / Stolichnaya)",
        "1 servicio incluido + 5 covers",
      ],
      pricePhases: [],
      paymentLink: "",
    },
    {
      id: "mesa-vip-booth",
      name: "Preventa Mesa VIP · DJ Booth (5 personas)",
      description: "Mesas detrás y pegadas al DJ Booth. Incluye 2 botellas Premium o 3 Clásicas + 1 servicio + 5 covers.",
      price: 6000,
      currency: "MXN",
      type: "table",
      maxGuests: 5,
      capacity: 4,
      perks: [
        "Zona exclusiva detrás / junto a Cabina DJ",
        "2 botellas Premium (Whisky Black Label / Tequila Maestro Dobel) o 3 Clásicas (Bacardí / Stolichnaya)",
        "1 servicio incluido + 5 covers",
      ],
      pricePhases: [],
      paymentLink: "",
    },
  ],
  dressCode: "All Black / Cinematic Chic",
  ageRestriction: "18+ · Evento Privado",
  whatsappContact: "529601771556",
  paymentInstructions:
    "Al aprobarse tu invitación recibirás tu Pase QR personal por WhatsApp y correo. Mesas requieren pago anticipado; accesos individuales aceptan transferencia previa o pago en puerta.",
  paymentConfig: {
    door: {
      enabled: true,
      allowForTables: false,
      label: "Pago en puerta (Efectivo / Tarjeta)",
      note: "Puedes liquidar tu cover individual al llegar a Casona Montejo (mesas requieren pago anticipado).",
    },
    spei: {
      enabled: true,
      bank: "Oxxo (Spin by OXXO / STP)",
      holder: "Iván Castillo",
      clabe: "728969000106972400",
      account: "",
      referenceHint: "CINEMABEAT + Tu Nombre",
      note: "Realiza tu transferencia SPEI y envía la captura de tu comprobante al WhatsApp oficial del evento para validar tu Pase QR.",
    },
    oxxo: {
      enabled: false,
      cardNumber: "",
      bank: "Spin by OXXO / Banco",
      holder: "",
      paymentUrl: "",
      note: "Acude a cualquier OXXO, realiza el depósito y envía foto del ticket al WhatsApp del evento.",
    },
    whatsappCoordination: {
      enabled: true,
      label: "Coordinar pago por WhatsApp",
      note: "Nuestro equipo te comparte los datos exactos y confirma tu lugar por WhatsApp.",
    },
    whatsappCopy: {
      enabled: true,
      autoPrompt: false,
      customNumber: "",
    },
    gateways: [],
  },
  refundPolicyType: "24h",
  refundPolicyText:
    "Puedes solicitar reembolso del 100% (menos comisiones bancarias si aplican) hasta 24 horas antes del inicio del evento. Dentro de las 24 horas previas no hay devoluciones, pero puedes transferir tu pase a otro invitado.",
  termsText:
    "Acceso exclusivo 18+ con identificación oficial vigente. Dress code sugerido: All Black / Cinematic Chic. Las mesas reservadas se mantienen hasta 90 minutos después de iniciar el evento salvo aviso previo por WhatsApp.",
  floorplan: {
    enabled: true,
    orientation: "vertical",
    title: "Croquis Casona Montejo · Preventa de Mesas",
    backgroundImage: "",
    backgroundOpacity: 0.35,
    tablePresets: [
      {
        id: "preset-vip-6000",
        name: "VIP DJ Booth ($6,000)",
        zone: "VIP · DJ Booth",
        price: 6000,
        seats: 5,
        includes: "5 covers + 1 servicio + 2 botellas Premium (Whisky/Tequila) o 3 Clásicas (Ron/Vodka)",
        packageOptions: VIP_PACKAGES,
      },
      {
        id: "preset-mesa-4000",
        name: "Mesa General ($4,000)",
        zone: "Mesa Lateral / Pista",
        price: 4000,
        seats: 5,
        includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)",
        packageOptions: GENERAL_TABLE_PACKAGES,
      },
    ],
    landmarks: [
      { id: "lm-screen", label: "PANTALLA CINEMABEAT", kind: "stage", x: 50, y: 5, width: 54, height: 5 },
      { id: "lm-dj", label: "DJ BOOTH · DOHKO · Kπ SIX · TRIBI", kind: "dj", x: 50, y: 26, width: 58, height: 7 },
      { id: "lm-dance", label: "PISTA PRINCIPAL", kind: "dancefloor", x: 50, y: 60, width: 44, height: 48 },
      { id: "lm-entry", label: "ACCESO", kind: "entrance", x: 5, y: 69, width: 9, height: 12 },
      { id: "lm-bar", label: "BARRA PRINCIPAL", kind: "bar", x: 50, y: 95, width: 58, height: 6 },
    ],
    tables: [
      { id: "vip-back-1", label: "VIP 1", zone: "VIP · Detrás DJ Booth (Izq.)", seats: 5, price: 6000, shape: "square", x: 18, y: 15, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 2 botellas Premium (Whisky/Tequila) o 3 Clásicas (Ron/Vodka)", packageOptions: VIP_PACKAGES },
      { id: "vip-back-2", label: "VIP 2", zone: "VIP · Detrás DJ Booth (Der.)", seats: 5, price: 6000, shape: "square", x: 82, y: 15, blocked: false, preReserved: true, includes: "5 covers + 1 servicio + 2 botellas Premium (Whisky/Tequila) o 3 Clásicas (Ron/Vodka)", packageOptions: VIP_PACKAGES },
      { id: "vip-front-3", label: "VIP 3", zone: "VIP · Pegada al DJ Booth (Izq.)", seats: 5, price: 6000, shape: "square", x: 18, y: 37, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 2 botellas Premium (Whisky/Tequila) o 3 Clásicas (Ron/Vodka)", packageOptions: VIP_PACKAGES },
      { id: "vip-front-4", label: "VIP 4", zone: "VIP · Pegada al DJ Booth (Der.)", seats: 5, price: 6000, shape: "square", x: 82, y: 37, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 2 botellas Premium (Whisky/Tequila) o 3 Clásicas (Ron/Vodka)", packageOptions: VIP_PACKAGES },
      { id: "mesa-1", label: "Mesa 1", zone: "Lateral Izquierdo", seats: 5, price: 4000, shape: "square", x: 18, y: 49, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: GENERAL_TABLE_PACKAGES },
      { id: "mesa-2", label: "Mesa 2", zone: "Lateral Derecho", seats: 5, price: 4000, shape: "square", x: 82, y: 49, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: GENERAL_TABLE_PACKAGES },
      { id: "mesa-3", label: "Mesa 3", zone: "Lateral Izquierdo", seats: 5, price: 4000, shape: "square", x: 18, y: 61, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: GENERAL_TABLE_PACKAGES },
      { id: "mesa-4", label: "Mesa 4", zone: "Lateral Derecho", seats: 5, price: 4000, shape: "square", x: 82, y: 61, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: GENERAL_TABLE_PACKAGES },
      { id: "mesa-5", label: "Mesa 5", zone: "Zona Acceso (Izq.)", seats: 5, price: 4000, shape: "square", x: 18, y: 75, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: GENERAL_TABLE_PACKAGES },
      { id: "mesa-6", label: "Mesa 6", zone: "Lateral Derecho", seats: 5, price: 4000, shape: "square", x: 82, y: 75, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: GENERAL_TABLE_PACKAGES },
      { id: "mesa-7", label: "Mesa 7", zone: "Zona Barra (Izq.)", seats: 5, price: 4000, shape: "square", x: 18, y: 87, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: GENERAL_TABLE_PACKAGES },
      { id: "mesa-8", label: "Mesa 8", zone: "Zona Barra (Der.)", seats: 5, price: 4000, shape: "square", x: 82, y: 87, blocked: false, preReserved: false, includes: "5 covers + 1 servicio + 1 botella Premium (Whisky/Tequila) o 2 Clásicas (Ron/Vodka)", packageOptions: GENERAL_TABLE_PACKAGES },
    ],
  },
  status: "published",
  featured: true,
  doorPin: "2612",
  allowDoorSales: true,
  doorCoverPrice: 300,
  createdAt: "2026-12-21T22:35:00.000Z",
  updatedAt: "2026-12-24T06:00:00.000Z",
};

export function createEventsApiHandler({ dataDir, onLog = console.log }) {
  const dbPath = path.join(dataDir, "events-platform-db.json");
  const bakPath = path.join(dataDir, "events-platform-db.bak.json");

  function loadDb() {
    for (const candidate of [dbPath, bakPath]) {
      try {
        if (fs.existsSync(candidate)) {
          const parsed = JSON.parse(fs.readFileSync(candidate, "utf8"));
          if (parsed && Array.isArray(parsed.events) && Array.isArray(parsed.registrations)) {
            if (parsed.events.length === 0) {
              parsed.events = [structuredClone(SEED_CINEMABEAT_EVENT)];
            }
            return parsed;
          }
        }
      } catch (err) {
        onLog(`⚠️ Error leyendo ${candidate}: ${err.message}`);
      }
    }
    const fresh = {
      events: [structuredClone(SEED_CINEMABEAT_EVENT)],
      registrations: [],
    };
    saveDb(fresh);
    return fresh;
  }

  function saveDb(state) {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      const json = JSON.stringify(state, null, 2);
      const tmpPath = `${dbPath}.tmp`;
      fs.writeFileSync(tmpPath, json, "utf8");
      if (fs.existsSync(dbPath)) {
        try {
          fs.copyFileSync(dbPath, bakPath);
        } catch {}
      }
      fs.renameSync(tmpPath, dbPath);
    } catch (err) {
      onLog(`❌ Error guardando events-platform-db.json: ${err.message}`);
    }
  }

  const db = loadDb();

  function sendJson(res, data, status = 200) {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept, x-organizer-key, x-bot-key, x-door-pin",
    });
    res.end(JSON.stringify(data));
  }

  async function readJsonBody(req) {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 12_000_000) break; // Allow base64 image uploads up to ~12MB
    }
    return raw ? JSON.parse(raw) : {};
  }

  function serializeEventOut(evt, includeSecrets = false) {
    const { inviteCodes = [], doorPin = "2612", ...rest } = evt;
    return {
      ...rest,
      allowDoorSales: evt.allowDoorSales !== false,
      doorCoverPrice: Number(evt.doorCoverPrice ?? 300),
      hasInviteCodes: Array.isArray(inviteCodes) && inviteCodes.length > 0,
      ...(includeSecrets ? { inviteCodes, doorPin: String(doorPin || "2612") } : {}),
    };
  }

  function resolveDoorRole(req, evt) {
    if (isOrganizerAuthorized(req)) return "admin";
    const provided = String(req.headers["x-door-pin"] || "").trim();
    if (!provided) return null;
    if (provided === getOrganizerSecret()) return "admin";
    if (!evt) return null;
    const expected = String(evt.doorPin || "2612").trim();
    if (expected && provided === expected) return "portero";
    return null;
  }

  function computeDoorSummary(evt, isAdmin = false) {
    const regs = db.registrations.filter((r) => r.eventId === evt.id);
    const active = regs.filter((r) => r.status === "approved" || r.status === "checked_in");
    const checkedInRegs = regs.filter((r) => r.status === "checked_in");
    const approvedGuests = active.reduce((acc, r) => acc + Number(r.guestsCount || 1), 0);
    const checkedInGuests = checkedInRegs.reduce(
      (acc, r) => acc + Number(r.checkedInGuests || r.guestsCount || 1),
      0
    );
    const doorCollectedRegs = regs.filter(
      (r) =>
        r.status !== "cancelled" &&
        r.status !== "rejected" &&
        r.refundStatus !== "refunded" &&
        (r.saleChannel === "door" || Boolean(r.doorCollectedAt))
    );
    const doorSalesGuests = regs
      .filter((r) => r.saleChannel === "door" && r.status !== "cancelled" && r.status !== "rejected")
      .reduce((acc, r) => acc + Number(r.guestsCount || 1), 0);
    let doorTotalRevenue = 0;
    let doorCashRevenue = 0;
    let doorCardRevenue = 0;
    let doorTransferRevenue = 0;
    for (const r of doorCollectedRegs) {
      const amt = Number(r.doorCollectedAmount ?? r.totalAmount ?? 0);
      if (r.paymentStatus === "courtesy" || amt <= 0) continue;
      doorTotalRevenue += amt;
      const pm = String(r.paymentMethod || "").toLowerCase();
      if (pm.includes("card") || pm.includes("tarjeta")) doorCardRevenue += amt;
      else if (pm.includes("transfer") || pm.includes("spei")) doorTransferRevenue += amt;
      else doorCashRevenue += amt;
    }

    const base = {
      approvedGuests,
      checkedInGuests,
      pendingArrivalGuests: Math.max(0, approvedGuests - checkedInGuests),
      capacity: Number(evt.capacity || 200),
      doorSalesGuests,
      doorCollectedCount: doorCollectedRegs.length,
      doorTotalRevenue,
      doorCashRevenue,
      doorCardRevenue,
      doorTransferRevenue,
    };

    if (!isAdmin) return base;

    const validNonCancelled = regs.filter((r) => r.status !== "cancelled" && r.status !== "rejected" && r.refundStatus !== "refunded");
    const presalePaidRegs = validNonCancelled.filter(
      (r) => r.paymentStatus === "paid" && r.saleChannel !== "door" && !r.doorCollectedAt
    );
    const presalePaidRevenue = presalePaidRegs.reduce((acc, r) => acc + Number(r.totalAmount || 0), 0);
    const presalePaidGuests = presalePaidRegs.reduce((acc, r) => acc + Number(r.guestsCount || 1), 0);
    const courtesyRegs = validNonCancelled.filter((r) => r.paymentStatus === "courtesy");
    const courtesyGuests = courtesyRegs.reduce((acc, r) => acc + Number(r.guestsCount || 1), 0);
    const pendingPaymentRevenue = active
      .filter((r) => r.paymentStatus === "pending")
      .reduce((acc, r) => acc + Number(r.totalAmount || 0), 0);
    const pendingApprovalCount = regs.filter((r) => r.status === "pending").length;
    const cancelledCount = regs.filter((r) => r.status === "cancelled" || r.refundStatus === "refunded").length;
    const tablesReservedCount = validNonCancelled.filter(
      (r) => (r.tableLabel || r.tierType === "table") && ["approved", "checked_in", "pending"].includes(r.status)
    ).length;

    return {
      ...base,
      presalePaidRevenue,
      presalePaidGuests,
      totalPaidRevenue: presalePaidRevenue + doorTotalRevenue,
      pendingPaymentRevenue,
      courtesyGuests,
      courtesyCount: courtesyRegs.length,
      pendingApprovalCount,
      cancelledCount,
      tablesReservedCount,
    };
  }

  function computeEventStats(eventId) {
    const regs = db.registrations.filter((r) => r.eventId === eventId);
    const tierUsage = {};
    let pendingCount = 0;
    let approvedCount = 0;
    let approvedGuests = 0;
    let checkedInCount = 0;
    let checkedInGuests = 0;

    for (const r of regs) {
      if (r.status === "pending") pendingCount++;
      if (r.status === "approved" || r.status === "checked_in") {
        approvedCount++;
        approvedGuests += Number(r.guestsCount || 1);
        const delta = r.tierType === "table" ? 1 : Number(r.guestsCount || 1);
        tierUsage[r.tierId] = (tierUsage[r.tierId] || 0) + delta;
      }
      if (r.status === "checked_in") {
        checkedInCount++;
        checkedInGuests += Number(r.checkedInGuests || r.guestsCount || 1);
      }
    }

    return {
      totalRequests: regs.length,
      pendingCount,
      approvedCount,
      approvedGuests,
      checkedInCount,
      checkedInGuests,
      tierUsage,
    };
  }

  function getReservedTablesMap(eventId, includeGuestName = false) {
    const map = {};
    const regs = db.registrations
      .filter(
        (r) =>
          r.eventId === eventId &&
          String(r.tableId || "").trim() !== "" &&
          ["pending", "approved", "checked_in"].includes(r.status)
      )
      .sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));

    for (const r of regs) {
      const tid = String(r.tableId);
      if (map[tid]) continue;
      map[tid] = {
        status: r.status === "pending" ? "pending" : "reserved",
        registrationId: r.id,
        tableLabel: r.tableLabel || tid,
        guestsCount: Number(r.guestsCount || 1),
        ...(includeGuestName
          ? { guestName: r.fullName || "", passCode: r.passCode || null }
          : {}),
      };
    }
    return map;
  }

  function getCommunityMessages(eventId) {
    return db.registrations
      .filter(
        (r) =>
          r.eventId === eventId &&
          ["approved", "checked_in", "pending"].includes(r.status) &&
          String(r.themeAnswer || "").trim() !== ""
      )
      .sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0))
      .slice(0, 18)
      .map((r) => ({
        author: String(r.fullName || "Invitado").trim().split(/\s+/)[0],
        message: String(r.themeAnswer || "").trim(),
        createdAt: r.createdAt,
      }));
  }

  function findEventBySlugOrId(slugOrId) {
    const needle = String(slugOrId || "").trim();
    return db.events.find((e) => e.slug === needle || e.id === needle) || null;
  }

  return async function handleEventsApiRequest(req, res) {
    const fullUrl = new URL(req.url || "/", "http://localhost");
    const pathname = fullUrl.pathname;

    // Match only Experience Safely Events API routes
    const isEventsRoute =
      pathname === "/api/events" ||
      pathname.startsWith("/api/events/") ||
      pathname.startsWith("/api/registrations/") ||
      pathname.startsWith("/api/pass/") ||
      pathname.startsWith("/api/door/") ||
      pathname === "/api/checkin" ||
      pathname === "/api/organizer/verify";

    if (!isEventsRoute) return false;

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Accept, x-organizer-key, x-bot-key, x-door-pin",
      });
      res.end();
      return true;
    }

    const isOrganizer = isOrganizerAuthorized(req);

    try {
      // 1. POST /api/organizer/verify
      if (pathname === "/api/organizer/verify" && req.method === "POST") {
        if (!isOrganizer) {
          sendJson(res, { authorized: false, error: "Contraseña de organizador incorrecta" }, 401);
          return true;
        }
        sendJson(res, { authorized: true });
        return true;
      }

      // 1b. /api/door/:slug/* — Dedicated Staff Door App (Portero vs Admin Roles)
      const doorAdminGuestMatch = pathname.match(/^\/api\/door\/([^/]+)\/admin-guest\/([^/]+)$/);
      if (doorAdminGuestMatch && req.method === "PATCH") {
        const doorSlug = decodeURIComponent(doorAdminGuestMatch[1]);
        const targetId = decodeURIComponent(doorAdminGuestMatch[2]);
        const evt = findEventBySlugOrId(doorSlug);
        if (!evt) {
          sendJson(res, { ok: false, error: "Evento no encontrado" }, 404);
          return true;
        }
        const role = resolveDoorRole(req, evt);
        if (role !== "admin") {
          sendJson(res, { ok: false, error: "Se requiere autorización de Administrador para editar registros." }, 403);
          return true;
        }
        const reg = db.registrations.find((r) => r.id === targetId && r.eventId === evt.id);
        if (!reg) {
          sendJson(res, { ok: false, error: "Registro no encontrado" }, 404);
          return true;
        }
        const body = await readJsonBody(req);
        if (body.fullName !== undefined && String(body.fullName).trim()) reg.fullName = String(body.fullName).trim();
        if (body.phone !== undefined) reg.phone = String(body.phone).trim();
        if (body.email !== undefined) reg.email = String(body.email).trim().toLowerCase();
        if (body.guestsCount !== undefined) reg.guestsCount = Math.max(1, Math.min(20, Number(body.guestsCount)));
        if (body.tableLabel !== undefined) reg.tableLabel = String(body.tableLabel).trim();
        if (body.notes !== undefined) reg.notes = String(body.notes).trim();
        if (body.totalAmount !== undefined) reg.totalAmount = Math.max(0, Number(body.totalAmount));
        if (body.paymentMethod !== undefined) reg.paymentMethod = String(body.paymentMethod).trim();
        if (body.paymentStatus !== undefined) {
          reg.paymentStatus = String(body.paymentStatus).trim();
          if (reg.paymentStatus === "courtesy") {
            reg.totalAmount = 0;
          }
        }
        if (body.status !== undefined) {
          const nextStatus = String(body.status).trim();
          if ((nextStatus === "approved" || nextStatus === "checked_in") && !reg.passCode) {
            reg.passCode = generatePassCode(evt.slug);
          }
          if ((nextStatus === "approved" || nextStatus === "checked_in") && !reg.approvedAt) {
            reg.approvedAt = new Date().toISOString();
          }
          if (nextStatus === "checked_in" && !reg.checkedInAt) {
            reg.checkedInAt = new Date().toISOString();
            reg.checkedInGuests = Number(reg.guestsCount || 1);
          }
          if (nextStatus !== "checked_in") {
            reg.checkedInAt = null;
            reg.checkedInGuests = 0;
          }
          reg.status = nextStatus;
        }
        saveDb(db);
        onLog(`⚡ Admin Door Edit [${evt.slug}]: ${reg.fullName} (${reg.status} / ${reg.paymentStatus})`);
        sendJson(res, { ok: true, registration: reg, summary: computeDoorSummary(evt, true) });
        return true;
      }

      const doorMatch = pathname.match(
        /^\/api\/door\/([^/]+)\/(verify|guests|checkin|walkin|admin-cancel|admin-courtesy)$/
      );
      if (doorMatch) {
        const doorSlug = decodeURIComponent(doorMatch[1]);
        const doorAction = doorMatch[2];
        const evt = findEventBySlugOrId(doorSlug);
        if (!evt) {
          sendJson(res, { ok: false, error: "Evento no encontrado" }, 404);
          return true;
        }
        const role = resolveDoorRole(req, evt);
        const isAdminRole = role === "admin";
        if (!role) {
          sendJson(res, { ok: false, authorized: false, error: "PIN o clave incorrecta" }, 401);
          return true;
        }

        if (doorAction === "verify" && req.method === "POST") {
          const stats = computeEventStats(evt.id);
          const resolvedTiers = (Array.isArray(evt.tiers) ? evt.tiers : []).map((t) => {
            const used = Number(stats.tierUsage[t.id] || 0);
            const pricing = resolveTierPricing(t, used, Date.now());
            return {
              id: t.id,
              name: t.name,
              type: t.type || "pass",
              price: pricing.effectivePrice,
              basePrice: Number(t.price || 0),
              maxGuests: Number(t.maxGuests || 10),
              activePhaseName: pricing.activePhase?.name || null,
            };
          });
          sendJson(res, {
            ok: true,
            authorized: true,
            role,
            event: {
              id: evt.id,
              slug: evt.slug,
              title: evt.title,
              subtitle: evt.subtitle,
              eventDate: evt.eventDate,
              startTime: evt.startTime,
              venueName: evt.venueName,
              venueAddress: evt.venueAddress,
              mapsUrl: evt.mapsUrl,
              flyerUrl: evt.flyerUrl,
              accentColor: evt.accentColor || "#C41E2E",
              capacity: Number(evt.capacity || 200),
              allowDoorSales: evt.allowDoorSales !== false,
              doorCoverPrice: Number(evt.doorCoverPrice ?? 300),
              tiers: resolvedTiers,
            },
            summary: computeDoorSummary(evt, isAdminRole),
          });
          return true;
        }

        if (doorAction === "guests" && req.method === "GET") {
          const rank = { pending: 0, approved: 1, checked_in: 2, waitlist: 3, cancelled: 4 };
          const guests = db.registrations
            .filter((r) => {
              if (r.eventId !== evt.id) return false;
              if (isAdminRole) return true;
              return r.status !== "rejected" && r.status !== "cancelled";
            })
            .sort((a, b) => {
              const ra = rank[a.status] ?? 9;
              const rb = rank[b.status] ?? 9;
              if (ra !== rb) return ra - rb;
              return Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0);
            })
            .map((r) => ({
              id: r.id,
              fullName: r.fullName,
              phone: r.phone,
              ...(isAdminRole ? { email: r.email || "", refundStatus: r.refundStatus || "none", cancelReason: r.cancelReason || r.refundReason || "" } : {}),
              tierId: r.tierId,
              tierName: r.tierName,
              tierType: r.tierType,
              tableId: r.tableId || "",
              tableLabel: r.tableLabel || "",
              tablePackage: r.tablePackage || "",
              guestsCount: Number(r.guestsCount || 1),
              totalAmount: Number(r.totalAmount || 0),
              paymentMethod: r.paymentMethod || "door",
              paymentStatus: r.paymentStatus || "pending",
              status: r.status,
              passCode: r.passCode || null,
              checkedInAt: r.checkedInAt || null,
              checkedInGuests: Number(r.checkedInGuests || 0),
              saleChannel: r.saleChannel || "online",
              doorCollectedAt: r.doorCollectedAt || null,
              doorCollectedAmount: r.doorCollectedAmount ?? null,
              invitedBy: r.invitedBy || "",
              notes: r.notes || "",
              createdAt: r.createdAt,
            }));
          sendJson(res, { ok: true, role, guests, summary: computeDoorSummary(evt, isAdminRole) });
          return true;
        }

        if (doorAction === "admin-cancel" && req.method === "POST") {
          const body = await readJsonBody(req);
          const providedAdminKey = String(body.adminKey || req.headers["x-organizer-key"] || "").trim();
          const hasAdminAuth = isAdminRole || (providedAdminKey && providedAdminKey === getOrganizerSecret());
          if (!hasAdminAuth) {
            sendJson(
              res,
              { ok: false, error: "Clave de Administrador incorrecta. Solo el Administrador puede cancelar o quitar registros." },
              403
            );
            return true;
          }
          const targetId = String(body.registrationId || "").trim();
          const reg = db.registrations.find((r) => r.id === targetId && r.eventId === evt.id);
          if (!reg) {
            sendJson(res, { ok: false, error: "Registro no encontrado" }, 404);
            return true;
          }
          const reason = String(body.reason || "Anulado con autorización de Administrador").trim();
          if (body.hardDelete === true && isAdminRole) {
            db.registrations = db.registrations.filter((r) => r.id !== targetId);
            saveDb(db);
            onLog(`🗑️ Admin eliminó registro [${evt.slug}]: ${reg.fullName} (${reg.id})`);
            sendJson(res, { ok: true, deleted: true, summary: computeDoorSummary(evt, isAdminRole) });
            return true;
          }
          const nowIso = new Date().toISOString();
          reg.status = "cancelled";
          reg.checkedInAt = null;
          reg.checkedInGuests = 0;
          if (reg.paymentStatus === "paid") {
            reg.paymentStatus = "refunded";
            reg.refundStatus = "refunded";
            reg.refundAmount = Number(reg.totalAmount || 0);
            reg.refundedAt = nowIso;
          }
          reg.refundReason = reason;
          reg.cancelReason = reason;
          reg.cancelledBy = "admin";
          reg.cancelledAt = nowIso;
          saveDb(db);
          onLog(`🚫 Cancelación autorizada por Admin [${evt.slug}]: ${reg.fullName} — ${reason}`);
          sendJson(res, { ok: true, registration: reg, summary: computeDoorSummary(evt, isAdminRole) });
          return true;
        }

        if (doorAction === "admin-courtesy" && req.method === "POST") {
          if (!isAdminRole) {
            sendJson(res, { ok: false, error: "Solo el Administrador puede crear boletos de cortesía." }, 403);
            return true;
          }
          const body = await readJsonBody(req);
          const fullName = String(body.fullName || "").trim();
          const phone = String(body.phone || "").trim();
          if (!fullName) {
            sendJson(res, { ok: false, error: "El nombre del invitado es obligatorio." }, 400);
            return true;
          }
          const guestsCount = Math.max(1, Math.min(20, Number(body.guestsCount || 1)));
          const invitedBy = String(body.invitedBy || "Administrador").trim();
          const notes = String(body.notes || "Cortesía emitida desde App Admin").trim();
          const checkInNow = Boolean(body.checkInNow);
          const tiers = Array.isArray(evt.tiers) ? evt.tiers : [];
          const defaultTier = tiers.find((t) => t.type !== "table") || tiers[0] || { id: "guest-list", name: "Guest List · Acceso General" };
          const nowIso = new Date().toISOString();
          const passCode = generatePassCode(evt.slug);

          const newReg = {
            id: generateId("reg"),
            eventId: evt.id,
            fullName,
            email: String(body.email || "cortesia@experiencesafely.com").trim().toLowerCase(),
            phone: phone || "Sin teléfono",
            instagram: "",
            guestsCount,
            tierId: defaultTier.id,
            tierName: defaultTier.name,
            tierType: "pass",
            tableId: "",
            tableLabel: "",
            tablePackage: "",
            unitPrice: 0,
            totalAmount: 0,
            paymentMethod: "courtesy",
            paymentStatus: "courtesy",
            themeAnswer: "",
            invitedBy,
            inviteCodeUsed: "",
            notes,
            status: checkInNow ? "checked_in" : "approved",
            passCode,
            approvedAt: nowIso,
            checkedInAt: checkInNow ? nowIso : null,
            checkedInGuests: checkInNow ? guestsCount : 0,
            acceptedPolicies: true,
            acceptedPoliciesAt: nowIso,
            refundStatus: "none",
            refundReason: "",
            refundAmount: 0,
            refundedAt: null,
            saleChannel: "courtesy",
            createdAt: nowIso,
          };
          db.registrations.unshift(newReg);
          saveDb(db);
          onLog(`🎟️ Cortesía Admin [${evt.slug}]: ${fullName} (${guestsCount} pax) · ${passCode}`);
          sendJson(
            res,
            {
              ok: true,
              registration: newReg,
              event: serializeEventOut(evt, true),
              summary: computeDoorSummary(evt, true),
            },
            201
          );
          return true;
        }

        if (doorAction === "checkin" && req.method === "POST") {
          const body = await readJsonBody(req);
          const regId = String(body.registrationId || "").trim();
          const rawCode = String(body.code || body.passCode || "").trim();
          const confirmPayment = Boolean(body.confirmPayment);
          const collectMethod = String(body.paymentMethod || "door_cash").trim();

          let reg = null;
          if (regId) {
            reg = db.registrations.find((r) => r.id === regId && r.eventId === evt.id) || null;
          } else if (rawCode) {
            let extracted = rawCode;
            const m = rawCode.match(/\/pase\/([A-Za-z0-9_-]+)/i);
            if (m && m[1]) extracted = m[1];
            const norm = extracted.trim().toUpperCase();
            reg =
              db.registrations.find(
                (r) => String(r.passCode || "").toUpperCase() === norm || String(r.id).toUpperCase() === norm
              ) || null;
          } else {
            sendJson(res, { valid: false, reason: "missing_code", message: "Escanea un QR o selecciona un invitado." }, 400);
            return true;
          }

          if (!reg) {
            sendJson(
              res,
              { valid: false, reason: "not_found", message: `No se encontró ningún pase válido (${rawCode || regId}).` },
              404
            );
            return true;
          }
          if (reg.eventId !== evt.id) {
            const otherEvt = db.events.find((e) => e.id === reg.eventId);
            sendJson(
              res,
              {
                valid: false,
                reason: "wrong_event",
                message: `Este pase pertenece a otro evento: ${otherEvt?.title || "Otro evento"}.`,
                registration: reg,
              },
              400
            );
            return true;
          }
          if (reg.status === "checked_in") {
            sendJson(
              res,
              {
                valid: false,
                reason: "already_checked_in",
                message: "ESTE PASE YA INGRESÓ ANTERIORMENTE",
                registration: reg,
                summary: computeDoorSummary(evt, isAdminRole),
              },
              409
            );
            return true;
          }
          if (reg.status === "cancelled" || reg.refundStatus === "refunded") {
            sendJson(
              res,
              {
                valid: false,
                reason: "cancelled",
                message: "PASE CANCELADO O REEMBOLSADO — Acceso denegado",
                registration: reg,
              },
              403
            );
            return true;
          }
          if (reg.status !== "approved") {
            const label =
              reg.status === "pending"
                ? "Solicitud aún pendiente de aprobación"
                : reg.status === "waitlist"
                ? "En lista de espera"
                : "Invitación rechazada";
            sendJson(
              res,
              {
                valid: false,
                reason: "not_approved",
                message: `Acceso denegado: ${label}.`,
                registration: reg,
              },
              403
            );
            return true;
          }

          const amountDue = Number(reg.totalAmount || 0);
          const needsPayment = reg.paymentStatus === "pending" && amountDue > 0;
          if (needsPayment && !confirmPayment) {
            sendJson(res, {
              valid: false,
              needsPayment: true,
              reason: "payment_required",
              amountDue,
              message: `COBRAR $${amountDue.toLocaleString("es-MX")} MXN EN PUERTA ANTES DE DAR ACCESO`,
              registration: reg,
              summary: computeDoorSummary(evt, isAdminRole),
            });
            return true;
          }

          const nowIso = new Date().toISOString();
          if (needsPayment && confirmPayment) {
            reg.paymentStatus = "paid";
            reg.paymentMethod = collectMethod || "door_cash";
            reg.doorCollectedAt = nowIso;
            reg.doorCollectedAmount = amountDue;
          }
          reg.status = "checked_in";
          reg.checkedInAt = nowIso;
          reg.checkedInGuests = Number(body.guestsCount || reg.guestsCount || 1);
          saveDb(db);
          onLog(
            `🚪 Puerta Check-In [${evt.slug}]: ${reg.fullName} (${reg.checkedInGuests} pax)${
              needsPayment ? ` · Cobrado $${amountDue} (${reg.paymentMethod})` : ""
            }`
          );
          sendJson(res, {
            valid: true,
            reason: "checked_in",
            paymentCollected: needsPayment,
            amountCollected: needsPayment ? amountDue : 0,
            message: needsPayment
              ? `COBRADO $${amountDue.toLocaleString("es-MX")} MXN · ACCESO AUTORIZADO`
              : "ACCESO AUTORIZADO — Check-in registrado",
            registration: reg,
            summary: computeDoorSummary(evt, isAdminRole),
          });
          return true;
        }

        if (doorAction === "walkin" && req.method === "POST") {
          if (evt.allowDoorSales === false) {
            sendJson(res, { ok: false, error: "La venta en puerta está desactivada para este evento." }, 403);
            return true;
          }
          const body = await readJsonBody(req);
          const guestsCount = Math.max(1, Math.min(20, Number(body.guestsCount || 1)));
          const rawMethod = String(body.paymentMethod || "door_cash").trim().toLowerCase();
          const paymentMethod = rawMethod === "door_card" || rawMethod === "card" || rawMethod === "tarjeta"
            ? "door_card"
            : "door_cash";
          const doorCountNow =
            db.registrations.filter((r) => r.eventId === evt.id && r.saleChannel === "door").length + 1;
          const fullName = String(body.fullName || "").trim() || `Cover Puerta #${doorCountNow}`;
          const phone = String(body.phone || "").trim() || "En puerta";
          const notes = String(body.notes || "").trim();

          const unitPrice = Math.max(0, Number(evt.doorCoverPrice ?? 300));
          const totalAmount = unitPrice * guestsCount;
          const nowIso = new Date().toISOString();
          const passCode = generatePassCode(evt.slug);

          const newReg = {
            id: generateId("reg"),
            eventId: evt.id,
            fullName,
            email: "puerta@experiencesafely.com",
            phone,
            instagram: "",
            guestsCount,
            tierId: "door-cover",
            tierName: `Cover en Puerta ($${unitPrice.toLocaleString("es-MX")})`,
            tierType: "pass",
            tableId: "",
            tableLabel: "",
            tablePackage: "",
            unitPrice,
            totalAmount,
            paymentMethod,
            paymentStatus: totalAmount === 0 ? "courtesy" : "paid",
            themeAnswer: "",
            invitedBy: "Taquilla Puerta",
            inviteCodeUsed: "",
            notes: notes || "Registro y cobro directo en puerta",
            status: "checked_in",
            passCode,
            approvedAt: nowIso,
            checkedInAt: nowIso,
            checkedInGuests: guestsCount,
            doorCollectedAt: nowIso,
            doorCollectedAmount: totalAmount,
            acceptedPolicies: true,
            acceptedPoliciesAt: nowIso,
            refundStatus: "none",
            refundReason: "",
            refundAmount: 0,
            refundedAt: null,
            saleChannel: "door",
            createdAt: nowIso,
          };

          db.registrations.unshift(newReg);
          saveDb(db);
          onLog(
            `💵 Cobro en puerta [${evt.slug}]: ${fullName} · ${guestsCount} pax · $${totalAmount} MXN (${paymentMethod})`
          );
          sendJson(
            res,
            {
              ok: true,
              registration: newReg,
              summary: computeDoorSummary(evt, isAdminRole),
            },
            201
          );
          return true;
        }

        sendJson(res, { ok: false, error: "Método no permitido" }, 405);
        return true;
      }

      // 2. POST /api/checkin
      if (pathname === "/api/checkin" && req.method === "POST") {
        if (!isOrganizer) {
          sendJson(res, { valid: false, error: "No autorizado" }, 401);
          return true;
        }
        const body = await readJsonBody(req);
        const rawCode = String(body.passCode || "").trim();
        const eventSlug = String(body.eventSlug || "").trim();
        if (!rawCode) {
          sendJson(res, { valid: false, reason: "missing_code", message: "Escanea o ingresa un código de pase" }, 400);
          return true;
        }
        let extracted = rawCode;
        const m = rawCode.match(/\/pase\/([A-Za-z0-9_-]+)/i);
        if (m && m[1]) extracted = m[1];
        const norm = extracted.trim().toUpperCase();

        const reg = db.registrations.find(
          (r) => String(r.passCode || "").toUpperCase() === norm || String(r.id).toUpperCase() === norm
        );
        if (!reg) {
          sendJson(
            res,
            { valid: false, reason: "not_found", message: `No se encontró ningún pase con el código "${norm}".` },
            404
          );
          return true;
        }
        const evt = db.events.find((e) => e.id === reg.eventId);
        if (eventSlug && evt && evt.slug !== eventSlug) {
          sendJson(
            res,
            {
              valid: false,
              reason: "wrong_event",
              message: `Este pase pertenece a otro evento: ${evt.title}.`,
              registration: reg,
            },
            400
          );
          return true;
        }
        if (reg.status === "checked_in") {
          sendJson(
            res,
            {
              valid: false,
              reason: "already_checked_in",
              message: "Este pase YA FUE ESCANEADO anteriormente.",
              registration: reg,
            },
            409
          );
          return true;
        }
        if (reg.status === "cancelled" || reg.refundStatus === "refunded") {
          sendJson(
            res,
            {
              valid: false,
              reason: "cancelled",
              message: "PASE CANCELADO / REEMBOLSADO — Acceso denegado.",
              registration: reg,
            },
            403
          );
          return true;
        }
        if (reg.status !== "approved") {
          const statusLabel =
            reg.status === "pending"
              ? "Pendiente de aprobación"
              : reg.status === "waitlist"
              ? "En lista de espera"
              : "Invitación rechazada";
          sendJson(
            res,
            {
              valid: false,
              reason: "not_approved",
              message: `Acceso denegado: ${statusLabel}.`,
              registration: reg,
            },
            403
          );
          return true;
        }

        reg.status = "checked_in";
        reg.checkedInAt = new Date().toISOString();
        reg.checkedInGuests = Number(body.guestsCount || reg.guestsCount || 1);
        saveDb(db);
        sendJson(res, {
          valid: true,
          reason: "checked_in",
          message: "ACCESO AUTORIZADO — Check-in registrado",
          registration: reg,
        });
        return true;
      }

      // 3. POST /api/pass/:code/refund-request
      const refundMatch = pathname.match(/^\/api\/pass\/([^/]+)\/refund-request$/);
      if (refundMatch && req.method === "POST") {
        const codeParam = decodeURIComponent(refundMatch[1]).trim().toUpperCase();
        const body = await readJsonBody(req);
        const reason = String(body.reason || "").trim();
        if (!reason) {
          sendJson(res, { error: "Indica brevemente el motivo de tu solicitud." }, 400);
          return true;
        }
        const reg = db.registrations.find(
          (r) => String(r.passCode || "").toUpperCase() === codeParam || String(r.id).toUpperCase() === codeParam
        );
        if (!reg) {
          sendJson(res, { error: "Pase no encontrado" }, 404);
          return true;
        }
        if (reg.status === "checked_in") {
          sendJson(res, { error: "Este pase ya registró ingreso en puerta y no es elegible para devolución." }, 409);
          return true;
        }
        if (reg.refundStatus === "refunded" || reg.status === "cancelled") {
          sendJson(res, { error: "Este pase ya fue cancelado o reembolsado." }, 409);
          return true;
        }
        reg.refundStatus = "requested";
        reg.refundReason = reason;
        saveDb(db);
        sendJson(res, { registration: reg });
        return true;
      }

      // 4. GET /api/pass/:code or /api/pass/lookup
      const passMatch = pathname.match(/^\/api\/pass\/([^/]+)$/);
      if (passMatch && req.method === "GET") {
        const codeParam = decodeURIComponent(passMatch[1]).trim();
        let reg = null;

        if (codeParam === "lookup") {
          const emailQuery = (fullUrl.searchParams.get("email") || "").trim().toLowerCase();
          const slugQuery = (fullUrl.searchParams.get("slug") || "").trim().toLowerCase();
          const evt = db.events.find((e) => e.slug.toLowerCase() === slugQuery);
          if (evt && emailQuery) {
            const rank = { approved: 0, checked_in: 1 };
            reg =
              db.registrations
                .filter((r) => r.eventId === evt.id && String(r.email || "").toLowerCase() === emailQuery)
                .sort((a, b) => {
                  const ra = rank[a.status] ?? 2;
                  const rb = rank[b.status] ?? 2;
                  if (ra !== rb) return ra - rb;
                  return Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0);
                })[0] || null;
          }
        } else {
          const norm = codeParam.toUpperCase();
          reg =
            db.registrations.find(
              (r) => String(r.passCode || "").toUpperCase() === norm || String(r.id).toUpperCase() === norm
            ) || null;
        }

        if (!reg) {
          sendJson(res, { error: "Pase o solicitud no encontrada" }, 404);
          return true;
        }
        const evt = db.events.find((e) => e.id === reg.eventId);
        if (!evt) {
          sendJson(res, { error: "Evento asociado no encontrado" }, 404);
          return true;
        }
        sendJson(res, {
          registration: reg,
          event: serializeEventOut(evt, false),
        });
        return true;
      }

      // 5. /api/registrations/:id (PATCH / DELETE)
      const regByIdMatch = pathname.match(/^\/api\/registrations\/([^/]+)$/);
      if (regByIdMatch) {
        const regId = decodeURIComponent(regByIdMatch[1]);
        if (!isOrganizer) {
          sendJson(res, { error: "No autorizado" }, 401);
          return true;
        }

        if (req.method === "DELETE") {
          db.registrations = db.registrations.filter((r) => r.id !== regId);
          saveDb(db);
          sendJson(res, { deleted: true });
          return true;
        }

        if (req.method === "PATCH") {
          const existing = db.registrations.find((r) => r.id === regId);
          if (!existing) {
            sendJson(res, { error: "Registro no encontrado" }, 404);
            return true;
          }
          const evt = db.events.find((e) => e.id === existing.eventId);
          const body = await readJsonBody(req);

          const nextRefundStatus =
            body.refundStatus !== undefined ? String(body.refundStatus) : String(existing.refundStatus || "none");
          const nextRefundReason =
            body.refundReason !== undefined ? String(body.refundReason) : String(existing.refundReason || "");
          const nextRefundAmount =
            body.refundAmount !== undefined ? Math.max(0, Number(body.refundAmount)) : Number(existing.refundAmount || 0);

          let nextStatus = body.status !== undefined ? String(body.status) : String(existing.status);
          let nextPaymentStatus =
            body.paymentStatus !== undefined ? String(body.paymentStatus) : String(existing.paymentStatus);
          let nextRefundedAt = existing.refundedAt || null;

          if (nextRefundStatus === "refunded") {
            nextStatus = "cancelled";
            nextPaymentStatus = "refunded";
            if (!nextRefundedAt) nextRefundedAt = new Date().toISOString();
          }

          if (body.passCode !== undefined && String(body.passCode).trim()) {
            existing.passCode = String(body.passCode).trim().toUpperCase();
          }
          if ((nextStatus === "approved" || nextStatus === "checked_in") && !existing.passCode) {
            existing.passCode = generatePassCode(evt?.slug || "ES");
            existing.approvedAt = new Date().toISOString();
          }
          if (nextStatus === "approved" && !existing.approvedAt) {
            existing.approvedAt = new Date().toISOString();
          }
          if (nextStatus === "checked_in" && !existing.checkedInAt) {
            existing.checkedInAt = new Date().toISOString();
            existing.checkedInGuests =
              body.guestsCount !== undefined ? Math.max(1, Number(body.guestsCount)) : Number(existing.guestsCount || 1);
          }
          if (nextStatus !== "checked_in" && existing.status === "checked_in") {
            existing.checkedInAt = null;
            existing.checkedInGuests = 0;
          }

          existing.status = nextStatus;
          existing.paymentStatus = nextPaymentStatus;
          if (body.notes !== undefined) existing.notes = String(body.notes);
          if (body.tableId !== undefined) existing.tableId = String(body.tableId);
          if (body.tableLabel !== undefined) existing.tableLabel = String(body.tableLabel);
          if (body.tablePackage !== undefined) existing.tablePackage = String(body.tablePackage);
          if (body.guestsCount !== undefined) existing.guestsCount = Math.max(1, Number(body.guestsCount));
          existing.refundStatus = nextRefundStatus;
          existing.refundReason = nextRefundReason;
          existing.refundAmount = nextRefundAmount;
          existing.refundedAt = nextRefundedAt;

          saveDb(db);
          sendJson(res, { registration: existing });
          return true;
        }

        sendJson(res, { error: "Método no permitido" }, 405);
        return true;
      }

      // 6. /api/events/:slug/registrations (GET / POST)
      const evtRegsMatch = pathname.match(/^\/api\/events\/([^/]+)\/registrations$/);
      if (evtRegsMatch) {
        const slugParam = decodeURIComponent(evtRegsMatch[1]);
        const evt = findEventBySlugOrId(slugParam);

        if (req.method === "GET") {
          if (!isOrganizer) {
            sendJson(res, { error: "No autorizado" }, 401);
            return true;
          }
          if (!evt) {
            sendJson(res, { error: "Evento no encontrado" }, 404);
            return true;
          }
          const registrations = db.registrations
            .filter((r) => r.eventId === evt.id)
            .sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));

          const summary = {
            totalRequests: registrations.length,
            pending: registrations.filter((r) => r.status === "pending").length,
            approved: registrations.filter((r) => r.status === "approved").length,
            waitlist: registrations.filter((r) => r.status === "waitlist").length,
            rejected: registrations.filter((r) => r.status === "rejected").length,
            cancelled: registrations.filter((r) => r.status === "cancelled").length,
            checkedIn: registrations.filter((r) => r.status === "checked_in").length,
            refundRequested: registrations.filter((r) => r.refundStatus === "requested").length,
            refundedCount: registrations.filter((r) => r.refundStatus === "refunded").length,
            refundedTotal: registrations
              .filter((r) => r.refundStatus === "refunded")
              .reduce((acc, r) => acc + (r.refundAmount || r.totalAmount), 0),
            doorSalesGuests: registrations
              .filter((r) => r.saleChannel === "door" && r.status !== "cancelled")
              .reduce((acc, r) => acc + r.guestsCount, 0),
            doorSalesRevenue: registrations
              .filter((r) => r.saleChannel === "door" && r.status !== "cancelled")
              .reduce((acc, r) => acc + r.totalAmount, 0),
            totalApprovedGuests: registrations
              .filter((r) => r.status === "approved" || r.status === "checked_in")
              .reduce((acc, r) => acc + r.guestsCount, 0),
            totalCheckedInGuests: registrations
              .filter((r) => r.status === "checked_in")
              .reduce((acc, r) => acc + (r.checkedInGuests || r.guestsCount), 0),
            estimatedRevenue: registrations
              .filter((r) => r.status === "approved" || r.status === "checked_in")
              .reduce((acc, r) => acc + (r.paymentStatus === "courtesy" ? 0 : r.totalAmount), 0),
            paidRevenue: registrations
              .filter((r) => r.paymentStatus === "paid")
              .reduce((acc, r) => acc + r.totalAmount, 0),
          };
          sendJson(res, { registrations, summary });
          return true;
        }

        if (req.method === "POST") {
          if (!evt || evt.status !== "published") {
            sendJson(res, { error: "Evento no encontrado o cerrado" }, 404);
            return true;
          }
          if (evt.salesSuspended && !isOrganizer) {
            sendJson(
              res,
              { error: evt.suspensionNotice || "La venta de boletos para este evento se encuentra temporalmente suspendida." },
              403
            );
            return true;
          }
          const body = await readJsonBody(req);
          const fullName = String(body.fullName || "").trim();
          const email = String(body.email || "").trim().toLowerCase();
          const phone = String(body.phone || "").trim();
          const instagram = String(body.instagram || "").trim();
          const tierId = String(body.tierId || "").trim();
          const tableId = String(body.tableId || "").trim();
          let tableLabel = String(body.tableLabel || "").trim();
          const tablePackage = String(body.tablePackage || "").trim();
          const guestsCount = Math.max(1, Math.min(20, Number(body.guestsCount || 1)));
          const paymentMethod = String(body.paymentMethod || "door");
          const themeAnswer = String(body.themeAnswer || "").trim();
          const invitedBy = String(body.invitedBy || "").trim();
          const inviteCodeUsed = String(body.inviteCode || "").trim().toUpperCase();
          const notes = String(body.notes || "").trim();
          const acceptedPolicies = Boolean(body.acceptedPolicies ?? true);
          const saleChannel = isOrganizer && body.saleChannel ? String(body.saleChannel) : "online";
          const isDoorSale = isOrganizer && saleChannel === "door";

          if (!fullName || !email || !phone) {
            sendJson(res, { error: "Nombre, correo y WhatsApp son obligatorios" }, 400);
            return true;
          }

          const tiers = Array.isArray(evt.tiers) ? evt.tiers : [];
          const selectedTier = tiers.find((t) => t.id === tierId) || tiers[0];
          if (!selectedTier) {
            sendJson(res, { error: "Tipo de acceso o mesa no válido" }, 400);
            return true;
          }
          if (guestsCount > (selectedTier.maxGuests || 10)) {
            sendJson(
              res,
              { error: `El máximo para "${selectedTier.name}" es de ${selectedTier.maxGuests} personas.` },
              400
            );
            return true;
          }

          let customTablePrice = null;
          if (tableId) {
            const fpTables = Array.isArray(evt.floorplan?.tables) ? evt.floorplan.tables : [];
            const fpTable = fpTables.find((t) => String(t.id) === tableId);
            if ((fpTable?.blocked || fpTable?.preReserved) && !isOrganizer) {
              sendJson(
                res,
                { error: "La mesa seleccionada ya está reservada o bloqueada. Elige otra mesa disponible." },
                409
              );
              return true;
            }
            const existingHold = db.registrations.find(
              (r) =>
                r.eventId === evt.id &&
                r.tableId === tableId &&
                ["pending", "approved", "checked_in"].includes(r.status)
            );
            if (existingHold) {
              sendJson(
                res,
                { error: "Esta mesa ya fue apartada o reservada. Selecciona otra mesa disponible en el croquis." },
                409
              );
              return true;
            }
            if (fpTable) {
              tableLabel = tableLabel || `${fpTable.label}${fpTable.zone ? ` · ${fpTable.zone}` : ""}`;
              if (Number(fpTable.price) > 0) customTablePrice = Number(fpTable.price);
            }
          }

          const stats = computeEventStats(evt.id);
          const usedGuests = stats.approvedGuests;
          const eventCapacity = Number(evt.capacity || 200);
          const tierUsed = Number(stats.tierUsage[selectedTier.id] || 0);
          const tierNeeded = selectedTier.type === "table" ? 1 : guestsCount;

          const accessMode = String(evt.accessMode || "private_approval");
          const validCodes = (evt.inviteCodes || []).map((c) => String(c).trim().toUpperCase());
          const codeMatches = Boolean(inviteCodeUsed && validCodes.includes(inviteCodeUsed));

          if (accessMode === "invite_code" && !codeMatches && !isOrganizer) {
            sendJson(
              res,
              { error: "Código de invitación inválido. Solicita un código válido al organizador." },
              403
            );
            return true;
          }

          const isOverCapacity =
            usedGuests + guestsCount > eventCapacity ||
            (selectedTier.capacity > 0 && tierUsed + tierNeeded > selectedTier.capacity);

          let initialStatus = "pending";
          let passCode = null;
          let approvedAt = null;
          let checkedInAt = null;
          let checkedInGuests = 0;

          const requestedPassCode =
            isOrganizer && body.passCode ? String(body.passCode).trim().toUpperCase() : "";

          if (isDoorSale) {
            initialStatus = "checked_in";
            passCode = requestedPassCode || generatePassCode(evt.slug);
            approvedAt = new Date().toISOString();
            checkedInAt = approvedAt;
            checkedInGuests = guestsCount;
          } else if (isOrganizer && body.status && ["pending", "approved", "waitlist", "checked_in"].includes(String(body.status))) {
            initialStatus = String(body.status);
            if (initialStatus === "approved" || initialStatus === "checked_in") {
              passCode = requestedPassCode || generatePassCode(evt.slug);
              approvedAt = new Date().toISOString();
            }
            if (initialStatus === "checked_in") {
              checkedInAt = approvedAt;
              checkedInGuests = guestsCount;
            }
          } else if (isOverCapacity) {
            initialStatus = "waitlist";
          } else if (accessMode === "public" || codeMatches) {
            initialStatus = "approved";
            passCode = requestedPassCode || generatePassCode(evt.slug);
            approvedAt = new Date().toISOString();
          }

          const resolvedPricing = resolveTierPricing(selectedTier, tierUsed, Date.now());
          const useActivePhaseOnTable = Boolean(resolvedPricing.hasPhases && resolvedPricing.activePhase);
          const unitPrice =
            tableId && customTablePrice !== null && !useActivePhaseOnTable
              ? customTablePrice
              : resolvedPricing.effectivePrice;
          const recordedTierName = resolvedPricing.recordedTierName;
          const totalAmount = selectedTier.type === "table" || tableId ? unitPrice : unitPrice * guestsCount;
          const paymentStatusInitial =
            isOrganizer && body.paymentStatus && ["pending", "paid", "courtesy"].includes(String(body.paymentStatus))
              ? String(body.paymentStatus)
              : isDoorSale
              ? totalAmount === 0
                ? "courtesy"
                : "paid"
              : totalAmount === 0
              ? "courtesy"
              : "pending";

          const nowIso = new Date().toISOString();
          const newReg = {
            id: generateId("reg"),
            eventId: evt.id,
            fullName,
            email,
            phone,
            instagram,
            guestsCount,
            tierId: selectedTier.id,
            tierName: recordedTierName,
            tierType: selectedTier.type || (tableId ? "table" : "pass"),
            tableId,
            tableLabel,
            tablePackage,
            unitPrice,
            totalAmount,
            paymentMethod,
            paymentStatus: paymentStatusInitial,
            themeAnswer,
            invitedBy,
            inviteCodeUsed: codeMatches ? inviteCodeUsed : "",
            notes,
            status: initialStatus,
            passCode,
            approvedAt,
            checkedInAt,
            checkedInGuests,
            acceptedPolicies,
            acceptedPoliciesAt: acceptedPolicies ? nowIso : null,
            refundStatus: "none",
            refundReason: "",
            refundAmount: 0,
            refundedAt: null,
            saleChannel,
            createdAt: nowIso,
          };

          db.registrations.unshift(newReg);
          saveDb(db);
          onLog(`🎟️ Nueva reserva [${newReg.id}] en ${evt.slug}: ${fullName} · ${recordedTierName} (${guestsCount} pax)`);

          sendJson(
            res,
            {
              registration: newReg,
              fastTracked: codeMatches,
              waitlisted: initialStatus === "waitlist",
            },
            201
          );
          return true;
        }

        sendJson(res, { error: "Método no permitido" }, 405);
        return true;
      }

      // 7. /api/events and /api/events/:slug
      const evtSlugMatch = pathname.match(/^\/api\/events\/([^/]+)$/);
      const slugParam = evtSlugMatch ? decodeURIComponent(evtSlugMatch[1]) : null;

      if (req.method === "GET") {
        if (slugParam) {
          const evt = findEventBySlugOrId(slugParam);
          if (!evt) {
            sendJson(res, { error: "Evento no encontrado" }, 404);
            return true;
          }
          if (evt.status !== "published" && !isOrganizer) {
            sendJson(res, { error: "Este evento aún no está publicado" }, 404);
            return true;
          }
          sendJson(res, {
            event: {
              ...serializeEventOut(evt, isOrganizer),
              stats: computeEventStats(evt.id),
              reservedTables: getReservedTablesMap(evt.id, isOrganizer),
              communityMessages: getCommunityMessages(evt.id),
            },
          });
          return true;
        }

        const includeAll = isOrganizer && fullUrl.searchParams.get("all") === "1";
        const events = db.events
          .filter((e) => includeAll || e.status === "published")
          .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
          .map((e) => ({
            ...serializeEventOut(e, isOrganizer),
            stats: computeEventStats(e.id),
          }));
        sendJson(res, { events });
        return true;
      }

      if (req.method === "POST" && !slugParam) {
        if (!isOrganizer) {
          sendJson(res, { error: "No autorizado" }, 401);
          return true;
        }
        const body = await readJsonBody(req);
        const title = String(body.title || "").trim();
        const slug = sanitizeSlug(String(body.slug || title));
        if (!title || !slug) {
          sendJson(res, { error: "El título y slug del evento son obligatorios" }, 400);
          return true;
        }
        if (db.events.some((e) => e.slug === slug)) {
          sendJson(res, { error: `Ya existe un evento con el enlace "/eventos/${slug}"` }, 409);
          return true;
        }
        const nowIso = new Date().toISOString();
        const created = {
          id: generateId("evt"),
          slug,
          title,
          subtitle: String(body.subtitle || ""),
          description: String(body.description || ""),
          themeQuestion: String(body.themeQuestion || ""),
          eventDate: String(body.eventDate || "2026-12-26"),
          startTime: String(body.startTime || "10:00 PM"),
          endTime: String(body.endTime || ""),
          venueName: String(body.venueName || ""),
          venueAddress: String(body.venueAddress || ""),
          city: String(body.city || "Mérida, Yucatán"),
          mapsUrl: String(body.mapsUrl || ""),
          flyerUrl: String(body.flyerUrl || "/images/events/cinemabeat-flyer.jpg"),
          ticketBannerUrl: String(body.ticketBannerUrl || body.flyerUrl || "/images/events/cinemabeat-flyer.jpg"),
          drinkMenuUrl: String(body.drinkMenuUrl || ""),
          accentColor: String(body.accentColor || "#C41E2E"),
          accessMode: String(body.accessMode || "private_approval"),
          inviteCodes: Array.isArray(body.inviteCodes)
            ? body.inviteCodes.map((c) => String(c).trim().toUpperCase()).filter(Boolean)
            : [],
          capacity: Number(body.capacity || 150),
          lineup: Array.isArray(body.lineup) ? body.lineup : [],
          tiers: sanitizeTiersList(Array.isArray(body.tiers) ? body.tiers : []),
          dressCode: String(body.dressCode || ""),
          ageRestriction: String(body.ageRestriction || "18+"),
          whatsappContact: String(body.whatsappContact || "529601771556"),
          paymentInstructions: String(body.paymentInstructions || ""),
          paymentConfig: body.paymentConfig && typeof body.paymentConfig === "object" ? body.paymentConfig : {},
          refundPolicyType: String(body.refundPolicyType || "no_refunds"),
          refundPolicyText: String(body.refundPolicyText || ""),
          termsText: String(body.termsText || ""),
          floorplan: body.floorplan && typeof body.floorplan === "object" ? body.floorplan : {},
          status: String(body.status || "published"),
          featured: Boolean(body.featured ?? true),
          salesSuspended: Boolean(body.salesSuspended ?? false),
          suspensionNotice: String(body.suspensionNotice || ""),
          doorPin: String(body.doorPin || "2612").trim() || "2612",
          allowDoorSales: body.allowDoorSales !== false,
          doorCoverPrice: Math.max(0, Number(body.doorCoverPrice ?? 300)),
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        db.events.push(created);
        saveDb(db);
        sendJson(res, { event: serializeEventOut(created, true) }, 201);
        return true;
      }

      if (req.method === "PUT" && slugParam) {
        if (!isOrganizer) {
          sendJson(res, { error: "No autorizado" }, 401);
          return true;
        }
        const existing = findEventBySlugOrId(slugParam);
        if (!existing) {
          sendJson(res, { error: "Evento no encontrado" }, 404);
          return true;
        }
        const body = await readJsonBody(req);
        if (body.slug) existing.slug = sanitizeSlug(String(body.slug));
        if (body.title !== undefined) existing.title = String(body.title);
        if (body.subtitle !== undefined) existing.subtitle = String(body.subtitle);
        if (body.description !== undefined) existing.description = String(body.description);
        if (body.themeQuestion !== undefined) existing.themeQuestion = String(body.themeQuestion);
        if (body.eventDate !== undefined) existing.eventDate = String(body.eventDate);
        if (body.startTime !== undefined) existing.startTime = String(body.startTime);
        if (body.endTime !== undefined) existing.endTime = String(body.endTime);
        if (body.venueName !== undefined) existing.venueName = String(body.venueName);
        if (body.venueAddress !== undefined) existing.venueAddress = String(body.venueAddress);
        if (body.city !== undefined) existing.city = String(body.city);
        if (body.mapsUrl !== undefined) existing.mapsUrl = String(body.mapsUrl);
        if (body.flyerUrl !== undefined) existing.flyerUrl = String(body.flyerUrl);
        if (body.ticketBannerUrl !== undefined) existing.ticketBannerUrl = String(body.ticketBannerUrl);
        if (body.drinkMenuUrl !== undefined) existing.drinkMenuUrl = String(body.drinkMenuUrl);
        if (body.accentColor !== undefined) existing.accentColor = String(body.accentColor);
        if (body.accessMode !== undefined) existing.accessMode = String(body.accessMode);
        if (Array.isArray(body.inviteCodes)) {
          existing.inviteCodes = body.inviteCodes.map((c) => String(c).trim().toUpperCase()).filter(Boolean);
        }
        if (body.capacity !== undefined) existing.capacity = Number(body.capacity);
        if (Array.isArray(body.lineup)) existing.lineup = body.lineup;
        if (Array.isArray(body.tiers)) existing.tiers = sanitizeTiersList(body.tiers);
        if (body.dressCode !== undefined) existing.dressCode = String(body.dressCode);
        if (body.ageRestriction !== undefined) existing.ageRestriction = String(body.ageRestriction);
        if (body.whatsappContact !== undefined) existing.whatsappContact = String(body.whatsappContact);
        if (body.paymentInstructions !== undefined) existing.paymentInstructions = String(body.paymentInstructions);
        if (body.paymentConfig && typeof body.paymentConfig === "object") existing.paymentConfig = body.paymentConfig;
        if (body.refundPolicyType !== undefined) existing.refundPolicyType = String(body.refundPolicyType);
        if (body.refundPolicyText !== undefined) existing.refundPolicyText = String(body.refundPolicyText);
        if (body.termsText !== undefined) existing.termsText = String(body.termsText);
        if (body.floorplan && typeof body.floorplan === "object") existing.floorplan = body.floorplan;
        if (body.status !== undefined) existing.status = String(body.status);
        if (body.featured !== undefined) existing.featured = Boolean(body.featured);
        if (body.salesSuspended !== undefined) existing.salesSuspended = Boolean(body.salesSuspended);
        if (body.suspensionNotice !== undefined) existing.suspensionNotice = String(body.suspensionNotice);
        if (body.doorPin !== undefined && String(body.doorPin).trim()) {
          existing.doorPin = String(body.doorPin).trim();
        }
        if (body.allowDoorSales !== undefined) existing.allowDoorSales = Boolean(body.allowDoorSales);
        if (body.doorCoverPrice !== undefined) existing.doorCoverPrice = Math.max(0, Number(body.doorCoverPrice));
        existing.updatedAt = new Date().toISOString();

        saveDb(db);
        sendJson(res, { event: serializeEventOut(existing, true) });
        return true;
      }

      if (req.method === "DELETE" && slugParam) {
        if (!isOrganizer) {
          sendJson(res, { error: "No autorizado" }, 401);
          return true;
        }
        const existing = findEventBySlugOrId(slugParam);
        if (existing) {
          db.events = db.events.filter((e) => e.id !== existing.id);
          db.registrations = db.registrations.filter((r) => r.eventId !== existing.id);
          saveDb(db);
        }
        sendJson(res, { deleted: true });
        return true;
      }

      sendJson(res, { error: "Método no permitido" }, 405);
      return true;
    } catch (err) {
      onLog(`❌ Error Events API (${req.method} ${pathname}): ${err.message}`);
      sendJson(res, { error: "Error interno en el servicio de eventos", detail: err.message }, 500);
      return true;
    }
  };
}
