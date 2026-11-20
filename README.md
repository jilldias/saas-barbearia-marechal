# Marechal Barbearia

Aplicação SaaS para agendamento e gestão de barbearia.

## Desenvolvimento

```bash
npm install
npm run dev
```

## Supabase

1. Crie um projeto no Supabase.
2. Copie `.env.example` para `.env` e configure a URL e a publishable key (ou anon key legada).
3. Execute `supabase/migrations/20261119000000_initial_schema.sql` no SQL Editor ou com Supabase CLI.
4. Nunca coloque a `service_role` key no frontend.
5. Configure WhatsApp Business e gateway de pagamento em Supabase Secrets.

A migration cria tabelas principais, RLS, índices, constraint de exclusão para conflitos de agenda e uma RPC transacional para criar agendamentos.
# saas-barbearia-marechal
