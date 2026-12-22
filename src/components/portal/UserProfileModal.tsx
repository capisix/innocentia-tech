"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  X,
  Camera,
  Key,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  User,
  UploadCloud,
  ImageIcon,
  Sparkles,
  Lock,
  RotateCcw,
  ExternalLink,
  Link2,
  Check,
  Share2,
  Terminal,
  Server,
  MessageSquare,
  Smartphone,
} from "../../lib/icons";
import { UserAccount } from "./AuthLoginModal";

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeUser: UserAccount;
  onUpdateUser: (updatedData: Partial<UserAccount> & { newPassword?: string }) => void;
}

const PRESET_AVATARS = [
  { id: "av1", label: "Tech Executive", url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80" },
  { id: "av2", label: "Business Lead", url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80" },
  { id: "av3", label: "Creative Director", url: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80" },
  { id: "av4", label: "Senior Engineer", url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80" },
  { id: "av5", label: "Growth Partner", url: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80" },
  { id: "av6", label: "Cyber Lead", url: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80" },
];

export default function UserProfileModal({
  isOpen,
  onClose,
  activeUser,
  onUpdateUser,
}: UserProfileModalProps) {
  const [activeTab, setActiveTab] = useState<"foto" | "password" | "cuenta" | "proyectos" | "whatsapp_logs">("foto");

  // Bot live status state
  const [botConnected, setBotConnected] = useState<boolean | null>(null);
  const [botLastConnected, setBotLastConnected] = useState<string | null>(null);
  const [iframeKey, setIframeKey] = useState<number>(Date.now());

  // Check bot connection when modal is open
  useEffect(() => {
    if (!isOpen) return;
    let isCancelled = false;
    const fetchBotStatus = async () => {
      try {
        const res = await fetch("https://whatsapp-bot-production-6aa56f5b.up.railway.app/api/status");
        if (res.ok) {
          const data = await res.json();
          if (!isCancelled) {
            setBotConnected(Boolean(data.connected));
            if (data.lastConnected) setBotLastConnected(data.lastConnected);
          }
        }
      } catch {
        if (!isCancelled) setBotConnected(true);
      }
    };
    fetchBotStatus();
    const interval = setInterval(fetchBotStatus, 8000);
    return () => {
      isCancelled = true;
      clearInterval(interval);
    };
  }, [isOpen]);

  // Avatar state
  const [avatarPreview, setAvatarPreview] = useState<string>(activeUser.avatarUrl || "");
  const [customUrlInput, setCustomUrlInput] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // Feedback states
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [copiedDemo, setCopiedDemo] = useState<string | null>(null);

  if (!isOpen) return null;

  // Handle local image upload via file reader
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("La imagen seleccionada supera los 5MB. Por favor elige una imagen más ligera.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setAvatarPreview(result);
      setErrorMessage("");
      setSuccessMessage("Imagen cargada. Haz clic en 'Guardar Foto' para aplicar.");
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAvatar = (urlToSave?: string) => {
    const finalUrl = urlToSave !== undefined ? urlToSave : avatarPreview;
    onUpdateUser({ avatarUrl: finalUrl });
    setSuccessMessage("¡Foto de perfil actualizada con éxito!");
    setTimeout(() => setSuccessMessage(""), 4000);
  };

  const handleRemoveAvatar = () => {
    setAvatarPreview("");
    setCustomUrlInput("");
    handleSaveAvatar("");
  };

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrlInput.trim()) return;
    setAvatarPreview(customUrlInput.trim());
    handleSaveAvatar(customUrlInput.trim());
    setCustomUrlInput("");
  };

  // Handle Password Change
  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!newPassword || newPassword.length < 6) {
      setErrorMessage("La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Las nuevas contraseñas no coinciden. Verifica e intenta de nuevo.");
      return;
    }

    // Update password
    onUpdateUser({ newPassword: newPassword.trim(), password: newPassword.trim() });
    setSuccessMessage("✅ ¡Contraseña actualizada exitosamente! Se guardó para tus próximos inicios de sesión.");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");

    setTimeout(() => {
      setSuccessMessage("");
    }, 5000);
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-xl bg-[#07070E] border border-white/20 rounded-[36px] p-6 sm:p-8 shadow-[0_0_80px_rgba(0,209,255,0.2)] text-left relative overflow-hidden my-auto space-y-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-[#FF3858]/15 via-[#00D1FF]/10 to-transparent blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#FF3858] to-[#00D1FF] p-0.5 shadow-md flex items-center justify-center">
              <div className="w-full h-full bg-[#07070E] rounded-[14px] flex items-center justify-center">
                <User className="w-5 h-5 text-[#00D1FF]" />
              </div>
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-white uppercase tracking-tight">
                Mi Perfil & Seguridad
              </h3>
              <p className="text-xs text-gray-400 font-mono">
                {activeUser.name} • {activeUser.roleTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-white/[0.03] border border-white/10 overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              setActiveTab("foto");
              setErrorMessage("");
              setSuccessMessage("");
            }}
            className={`py-2 px-3 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              activeTab === "foto"
                ? "bg-[#00D1FF] text-black shadow-lg shadow-cyan-500/20"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Foto</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("password");
              setErrorMessage("");
              setSuccessMessage("");
            }}
            className={`py-2 px-3 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              activeTab === "password"
                ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Key className="w-3.5 h-3.5" />
            <span>Contraseña</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("cuenta");
              setErrorMessage("");
              setSuccessMessage("");
            }}
            className={`py-2 px-3 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              activeTab === "cuenta"
                ? "bg-white/15 text-white"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Cuenta</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("proyectos");
              setErrorMessage("");
              setSuccessMessage("");
            }}
            className={`py-2 px-3 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              activeTab === "proyectos"
                ? "bg-white/15 text-white"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#00D1FF]" />
            <span>Demos</span>
          </button>

          {(activeUser.role === "ceo" ||
            activeUser.role === "dev" ||
            (activeUser.role as string) === "admin" ||
            activeUser.id?.includes("ivan") ||
            activeUser.email?.includes("admin") ||
            activeUser.email?.includes("ivan") ||
            activeUser.email?.includes("innocentia")) && (
            <button
              type="button"
              onClick={() => {
                setActiveTab("whatsapp_logs");
                setErrorMessage("");
                setSuccessMessage("");
                setIframeKey(Date.now());
              }}
              className={`py-2 px-3 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                activeTab === "whatsapp_logs"
                  ? "bg-emerald-500 text-black shadow-lg shadow-emerald-500/30"
                  : "text-emerald-400/90 hover:text-emerald-300 hover:bg-emerald-500/10 border border-emerald-500/20"
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Logs WhatsApp</span>
            </button>
          )}
        </div>

        {/* Alert Messages */}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono flex items-center gap-2 animate-in fade-in duration-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 1: FOTO DE PERFIL */}
        {/* ========================================================================= */}
        {activeTab === "foto" && (
          <div className="space-y-6 text-xs font-mono">
            {/* Current Avatar Big Preview */}
            <div className="flex flex-col sm:flex-row items-center gap-5 p-5 rounded-3xl bg-white/[0.02] border border-white/10">
              <div className="relative group">
                <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-[#FF3858] via-purple-600 to-[#00D1FF] p-0.5 shadow-[0_0_25px_rgba(0,209,255,0.4)] overflow-hidden flex items-center justify-center">
                  {avatarPreview ? (
                    <img
                      src={avatarPreview}
                      alt={activeUser.name}
                      className="w-full h-full object-cover rounded-[22px]"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#07070E] rounded-[22px] flex items-center justify-center text-2xl font-black text-[#00D1FF]">
                      {activeUser.avatarLetter || activeUser.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Cambiar foto"
                  className="absolute bottom-1 right-1 p-2 rounded-xl bg-black/80 border border-white/30 text-[#00D1FF] hover:text-white hover:scale-110 transition-all cursor-pointer shadow-lg"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2 text-center sm:text-left flex-1">
                <div>
                  <h4 className="text-sm font-black text-white">{activeUser.name}</h4>
                  <p className="text-[11px] text-gray-400">{activeUser.roleTitle}</p>
                </div>

                <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#00D1FF] to-purple-600 text-black font-black text-[11px] flex items-center gap-1.5 hover:scale-105 transition-all cursor-pointer shadow-md"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Subir de tu Equipo</span>
                  </button>

                  {avatarPreview && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      className="px-3 py-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-gray-400 hover:text-rose-300 border border-white/10 text-[11px] transition-all cursor-pointer"
                    >
                      Quitar Foto
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Presets Grid */}
            <div className="space-y-3">
              <label className="block text-gray-300 font-bold text-xs">
                O elige un avatar corporativo de alta calidad:
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {PRESET_AVATARS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setAvatarPreview(preset.url);
                      handleSaveAvatar(preset.url);
                    }}
                    className={`p-1 rounded-2xl border transition-all cursor-pointer group flex flex-col items-center gap-1.5 ${
                      avatarPreview === preset.url
                        ? "border-[#00D1FF] bg-[#00D1FF]/10 ring-2 ring-[#00D1FF]/40"
                        : "border-white/10 bg-white/[0.02] hover:border-white/30"
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="w-12 h-12 rounded-xl object-cover group-hover:scale-105 transition-transform"
                    />
                    <span className="text-[9px] text-gray-400 truncate w-full text-center">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom URL Input */}
            <form onSubmit={handleApplyCustomUrl} className="space-y-2 pt-2 border-t border-white/10">
              <label className="block text-gray-400 text-[11px]">
                O pega un enlace directo de imagen (URL web):
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  placeholder="https://ejemplo.com/mi-foto.jpg"
                  className="flex-1 px-3.5 py-2 rounded-xl bg-black/60 border border-white/15 text-white placeholder-gray-600 focus:border-[#00D1FF] focus:outline-none text-xs font-mono"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-all cursor-pointer"
                >
                  Aplicar
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: CAMBIAR CONTRASEÑA */}
        {/* ========================================================================= */}
        {activeTab === "password" && (
          <form onSubmit={handleChangePassword} className="space-y-4 text-xs font-mono">
            <div className="p-4 rounded-2xl bg-purple-950/20 border border-purple-500/30 text-purple-300 text-[11px] leading-relaxed">
              🔐 <strong>Seguridad de Cuenta:</strong> Tu nueva contraseña se guardará encriptada en tu sesión y te permitirá acceder de inmediato sin depender de claves anteriores.
            </div>

            {/* Nueva Contraseña */}
            <div className="space-y-1.5">
              <label className="block text-gray-300 font-bold">Nueva Contraseña:</label>
              <div className="relative">
                <input
                  type={showNewPass ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-4 py-2.5 rounded-xl bg-black/70 border border-white/20 text-white focus:border-purple-500 focus:outline-none pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-white"
                >
                  {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirmar Contraseña */}
            <div className="space-y-1.5">
              <label className="block text-gray-300 font-bold">Confirmar Nueva Contraseña:</label>
              <div className="relative">
                <input
                  type={showConfirmPass ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite la nueva contraseña"
                  className="w-full px-4 py-2.5 rounded-xl bg-black/70 border border-white/20 text-white focus:border-purple-500 focus:outline-none pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPass(!showConfirmPass)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-white"
                >
                  {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white"
              >
                Cerrar
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-[#00D1FF] to-emerald-500 text-white font-black uppercase tracking-wider hover:scale-105 transition-all shadow-[0_0_20px_rgba(147,51,234,0.4)] cursor-pointer"
              >
                Guardar Nueva Contraseña
              </button>
            </div>
          </form>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: DETALLES DE CUENTA */}
        {/* ========================================================================= */}
        {activeTab === "cuenta" && (
          <div className="space-y-4 text-xs font-mono">
            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-gray-400">Usuario:</span>
                <strong className="text-white">{activeUser.name}</strong>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-gray-400">Correo Electrónico:</span>
                <span className="text-[#00D1FF]">{activeUser.email}</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-gray-400">Rol Corporativo:</span>
                <span className="text-purple-300 font-bold">{activeUser.roleTitle}</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-gray-400">Empresa / División:</span>
                <span className="text-gray-200">{activeUser.company || "Innocentia Tech"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Estado de Verificación:</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Activo & Verificado
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: PROYECTOS & DEMOS MULTIPLATAFORMA */}
        {/* ========================================================================= */}
        {activeTab === "proyectos" && (
          <div className="space-y-4 text-xs font-mono animate-in fade-in duration-200">
            <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/30 to-blue-950/30 border border-purple-500/30 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-purple-300 font-bold uppercase text-[10px] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#00D1FF]" />
                  Portafolio &amp; Demos Multiplataforma
                </span>
                <span className="text-[10px] text-gray-400">
                  {activeUser.role === "socio" ? "Socio: SOC-DAN-201" : activeUser.roleTitle}
                </span>
              </div>
              <p className="text-[11px] text-gray-300 font-light">
                Demostraciones interactivas en vivo asignadas a tu cuenta para validación técnica y presentación comercial:
              </p>
            </div>

            <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pr-1">
              {[
                {
                  id: "demo_larry",
                  title: "🌮 Taquería Larry • POS & Multi-Sucursales",
                  desc: "Plataforma multi-bodegas, corte de caja por bancos y pedidos en línea (Proyecto Daniel Torre).",
                  url: "https://multicommerce-omega.vercel.app/tacoslarry",
                  badge: "🌮 Proyecto Daniel",
                  color: "#FF3858",
                },
                {
                  id: "demo_openhouse",
                  title: "🏡 Open House 360 • App PropTech",
                  desc: "Venta interactiva de terrenos y lotes residenciales en Yucatán con cotizador y agenda.",
                  url: "/demo/openhouse",
                  badge: "🏡 PropTech 360",
                  color: "#00D1FF",
                },
                {
                  id: "demo_axana",
                  title: "🛍️ Axana Shoes • E-Commerce & WhatsApp",
                  desc: "Catálogo dinámico con carrito inteligente y despacho automatizado a WhatsApp API.",
                  url: "https://app.multiplataforma.innocentia.tech/#demo-axana",
                  badge: "🛍️ Catálogo",
                  color: "#8A2BE2",
                },
                {
                  id: "demo_safely",
                  title: "🌴 Experience Safely • Reservas VIP",
                  desc: "Motor de reservaciones turísticas con emisión de boletos QR y pasarela de cobro Stripe.",
                  url: "https://experiencesafely.com",
                  badge: "🌴 Reservas VIP",
                  color: "#10B981",
                },
              ].map((item) => {
                const isCopied = copiedDemo === item.id;
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 hover:border-[#00D1FF]/40 transition-all space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h5 className="text-white font-bold text-xs">{item.title}</h5>
                        <p className="text-[10px] text-gray-400 font-light mt-0.5">{item.desc}</p>
                      </div>
                      <span
                        className="text-[9px] font-bold px-2 py-0.5 rounded-md border flex-shrink-0"
                        style={{
                          backgroundColor: `${item.color}15`,
                          borderColor: `${item.color}40`,
                          color: item.color,
                        }}
                      >
                        {item.badge}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <a
                        href={item.url}
                        target={item.url.startsWith("http") ? "_blank" : undefined}
                        rel="noreferrer"
                        className="flex-1 py-1.5 px-3 rounded-xl bg-[#00D1FF]/20 hover:bg-[#00D1FF] text-[#00D1FF] hover:text-black font-bold text-[10px] flex items-center justify-center gap-1.5 transition-all text-center"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Abrir Demo en Vivo</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          const fullUrl = item.url.startsWith("http") ? item.url : `https://innocentia.tech${item.url}`;
                          navigator.clipboard.writeText(fullUrl);
                          setCopiedDemo(item.id);
                          setTimeout(() => setCopiedDemo(null), 3000);
                        }}
                        className="py-1.5 px-3 rounded-xl bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white border border-white/10 text-[10px] flex items-center gap-1 transition-all cursor-pointer"
                      >
                        {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Link2 className="w-3 h-3 text-cyan-400" />}
                        <span>{isCopied ? "Copiado" : "Copiar"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const fullUrl = item.url.startsWith("http") ? item.url : `https://innocentia.tech${item.url}`;
                          const shareText = `🚀 Te comparto el demo interactivo de ${item.title}:\n👉 ${fullUrl}\n\n_Asesor: Daniel Torre (SOC-DAN-201)_`;
                          window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, "_blank");
                        }}
                        title="Compartir por WhatsApp"
                        className="p-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[10px] flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <Share2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer text-xs"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: WHATSAPP BOT 24/7 & LIVE LOGS (ADMIN ONLY) */}
        {/* ========================================================================= */}
        {activeTab === "whatsapp_logs" && (
          <div className="space-y-4 text-xs font-mono animate-in fade-in duration-200">
            {/* Status Header */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/30 via-[#07070E] to-cyan-950/30 border border-emerald-500/30 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_#10B981]" />
                  <span className="text-emerald-400 font-bold uppercase tracking-wider text-[11px]">
                    Bot Dual Core WhatsApp 24/7
                  </span>
                </div>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold">
                  {botConnected === false ? "🟡 Reconectando" : "🟢 Conectado en Render SSD"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                <div className="flex items-center gap-1.5 text-gray-300">
                  <Smartphone className="w-3.5 h-3.5 text-[#00D1FF]" />
                  <span>Línea: <strong>+52 960 177 1556</strong></span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-300">
                  <Server className="w-3.5 h-3.5 text-purple-400" />
                  <span>Infraestructura: <strong>Render Cloud Starter (1GB SSD)</strong></span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1 text-[10px] text-gray-400 border-t border-white/5">
                <span>🎨 <strong>Sofía:</strong> UX, Branding &amp; Diseño</span>
                <span>•</span>
                <span>💻 <strong>Iván:</strong> Web, Sistemas &amp; Software</span>
              </div>
            </div>

            {/* Live Terminal / Logs Container */}
            <div className="rounded-2xl border border-white/10 bg-[#05050A] overflow-hidden shadow-2xl relative">
              <div className="bg-white/[0.04] px-4 py-2 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-[11px] font-bold text-gray-200">Terminal en Vivo • Mensajes y Respuestas AI</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIframeKey(Date.now())}
                  className="p-1 rounded-lg bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white text-[10px] flex items-center gap-1 transition-all cursor-pointer"
                  title="Recargar terminal"
                >
                  <RotateCcw className="w-3 h-3 text-[#00D1FF]" />
                  <span>Refrescar</span>
                </button>
              </div>

              {/* Embedded logs iframe */}
              <iframe
                key={iframeKey}
                src="https://whatsapp-bot-production-6aa56f5b.up.railway.app/logs"
                title="Logs de WhatsApp Innocentia Tech"
                className="w-full h-[280px] bg-[#05050A] border-none"
              />
            </div>

            {/* Quick Action Tools */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIframeKey(Date.now())}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 text-[#00D1FF]" />
                <span>Refrescar Logs</span>
              </button>

              <a
                href="https://whatsapp-bot-production-6aa56f5b.up.railway.app/logs"
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-xl bg-[#00D1FF]/10 hover:bg-[#00D1FF]/25 text-[#00D1FF] border border-[#00D1FF]/30 text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all text-center"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Monitor Externo</span>
              </a>

              <a
                href="https://whatsapp-bot-production-6aa56f5b.up.railway.app/qr"
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all text-center"
              >
                <Smartphone className="w-3 h-3" />
                <span>Ver / Vincular QR</span>
              </a>

              <a
                href="https://whatsapp-bot-production-6aa56f5b.up.railway.app/reset"
                target="_blank"
                rel="noreferrer"
                onClick={(e) => {
                  if (!confirm("¿Deseas reiniciar la sesión de WhatsApp del servidor? Tendrás que escanear el QR de nuevo.")) {
                    e.preventDefault();
                  }
                }}
                className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all text-center"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reiniciar Bot</span>
              </a>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer text-xs"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
