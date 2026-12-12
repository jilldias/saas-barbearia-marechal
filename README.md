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
3. Execute as migrations em `supabase/migrations` em ordem crescente no SQL Editor ou com Supabase CLI.
4. Nunca coloque a `service_role` key no frontend.
5. Configure credenciais de integrações externas somente em Supabase Secrets; nunca no frontend.

O arquivo `.env` é local e ignorado pelo Git. Use `.env.example` apenas como modelo; ele contém placeholders, não credenciais. O frontend deve receber somente a URL do projeto e a publishable/anon key pública. Nunca use `service_role` ou tokens privados em variáveis `VITE_`.

Execute as migrations uma única vez e em ordem crescente. A migration inicial cria as tabelas, políticas RLS, índices, proteção contra conflitos de agenda e a RPC transacional de agendamento. As migrations seguintes protegem os perfis administrativos e acrescentam operações de catálogo, estoque, mídia, portfólio, disponibilidade, pagamentos e registros manuais. Depois de aplicar todas as migrations, configure os horários em **Admin → Horários** para liberar a agenda pública.

O painel inclui lançamentos manuais de atendimento e venda, liquidação de pedidos com atualização de estoque, e resumos financeiros diário, semanal e mensal. O envio automático pelo WhatsApp ainda depende da configuração da Meta e de uma função de envio no Supabase; o link de contato não habilita notificações automáticas.

## Criar o primeiro administrador

1. No Supabase, acesse **Authentication → Users → Add user** e crie a conta do proprietário.
2. Confirme que todas as migrations em `supabase/migrations` foram aplicadas em ordem crescente, inclusive `20261120203000_evolve_operations.sql`. Não reexecute uma migration já aplicada em produção.
3. No SQL Editor, conceda a função administrativa substituindo o e-mail pelo da conta criada:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where lower(email) = lower('rodolfo@exemplo.com')
);
```

4. Entre em `/admin` com o e-mail e a senha criados. O painel verifica `profiles.role` e rejeita contas sem a função `admin`.

Não use a `service_role` key no navegador nem compartilhe a senha em mensagens.
# saas-barbearia-marechal
