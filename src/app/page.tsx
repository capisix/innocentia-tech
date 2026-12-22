"use client";

import React, { useState, useEffect, Suspense } from "react";
import AmbientLivingCanvas from "../components/common/AmbientLivingCanvas";
import ProjectCreationModal from "../components/common/ProjectCreationModal";
import ParticleIntro from "../components/intro/ParticleIntro";
import Navbar from "../components/navbar/Navbar";
import HeroSection from "../components/hero/HeroSection";
import InnocentiaAuditShowcase from "../components/showcase/InnocentiaAuditShowcase";
import TransformGoalSelector from "../components/showcase/TransformGoalSelector";
import PhilosophySection from "../components/philosophy/PhilosophySection";
import AboutUsSection from "../components/about/AboutUsSection";
import ServicesNeuralNetwork from "../components/services/ServicesNeuralNetwork";
import InteractivePlayground from "../components/playground/InteractivePlayground";
import AIPersonasSection from "../components/ai-personas/AIPersonasSection";
import ProcessTimeline from "../components/process/ProcessTimeline";
import CaseStudiesSection from "../components/cases/CaseStudiesSection";
import RestaurantsPromoBanner from "../components/restaurants/RestaurantsPromoBanner";
import TechStackSection from "../components/tech/TechStackSection";
import CommunitySection from "../components/community/CommunitySection";
import FAQSection from "../components/faq/FAQSection";
import PromptCTASection from "../components/cta/PromptCTASection";
import Footer from "../components/footer/Footer";
import PublicTelemetryHUD from "../components/common/PublicTelemetryHUD";
import { openAdvisorChat } from "../lib/formAdvisors";

function HomeContent() {
  const [showIntro, setShowIntro] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);

  // Only activate intro on desktop screens (>= 768px) and if not already viewed in session
  useEffect(() => {
    if (typeof window !== "undefined") {
      const isMobile = window.innerWidth < 768;
      const viewed = sessionStorage.getItem("innocentia_intro_viewed") === "true";
      if (!isMobile && !viewed) {
        setShowIntro(true);
      }
    }
  }, []);

  const openProjectModal = () => setIsProjectModalOpen(true);
  const closeProjectModal = () => setIsProjectModalOpen(false);

  const openChat = (prompt?: string) => {
    openAdvisorChat(prompt || "", Boolean(prompt), false);
  };

  const openMaximizedChat = (prompt?: string) => {
    openAdvisorChat(prompt || "", Boolean(prompt), true);
  };

  return (
    <main className="relative min-h-screen bg-[#05070B] text-[#F3F4F6] overflow-x-clip selection:bg-[#00E5FF]/25 selection:text-white">
      {/* Ambient Living Canvas (Subtle refined constellation backdrop) */}
      <AmbientLivingCanvas />

      {/* 01 Particle Intro (Solo en escritorio, primera visita de sesión) */}
      {showIntro && (
        <ParticleIntro onComplete={() => setShowIntro(false)} />
      )}

      {/* Floating Architectural Navbar */}
      <Navbar onOpenProjectModal={openProjectModal} />

      {/* 02 Hero Section */}
      <HeroSection
        onOpenProjectModal={openProjectModal}
        onOpenChatModal={openMaximizedChat}
      />

      {/* 02.5 Signature Scroll-Choreographed Light -> Pixel-Matrix Dissolve -> Dark Standard */}
      <InnocentiaAuditShowcase onOpenProjectModal={openProjectModal} />

      {/* 03 Filosofía & Qué es Innocentia */}
      <PhilosophySection />

      {/* 04 Quiénes Somos / Manifiesto */}
      <AboutUsSection onOpenProjectModal={openProjectModal} />

      {/* 05 Capacidades & Lo que somos capaces de construir */}
      <ServicesNeuralNetwork onOpenProjectModal={openProjectModal} />

      {/* 05.5 Selector Interactivo: ¿Qué te gustaría transformar? (Conectado directo a Sofía & Iván) */}
      <TransformGoalSelector
        onOpenProjectModal={openProjectModal}
        onStartAdvisorWithGoal={(prompt) => openMaximizedChat(prompt)}
      />

      {/* 06 Interactive Playground (Laboratorio Interactivo Sofía & Iván) */}
      <InteractivePlayground onOpenProjectModal={openProjectModal} />

      {/* 07 Sofía & Iván (AI Personas) */}
      <AIPersonasSection />

      {/* 08 Metodología & Pipeline */}
      <ProcessTimeline />

      {/* 09 Casos de Éxito */}
      <CaseStudiesSection
        onOpenProjectModal={openProjectModal}
        onOpenChatModal={() => openChat()}
        onAskSofia={(projectName) => {
          openAdvisorChat(
            `Hola Sofía, tengo una duda sobre el diseño y la experiencia de usuario del proyecto "${projectName}". ¿Cómo conceptualizaron su interfaz y branding?`,
            true,
            false
          );
        }}
        onAskIvan={(projectName) => {
          openAdvisorChat(
            `Hola Iván, tengo una duda técnica sobre el proyecto "${projectName}". ¿Qué arquitectura, tecnologías y stack de software utilizaron?`,
            true,
            false
          );
        }}
      />

      {/* 09.5 Promoción Especial: Sistema POS 360° para Restaurantes ($2,000/mes o $20,000/año) */}
      <RestaurantsPromoBanner />

      {/* 10 Tecnología & Stack */}
      <TechStackSection />

      {/* 11 Comunidad & Ecosistema */}
      <CommunitySection />

      {/* 12 Editorial FAQ Accordion */}
      <FAQSection />

      {/* 13 Prompt CTA Final (Comencemos) */}
      <PromptCTASection onOpenProjectModal={openProjectModal} />

      {/* Footer */}
      <Footer />

      {/* Floating Realtime Telemetry HUD (Público: Solo mapa de nodos sin datos privados) */}
      <PublicTelemetryHUD />

      {/* Ventana Flotante de Creación de Proyecto */}
      <ProjectCreationModal
        isOpen={isProjectModalOpen}
        onClose={closeProjectModal}
      />
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#05070B]" />}>
      <HomeContent />
    </Suspense>
  );
}
