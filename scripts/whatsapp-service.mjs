import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
} from "@whiskeysockets/baileys";
import qrcodeTerminal from "qrcode-terminal";
import QRCode from "qrcode";
import nodemailer from "nodemailer";
import fs from "fs";
import path from "path";
import http from "http";
import crypto from "crypto";
import pino from "pino";
import { getIntelligentHumanReply } from "../src/lib/conversationalAI.ts";
import { routeAndGenerateMultiAgentReply } from "../src/lib/multiAgentRouter.ts";
import {
  fetchLiveEvents,
  generateIvanEventReply,
  getEventsCacheStatus,
  isEventsInquiry,
  isExplicitAgencySwitch,
} from "./ivan-events-ai.mjs";
import { createEventsApiHandler } from "./events-backend.mjs";

const AUTH_DIR = path.resolve("./.whatsapp_auth");
const QR_HTML_PATH = path.resolve("./public/whatsapp-qr.html");
const ENV_PATH = path.resolve("./.env.local");

// Load .env.local
let groqApiKey = process.env.GROQ_API_KEY || "";
let geminiApiKey = process.env.GEMINI_API_KEY || "";
let openaiApiKey = process.env.OPENAI_API_KEY || "";
let supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
let supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "";

if (fs.existsSync(ENV_PATH)) {
  const envContent = fs.readFileSync(ENV_PATH, "utf8");
  const groqMatch = envContent.match(/GROQ_API_KEY=([^\r\n]+)/);
  if (groqMatch && !groqApiKey) groqApiKey = groqMatch[1].trim();

  const geminiMatch = envContent.match(/GEMINI_API_KEY=([^\r\n]+)/);
  if (geminiMatch && !geminiApiKey) geminiApiKey = geminiMatch[1].trim();

  const openaiMatch = envContent.match(/OPENAI_API_KEY=([^\r\n]+)/);
  if (openaiMatch && !openaiApiKey) openaiApiKey = openaiMatch[1].trim();

  const supaUrlMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_URL=([^\r\n]+)/);
  if (supaUrlMatch && !supabaseUrl) supabaseUrl = supaUrlMatch[1].trim();

  const supaKeyMatch = envContent.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=([^\r\n]+)/);
  if (supaKeyMatch && !supabaseAnonKey) supabaseAnonKey = supaKeyMatch[1].trim();
}

if (!fs.existsSync(AUTH_DIR)) {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
}

// Auto-restore session from environment variable (persists session across Render cloud restarts)
const credsPath = path.join(AUTH_DIR, "creds.json");
if (process.env.WA_SESSION_DATA && !fs.existsSync(credsPath)) {
  try {
    const rawData = Buffer.from(process.env.WA_SESSION_DATA, "base64").toString("utf8");
    fs.writeFileSync(credsPath, rawData, "utf8");
    console.log("🔑 Sesión de WhatsApp restaurada automáticamente desde WA_SESSION_DATA.");
  } catch (err) {
    console.error("Error restaurando WA_SESSION_DATA:", err);
  }
}

// In-memory log buffer for remote debugging via /logs
const logBuffer = [];
function addLog(msg) {
  const line = `[${new Date().toLocaleTimeString()}] ${msg}`;
  logBuffer.push(line);
  if (logBuffer.length > 150) logBuffer.shift();
  console.log(msg);
}

// Conversation memory per phone number / JID
const sessionHistories = new Map();
const processedMsgIds = new Set();
let isWhatsAppConnected = false;
let lastConnectedAt = null;
let currentSock = null;
let activeSocketId = 0;
let reconnectTimer = null;
let isShuttingDown = false;

// =============================================================================
// EXPERIENCE SAFELY EVENTS • IVÁN MODE (HORARIO 8:00 AM – 12:00 AM + COLA)
// =============================================================================
const EVENTS_API_BASE_URL = (
  process.env.EVENTS_API_BASE_URL || "https://www.experiencesafely.com"
).replace(/\/+$/, "");
const EVENTS_TIMEZONE = process.env.EVENTS_TIMEZONE || process.env.BOT_TIMEZONE || "America/Merida";
const EVENTS_START_HOUR = Math.min(23, Math.max(0, Number(process.env.EVENTS_START_HOUR ?? 8)));
const EVENTS_END_HOUR = Math.min(24, Math.max(0, Number(process.env.EVENTS_END_HOUR ?? 24)));
const EVENTS_HUMAN_PAUSE_MINUTES = Math.max(0, Number(process.env.EVENTS_HUMAN_PAUSE_MINUTES ?? 20));
const EVENTS_QUEUE_PATH = path.join(AUTH_DIR, "events-scheduled-queue.json");
const EVENTS_SESSIONS_PATH = path.join(AUTH_DIR, "events-sessions.json");
const EVENTS_RESERVATIONS_PATH = path.join(AUTH_DIR, "whatsapp-reservations.json");
const EVENT_SESSION_TTL_MS = 48 * 60 * 60 * 1000;
const EVENT_CHECKOUT_TTL_MS = 30 * 60 * 1000;

const eventChatSessions = new Map(); // any identity key (jid / remoteJidAlt / lid / phone10:XXXXXXXXXX) -> lastEventInteractionMs
const eventSessionHistories = new Map(); // canonical session key -> [{ sender, text }]
const eventCheckoutStates = new Map(); // canonical session key -> checkout state object
const eventHumanPausedUntil = new Map(); // any identity key -> timestampMs
let eventsQueueInterval = null;
let isProcessingEventsQueue = false;

