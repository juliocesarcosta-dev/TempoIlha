-- Tempo Ilha: relatos de moradores e inscrições de alertas no WhatsApp.
-- Rode no SQL Editor do Supabase (ou `supabase db push`).
--
-- Segurança: RLS ligado e NENHUMA política pública. O navegador nunca fala com estas
-- tabelas; só as rotas /api do Next.js, com a chave service_role (que ignora o RLS),
-- depois de validar cada pedido. Telefones nunca saem do servidor.

create table if not exists public.relatos (
    id          uuid primary key default gen_random_uuid(),
    criado_em   timestamptz not null default now(),
    tipo        text not null check (tipo in ('alagamento', 'rua_intransitavel', 'agua_baixou')),
    bairro      text not null check (char_length(bairro) between 1 and 60),
    municipio   text not null default '' check (char_length(municipio) <= 60),
    ponto       text check (char_length(ponto) <= 80),
    -- arredondadas a 3 casas (~100 m) antes de gravar, para proteger a privacidade
    latitude    numeric(6, 3) not null check (latitude between -2.85 and -2.35),
    longitude   numeric(7, 3) not null check (longitude between -44.45 and -43.95),
    -- hash do IP de origem, só para limitar envios em excesso; nunca é exibido
    origem      text not null
);

create index if not exists relatos_criado_em_idx on public.relatos (criado_em desc);
create index if not exists relatos_origem_idx on public.relatos (origem, criado_em desc);

create table if not exists public.inscricoes_alertas (
    telefone      text primary key check (telefone ~ '^55[0-9]{10,11}$'),
    bairro        text not null check (char_length(bairro) between 1 and 60),
    criado_em     timestamptz not null default now(),
    ultimo_alerta timestamptz
);

alter table public.relatos enable row level security;
alter table public.inscricoes_alertas enable row level security;

-- Sem políticas = anon e authenticated não leem nem escrevem nada.
revoke all on public.relatos from anon, authenticated;
revoke all on public.inscricoes_alertas from anon, authenticated;
