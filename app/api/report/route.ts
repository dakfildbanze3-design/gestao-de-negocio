import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { verifyAuthenticatedRequest } from "@/lib/serverAuth";

const CANDIDATE_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
];

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim() || apiKey === "MY_GEMINI_API_KEY") {
      return NextResponse.json(
        {
          error: "A chave GEMINI_API_KEY não está configurada no servidor.",
          reportText: "• **Configuração de IA Necessária**: A chave `GEMINI_API_KEY` não está configurada no servidor. Adicione sua chave nas configurações para gerar análises executivas.",
        },
        { status: 500 }
      );
    }

    // Require authenticated Supabase user before invoking Gemini
    const auth = await verifyAuthenticatedRequest(req);
    if (!auth.user) {
      return NextResponse.json(
        { error: auth.error || "Acesso não autorizado. Faça login para gerar relatórios." },
        { status: auth.status || 401 }
      );
    }

    const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
    const body = await req.json();
    const { month, revenue, expenses, netProfit, lowStockItems, totalAssetValue, topCategories } = body;

    const prompt = `Você é um especialista em gestão de negócios, finanças e controle de estoque.
Analise os seguintes dados do relatório financeiro do mês de ${month} e elabore um parecer executivo claro, motivador e estratégico para o gestor:

Métricas Financeiras:
- Faturamento Bruto (Entradas): MT ${revenue}
- Despesas Totais: MT ${expenses}
- Lucro Líquido: MT ${netProfit}
- Patrimônio em Estoque Ativo: MT ${totalAssetValue}
- Itens Necessitando Reposição Urgente: ${lowStockItems} item(ns)
- Categorias principais: ${topCategories || "Geral"}

Forneça uma análise organizada em 3 seções:
1. 📊 Diagnóstico da Saúde Financeira do Mês
2. ⚠️ Alertas de Reposição & Gestão de Estoque
3. 💡 Recomendação Estratégica para o Próximo Mês

Use linguagem clara, profissional, com tom encorajador e prático. Mantenha os parágrafos diretos e fáceis de ler.`;

    let responseText = "";
    let lastError: unknown = null;

    for (const modelName of CANDIDATE_MODELS) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
        });
        if (response?.text) {
          responseText = response.text;
          break;
        }
      } catch (err: unknown) {
        lastError = err;
        const errStr = String(err instanceof Error ? err.message : err);
        console.warn(`Model ${modelName} failed for report:`, errStr);
      }
    }

    if (!responseText) {
      const errStr = String(lastError instanceof Error ? lastError.message : lastError || "");
      if (errStr.includes("ACCESS_TOKEN_SCOPE_INSUFFICIENT") || errStr.includes("PERMISSION_DENIED") || errStr.includes("403")) {
        return NextResponse.json(
          { error: "Chave de API do Gemini inválida ou sem permissão." },
          { status: 403 }
        );
      }
      if (errStr.includes("429") || errStr.includes("RESOURCE_EXHAUSTED") || errStr.includes("Quota exceeded")) {
        return NextResponse.json(
          { error: "Cota de requisições da API do Gemini atingida." },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { error: "Análise temporariamente indisponível. Tente novamente em instantes." },
        { status: 503 }
      );
    }

    return NextResponse.json({ reportText: responseText });
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("Erro na API de relatório:", error);
    return NextResponse.json(
      { error: "Não foi possível gerar a análise por IA no momento: " + errMessage },
      { status: 500 }
    );
  }
}
