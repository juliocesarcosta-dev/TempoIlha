-- Tempo Ilha: os alertas por WhatsApp foram retirados da plataforma.
-- Apaga a tabela de inscrições (celulares e bairros) de bancos criados com versões anteriores.
-- Em bancos novos não faz nada.
drop table if exists public.inscricoes_alertas;