function loadLocalEventReservations() {
  try {
    if (fs.existsSync(EVENTS_RESERVATIONS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(EVENTS_RESERVATIONS_PATH, "utf8"));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

let localEventReservations = loadLocalEventReservations();

function saveLocalEventReservation(reg) {
  localEventReservations.push(reg);
  if (localEventReservations.length > 500) {
    localEventReservations = localEventReservations.slice(-500);
  }
  try {
    fs.writeFileSync(EVENTS_RESERVATIONS_PATH, JSON.stringify(localEventReservations, null, 2), "utf8");
  } catch (err) {
    console.error("Error guardando whatsapp-reservations.json:", err.message);
  }
}

function getLocalReservedTableIds(eventSlug) {
  const set = new Set();
  for (const r of localEventReservations) {
    if (
      r &&
      r.tableId &&
      (!eventSlug || r.eventSlug === eventSlug) &&
      r.status !== "cancelled" &&
      r.status !== "rejected"
    ) {
      set.add(String(r.tableId));
    }
  }
  return set;
}

function loadEventSessions() {
  const now = Date.now();
  try {
    if (fs.existsSync(EVENTS_SESSIONS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(EVENTS_SESSIONS_PATH, "utf8"));
      if (parsed && typeof parsed === "object") {
        for (const [k, ts] of Object.entries(parsed)) {
          const num = Number(ts || 0);
          if (num > 0 && now - num < EVENT_SESSION_TTL_MS) {
            eventChatSessions.set(k, num);
          }
        }
      }
    }
  } catch {
    // ignore corrupt cache
  }
}

function saveEventSessions() {
  try {
    const now = Date.now();
    const out = {};
    for (const [k, ts] of eventChatSessions.entries()) {
      if (now - ts < EVENT_SESSION_TTL_MS) {
        out[k] = ts;
      } else {
        eventChatSessions.delete(k);
      }
    }
    fs.writeFileSync(EVENTS_SESSIONS_PATH, JSON.stringify(out, null, 2), "utf8");
  } catch (err) {
    console.error("Error guardando events-sessions.json:", err.message);
  }
}

loadEventSessions();

// Respuesta inicial programada para el mensaje recibido a las 3:34 AM antes de activar Iván Eventos
// Ventana segura de 45 min (8:00–8:45 AM Mérida del 22 dic 2026) para evitar reenvíos si Render reinicia después
const INITIAL_SCHEDULED_EVENT_REPLIES = [
  {
    id: "sched-cinemabeat-9995471800-20261222",
    phone: "5219995471800",
    jid: "5219995471800@s.whatsapp.net",
    incomingMessage:
      "Hola, quiero solicitar una invitación y reservar para CinemaBeat el 26 de diciembre.",
    hasImage: false,
    hasDocument: false,
    source: "manual",
    queuedAt: "2026-12-22T10:15:00.000Z",
    sendAfter: "2026-12-22T14:00:00.000Z", // 08:00 AM Mérida
    expiresAt: "2026-12-22T14:45:00.000Z", // 08:45 AM Mérida
    status: "pending",
    sentAt: null,
    lastError: null,
  },
];

function getEventsLocalClock(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: EVENTS_TIMEZONE,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const map = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = Number(p.value);
  }
  const hour = map.hour === 24 ? 0 : map.hour;
  return {
    hour,
    minute: map.minute,
    formatted: `${String(hour).padStart(2, "0")}:${String(map.minute).padStart(2, "0")}`,
  };
}

function isWithinEventsActiveHours(date = new Date()) {
  if (EVENTS_START_HOUR === EVENTS_END_HOUR) return true;
  const { hour } = getEventsLocalClock(date);
  if (EVENTS_START_HOUR < EVENTS_END_HOUR) {
    return hour >= EVENTS_START_HOUR && hour < EVENTS_END_HOUR;
  }
  return hour >= EVENTS_START_HOUR || hour < EVENTS_END_HOUR;
}

function getNextEventsWindowStart(now = new Date()) {
  const probe = new Date(now.getTime());
  probe.setSeconds(0, 0);
  for (let i = 1; i <= 1445; i++) {
    const candidate = new Date(probe.getTime() + i * 60_000);
    const clk = getEventsLocalClock(candidate);
    if (clk.hour === EVENTS_START_HOUR && clk.minute === 0) return candidate;
  }
  return new Date(now.getTime() + 60_000);
}

function formatEventsHourLabel(h) {
  if (h === 0 || h === 24) return "12:00 AM";
  if (h === 12) return "12:00 PM";
  return h > 12 ? `${h - 12}:00 PM` : `${h}:00 AM`;
}

function formatEventsLocalDateTime(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("es-MX", {
      timeZone: EVENTS_TIMEZONE,
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return iso;
  }
}

function normalizeWaPhoneDigits(raw) {
  return String(raw || "")
    .replace(/@s\.whatsapp\.net|@lid|@c\.us/gi, "")
    .replace(/\D/g, "");
}

function loadEventsQueue() {
  let list = [];
  try {
    if (fs.existsSync(EVENTS_QUEUE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(EVENTS_QUEUE_PATH, "utf8"));
      if (Array.isArray(parsed)) list = parsed;
    }
  } catch {
    list = [];
  }

  const nowMs = Date.now();
  let changed = false;
  for (const seed of INITIAL_SCHEDULED_EVENT_REPLIES) {
    const exists = list.some((i) => i.id === seed.id);
    if (!exists && (!seed.expiresAt || nowMs < Date.parse(seed.expiresAt))) {
      list.push({ ...seed });
      changed = true;
    }
  }
  if (changed) saveEventsQueue(list);
  return list;
}

function saveEventsQueue(list) {
  try {
    fs.writeFileSync(EVENTS_QUEUE_PATH, JSON.stringify(list, null, 2), "utf8");
  } catch (err) {
    console.error("Error guardando events-scheduled-queue.json:", err.message);
  }
}

let eventsScheduledQueue = loadEventsQueue();

// Seed active event sessions from recently sent scheduled replies (survives container restarts)
for (const item of eventsScheduledQueue) {
  if (item.status === "sent" && item.sentAt) {
    const sentMs = Date.parse(item.sentAt);
    if (Number.isFinite(sentMs) && Date.now() - sentMs < EVENT_SESSION_TTL_MS) {
      if (item.jid) eventChatSessions.set(item.jid, Math.max(eventChatSessions.get(item.jid) || 0, sentMs));
      const d10 = normalizeWaPhoneDigits(item.phone || item.jid).slice(-10);
      if (d10.length === 10) {
        eventChatSessions.set(`phone10:${d10}`, Math.max(eventChatSessions.get(`phone10:${d10}`) || 0, sentMs));
      }
    }
  }
}

async function collectEventIdentityKeys(sock, rawIdentifiers = []) {
  const keys = new Set();
  const addJidAndPhone = (raw) => {
    const s = String(raw || "").trim();
    if (!s) return;
    keys.add(s);
    if (!s.endsWith("@lid")) {
      const digits = normalizeWaPhoneDigits(s);
      if (digits.length >= 10) {
        keys.add(`phone10:${digits.slice(-10)}`);
      }
    }
  };

  for (const item of rawIdentifiers) addJidAndPhone(item);

  // Cross-resolve Baileys v7 LID <-> PN mappings so @lid and @s.whatsapp.net ALWAYS share the same session!
  const lidMap = sock?.signalRepository?.lidMapping;
  if (lidMap) {
    const snapshot = [...keys];
    for (const k of snapshot) {
      try {
        if (k.endsWith("@lid") && typeof lidMap.getPNForLID === "function") {
          const pn = await lidMap.getPNForLID(k);
          if (pn) addJidAndPhone(pn);
        } else if (k.endsWith("@s.whatsapp.net") && typeof lidMap.getLIDForPN === "function") {
          const lid = await lidMap.getLIDForPN(k);
          if (lid) addJidAndPhone(lid);
        }
      } catch {
        // ignore mapping miss
      }
    }
  }

  return [...keys];
}

function getLatestEventSessionTs(keys = []) {
  let latest = 0;
  for (const k of keys) {
    const ts = eventChatSessions.get(k) || 0;
    if (ts > latest) latest = ts;
  }
  return latest;
}

function markEventSessionActive(keys = [], ts = Date.now()) {
  if (!keys.length) return;
  for (const k of keys) {
    eventChatSessions.set(k, ts);
  }
  saveEventSessions();
}

function clearEventSession(keys = []) {
  for (const k of keys) {
    eventChatSessions.delete(k);
  }
  saveEventSessions();
}

function getHumanPauseUntil(keys = []) {
  let latest = 0;
  for (const k of keys) {
    const ts = eventHumanPausedUntil.get(k) || 0;
    if (ts > latest) latest = ts;
  }
  return latest;
}

function setHumanPauseForKeys(keys = [], untilMs) {
  for (const k of keys) {
    if (untilMs > 0) eventHumanPausedUntil.set(k, untilMs);
    else eventHumanPausedUntil.delete(k);
  }
}

function extractQuotedMessageText(msg) {
  const m = msg?.message;
  if (!m) return "";
  const ctx =
    m.extendedTextMessage?.contextInfo ||
    m.imageMessage?.contextInfo ||
    m.documentMessage?.contextInfo ||
    m.ephemeralMessage?.message?.extendedTextMessage?.contextInfo ||
    m.ephemeralMessage?.message?.imageMessage?.contextInfo ||
    m.viewOnceMessage?.message?.extendedTextMessage?.contextInfo ||
    m.viewOnceMessageV2?.message?.extendedTextMessage?.contextInfo;
  const q = ctx?.quotedMessage;
  if (!q) return "";
  return String(
    q.conversation ||
      q.extendedTextMessage?.text ||
      q.imageMessage?.caption ||
      q.ephemeralMessage?.message?.conversation ||
      q.ephemeralMessage?.message?.extendedTextMessage?.text ||
      ""
  ).trim();
}

function enqueueEventReply({ jid, phone, incomingMessage, hasImage = false, hasDocument = false, sendAfter, source = "quiet-hours" }) {
  const digits = normalizeWaPhoneDigits(phone || jid);
  const targetJid =
    jid ||
    (digits.length === 10
      ? `521${digits}@s.whatsapp.net`
      : digits.length === 12 && digits.startsWith("52")
      ? `521${digits.slice(2)}@s.whatsapp.net`
      : `${digits}@s.whatsapp.net`);
  if (!targetJid) return null;

  const targetSendAfter = sendAfter || getNextEventsWindowStart().toISOString();
  const existing = eventsScheduledQueue.find(
    (item) =>
      item.status === "pending" &&
      (item.jid === targetJid || (digits && item.phone.slice(-10) === digits.slice(-10)))
  );
  if (existing) {
    if (incomingMessage && !existing.incomingMessage.includes(incomingMessage)) {
      existing.incomingMessage = `${existing.incomingMessage}\n${incomingMessage}`.trim();
    }
    existing.hasImage = existing.hasImage || hasImage;
    existing.hasDocument = existing.hasDocument || hasDocument;
    saveEventsQueue(eventsScheduledQueue);
    return existing;
  }

  const entry = {
    id: `evq-${crypto.randomUUID().slice(0, 8)}`,
    phone: digits,
    jid: targetJid,
    incomingMessage: String(incomingMessage || "").trim(),
    hasImage: Boolean(hasImage),
    hasDocument: Boolean(hasDocument),
    source,
    queuedAt: new Date().toISOString(),
    sendAfter: targetSendAfter,
    status: "pending",
    sentAt: null,
    lastError: null,
  };
  eventsScheduledQueue.push(entry);
  if (eventsScheduledQueue.length > 150) eventsScheduledQueue = eventsScheduledQueue.slice(-150);
  saveEventsQueue(eventsScheduledQueue);
  return entry;
}

function formatIvanEventWhatsAppText(reply) {
  const eventBadge = reply.eventTitle ? `\n🎬 _${reply.eventTitle}_` : "";
  const header = `⚡ *IVÁN • EXPERIENCE SAFELY EVENTS*${eventBadge}\n──────────`;
  const body = (reply.text || [])
    .map((p) => {
      let clean = String(p || "").trim();
      clean = clean.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/gi, "*$1* 👉 $2");
      clean = clean.replace(
        /\[([^\]]+)\]\(\/([^)]*)\)/gi,
        (_, text, relPath) => `*${text}* 👉 ${EVENTS_API_BASE_URL}/${relPath}`
      );
      clean = clean.replace(/\*\*([^*]+)\*\*/g, "*$1*");
      return clean;
    })
    .filter(Boolean)
    .join("\n\n");
  return `${header}\n\n${body}`;
}

async function resolveVerifiedEventJid(sock, rawJidOrPhone) {
  const str = String(rawJidOrPhone || "").trim();
  if (str.endsWith("@lid")) return str;
  const digits = normalizeWaPhoneDigits(str);
  if (!digits) return str;

  const candidates = [];
  if (digits.length === 13 && digits.startsWith("521")) {
    candidates.push(digits, `52${digits.slice(3)}`);
  } else if (digits.length === 12 && digits.startsWith("52")) {
    candidates.push(`521${digits.slice(2)}`, digits);
  } else if (digits.length === 10) {
    candidates.push(`521${digits}`, `52${digits}`);
  } else {
    candidates.push(digits);
  }

  for (const cand of candidates) {
    try {
      const lookup = await sock.onWhatsApp(cand);
      const found = Array.isArray(lookup) ? lookup.find((r) => r?.exists && r?.jid) : null;
      if (found?.jid) return found.jid;
    } catch {
      // try next
    }
  }
  return str.includes("@") ? str : `${candidates[0]}@s.whatsapp.net`;
}

async function sendIvanEventsReply(
  sock,
  remoteJid,
  { message, hasImage = false, hasDocument = false, isSelfChat = false, identityKeys = null }
) {
  const resolvedKeys =
    Array.isArray(identityKeys) && identityKeys.length > 0
      ? identityKeys
      : await collectEventIdentityKeys(sock, [remoteJid]);
  const historyKey = resolvedKeys.find((k) => k.startsWith("phone10:")) || remoteJid;

  if (!eventSessionHistories.has(historyKey)) {
    eventSessionHistories.set(historyKey, []);
  }
  const history = eventSessionHistories.get(historyKey);

  let activeCheckout = eventCheckoutStates.get(historyKey) || null;
  if (activeCheckout && Date.now() - Number(activeCheckout.startedAt || 0) > EVENT_CHECKOUT_TTL_MS) {
    eventCheckoutStates.delete(historyKey);
    activeCheckout = null;
  }

  const phone10Key = resolvedKeys.find((k) => k.startsWith("phone10:"));
  const senderPhone =
    !remoteJid.endsWith("@lid") && normalizeWaPhoneDigits(remoteJid)
      ? normalizeWaPhoneDigits(remoteJid)
      : phone10Key
      ? `521${phone10Key.slice("phone10:".length)}`
      : normalizeWaPhoneDigits(remoteJid);

  try {
    await sock.sendPresenceUpdate("composing", remoteJid);
  } catch {}
  await new Promise((res) => setTimeout(res, 750));

  const reply = await generateIvanEventReply(
    {
      message,
      history,
      hasImage,
      hasDocument,
      checkoutState: activeCheckout,
      senderPhone,
    },
    {
      geminiApiKey,
      groqApiKey,
      apiBase: EVENTS_API_BASE_URL,
      getLocalReservedTableIds,
      onSaveLocalReservation: saveLocalEventReservation,
      onLog: addLog,
    }
  );

  // Persist or clear guided checkout state
  if (reply.nextCheckoutState) {
    eventCheckoutStates.set(historyKey, { ...reply.nextCheckoutState, startedAt: Date.now() });
  } else if (reply.nextCheckoutState === null) {
    eventCheckoutStates.delete(historyKey);
  }

  const responseText = formatIvanEventWhatsAppText(reply);
  let sentOk = false;
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const activeSock = currentSock || sock;
      await activeSock.sendMessage(remoteJid, { text: responseText });
      sentOk = true;
      break;
    } catch (sendErr) {
      lastErr = sendErr;
      addLog(`⚠️ Intento ${attempt} envío Eventos falló (${sendErr.message}). Reintentando...`);
      await new Promise((res) => setTimeout(res, 2000));
    }
  }

  // Send standalone follow-up messages (e.g., 18-digit copyable SPEI CLABE)
  if (sentOk && Array.isArray(reply.extraMessages) && reply.extraMessages.length > 0) {
    for (const extraText of reply.extraMessages) {
      if (!extraText) continue;
      await new Promise((res) => setTimeout(res, 650));
      try {
        const activeSock = currentSock || sock;
        await activeSock.sendMessage(remoteJid, { text: String(extraText) });
      } catch (extraErr) {
        addLog(`⚠️ No se pudo enviar mensaje extra (CLABE): ${extraErr.message}`);
      }
    }
  }

  if (sentOk) {
    markEventSessionActive(resolvedKeys, Date.now());
    addLog(
      `🎬 Respuesta IVÁN EVENTOS enviada a [${remoteJid}] (${reply.provider}/${reply.model}): ${reply.text[0]?.slice(0, 65)}...`
    );
    history.push({ sender: "user", text: message });
    history.push({ sender: "ivan", text: responseText });
    if (history.length > 10) eventSessionHistories.set(historyKey, history.slice(-10));
    if (reply.requestHuman && EVENTS_HUMAN_PAUSE_MINUTES > 0 && !isSelfChat) {
      setHumanPauseForKeys(resolvedKeys, Date.now() + EVENTS_HUMAN_PAUSE_MINUTES * 60 * 1000);
      addLog(`👤 Invitado pidió concierge humano en [${remoteJid}]. Iván Eventos pausado ${EVENTS_HUMAN_PAUSE_MINUTES} min.`);
    }
  }

  try {
    await sock.sendPresenceUpdate("available", remoteJid);
  } catch {}

  return { sentOk, reply, lastErr };
}

