# Agostinho's - Controle Familiar

Sistema de gestão completo para vendas, estoque e investimentos, desenvolvido com Next.js 14 e Supabase.

## 🚀 Tecnologias

- **Frontend**: Next.js 14 (App Router), Tailwind CSS, shadcn/ui.
- **Backend**: Supabase (Auth, Database, Storage, RLS).
- **Gráficos**: Recharts.
- **Formulários**: React Hook Form + Zod.

## 🛠️ Configuração do Projeto

### 1. Supabase

1. Crie um novo projeto no [Supabase](https://supabase.com/).
2. No Editor SQL, execute o conteúdo do arquivo `supabase/migrations/00001_initial_schema.sql`. Isso criará as tabelas, políticas RLS e a função RPC necessária.
3. No Storage, crie um bucket público chamado `products`.
4. Obtenha suas chaves de API em `Project Settings > API`.

### 2. Ambiente Local

1. Clone o repositório.
2. Crie um arquivo `.env.local` baseado no `.env.example`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=sua-url-do-supabase
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon-do-supabase
   ```
3. Instale as dependências:
   ```bash
   npm install
   ```
4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

## 🏗️ Estrutura do Banco de Dados

- `profiles`: Perfis de usuário com funções (`admin` ou `usuário`).
- `products`: Catálogo de produtos com controle de estoque.
- `sales`: Registro de cabeçalho de vendas.
- `sale_items`: Itens detalhados de cada venda.
- `investments`: Registro de despesas e investimentos.

## 🔑 Regras de Acesso (RLS)

- **Administradores**: Podem gerenciar produtos e visualizar todos os dados do sistema.
- **Usuários**: Podem registrar vendas, ver produtos e gerenciar seus próprios investimentos.

## 📦 Deploy no Netlify

O projeto está configurado para deploy automático no Netlify.

### Importante: Variáveis de Ambiente
Para que o deploy funcione corretamente, você **deve** configurar as seguintes variáveis de ambiente no painel do Netlify (Site settings > Build & deploy > Environment):

1. `NEXT_PUBLIC_SUPABASE_URL`: Sua URL do projeto Supabase.
2. `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Sua chave anônima (anon key).

O projeto utiliza `force-dynamic` em todas as rotas protegidas para garantir que o Next.js não tente inicializar o cliente Supabase durante o build (quando as variáveis podem não estar disponíveis), evitando falhas no processo de compilação.
