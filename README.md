# Gestão de Negócio

Aplicação web de gestão empresarial em **Next.js 15**, **React 19**, **Tailwind CSS v4**, **Supabase** e **Google Gemini** (`@google/genai`), voltada para controle de estoque, fluxo de caixa, despesas, dívidas e relatórios financeiros em **Meticais (MT)**.

## Funcionalidades

- **Dashboard e Relatórios**: visão geral de receitas, despesas, lucro líquido, patrimônio em estoque e geração de parecer executivo por IA.
- **Estoque e Produtos**: cadastro, edição, reposição, alertas de estoque baixo e detalhe de produto.
- **Vendas Rápidas e Fluxo de Caixa**: registo de entradas e saídas com métodos de pagamento locais (M-Pesa, Conta Móvel, Numerário, Transferência Bancária, Cartão POS).
- **Dívidas a Receber e a Pagar**: acompanhamento de clientes e fornecedores.
- **Assistente de IA (`ChatView`)**: conversa natural com suporte a anexos/imagens e execução de comandos de negócio (`REGISTER_PRODUCT`, `UPDATE_PRODUCT`, `REGISTER_SALE`, `REGISTER_EXPENSE`, `UPDATE_STOCK`).

## Configuração

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie `.env.example` para `.env.local` e preencha:
   - `GEMINI_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Execute o schema SQL no SQL Editor do seu projeto Supabase:
   - `supabase/schema.sql`
4. Inicie em desenvolvimento:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — inicia o servidor de desenvolvimento
- `npm run build` — valida tipos, lint e gera o build de produção
- `npm run start` — inicia o build de produção
- `npm run lint` — executa o ESLint

## Estrutura do Chat Modular

- `components/ChatView.tsx` — orquestração de estado, sessões, memória e chamadas à API
- `components/chat/ChatSidebar.tsx` — barra lateral/drawer de histórico e pesquisa
- `components/chat/ChatMessageList.tsx` — lista de mensagens e estado vazio
- `components/chat/ChatComposer.tsx` — entrada de texto, anexos e envio
- `components/chat/FormattedResponseText.tsx` — renderização de respostas e links internos (`product:`, `tab:`)
- `components/chat/chatUtils.ts` — utilitários de status e conversão de ficheiros