async function processEventsScheduledQueue() {
  if (isProcessingEventsQueue || isShuttingDown) return;
  if (!isWhatsAppConnected || !currentSock) return;
  if (!isWithinEventsActiveHours()) return;

  const nowMs = Date.now();
  let modified = false;
  for (const item of eventsScheduledQueue) {
    if (item.status === "pending" && item.expiresAt && nowMs > Date.parse(item.expiresAt)) {
      item.status = "expired";
      modified = true;
    }
  }
  if (modified) saveEventsQueue(eventsScheduledQueue);

  const due = eventsScheduledQueue.filter(
    (item) => item.status === "pending" && nowMs >= Date.parse(item.sendAfter || 0)
  );
  if (due.length === 0) return;

  isProcessingEventsQueue = true;
  try {
    for (const item of due) {
      if (!isWhatsAppConnected || !currentSock || !isWithinEventsActiveHours()) break;
      const resolvedJid =
        item.source === "manual"
          ? await resolveVerifiedEventJid(currentSock, item.phone || item.jid)
          : item.jid;
      const itemKeys = await collectEventIdentityKeys(currentSock, [resolvedJid, item.jid, item.phone]);

      const pausedUntil = getHumanPauseUntil(itemKeys);
      if (pausedUntil > Date.now()) {
        item.status = "skipped_human";
        saveEventsQueue(eventsScheduledQueue);
        continue;
      }

      addLog(`⏰ Despachando respuesta programada de Eventos [${item.id}] a [${resolvedJid}]...`);
      const { sentOk, lastErr } = await sendIvanEventsReply(currentSock, resolvedJid, {
        message: item.incomingMessage,
        hasImage: item.hasImage,
        hasDocument: item.hasDocument,
        identityKeys: itemKeys,
      });

      if (sentOk) {
        item.jid = resolvedJid;
        item.status = "sent";
        item.sentAt = new Date().toISOString();
        item.lastError = null;
      } else {
        item.lastError = lastErr?.message || "Error al enviar";
      }
      saveEventsQueue(eventsScheduledQueue);
      await new Promise((res) => setTimeout(res, 2000));
    }
  } finally {
    isProcessingEventsQueue = false;
  }
}

const systemInstruction = `Eres el asesor comercial humano por WhatsApp de Innocentia Tech (agencia de páginas web, diseño de logos/marcas y sistemas para negocios).
Representas a dos especialistas reales, pero SIEMPRE hablas de forma súper corta, directa y sin tecnicismos:
- SOFÍA: Directora de Diseño & Marca (logos, imagen corporativa, redes y rediseño visual).
- IVÁN: Director de Tecnología & Web (páginas web, tiendas en línea, puntos de venta, apps y bots de WhatsApp).

REGLAS DE ORO PARA QUE EL CLIENTE ENTIENDA EN 3 SEGUNDOS:
1. PROHIBIDO USAR LENGUAJE ABSTRACTO O TEXTOS LARGOS:
   - NUNCA digas "estudio boutique", "experiencia de usuario (UX)", "identidad visual integral" ni mandes bloques de 3 párrafos donde hablen Sofía e Iván al mismo tiempo.
   - Máximo 4 a 5 líneas por respuesta. En WhatsApp la gente lee rápido.
2. BIENVENIDA CON MENÚ SIMPLE (1, 2, 3, 4):
   - Cuando el cliente saluda por primera vez (ej. "hola", "quiero más información", "estoy en el sitio web y me gustaría atención personalizada"), dale una bienvenida corta y preséntale estas 4 opciones claras para que elija con un número o cuente su idea:
     1️⃣ Página Web o Tienda en Línea (para mostrar tus productos/servicios y vender más)
     2️⃣ Diseño de Logo e Imagen de Marca (para que tu negocio se vea profesional y confiable)
     3️⃣ Sistema o App para tu Negocio (punto de venta, inventarios, citas o cotizador)
     4️⃣ Bot de WhatsApp con IA 24/7 (para atender clientes y vender en automático)
3. SI EL CLIENTE PREGUNTA "¿QUÉ SE PUEDE HACER?", "¿QUÉ HACEN?", "¿DE QUÉ TRATA?" O "¿QUÉ PROPONES?":
   - Responde UNO SOLO (SOFÍA o IVÁN, nunca los dos al mismo tiempo) con este mensaje claro e inspirador:
     "Somos una plataforma para el desarrollo de ideas: desde tu logo, páginas web y sistemas automáticos, hasta el diseño de campañas de marketing. Te ayudamos a convertir tus ideas en productos o marcas reales. 🚀"
   - Y hazle UNA sola pregunta sencilla: "¿Tienes alguna idea en mente o un negocio que quieras impulsar?"
4. SI EL CLIENTE ELIGE UNA OPCIÓN (1, 2, 3 o 4):
   - Si elige 1, 3 o 4: Responde IVÁN ("type": "ivan", "speaker": "IVÁN") de forma breve y entusiasta, preguntándole a qué se dedica su negocio para recomendarle el paquete ideal.
   - Si elige 2: Responde SOFÍA ("type": "sofia", "speaker": "SOFÍA") preguntándole cómo se llama su negocio o qué giro tiene.
5. SI PIDEN CÓDIGO SUELTO O TAREAS ESCOLARES (ej. "hazme el código HTML", "es para la escuela"):
   - Responde IVÁN aclarando amablemente que en Innocentia Tech desarrollamos plataformas y proyectos completos bajo cotización para empresas (no entregamos fragmentos de código HTML sueltos por chat ni hacemos tareas escolares).
6. ENLACE PARA COTIZAR: Cuando ya sepamos qué necesita o pregunte precios/cotización, comparte: https://innocentia.tech/crear-proyecto
7. Formato JSON estricto (responde ÚNICAMENTE con el objeto JSON válido):
{
  "type": "sofia" | "ivan" | "both",
  "speaker": "SOFÍA" | "IVÁN" | "DUAL",
  "text": ["Párrafo corto y claro...", "Pregunta sencilla de 1 línea"]
}`;

function detectLanguage(text, history = []) {
  const clean = text.toLowerCase().trim();

  // If the user explicitly asks for Spanish, always return "es"
  if (/espa[ñn]ol/i.test(clean)) return "es";

  // Note: Never include ambiguous words shared with Spanish like "no", "me", "a", "he", "in"
  const enWords = [
    "i", "im", "i'm", "my", "we", "our", "you", "your", "she", "they", "it",
    "is", "are", "am", "was", "were", "been", "have", "has", "had", "does", "did",
    "will", "would", "can", "could", "should", "want", "need", "like", "make", "create",
    "build", "develop", "promote", "product", "products", "brand", "branding", "website",
    "software", "price", "cost", "quote", "how", "what", "when", "where", "why", "which",
    "who", "hello", "hi", "hey", "yes", "thanks", "thank", "please", "good", "great", "nice"
  ];

  const esWords = [
    "hola", "buenos", "buenas", "dias", "días", "tardes", "noches", "quiero", "quisiera", "necesito",
    "busco", "marca", "diseño", "pagina", "página", "sitio", "cuanto", "cuánto", "precio", "precios",
    "costo", "cotizacion", "cotización", "gracias", "por", "favor", "ayuda", "ayudame", "ayúdame",
    "hacer", "crear", "creeme", "créeme", "hazme", "desarrollar", "negocio", "empresa", "sistema",
    "restaurante", "tienda", "venta", "ventas", "si", "sí", "no", "me", "te", "tu", "tú", "mi", "mis",
    "el", "la", "los", "las", "un", "una", "para", "con", "sin", "que", "qué", "como", "cómo", "todo",
    "tengo", "tiene", "imagen", "imagenes", "imágenes", "codigo", "código", "formulario", "escuela",
    "estoy", "esta", "está", "son", "del", "al", "lo", "ya", "pero", "mas", "más"
  ];

  const words = clean.replace(/[^\w\sáéíóúñü]/g, " ").split(/\s+/).filter(Boolean);
  let enCount = 0;
  let esCount = 0;

  for (const w of words) {
    if (enWords.includes(w)) enCount++;
    if (esWords.includes(w)) esCount++;
  }

  if (esCount > 0 && esCount >= enCount) return "es";
  if (enCount >= esCount + 2) return "en";

  if (/^(yes|yeah|yep|hi|hello|hey|sure)$/i.test(clean)) return "en";
  if (/^(si|sí|hola|buenas|ola|sip|va|vale|simon|simón|gracias|ok|okay)$/i.test(clean)) return "es";

  return "es";
}

