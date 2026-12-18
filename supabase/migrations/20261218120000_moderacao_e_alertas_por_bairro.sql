-- Tempo Ilha: moderação comunitária dos relatos e alertas com a chuva de cada bairro.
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

-- Ponto aproximado (2 casas, ~1 km) de onde a pessoa se inscreveu.
-- O disparo de alertas busca a chuva desse ponto, e não mais do centro de São Luís.
alter table public.inscricoes_alertas
    add column if not exists latitude  numeric(5, 2) check (latitude between -2.85 and -2.35),
    add column if not exists longitude numeric(5, 2) check (longitude between -44.45 and -43.95);
