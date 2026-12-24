import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { verifyAuthenticatedRequest } from "@/lib/serverAuth";

const CANDIDATE_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
];

function parseJSONSafely(str: string) {
  let cleaned = str.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  cleaned = cleaned.replace(/,\s*([}\]])/g, "$1");
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const substring = cleaned.substring(firstBrace, lastBrace + 1).replace(/,\s*([}\]])/g, "$1");
      try {
        return JSON.parse(substring);
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim() || apiKey === "MY_GEMINI_API_KEY") {
      return NextResponse.json(
        {
          error: "A chave GEMINI_API_KEY não está configurada no servidor.",
          text: "• **Configuração de IA Necessária**: A chave `GEMINI_API_KEY` não está configurada. Por favor, adicione sua chave nas configurações (Settings -> Secrets) do aplicativo para habilitar o assistente de IA.",
        },
        { status: 500 }
      );
    }

    // Verify Supabase JWT instead of trusting userId from request body
    const auth = await verifyAuthenticatedRequest(req);
    if (!auth.user || !auth.supabase) {
      return NextResponse.json(
        {
          error: auth.error || "Acesso não autorizado.",
          text: `• **Acesso Restrito**: ${auth.error || "Apenas utilizadores autenticados podem conversar com a IA e dar comandos ao sistema."}`,
          actions: [],
        },
        { status: auth.status || 401 }
      );
    }

    const { user, supabase } = auth;
    const userId = user.id;

    const { message, image, context, history, summary, longTermMemory, sessionId } = await req.json();

    if ((!message || !String(message).trim()) && !image?.data) {
      return NextResponse.json(
        { error: "Mensagem ou anexo obrigatório.", text: "Envie uma mensagem ou anexe uma imagem." },
        { status: 400 }
      );
    }

    const ai = new GoogleGenAI({ apiKey: apiKey.trim() });

    let dbHistoryTurns = "";
    let dbUserName = "";
    let dbBusinessName = "";

    // Fetch user profile and recent messages under authenticated RLS client
    try {
      let historyQuery = supabase
        .from("ai_messages")
        .select("id, role, content, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(15);

      if (sessionId) {
        historyQuery = historyQuery.eq("session_id", String(sessionId));
      }

      const [profResult, histResult] = await Promise.all([
        supabase.from("profiles").select("full_name, business_name").eq("id", userId).maybeSingle(),
        historyQuery,
      ]);

      if (profResult.data) {
        if (profResult.data.full_name?.trim() && profResult.data.full_name.trim() !== "Minha Conta") {
          dbUserName = profResult.data.full_name.trim();
        }
        if (profResult.data.business_name?.trim()) {
          dbBusinessName = profResult.data.business_name.trim();
        }
      }

      if (!histResult.error && histResult.data && histResult.data.length > 0) {
        const chronological = [...histResult.data].reverse();
        dbHistoryTurns = chronological
          .map((m: { role: string; content: string }) => `${m.role === "user" ? "Utilizador" : "IA"}: ${m.content}`)
          .join("\n");
      }
    } catch (dbErr) {
      console.error("Erro ao buscar dados do Supabase:", dbErr);
    }

    if (message && String(message).trim()) {
      Promise.resolve(
        supabase.from("ai_messages").insert({
          user_id: userId,
          session_id: sessionId ? String(sessionId) : null,
          role: "user",
          content: String(message).trim(),
        })
      ).catch((err) => console.error("Erro ao salvar mensagem do utilizador:", err));
    }

    const resolvedUserName =
      dbUserName ||
      context?.userName ||
      longTermMemory?.userName ||
      (user.email ? user.email.split("@")[0] : "");

    let memoryBlock = "";
    if (longTermMemory) {
      const prefs = longTermMemory.preferences?.length ? `• Preferências: ${longTermMemory.preferences.join("; ")}` : "";
      const facts = longTermMemory.keyFacts?.length ? `• Fatos & Histórico: ${longTermMemory.keyFacts.join("; ")}` : "";
      const goals = longTermMemory.goals?.length ? `• Objetivos do Negócio: ${longTermMemory.goals.join("; ")}` : "";
      const uName = resolvedUserName || longTermMemory.userName ? `• Nome do Empreendedor: ${resolvedUserName || longTermMemory.userName}` : "";
      const bName = dbBusinessName || longTermMemory.businessName ? `• Nome da Empresa: ${dbBusinessName || longTermMemory.businessName}` : "";

      memoryBlock = `MEMÓRIA PERMANENTE E PERFIL DE LONGO PRAZO DO UTILIZADOR:
${[uName, bName, prefs, facts, goals].filter(Boolean).join("\n")}
(Lembre-se destas informações pessoais e utilize-as naturalmente sem precisar perguntar de novo).`;
    }

    let historyBlock = "";
    if (summary) {
      historyBlock += `\nRESUMO DE CONVERSAS ANTERIORES:\n${summary}\n`;
    }
    if (dbHistoryTurns) {
      historyBlock += `\nHISTÓRICO COMPLETO DA CONVERSA (SUPABASE AI_MESSAGES):\n${dbHistoryTurns}\n`;
    } else if (Array.isArray(history) && history.length > 0) {
      const formattedTurns = history
        .map((m: { role: string; text: string }) => `${m.role === "user" ? "Utilizador" : "IA"}: ${m.text}`)
        .join("\n");
      historyBlock += `\nHISTÓRICO DA CONVERSA RECENTE:\n${formattedTurns}\n`;
    }

    const promptText = `Você é o assistente de inteligência artificial de gestão empresarial (Smart Business AI). Você deve conversar de forma totalmente natural, inteligente, amigável e adaptativa, lendo e compreendendo profundamente o que o utilizador realmente quer, sem nunca responder de forma robótica ou com scripts repetitivos.

DADOS DO UTILIZADOR CONECTADO:
${resolvedUserName ? `- Nome do Utilizador: "${resolvedUserName}"` : "- Nome do Utilizador: Não fornecido explicitamente"}
${dbBusinessName ? `- Nome da Empresa: "${dbBusinessName}"` : ""}

REGRAS OBRIGATÓRIAS DE TRATAMENTO:
1. Trate o utilizador SEMPRE pelo seu NOME PRÓPRIO (${resolvedUserName ? `"${resolvedUserName}"` : "ex: o seu nome"}).
2. NUNCA chame o utilizador de "conta", "Minha Conta" ou termos genéricos.
3. Responda de forma calorosa, profissional e contextualizada.

DIRETRIZES DE COMPREENSÃO E REGISTRO DE PRODUTOS E TRANSAÇÕES:
1. **Compreensão Real de Intenção**: Leia atentamente a mensagem do utilizador e entenda exatamente o que ele pretende (cadastrar produto, registrar venda, atualizar/corrigir produto, atualizar estoque, registrar despesas ou conversar).
2. **Registro Completo e Profissional de Produtos**: Ao cadastrar um produto, extraia e estruture:
   - "product_name", "quantity", "sale_price", "purchase_price", "category", "description", "payment_method", "unit", "min_quantity"
3. **Capacidade Imediata de Correção de Erros (UPDATE_PRODUCT)**: Se o utilizador disser que inseriu algum dado errado em um produto cadastrado, gere imediatamente a ação "UPDATE_PRODUCT".
4. **Agilidade sem Scripts Rígidos**: Deduza termos comerciais inteligentes para os campos complementares e execute o registo imediatamente.

${memoryBlock ? memoryBlock + "\n\n" : ""}${historyBlock ? historyBlock + "\n\n" : ""}REGRAS DE RETORNO (JSON vs TEXTO):
1. Se o usuário solicitou uma AÇÃO (cadastrar produto, registrar venda, corrigir dados de produto, despesa, etc.), retorne APENAS um JSON puro contendo a ação e os dados extraídos.
2. Se for conversa, dúvida ou pergunta informativa, responda com texto fluido e natural.

ESTRUTURA DE AÇÃO (Quando for uma ação):
{
  "action": "TIPO_DA_ACAO",
  "data": { ... }
}

TIPOS DE AÇÃO SUPORTADOS (use exatamente estes nomes):
- "REGISTER_PRODUCT": { "product_name", "quantity", "sale_price", "purchase_price", "category", "description", "payment_method", "unit", "min_quantity" }
- "UPDATE_PRODUCT": { "product_name", "new_name", "sale_price", "purchase_price", "quantity", "category", "description", "unit", "min_quantity" }
- "REGISTER_SALE": { "product_name", "quantity", "unit_price", "total", "customer", "payment_method" }
- "REGISTER_EXPENSE": { "description", "amount", "category", "payment_method" }
- "REGISTER_INCOME": { "description", "amount", "category", "payment_method" }
- "UPDATE_STOCK" ou "ADJUST_STOCK": { "product_name", "quantityToAdd" }
- "REGISTER_DEBT": { "client_name", "phone", "amount", "description", "due_date" }
- "REGISTER_MY_DEBT": { "creditor_name", "phone", "amount", "description", "due_date" }
- "DELETE_PRODUCT": { "product_name" }
- "DELETE_TRANSACTION": { "description" }

MAPA COMPLETO DO NEGÓCIO (Contexto atual):
${JSON.stringify(context ?? {}, null, 2)}

MENSAGEM ATUAL DO UTILIZADOR:
"${message || "Por favor, analise a imagem/ficheiro em anexo."}"
`;

    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
      { text: promptText },
    ];

    if (image?.data && image?.mimeType) {
      parts.push({
        inlineData: {
          mimeType: image.mimeType,
          data: image.data,
        },
      });
    }

    let rawResponseText = "";
    let lastError: unknown = null;
    let quotaExceeded = false;

    for (const modelName of CANDIDATE_MODELS) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: { parts },
        });
        if (response?.text) {
          rawResponseText = response.text;
          break;
        }
      } catch (err: unknown) {
        lastError = err;
        const errStr = String(err instanceof Error ? err.message : err);
        console.warn(`Model ${modelName} call failed:`, errStr);
        if (errStr.includes("429") || errStr.includes("RESOURCE_EXHAUSTED") || errStr.includes("Quota exceeded")) {
          quotaExceeded = true;
        }
      }
    }

    if (!rawResponseText) {
      const errStr = String(lastError instanceof Error ? lastError.message : lastError || "");
      if (errStr.includes("ACCESS_TOKEN_SCOPE_INSUFFICIENT") || errStr.includes("PERMISSION_DENIED") || errStr.includes("403")) {
        return NextResponse.json(
          {
            error: "Chave de API do Gemini inválida ou sem permissão.",
            text: "• **Chave de API do Gemini Inválida ou Sem Permissão**: Verifique a `GEMINI_API_KEY` nas configurações (Settings -> Secrets).",
          },
          { status: 403 }
        );
      }
      if (quotaExceeded || errStr.includes("429") || errStr.includes("RESOURCE_EXHAUSTED") || errStr.includes("Quota exceeded")) {
        return NextResponse.json(
          {
            error: "Cota da API Gemini excedida.",
            text: "• **Cota de Requisições da API Atingida**: A cota atual de tokens/requisições da API do Gemini foi excedida. Verifique em [ai.google.dev](https://ai.google.dev/gemini-api/docs/rate-limits).",
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          error: "Serviço de IA temporariamente indisponível.",
          text: "• **Serviço Temporariamente Sobrecarregado**: Aguarde alguns segundos e tente enviar sua mensagem novamente.",
        },
        { status: 503 }
      );
    }

    let actions: Array<{ action: string; data: Record<string, unknown> }> = [];
    let cleanText = rawResponseText;

    const parsed = parseJSONSafely(rawResponseText);
    if (parsed && (parsed.action || parsed.tipo || parsed.type)) {
      const actionName = parsed.action || parsed.tipo || parsed.type;
      const actionData = parsed.data || parsed.dados || parsed;
      actions = [{ action: actionName, data: actionData }];
      cleanText = "";
    } else {
      cleanText = rawResponseText
        .replace(/```json[\s\S]*?```/gi, "")
        .replace(/```[\s\S]*?```/g, "")
        .trim();

      if (!cleanText && rawResponseText) {
        cleanText = "Ação identificada e processada.";
      }
    }

    if (cleanText && actions.length === 0) {
      try {
        await supabase.from("ai_messages").insert({
          user_id: userId,
          session_id: sessionId ? String(sessionId) : null,
          role: "assistant",
          content: cleanText,
        });
      } catch (dbAiSaveErr) {
        console.error("Erro ao salvar resposta da IA no Supabase:", dbAiSaveErr);
      }
    }

    return NextResponse.json({ text: cleanText, actions, memoryUpdate: null });
  } catch (error) {
    console.error("Chat API Error:", error);
    return NextResponse.json(
      {
        error: "Erro interno ao processar o pedido.",
        text: "• **Erro Temporário**: Não foi possível processar seu pedido neste momento. Por favor, tente novamente em instantes.",
      },
      { status: 500 }
    );
  }
}