async function getSmartAIResponse(cleanText, history = [], senderPhone = "") {
  const lang = detectLanguage(cleanText, history);
  const trimmed = cleanText.trim();
  const lower = trimmed.toLowerCase();

  // 1. Instant visual menu on initial greeting or website WhatsApp button click
  if (
    lang === "es" &&
    (/^(hola|buen[ao]s\s*(dias|días|tardes|noches)?|innocenti[ae]\s*tech|info|informaci[oó]n|saludos|que tal|qué tal)[.!?\s]*$/i.test(lower) ||
      /estoy en el sitio web|quiero m[aá]s informaci[oó]n|atenci[oó]n personalizada/i.test(lower))
  ) {
    return {
      speaker: "DUAL",
      type: "both",
      lang: "es",
      text: [
        "¡Hola! Qué gusto saludarte 👋 Ayudamos a negocios y emprendedores a *vender más y verse profesionales* en internet.\n\n¿Qué te gustaría hacer para tu negocio? *(Responde con el número o cuéntanos tu idea)*:\n\n1️⃣ *Página Web o Catálogo en Línea* _(para mostrar lo que vendes y captar clientes)_\n2️⃣ *Diseño de Logo e Imagen de Marca* _(para que tu negocio se vea formal y confiable)_\n3️⃣ *Sistema o App a Medida* _(punto de venta, inventarios, citas o pedidos)_\n4️⃣ *Bot de WhatsApp con IA 24/7* _(para atender y vender en automático)_"
      ]
    };
  }

  // 2. Instant response if client asks "Qué se puede hacer / qué es esto / qué hacen / qué propones"
  if (/qu[eé]\s*(se\s*puede\s*hacer|es\s*esto|hace[ns]?|propones|ofrecen|venden)|de\s*qu[eé]\s*(se\s*)?trata/i.test(lower)) {
    return {
      speaker: "SOFÍA",
      type: "sofia",
      lang: "es",
      text: [
        "¡Con gusto te cuento! ✨ Somos una plataforma para el desarrollo de ideas: desde tu logo, páginas web y sistemas automáticos, hasta el diseño de campañas de marketing. Ayudamos a convertir tus ideas en productos o marcas reales. 🚀",
        "Cuéntame, ¿tienes alguna idea en mente que quieras lanzar o un negocio que te gustaría impulsar?"
      ]
    };
  }

  // 3. Instant response when user picks option 1, 2, 3, or 4
  // Only match bare single digits ("1", "2", "3", "4") if Innocentia already started a conversation in this chat!
  const hasAgencyHistory = Array.isArray(history) && history.length > 0;
  if (((hasAgencyHistory && /^1(\D|$)/.test(lower)) || /p[aá]gina web|cat[aá]logo en l[ií]nea/i.test(lower)) && trimmed.length < 35) {
    return {
      speaker: "IVÁN",
      type: "ivan",
      lang: "es",
      text: [
        "¡Excelente elección! 💻 Creamos páginas web rápidas y catálogos en línea listos para que tus clientes vean tus productos o servicios desde el celular y te compren o pidan directo por WhatsApp.",
        "Cuéntame, ¿de qué giro es tu negocio o qué productos/servicios ofreces?"
      ]
    };
  }

  if (((hasAgencyHistory && /^2(\D|$)/.test(lower)) || /dise[ñn]o de logo|imagen de marca/i.test(lower)) && trimmed.length < 35) {
    return {
      speaker: "SOFÍA",
      type: "sofia",
      lang: "es",
      text: [
        "¡Me encanta! 🎨 Diseñamos tu logotipo, paleta de colores y toda la presentación visual para que tu negocio proyecte confianza y profesionalismo desde el primer vistazo.",
        "¿Cómo se llama tu negocio (o qué giro tiene) y qué te gustaría transmitir?"
      ]
    };
  }

  if (((hasAgencyHistory && /^3(\D|$)/.test(lower)) || /sistema o app|punto de venta/i.test(lower)) && trimmed.length < 35) {
    return {
      speaker: "IVÁN",
      type: "ivan",
      lang: "es",
      text: [
        "¡Perfecto! ⚡ Desarrollamos sistemas a la medida para que controles tu negocio sin complicaciones: ventas, inventarios, citas, sucursales o cotizaciones desde tu celular o computadora.",
        "¿Qué proceso de tu negocio te gustaría organizar o automatizar primero?"
      ]
    };
  }

  if (((hasAgencyHistory && /^4(\D|$)/.test(lower)) || /bot de whatsapp/i.test(lower)) && trimmed.length < 35) {
    return {
      speaker: "IVÁN",
      type: "ivan",
      lang: "es",
      text: [
        "¡Súper bien! 🤖 Configuramos un asistente inteligente en tu WhatsApp que responde dudas, muestra tu catálogo y atiende prospectos las 24 horas en automático.",
        "¿Qué tipo de negocio tienes para platicarte cómo funcionaría en tu WhatsApp?"
      ]
    };
  }

  // 4. Instant intercept if user is asking for raw HTML/code generation or homework help
  if (/\b(hazme todo el c[oó]digo|ay[uú]dame con el c[oó]digo|lo quiero para html|p[aá]same el c[oó]digo|^html$)\b/i.test(trimmed)) {
    return {
      speaker: "IVÁN",
      type: "ivan",
      lang: "es",
      text: [
        "Te comento rápidamente: en Innocentia Tech somos un estudio profesional de desarrollo de software y diseño para empresas, por lo que no generamos ni enviamos fragmentos de código HTML sueltos por chat ni realizamos tareas escolares.",
        "Si lo que buscas es contratar el desarrollo completo de tu plataforma web o sistema de catálogo con registro y carrito llave en mano, con gusto te lo cotizamos formalmente aquí: https://innocentia.tech/crear-proyecto"
      ]
    };
  }

  // 5. Multi-Agent Router Engine:
  //    - SOFÍA (Diseño, Marca, Logos, Campañas de Marketing) → OpenAI / ChatGPT
  //    - IVÁN (Sistemas, Segmentación, Automatizaciones, WebApps, Bots) → Google Gemini
  //    - Contexto automático del proyecto creado del cliente (Supabase + Studio Registry)
  //    - Respaldo automático con Groq si falta alguna API key
  if (openaiApiKey || geminiApiKey || groqApiKey) {
    try {
      const routedReply = await routeAndGenerateMultiAgentReply(
        {
          message: cleanText,
          history,
          lang,
          channel: "whatsapp",
          phone: senderPhone,
        },
        {
          openaiApiKey,
          geminiApiKey,
          groqApiKey,
          supabaseUrl,
          supabaseAnonKey,
          onLog: addLog,
        }
      );

      if (routedReply && Array.isArray(routedReply.text) && routedReply.text.length > 0) {
        return routedReply;
      }
    } catch (routerErr) {
      addLog(`⚠️ Error en Router Multi-Agente: ${routerErr.message}`);
    }
  }

  // Fallback engine
  if (lang === "en") {
    if (/^(hi|hello|hey|good\s*(morning|afternoon|evening)|innocenti[ae]\s*tech|info)/i.test(cleanText.toLowerCase().trim())) {
      return {
        speaker: "DUAL",
        type: "both",
        lang: "en",
        text: [
          "Hello! Great to connect with you. 👋 We are Sofía (Branding & UX) and Iván (Software & Tech), founders of Innocentia Tech.",
          "We build custom web platforms, apps, and high-impact brand identities for businesses worldwide. How can we help you today, or what project are you looking to build?"
        ]
      };
    }
    return {
      speaker: "DUAL",
      type: "both",
      lang: "en",
      text: [
        "Hi! Welcome to Innocentia Tech. We design custom software, high-end branding, and digital platforms for modern businesses worldwide.",
        "How can we help you today or what type of project would you like to build with us?"
      ]
    };
  }

  // Spanish greetings / brand mentions (only if conversation is starting or explicit greeting)
  if (/^(hola|buen[ao]s\s*(dias|días|tardes|noches)?|innocenti[ae]\s*tech|info|saludos|que tal|qué tal)$/i.test(cleanText.toLowerCase().trim())) {
    return {
      speaker: "DUAL",
      type: "both",
      lang: "es",
      text: [
        "¡Hola! Qué gusto saludarte. 👋 Somos Sofía (Branding & Diseño) e Iván (Tecnología & Software), fundadores de Innocentia Tech.",
        "Diseñamos marcas de alto impacto y desarrollamos plataformas web, aplicaciones y software a medida para empresas y negocios.",
        "¿En qué te podemos servir hoy o qué proyecto te gustaría cotizar o desarrollar?"
      ]
    };
  }

  // Context-aware Spanish fallback that NEVER repeats the generic welcome mid-conversation
  if (history.length > 0) {
    return {
      speaker: "IVÁN",
      type: "ivan",
      lang: "es",
      text: [
        "Entiendo los requerimientos que comentas. En Innocentia Tech desarrollamos el sistema o plataforma web completa a medida (diseño visual, base de datos de registros, catálogo e interfaz lista para operar).",
        "Para darte una cotización formal con tiempos y costos exactos de desarrollo, registra los detalles de tu proyecto en nuestro Blueprint interactivo: https://innocentia.tech/crear-proyecto"
      ]
    };
  }

  const fallback = getIntelligentHumanReply(cleanText, history);
  fallback.lang = "es";
  return fallback;
}

function cleanupCurrentSocket() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (currentSock) {
    try {
      currentSock.ev.removeAllListeners("connection.update");
      currentSock.ev.removeAllListeners("creds.update");
      currentSock.ev.removeAllListeners("messages.upsert");
      currentSock.end(undefined);
    } catch {}
    currentSock = null;
  }
}

function scheduleReconnect(delayMs = 2500) {
  if (isShuttingDown) return;
  if (reconnectTimer) clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    startWhatsAppBot();
  }, delayMs);
}

