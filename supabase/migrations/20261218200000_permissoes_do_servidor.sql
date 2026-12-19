-- Tempo Ilha: permissões das tabelas para o servidor.
--
-- Projetos novos do Supabase não concedem mais acesso automático às tabelas criadas pelo SQL Editor.
-- Sem estes GRANTs, até a chave secreta (service_role) recebe "permission denied for table relatos".
-- O service_role ignora o RLS, mas ainda precisa da permissão da tabela.
--
-- O navegador continua sem acesso: anon e authenticated seguem sem permissão nenhuma.
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.relatos to service_role;
grant select, insert, update, delete on table public.avaliacoes_relatos to service_role;

revoke all on table public.relatos from anon, authenticated;
revoke all on table public.avaliacoes_relatos from anon, authenticated;
