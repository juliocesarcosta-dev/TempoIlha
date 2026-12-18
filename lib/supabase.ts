import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Cliente do Supabase para uso EXCLUSIVO no servidor (rotas /api).
 * Usa a chave service_role, que ignora o RLS: nunca importe este arquivo em componente 'use client'.
 */
let cliente: SupabaseClient | null = null;

export function supabaseConfigurado() {
    return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function supabase(): SupabaseClient {
    if (typeof window !== 'undefined') throw new Error('O cliente service_role do Supabase só pode rodar no servidor.');
    if (!supabaseConfigurado()) throw new Error('Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente.');
    cliente ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
    return cliente;
}