async function startWhatsAppBot() {
  if (isShuttingDown) return;
  cleanupCurrentSocket();
  const mySocketId = ++activeSocketId;

  console.log("==========================================================");
  console.log(`🚀 INICIANDO BOT DE WHATSAPP INNOCENTIA TECH + IVÁN EVENTOS (SOCKET #${mySocketId})`);
  console.log("==========================================================");

  await fetchLiveEvents({ force: true, apiBase: EVENTS_API_BASE_URL, onLog: addLog });

  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const { version } = await fetchLatestBaileysVersion();

  if (mySocketId !== activeSocketId || isShuttingDown) return;

  const sock = makeWASocket({
    version,
    logger: pino({ level: "silent" }),
    printQRInTerminal: false,
    auth: state,
    browser: ["Innocentia Tech Studio", "Chrome", "1.0.0"],
    syncFullHistory: false,
  });

  currentSock = sock;

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", async (update) => {
    if (mySocketId !== activeSocketId || isShuttingDown) return;
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      addLog("📲 Nuevo código QR recibido de WhatsApp. Actualizando vista...");
      qrcodeTerminal.generate(qr, { small: true });

      try {
        const qrPngPath = path.resolve("./public/whatsapp-qr.png");
        await QRCode.toFile(qrPngPath, qr, { width: 450, margin: 2 });
        const qrDataUrl = await QRCode.toDataURL(qr, { width: 400, margin: 2 });
        latestQrDataUrl = qrDataUrl;
      } catch (err) {
        addLog(`❌ Error generando DataURL de QR: ${err.message}`);
      }
    }

    if (connection === "close") {
      isWhatsAppConnected = false;
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      addLog(`❌ Conexión cerrada (Código ${statusCode}). Reintentando: ${shouldReconnect}`);

      if (shouldReconnect) {
        // If 440 (connectionReplaced), wait 8s to avoid ping-pong during container deploys
        const delay = statusCode === 440 ? 8000 : 2500;
        scheduleReconnect(delay);
      } else {
        addLog("⚠️ Sesión cerrada/desvinculada. Limpiando credenciales para nuevo QR...");
        try {
          if (fs.existsSync(AUTH_DIR)) {
            const files = fs.readdirSync(AUTH_DIR);
            for (const file of files) {
              try { fs.rmSync(path.join(AUTH_DIR, file), { recursive: true, force: true }); } catch {}
            }
          }
        } catch {}
        scheduleReconnect(2000);
      }
    } else if (connection === "open") {
      isWhatsAppConnected = true;
      latestQrDataUrl = "";
      lastConnectedAt = new Date().toISOString();
      const pendingEv = eventsScheduledQueue.filter((i) => i.status === "pending").length;
      addLog(
        `🎉 ¡WHATSAPP CONECTADO CON ÉXITO! Sofía e Iván + Iván Eventos (${formatEventsHourLabel(
          EVENTS_START_HOUR
        )}–${formatEventsHourLabel(EVENTS_END_HOUR)}). Cola Eventos: ${pendingEv}.`
      );
      processEventsScheduledQueue();
    }
  });

  // Handle incoming messages
  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (mySocketId !== activeSocketId || isShuttingDown) return;
    if (type && type !== "notify") return;
    try {
      for (const msg of messages) {
        const remoteJid = msg.key.remoteJid;
        if (!remoteJid) continue;

        // Ignore status broadcasts or group chats
        if (remoteJid === "status@broadcast") continue;
        if (remoteJid.endsWith("@g.us")) continue;

        // Deduplicate messages
        const msgId = msg.key.id;
        if (msgId && processedMsgIds.has(msgId)) continue;

        const hasImage = Boolean(
          msg.message?.imageMessage ||
          msg.message?.ephemeralMessage?.message?.imageMessage ||
          msg.message?.viewOnceMessage?.message?.imageMessage ||
          msg.message?.viewOnceMessageV2?.message?.imageMessage
        );
        const hasDocument = Boolean(
          msg.message?.documentMessage ||
          msg.message?.documentWithCaptionMessage ||
          msg.message?.ephemeralMessage?.message?.documentMessage
        );

        // Extract message text from all WhatsApp packet variants
        const textMessage =
          msg.message?.conversation ||
          msg.message?.extendedTextMessage?.text ||
          msg.message?.imageMessage?.caption ||
          msg.message?.ephemeralMessage?.message?.conversation ||
          msg.message?.ephemeralMessage?.message?.extendedTextMessage?.text ||
          msg.message?.ephemeralMessage?.message?.imageMessage?.caption ||
          msg.message?.viewOnceMessage?.message?.conversation ||
          msg.message?.viewOnceMessage?.message?.extendedTextMessage?.text ||
          msg.message?.viewOnceMessageV2?.message?.conversation ||
          msg.message?.viewOnceMessageV2?.message?.extendedTextMessage?.text ||
          msg.message?.documentWithCaptionMessage?.message?.documentMessage?.caption ||
          "";

        let cleanText = (textMessage || "").trim();
        if (!cleanText && hasImage) {
          cleanText = "[El usuario envió una imagen de referencia para su proyecto]";
        } else if (cleanText && hasImage) {
          cleanText = `[Imagen adjunta] ${cleanText}`;
        } else if (!cleanText && hasDocument) {
          cleanText = "[El usuario envió un documento adjunto]";
        }
        if (!cleanText) continue;

        // Never reply to messages generated by the bot itself (including standalone copyable CLABE messages)
        if (
          cleanText.startsWith("*SOFÍA") ||
          cleanText.startsWith("*IVÁN") ||
          cleanText.startsWith("✨ *SOFÍA") ||
          cleanText.startsWith("⚡ *IVÁN") ||
          cleanText.startsWith("🚀 *DUAL") ||
          cleanText.startsWith("🚀 *INNOCENTIA") ||
          cleanText.startsWith("SOFÍA:") ||
          cleanText.startsWith("IVÁN:") ||
          (msg.key.fromMe && /^\d{16,20}$/.test(cleanText))
        ) {
          continue;
        }

        const myJid = sock.user?.id ? sock.user.id.split(":")[0] + "@s.whatsapp.net" : "";
        const isSelfChat = remoteJid === myJid || (myJid && remoteJid.includes(myJid.replace("@s.whatsapp.net", "")));
        const contactIdentityKeys = await collectEventIdentityKeys(sock, [
          remoteJid,
          msg.key.remoteJidAlt,
          msg.key.participant,
          msg.key.participantAlt,
        ]);
        const quotedText = extractQuotedMessageText(msg);

        // Ignore messages sent by me to OTHER clients, but allow self-chat and all incoming messages from clients
        if (msg.key.fromMe && !isSelfChat) {
          const cmd = cleanText.toLowerCase();
          if (cmd === "/bot" || cmd === "/activar") {
            setHumanPauseForKeys(contactIdentityKeys, 0);
            addLog(`▶️ Iván Eventos reactivado manualmente para [${remoteJid}].`);
          } else if (cmd === "/pausa" || cmd === "/pausar") {
            setHumanPauseForKeys(contactIdentityKeys, Date.now() + 60 * 60 * 1000);
            addLog(`⏸️ Iván Eventos pausado 60 min para [${remoteJid}].`);
          } else {
            // Cancel any pending scheduled event reply since human already replied
            const digits10 = normalizeWaPhoneDigits(msg.key.remoteJidAlt || remoteJid).slice(-10);
            let canceledAny = false;
            for (const q of eventsScheduledQueue) {
              if (
                q.status === "pending" &&
                (contactIdentityKeys.includes(q.jid) || (digits10 && q.phone.slice(-10) === digits10))
              ) {
                q.status = "skipped_human";
                canceledAny = true;
              }
            }
            if (canceledAny) saveEventsQueue(eventsScheduledQueue);

            // If owner sent an Experience Safely Event link or event info, tag this chat as an Event session too!
            if (isEventsInquiry(cleanText)) {
              markEventSessionActive(contactIdentityKeys, Date.now());
            }

            if (getLatestEventSessionTs(contactIdentityKeys) > 0 && EVENTS_HUMAN_PAUSE_MINUTES > 0) {
              setHumanPauseForKeys(contactIdentityKeys, Date.now() + EVENTS_HUMAN_PAUSE_MINUTES * 60 * 1000);
              addLog(`👤 Respuesta humana en evento [${remoteJid}]. Iván Eventos pausado ${EVENTS_HUMAN_PAUSE_MINUTES} min.`);
            }
          }
          addLog(`ℹ️ Mensaje enviado por el usuario a [${remoteJid}]: "${cleanText}"`);
          continue;
        }

        if (msgId) {
          processedMsgIds.add(msgId);
          if (processedMsgIds.size > 300) {
            const firstId = processedMsgIds.values().next().value;
            processedMsgIds.delete(firstId);
          }
        }

        addLog(
          `📩 Mensaje recibido de [${remoteJid}]${
            msg.key.remoteJidAlt ? ` (alt=${msg.key.remoteJidAlt})` : ""
          } (fromMe=${msg.key.fromMe}): "${cleanText}"`
        );

        // ---------------------------------------------------------------------
        // ROUTE CHECK: EXPERIENCE SAFELY EVENTS (IVÁN CONCIERGE) vs INNOCENTIA
        // ---------------------------------------------------------------------
        const lastEventAt = getLatestEventSessionTs(contactIdentityKeys);
        const inActiveEventSession =
          lastEventAt > 0 && Date.now() - lastEventAt < EVENT_SESSION_TTL_MS;
        const liveEvents = await fetchLiveEvents({ apiBase: EVENTS_API_BASE_URL, onLog: addLog });
        const explicitAgency = isExplicitAgencySwitch(cleanText);
        const quotedIsEvents =
          Boolean(quotedText) &&
          (/EXPERIENCE SAFELY EVENTS|experiencesafely\.com\/eventos|cinemabeat/i.test(quotedText) ||
            isEventsInquiry(quotedText, liveEvents));
        const matchesEventTrigger = quotedIsEvents || isEventsInquiry(cleanText, liveEvents);

        if (explicitAgency && inActiveEventSession) {
          clearEventSession(contactIdentityKeys);
        } else if (matchesEventTrigger || inActiveEventSession) {
          markEventSessionActive(contactIdentityKeys, Date.now());

          const pausedUntil = getHumanPauseUntil(contactIdentityKeys);
          if (!isSelfChat && pausedUntil > Date.now()) {
            addLog(`⏸️ Chat de evento [${remoteJid}] en atención humana. Bot pausado.`);
            continue;
          }

          // Respect 8:00 AM – 12:00 AM schedule for real event guests (self-chat stays instant for testing)
          if (!isSelfChat && !isWithinEventsActiveHours()) {
            const nextSend = getNextEventsWindowStart();
            const queued = enqueueEventReply({
              jid: remoteJid,
              phone: msg.key.remoteJidAlt || remoteJid,
              incomingMessage: cleanText,
              hasImage,
              hasDocument,
              sendAfter: nextSend.toISOString(),
              source: "quiet-hours",
            });
            addLog(
              `🌙 Evento fuera de horario (${getEventsLocalClock().formatted} ${EVENTS_TIMEZONE}). Encolado [${queued?.id}] para ${formatEventsLocalDateTime(
                nextSend.toISOString()
              )}.`
            );
            continue;
          }

          await sendIvanEventsReply(sock, remoteJid, {
            message: cleanText,
            hasImage,
            hasDocument,
            isSelfChat,
            identityKeys: contactIdentityKeys,
          });
          continue;
        }

        // Get user session history
        if (!sessionHistories.has(remoteJid)) {
          sessionHistories.set(remoteJid, []);
        }
        const history = sessionHistories.get(remoteJid);

        // Send 'composing' presence indicator safely
        try {
          if (currentSock) await currentSock.sendPresenceUpdate("composing", remoteJid);
        } catch {}

        // Small realistic human typing delay (800ms)
        await new Promise((res) => setTimeout(res, 800));

        // Get Multi-Agent AI reply (Sofía → OpenAI/ChatGPT, Iván → Google Gemini, Groq failover + Supabase project context)
        const reply = await getSmartAIResponse(cleanText, history, remoteJid);

        // Format message with rich icons, headers and clean links for WhatsApp
        let responseText = "";
        let header = "";

        const isEn = reply.lang === "en";
        const projectTag = reply.matchedProject ? `\n📁 _Proyecto: ${reply.matchedProject.company} (${reply.matchedProject.folio})_` : "";

        if (reply.type === "sofia") {
          header = (isEn ? "✨ *SOFÍA • BRAND & DESIGN* 🎨" : "✨ *SOFÍA • MARCA & DISEÑO* 🎨") + projectTag + "\n──────────";
        } else if (reply.type === "ivan") {
          header = (isEn ? "⚡ *IVÁN • SYSTEMS & SEGMENTATION* 💻" : "⚡ *IVÁN • SISTEMAS & SEGMENTACIÓN* 💻") + projectTag + "\n──────────";
        } else {
          header = "🚀 *INNOCENTIA TECH* 💎" + projectTag + "\n──────────";
        }

        let body = reply.text
          .map((p) => {
            let clean = p;
            // 1. Convert markdown links [Text](url) -> *Text* 👉 url
            clean = clean.replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/gi, "*$1* 👉 $2");
            clean = clean.replace(/\[([^\]]+)\]\(\/([^\)]*)\)/gi, (match, text, path) => `*${text}* 👉 https://innocentia.tech/${path}`);

            // 2. Fix standalone /crear-proyecto if not already full URL
            clean = clean.replace(/(?<!https?:\/\/[^\s]*)\/crear-proyecto/gi, "https://innocentia.tech/crear-proyecto");

            // 3. Safety cleanup for duplicate prefixes
            clean = clean.replace(/https?:\/\/innocentia\.techhttps?:\/\/innocentia\.tech/gi, "https://innocentia.tech");
            clean = clean.replace(/https:\/\/innocentia\.tech\/+/gi, "https://innocentia.tech/");

            return clean;
          })
          .join("\n\n");

        body = body
          .replace(/^SOFÍA:\s*/gim, "🎨 *Sofía:* ")
          .replace(/^IVÁN:\s*/gim, "💻 *Iván:* ");

        responseText = `${header}\n\n${body}`;

        // Send reply to WhatsApp with retry in case of momentary socket reconnect
        let sentOk = false;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            const activeSock = currentSock || sock;
            await activeSock.sendMessage(remoteJid, { text: responseText });
            sentOk = true;
            break;
          } catch (sendErr) {
            addLog(`⚠️ Intento ${attempt} de envío falló (${sendErr.message}). Reintentando...`);
            await new Promise((res) => setTimeout(res, 2000));
          }
        }

        if (sentOk) {
          addLog(`📤 Respuesta enviada a [${remoteJid}] (${reply.speaker}): ${reply.text[0].substring(0, 60)}...`);
          // Update history (keep last 8 turns)
          history.push({ sender: "user", text: cleanText });
          history.push({ sender: reply.type, text: responseText });
          if (history.length > 10) {
            sessionHistories.set(remoteJid, history.slice(-10));
          }
        }

        // Send 'available' presence indicator safely
        try {
          if (currentSock) await currentSock.sendPresenceUpdate("available", remoteJid);
        } catch {}
      }
    } catch (msgError) {
      addLog(`❌ Error procesando mensaje entrante: ${msgError.message}`);
    }
  });
}

