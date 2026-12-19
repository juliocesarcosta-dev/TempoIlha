-- Tempo Ilha: moderação comunitária dos relatos.
-- Rode depois de 20261218000000_tempo_ilha.sql. Pode ser rodado de novo sem erro.

-- Votos de moradores nos relatos: +1 "também vejo", -1 "não está assim".
-- Um voto por origem (hash do IP) e por relato; apagados junto com o relato.
create table if not exists public.avaliacoes_relatos (
    relato_id  uuid not null references public.relatos (id) on delete cascade,
    origem     text not null,
    voto       smallint not null check (voto in (-1, 1)),
    criado_em  timestamptz not null default now(),
    primary key (relato_id, origem)
);

create index if not exists avaliacoes_relatos_origem_idx on public.avaliacoes_relatos (origem, criado_em desc);

alter table public.avaliacoes_relatos enable row level security;
revoke all on public.avaliacoes_relatos from anon, authenticated;
grant select, insert, update, delete on public.avaliacoes_relatos to service_role;
