import { NextResponse } from "next/server";
import { getIntelligentHumanReply } from "../../../lib/conversationalAI";
import { routeAndGenerateMultiAgentReply } from "../../../lib/multiAgentRouter";

interface ChatMessage {
  sender: "user" | "sofia" | "ivan" | "both" | "system";
  text: string | string[];
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { message, history, phone, email } = body;

    const userMessage = (message || "").trim();
    if (!userMessage) {
      return NextResponse.json(
        { error: "Mensaje vacío" },
        { status: 400 }
      );
    }

    const lower = userMessage.toLowerCase();

    // Instant single-speaker explanation when client asks "qué se puede hacer / qué hacen"
    if (
      /qu[eé]\s*(se\s*puede\s*hacer|es\s*esto|hace[ns]?|propones|ofrecen|venden)|de\s*qu[eé]\s*(se\s*)?trata/i.test(
        lower
      )
    ) {
      return NextResponse.json({
        success: true,
        source: "instant-brand-pitch",
        route: "sofia",
        response: {
          type: "sofia",
          speaker: "SOFÍA",
          text: [
            "¡Con gusto te cuento! ✨ Somos una plataforma para el desarrollo de ideas: desde tu logo, páginas web y sistemas automáticos, hasta el diseño de campañas de marketing. Ayudamos a convertir tus ideas en productos o marcas reales. 🚀",
            "Cuéntame, ¿tienes alguna idea en mente que quieras lanzar o un negocio que te gustaría impulsar?",
          ],
        },
      });
    }

    const chatHistory = Array.isArray(history) ? history : [];

    // Format text array/string cleanly for history
    const normalizedHistory = chatHistory.slice(-8).map((m: ChatMessage) => ({
      sender: m.sender || "user",
      text: Array.isArray(m.text) ? m.text.join("\n\n") : String(m.text || "").trim(),
    }));

    // Multi-Agent Router Engine:
    // - SOFÍA (Diseño, Marca, Logos, Campañas de Marketing) → OpenAI / ChatGPT
    // - IVÁN (Sistemas, Segmentación, WebApps, Automatizaciones, Bots IA) → Google Gemini
    // - Contexto automático de proyectos creados (Supabase + Registro Activo)
    // - Respaldo automático con Groq Multi-Model Failover
    const routedReply = await routeAndGenerateMultiAgentReply(
      {
        message: userMessage,
        history: normalizedHistory,
        lang: "es",
        channel: "web",
        phone: typeof phone === "string" ? phone : undefined,
        email: typeof email === "string" ? email : undefined,
      },
      {
        openaiApiKey: process.env.OPENAI_API_KEY,
        geminiApiKey: process.env.GEMINI_API_KEY,
        groqApiKey: process.env.GROQ_API_KEY,
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL,
        supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY,
      }
    );

    if (routedReply && routedReply.text.length > 0) {
      return NextResponse.json({
        success: true,
        source: routedReply.provider,
        model: routedReply.model,
        route: routedReply.route,
        matchedProject: routedReply.matchedProject || null,
        response: {
          type: routedReply.type,
          speaker: routedReply.speaker,
          text: routedReply.text,
        },
      });
    }

    // Local consultative fallback if no AI keys are configured or all providers fail
    const localReply = getIntelligentHumanReply(userMessage, history);
    return NextResponse.json({
      success: true,
      source: "consultative-engine",
      response: localReply,
    });
  } catch (error) {
    console.error("Chat route error:", error);
    return NextResponse.json(
      { error: "Error procesando mensaje" },
      { status: 500 }
    );
  }
}