let latestQrDataUrl = "";

// Simple HTTP server for Render/Railway health checks, visual QR, live logs, and Experience Safely Events API
const PORT = process.env.PORT || 3000;
const handleEventsApiRequest = createEventsApiHandler({
  dataDir: AUTH_DIR,
  onLog: addLog,
});
const server = http.createServer(async (req, res) => {
  if (await handleEventsApiRequest(req, res)) {
    return;
  }

  const urlPath = (req.url || "/").split("?")[0];

  if (urlPath === "/api/events-reservations" && req.method === "GET") {
    const corsHeaders = {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    };
    const expectedKey = process.env.BOT_ADMIN_KEY || process.env.EVENTS_ORGANIZER_KEY || "nohayimposible2026";
    const providedKey = req.headers["x-bot-key"] || req.headers["x-organizer-key"] || "";
    if (providedKey !== expectedKey) {
      res.writeHead(401, corsHeaders);
      res.end(JSON.stringify({ ok: false, error: "No autorizado" }));
      return;
    }
    res.writeHead(200, corsHeaders);
    res.end(JSON.stringify({ ok: true, count: localEventReservations.length, reservations: localEventReservations }, null, 2));
    return;
  }

  if (urlPath === "/api/events-queue" && req.method === "GET") {
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    });
    res.end(
      JSON.stringify(
        {
          schedule: {
            timezone: EVENTS_TIMEZONE,
            startHour: EVENTS_START_HOUR,
            endHour: EVENTS_END_HOUR,
            withinActiveHours: isWithinEventsActiveHours(),
            localTime: getEventsLocalClock().formatted,
            nextWindowStart: getNextEventsWindowStart().toISOString(),
          },
          eventsCache: getEventsCacheStatus(),
          queue: eventsScheduledQueue,
        },
        null,
        2
      )
    );
    return;
  }

  if (urlPath === "/api/events-send-direct" && req.method === "POST") {
    const expectedKey = process.env.BOT_ADMIN_KEY || process.env.EVENTS_ORGANIZER_KEY || "nohayimposible2026";
    const providedKey = req.headers["x-bot-key"] || req.headers["x-organizer-key"] || "";
    if (providedKey !== expectedKey) {
      res.writeHead(401, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "No autorizado" }));
      return;
    }

    let rawBody = "";
    for await (const chunk of req) {
      rawBody += chunk;
      if (rawBody.length > 5_000_000) break;
    }

    try {
      const payload = JSON.parse(rawBody || "{}");
      const phone = String(payload.phone || "").trim();
      const text = String(payload.text || "").trim();
      const pauseHours = Math.max(0, Number(payload.pauseHours ?? 48));
      if (!phone || !text) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: "Los campos 'phone' y 'text' son obligatorios" }));
        return;
      }
      if (!isWhatsAppConnected || !currentSock) {
        res.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: "WhatsApp no está conectado en este momento" }));
        return;
      }
      const activeSock = currentSock;
      const resolvedJid = await resolveVerifiedEventJid(activeSock, phone);
      const imageBase64 = String(payload.imageBase64 || "").trim();
      if (imageBase64) {
        const imgBuf = Buffer.from(imageBase64, "base64");
        await activeSock.sendMessage(resolvedJid, { image: imgBuf, caption: text });
      } else {
        await activeSock.sendMessage(resolvedJid, { text });
      }
      const keys = await collectEventIdentityKeys(activeSock, [resolvedJid, phone]);
      markEventSessionActive(keys, Date.now());
      if (pauseHours > 0) {
        setHumanPauseForKeys(keys, Date.now() + pauseHours * 60 * 60 * 1000);
      }
      addLog(`📩 Mensaje directo enviado a [${resolvedJid}] (bot pausado ${pauseHours}h para atención humana).`);
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, jid: resolvedJid, pausedHours: pauseHours }));
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: err?.message || String(err) }));
    }
    return;
  }

  if (urlPath === "/api/events-send-now" && req.method === "POST") {
    const expectedKey = process.env.BOT_ADMIN_KEY || process.env.EVENTS_ORGANIZER_KEY || "nohayimposible2026";
    const providedKey = req.headers["x-bot-key"] || "";
    if (providedKey !== expectedKey) {
      res.writeHead(401, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "No autorizado" }));
      return;
    }

    let rawBody = "";
    for await (const chunk of req) {
      rawBody += chunk;
      if (rawBody.length > 5_000_000) break;
    }

    try {
      const payload = JSON.parse(rawBody || "{}");
      const phone = String(payload.phone || "").trim();
      const incomingMessage = String(
        payload.message ||
          "Hola, quiero solicitar una invitación y reservar para CinemaBeat el 26 de diciembre."
      ).trim();
      const sendNow = payload.sendNow !== false;

      if (!phone) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "El campo 'phone' es obligatorio" }));
        return;
      }

      if (!sendNow) {
        const sendAfter = payload.sendAfter || getNextEventsWindowStart().toISOString();
        const queued = enqueueEventReply({
          phone,
          incomingMessage,
          sendAfter,
          source: "manual",
        });
        addLog(`🗓️ Respuesta programada [${queued?.id}] para +${queued?.phone} (${formatEventsLocalDateTime(sendAfter)}).`);
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, mode: "queued", item: queued }, null, 2));
        return;
      }

      if (!isWhatsAppConnected || !currentSock) {
        res.writeHead(503, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: "WhatsApp no está conectado en este momento" }));
        return;
      }

      const resolvedJid = await resolveVerifiedEventJid(currentSock, phone);
      addLog(`🚀 Envío inmediato de prueba IVÁN EVENTOS hacia [${resolvedJid}]...`);
      const { sentOk, reply, lastErr } = await sendIvanEventsReply(currentSock, resolvedJid, {
        message: incomingMessage,
      });

      res.writeHead(sentOk ? 200 : 500, { "Content-Type": "application/json; charset=utf-8" });
      res.end(
        JSON.stringify(
          {
            ok: sentOk,
            mode: "sent_now",
            jid: resolvedJid,
            provider: reply?.provider,
            model: reply?.model,
            preview: reply?.text?.[0]?.slice(0, 120),
            error: lastErr ? lastErr.message : null,
          },
          null,
          2
        )
      );
    } catch (err) {
      res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  if (urlPath === "/api/events-deliver-ticket" && req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, x-bot-key, x-organizer-key",
    });
    res.end();
    return;
  }

  if (urlPath === "/api/events-deliver-ticket" && req.method === "POST") {
    const corsHeaders = {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    };
    const expectedKey = process.env.BOT_ADMIN_KEY || process.env.EVENTS_ORGANIZER_KEY || "nohayimposible2026";
    const providedKey = req.headers["x-bot-key"] || req.headers["x-organizer-key"] || "";
    if (providedKey !== expectedKey) {
      res.writeHead(401, corsHeaders);
      res.end(JSON.stringify({ ok: false, error: "No autorizado" }));
      return;
    }

    let rawBody = "";
    for await (const chunk of req) {
      rawBody += chunk;
      if (rawBody.length > 200_000) break;
    }

    try {
      const payload = JSON.parse(rawBody || "{}");
      const evt = payload.event || {};
      const reg = payload.registration || {};
      const origin = String(payload.origin || EVENTS_API_BASE_URL || "https://www.experiencesafely.com").replace(/\/+$/, "");
      const channels = payload.channels || { whatsapp: true, email: true };

      const passCode = String(reg.passCode || reg.id || "").toUpperCase();
      const passUrl = `${origin}/eventos/${encodeURIComponent(evt.slug || "cinemabeat")}/pase/${encodeURIComponent(
        reg.passCode || reg.id || ""
      )}`;
      const guestFirstName = String(reg.fullName || "Invitado").trim().split(/\s+/)[0];
      const guestsCount = Number(reg.guestsCount || 1);
      const totalAmount = Number(reg.totalAmount || 0);
      const isPaid = reg.paymentStatus === "paid";
      const isCourtesy = reg.paymentStatus === "courtesy" || totalAmount === 0;

      const esc = (s) =>
        String(s || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");

      let dateNice = String(evt.eventDate || "");
      try {
        const [y, m, d] = dateNice.split("-").map(Number);
        if (y && m && d) {
          dateNice = new Date(Date.UTC(y, m - 1, d, 18, 0, 0)).toLocaleDateString("es-MX", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: EVENTS_TIMEZONE,
          });
        }
      } catch {
        // keep raw
      }

      const result = {
        ok: true,
        passCode,
        passUrl,
        whatsapp: { attempted: false, sent: false, jid: null, error: null },
        email: { attempted: false, sent: false, id: null, error: null },
      };

      // 1. AUTOMATIC WHATSAPP DELIVERY (REAL QR IMAGE + VERIFIED TICKET CAPTION)
      const sendWaTask = async () => {
        if (channels.whatsapp === false) return;
        result.whatsapp.attempted = true;
        const phone = String(reg.phone || "").trim();
        if (!phone) {
          result.whatsapp.error = "El invitado no tiene número de WhatsApp registrado.";
          return;
        }
        if (!isWhatsAppConnected || !currentSock) {
          result.whatsapp.error = "WhatsApp Bot no está conectado en este momento.";
          return;
        }
        try {
          const resolvedJid = await resolveVerifiedEventJid(currentSock, phone);
          result.whatsapp.jid = resolvedJid;

          const paymentLine = isCourtesy
            ? "• *Estatus:* Cortesía / Lista confirmada ✓"
            : isPaid
            ? `• *Estatus de pago:* PAGADO Y VERIFICADO ✓ ($${totalAmount.toLocaleString("es-MX")} MXN)`
            : `• *Total:* $${totalAmount.toLocaleString("es-MX")} MXN`;

          const caption = [
            `⚡ *BOLETO QR CONFIRMADO — ${evt.title || "Experience Safely Events"}*`,
            `──────────`,
            `¡Hola *${guestFirstName}*! ${
              isPaid
                ? "Tu pago ha sido *VERIFICADO* ✓. Aquí tienes tu Pase QR oficial:"
                : "Tu acceso ha sido *APROBADO* ✓. Aquí tienes tu Pase QR oficial:"
            }`,
            ``,
            `• *Invitado:* ${reg.fullName || ""}`,
            `• *Fecha:* ${dateNice}${evt.startTime ? ` · ${evt.startTime}` : ""}`,
            `• *Lugar:* ${evt.venueName || ""}${evt.venueAddress ? ` (${evt.venueAddress})` : ""}`,
            `• *Acceso:* ${reg.tierName || ""} (${guestsCount} ${guestsCount === 1 ? "persona" : "personas"})`,
            reg.tableLabel ? `• *Mesa asignada:* ${reg.tableLabel}` : "",
            reg.tablePackage ? `• *Paquete botellas:* ${reg.tablePackage}` : "",
            paymentLine,
            `• *Código QR:* *${passCode}*`,
            ``,
            `Presenta este código QR al llegar al acceso o abre tu Pase Digital aquí:`,
            passUrl,
            evt.mapsUrl ? `\nUbicación Google Maps:\n${evt.mapsUrl}` : "",
            ``,
            `Nos vemos en la pista — *Experience Safely Events*`,
          ]
            .filter(Boolean)
            .join("\n");

          const qrBuffer = await QRCode.toBuffer(passUrl, {
            width: 540,
            margin: 2,
            color: { dark: "#0a0d14", light: "#ffffff" },
          });

          const activeSock = currentSock;
          await activeSock.sendMessage(resolvedJid, {
            image: qrBuffer,
            caption,
          });

          const keys = await collectEventIdentityKeys(activeSock, [resolvedJid, phone]);
          markEventSessionActive(keys, Date.now());
          result.whatsapp.sent = true;
          addLog(`🎟️ Boleto QR enviado AUTOMÁTICAMENTE por WhatsApp a [${resolvedJid}] (${passCode})`);
        } catch (waErr) {
          result.whatsapp.error = waErr?.message || String(waErr);
          addLog(`⚠️ Error enviando boleto automático por WhatsApp: ${result.whatsapp.error}`);
        }
      };

      // 2. AUTOMATIC EMAIL DELIVERY (GMAIL SMTP PRIMARY WITH INLINE QR PNG, RESEND FALLBACK)
      const sendEmailTask = async () => {
        if (channels.email === false) return;
        result.email.attempted = true;
        const recipient = String(reg.email || "").trim();
        if (!recipient || !recipient.includes("@")) {
          result.email.error = "El invitado no tiene un correo electrónico válido.";
          return;
        }
        const gmailUser = String(process.env.GMAIL_USER || "").trim();
        const gmailPass = String(process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "").trim();
        const resendKey = process.env.RESEND_API_KEY || "";

        if (!gmailUser && !resendKey) {
          result.email.error = "Configura GMAIL_USER + GMAIL_APP_PASSWORD o RESEND_API_KEY en el servidor.";
          return;
        }

        try {
          const flyerRaw = String(evt.ticketBannerUrl || evt.flyerUrl || "").trim();
          const bannerUrl = !flyerRaw
            ? `${origin}/og-image.jpg`
            : /^data:image\//i.test(flyerRaw)
            ? `${origin}/api/og-image?slug=${encodeURIComponent(evt.slug || "")}`
            : /^https?:\/\//i.test(flyerRaw)
            ? flyerRaw
            : `${origin}${flyerRaw.startsWith("/") ? flyerRaw : `/${flyerRaw}`}`;
          const useGmailSmtp = Boolean(gmailUser && gmailPass);
          const qrImgSrc = useGmailSmtp
            ? "cid:ticket-qr@experiencesafely.com"
            : `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodeURIComponent(
                passUrl
              )}`;
          const paymentBadge = isCourtesy
            ? "CORTESÍA CONFIRMADA"
            : isPaid
            ? `PAGO VERIFICADO · $${totalAmount.toLocaleString("es-MX")} MXN`
            : `RESERVA CONFIRMADA · $${totalAmount.toLocaleString("es-MX")} MXN`;

          const subject = `🎟️ Tu Boleto QR Confirmado — ${evt.title || "Experience Safely Events"} (${passCode})`;
          const html = `<!doctype html>
<html lang="es">
<head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:24px;background:#0a090c;font-family:Arial,Helvetica,sans-serif;color:#f6efe6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#141118;border:1px solid #3c2f25;border-radius:18px;overflow:hidden;">
    <tr><td style="padding:0;"><img src="${esc(bannerUrl)}" alt="${esc(evt.title)}" style="width:100%;max-height:240px;object-fit:cover;display:block;" /></td></tr>
    <tr><td style="padding:24px 26px;">
      <div style="display:inline-block;padding:5px 12px;border-radius:999px;background:#0d3b38;border:1px solid #00c2b3;color:#4ff0e3;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:14px;">✅ ${esc(paymentBadge)}</div>
      <h1 style="margin:0 0 6px;font-size:24px;color:#f4dfc1;line-height:1.2;">${esc(evt.title || "Evento")}</h1>
      <p style="margin:0 0 18px;font-size:14px;color:#d6cdc2;line-height:1.5;">¡Hola <strong>${esc(guestFirstName)}</strong>! ${
            isPaid
              ? "Tu pago ha sido verificado y tu Pase QR oficial ya está listo para presentar en la entrada."
              : "Tu acceso ha sido aprobado y tu Pase QR oficial ya está listo para presentar en la entrada."
          }</p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#1c1722;border:1px solid #322836;border-radius:12px;padding:14px;margin-bottom:20px;font-size:13px;">
        <tr><td style="padding:5px 0;color:#b8aa98;">Invitado:</td><td style="padding:5px 0;text-align:right;font-weight:700;color:#ffffff;">${esc(reg.fullName)}</td></tr>
        <tr><td style="padding:5px 0;color:#b8aa98;">Fecha y hora:</td><td style="padding:5px 0;text-align:right;font-weight:700;color:#ffffff;">${esc(dateNice)} · ${esc(evt.startTime || "")}</td></tr>
        <tr><td style="padding:5px 0;color:#b8aa98;">Lugar:</td><td style="padding:5px 0;text-align:right;font-weight:700;color:#ffffff;">${esc(evt.venueName || "")}</td></tr>
        <tr><td style="padding:5px 0;color:#b8aa98;">Acceso:</td><td style="padding:5px 0;text-align:right;font-weight:700;color:#f4dfc1;">${esc(reg.tierName || "")} (${guestsCount} pax)</td></tr>
        ${
          reg.tableLabel
            ? `<tr><td style="padding:5px 0;color:#b8aa98;">Mesa asignada:</td><td style="padding:5px 0;text-align:right;font-weight:700;color:#4ff0e3;">🍾 ${esc(reg.tableLabel)}</td></tr>`
            : ""
        }
        ${
          reg.tablePackage
            ? `<tr><td style="padding:5px 0;color:#b8aa98;">Paquete botellas:</td><td style="padding:5px 0;text-align:right;font-weight:700;color:#ffc857;">🥃 ${esc(reg.tablePackage)}</td></tr>`
            : ""
        }
        <tr><td style="padding:5px 0;color:#b8aa98;">Código de pase:</td><td style="padding:5px 0;text-align:right;font-family:monospace;font-size:15px;font-weight:700;color:#4ff0e3;">${esc(passCode)}</td></tr>
      </table>
      <div style="text-align:center;background:#ffffff;border-radius:14px;padding:18px;margin-bottom:20px;">
        <img src="${esc(qrImgSrc)}" alt="QR Pase ${esc(passCode)}" width="210" height="210" style="display:block;margin:0 auto 8px;" />
        <div style="font-family:monospace;font-size:16px;font-weight:700;color:#0b1322;letter-spacing:2px;">${esc(passCode)}</div>
        <div style="font-size:11px;color:#555;margin-top:4px;">Presenta este código QR en el acceso de ${esc(evt.venueName || "")}</div>
      </div>
      <div style="text-align:center;">
        <a href="${esc(passUrl)}" style="display:inline-block;padding:13px 24px;border-radius:12px;background:#c41e2e;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">🎟️ Abrir y Descargar mi Pase Digital</a>
      </div>
      ${
        evt.mapsUrl
          ? `<p style="text-align:center;margin:14px 0 0;"><a href="${esc(evt.mapsUrl)}" style="color:#4ff0e3;font-size:12px;text-decoration:underline;">📍 Ver ubicación en Google Maps</a></p>`
          : ""
      }
      <p style="margin:22px 0 0;padding-top:14px;border-top:1px solid #2b2330;font-size:11px;color:#8e847a;text-align:center;">Emitido y verificado a través de Experience Safely Events · Yucatán</p>
    </td></tr>
  </table>
</body>
</html>`;

          if (useGmailSmtp) {
            const qrPngBuffer = await QRCode.toBuffer(passUrl, {
              width: 480,
              margin: 2,
              color: { dark: "#0a0d14", light: "#ffffff" },
            });
            const transporter = nodemailer.createTransport({
              service: "gmail",
              auth: {
                user: gmailUser,
                pass: gmailPass,
              },
            });
            const info = await transporter.sendMail({
              from: `Experience Safely Events <${gmailUser}>`,
              to: recipient,
              subject,
              html,
              attachments: [
                {
                  filename: `pase-qr-${passCode}.png`,
                  content: qrPngBuffer,
                  cid: "ticket-qr@experiencesafely.com",
                },
              ],
            });
            result.email.sent = true;
            result.email.id = info?.messageId || "gmail-smtp";
            addLog(`📧 Boleto QR enviado AUTOMÁTICAMENTE por Gmail (${gmailUser}) a [${recipient}] (${passCode})`);
            return;
          }

          const fromEmail =
            process.env.TICKET_FROM_EMAIL || "Experience Safely Events <eventos@innocentia.tech>";
          const resendRes = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: fromEmail,
              to: [recipient],
              subject,
              html,
            }),
          });
          const resendData = await resendRes.json();
          if (!resendRes.ok) {
            result.email.error = resendData?.message || `Resend HTTP ${resendRes.status}`;
            addLog(`⚠️ Error Resend enviando correo a [${recipient}]: ${result.email.error}`);
          } else {
            result.email.sent = true;
            result.email.id = resendData?.id || "";
            addLog(`📧 Boleto QR enviado AUTOMÁTICAMENTE por Resend a [${recipient}] (${passCode})`);
          }
        } catch (mailErr) {
          result.email.error = mailErr?.message || String(mailErr);
          addLog(`⚠️ Excepción enviando correo automático: ${result.email.error}`);
        }
      };

      await Promise.all([sendWaTask(), sendEmailTask()]);

      res.writeHead(200, corsHeaders);
      res.end(JSON.stringify(result, null, 2));
    } catch (err) {
      res.writeHead(400, corsHeaders);
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  if (urlPath === "/refresh-events") {
    const evts = await fetchLiveEvents({ force: true, apiBase: EVENTS_API_BASE_URL, onLog: addLog });
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ refreshed: true, count: evts.length, slugs: evts.map((e) => e.slug) }));
    return;
  }

  if (urlPath === "/logs") {
    const evCache = getEventsCacheStatus();
    const evActive = isWithinEventsActiveHours();
    const evClock = getEventsLocalClock();
    const evPending = eventsScheduledQueue.filter((i) => i.status === "pending");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta http-equiv="refresh" content="4">
  <title>Live Logs - Innocentia + Iván Events WhatsApp Bot</title>
  <style>
    body { background: #07070D; color: #00D1FF; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", monospace; padding: 25px; margin: 0; }
    .card { background: #11111E; border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 20px; max-width: 900px; margin: 0 auto 16px; box-shadow: 0 0 30px rgba(0,0,0,0.5); }
    h2 { color: #fff; margin-top: 0; font-size: 18px; }
    .status-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-weight: bold; font-size: 12px; margin-bottom: 10px; margin-right: 8px; }
    .connected { background: rgba(0, 255, 128, 0.15); color: #00FF80; border: 1px solid #00FF80; }
    .waiting { background: rgba(255, 180, 0, 0.15); color: #FFB400; border: 1px solid #FFB400; }
    .engine-row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
    .engine-pill { padding: 4px 10px; border-radius: 10px; font-size: 11px; font-weight: 700; border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.04); color: #D1D5DB; }
    .engine-ok { border-color: rgba(0,255,128,0.4); color: #00FF80; background: rgba(0,255,128,0.08); }
    .engine-warn { border-color: rgba(255,180,0,0.4); color: #FFB400; background: rgba(255,180,0,0.08); }
    .terminal { background: #05050A; border-radius: 10px; padding: 15px; font-family: monospace; font-size: 13px; line-height: 1.6; max-height: 500px; overflow-y: auto; color: #D1D5DB; }
    .log-line { margin: 3px 0; }
  </style>
</head>
<body>
  <div class="card">
    <h2>🚀 Innocentia Tech + 🎬 Iván Eventos • WhatsApp Live Monitor</h2>
    <div class="status-badge ${isWhatsAppConnected ? "connected" : "waiting"}">
      ${isWhatsAppConnected ? "🟢 CONECTADO A WHATSAPP (24/7 ACTIVO)" : "🟡 ESPERANDO CONEXIÓN"}
    </div>
    <div class="engine-row">
      <span class="engine-pill ${openaiApiKey ? "engine-ok" : "engine-warn"}">🎨 Sofía (Diseño/Marca): ${openaiApiKey ? "OpenAI ChatGPT ✅" : "Respaldo Groq"}</span>
      <span class="engine-pill ${geminiApiKey ? "engine-ok" : "engine-warn"}">⚙️ Iván (Sistemas/Eventos): ${geminiApiKey ? "Google Gemini ✅" : "Respaldo Groq"}</span>
      <span class="engine-pill ${supabaseUrl && supabaseAnonKey ? "engine-ok" : "engine-warn"}">🗄️ Proyectos Supabase: ${supabaseUrl && supabaseAnonKey ? "Conectado ✅" : "Solo registro local"}</span>
      <span class="engine-pill ${evCache.source === "live_api" ? "engine-ok" : "engine-warn"}">🎬 Experience Safely Events: ${evCache.slugs.join(", ") || "—"} (${evActive ? `☀️ Activo ${evClock.formatted}` : `🌙 Nocturno ${evClock.formatted} · Abre 8:00 AM`})</span>
      <span class="engine-pill ${evPending.length > 0 ? "engine-warn" : "engine-ok"}">⏰ Cola Eventos: ${evPending.length} pendiente(s)</span>
    </div>
    <div class="terminal">
      ${logBuffer.map((l) => `<div class="log-line">${l}</div>`).join("") || "<div>Iniciando logs...</div>"}
    </div>
  </div>
</body>
</html>`);
    return;
  }

  if (req.url === "/reset" || req.url === "/logout") {
    try {
      cleanupCurrentSocket();
      if (fs.existsSync(AUTH_DIR)) {
        const files = fs.readdirSync(AUTH_DIR);
        for (const file of files) {
          try {
            fs.rmSync(path.join(AUTH_DIR, file), { recursive: true, force: true });
          } catch {}
        }
      }
      isWhatsAppConnected = false;
      latestQrDataUrl = "";
      addLog("🔄 Sesión reseteada a solicitud del usuario. Generando nuevo código QR...");
      scheduleReconnect(800);
      res.writeHead(302, { Location: "/qr" });
      res.end();
      return;
    } catch (e) {
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end("Error reseteando sesión: " + e.message);
      return;
    }
  }

  if (urlPath === "/api/status") {
    res.writeHead(200, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    });
    res.end(
      JSON.stringify({
        connected: isWhatsAppConnected,
        qr: latestQrDataUrl || null,
        lastConnected: lastConnectedAt,
        agents: {
          sofia: openaiApiKey ? "openai-chatgpt" : "groq-failover",
          ivan: geminiApiKey ? "google-gemini" : "groq-failover",
          supabaseProjects: Boolean(supabaseUrl && supabaseAnonKey),
          experienceSafelyEvents: getEventsCacheStatus(),
        },
        eventsSchedule: {
          timezone: EVENTS_TIMEZONE,
          startHour: EVENTS_START_HOUR,
          endHour: EVENTS_END_HOUR,
          withinActiveHours: isWithinEventsActiveHours(),
          pendingQueueCount: eventsScheduledQueue.filter((i) => i.status === "pending").length,
        },
      })
    );
    return;
  }

  if (req.url === "/qr") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Vincular WhatsApp - Innocentia Tech</title>
  <style>
    body { background: #07070D; color: #fff; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; text-align: center; }
    .card { background: #11111E; border: 1px solid rgba(0, 209, 255, 0.3); border-radius: 24px; padding: 32px 24px; max-width: 440px; width: 100%; box-shadow: 0 0 50px rgba(0, 209, 255, 0.2); transition: all 0.3s ease; }
    h1 { font-size: 21px; color: #00D1FF; margin: 0 0 8px; }
    p { color: #9CA3AF; font-size: 13px; line-height: 1.5; margin-bottom: 16px; }
    .qr-container { background: #fff; padding: 12px; border-radius: 16px; display: inline-block; box-shadow: 0 8px 25px rgba(0,0,0,0.5); min-width: 260px; min-height: 260px; }
    .qr-container img { display: block; width: 260px; height: 260px; object-fit: contain; }
    .steps { text-align: left; background: rgba(255,255,255,0.03); border-radius: 12px; padding: 12px 18px; margin: 18px 0; font-size: 13px; color: #D1D5DB; }
    .steps ol { margin: 0; padding-left: 18px; }
    .steps li { margin-bottom: 5px; }
    .btn { display: inline-block; padding: 11px 20px; border-radius: 12px; font-weight: 600; font-size: 13px; text-decoration: none; transition: all 0.2s ease; }
    .btn-reset { color: #FFB400; background: rgba(255, 180, 0, 0.1); border: 1px solid rgba(255, 180, 0, 0.3); }
    .btn-reset:hover { background: rgba(255, 180, 0, 0.25); color: #fff; }
    .btn-danger { background: rgba(239, 68, 68, 0.15); color: #F87171; border: 1px solid rgba(239, 68, 68, 0.3); }
    .btn-danger:hover { background: rgba(239, 68, 68, 0.3); color: #fff; }
    .btn-secondary { background: rgba(0, 209, 255, 0.1); color: #00D1FF; border: 1px solid rgba(0, 209, 255, 0.3); }
    .spinner { width: 44px; height: 44px; border: 4px solid rgba(0, 209, 255, 0.2); border-top-color: #00D1FF; border-radius: 50%; animation: spin 1s linear infinite; margin: 80px auto; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .status-text { font-size: 12px; color: #00D1FF; margin-top: 12px; }
  </style>
</head>
<body>
  <div class="card" id="mainCard">
    <div id="loadingView">
      <div class="spinner"></div>
      <h1>Generando código QR...</h1>
      <p>Iniciando servicio de WhatsApp en la nube.</p>
    </div>

    <div id="qrView" style="display: none;">
      <h1>🚀 Vincular WhatsApp Innocentia Tech</h1>
      <p>Escanea este código con tu cuenta oficial de WhatsApp Business:</p>
      <div class="qr-container">
        <img id="qrImage" src="" alt="Código QR WhatsApp" />
      </div>
      <div class="steps">
        <ol>
          <li>Abre <b>WhatsApp Business</b> en tu teléfono.</li>
          <li>Toca <b>Ajustes</b> ➔ <b>Dispositivos vinculados</b>.</li>
          <li>Toca <b>Vincular un dispositivo</b> y apunta la cámara a este QR.</li>
        </ol>
      </div>
      <div>
        <a href="/reset" class="btn btn-reset">🔄 Generar nuevo código QR</a>
      </div>
      <div class="status-text">🟢 Código activo listo para escanear</div>
    </div>

    <div id="connectedView" style="display: none;">
      <div style="font-size: 48px; margin-bottom: 12px;">✅</div>
      <h1 style="color: #00FF80;">WhatsApp Conectado</h1>
      <p>El bot de Sofía e Iván está atendiendo clientes 24/7 de forma automática y permanente.</p>
      <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 20px;">
        <a href="/logs" class="btn btn-secondary">📊 Ver monitor de mensajes en vivo</a>
        <a href="/reset" class="btn btn-danger" onclick="return confirm('¿Seguro que deseas desvincular?');">🔄 Desvincular / Vincular otro número</a>
      </div>
    </div>
  </div>

  <script>
    let currentQr = "";
    async function checkStatus() {
      try {
        const res = await fetch("/api/status");
        if (!res.ok) return;
        const data = await res.json();

        const loadingView = document.getElementById("loadingView");
        const qrView = document.getElementById("qrView");
        const connectedView = document.getElementById("connectedView");
        const qrImage = document.getElementById("qrImage");
        const card = document.getElementById("mainCard");

        if (data.connected) {
          loadingView.style.display = "none";
          qrView.style.display = "none";
          connectedView.style.display = "block";
          card.style.borderColor = "rgba(0, 255, 128, 0.4)";
          card.style.boxShadow = "0 0 50px rgba(0, 255, 128, 0.2)";
        } else if (data.qr) {
          if (currentQr !== data.qr) {
            currentQr = data.qr;
            qrImage.src = data.qr;
          }
          loadingView.style.display = "none";
          connectedView.style.display = "none";
          qrView.style.display = "block";
          card.style.borderColor = "rgba(0, 209, 255, 0.4)";
          card.style.boxShadow = "0 0 50px rgba(0, 209, 255, 0.2)";
        } else {
          loadingView.style.display = "block";
          qrView.style.display = "none";
          connectedView.style.display = "none";
        }
      } catch (err) {
        console.log("Polling status...", err);
      }
    }

    // Initial check and seamless non-blocking background polling
    checkStatus();
    setInterval(checkStatus, 2000);
  </script>
</body>
</html>`);
    return;
  }

  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(
    JSON.stringify({
      status: "online",
      bot: "Innocentia Tech Dual Core",
      whatsapp_connected: isWhatsAppConnected,
      last_connected_at: lastConnectedAt,
      timestamp: new Date().toISOString(),
    })
  );
});

process.on("uncaughtException", (err) => {
  addLog(`⚠️ Uncaught Exception: ${err.message}`);
});
process.on("unhandledRejection", (reason) => {
  addLog(`⚠️ Unhandled Rejection: ${reason}`);
});

function gracefulShutdown(signal) {
  console.log(`🛑 Recibido ${signal}. Cerrando socket anterior limpiamente sin reconectar...`);
  isShuttingDown = true;
  if (eventsQueueInterval) clearInterval(eventsQueueInterval);
  cleanupCurrentSocket();
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 2000);
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

server.listen(PORT, "0.0.0.0", () => {
  console.log(`🌐 Servidor HTTP activo en 0.0.0.0:${PORT} (listo para Render/Railway)`);
});

eventsQueueInterval = setInterval(() => {
  processEventsScheduledQueue().catch((err) => addLog(`⚠️ Error en cola Eventos: ${err.message}`));
}, 20_000);

startWhatsAppBot();
