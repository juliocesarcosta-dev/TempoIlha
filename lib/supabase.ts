import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Cliente do Supabase para uso EXCLUSIVO no servidor (rotas /api).
 * Usa a chave service_role, que ignora o RLS: nunca importe este arquivo em componente 'use client'.
 */
let cliente: SupabaseClient | null = null;

/**
 * Diz se a chave é de servidor. A chave anon / publishable (a "pública") é barrada pelo RLS
 * do Tempo Ilha, que não tem nenhuma política: com ela toda leitura e escrita dá "permission denied".
 */
export function tipoDaChave(chave: string): 'servidor' | 'publica' | 'desconhecida' {
    if (chave.startsWith('sb_secret_')) return 'servidor';
    if (chave.startsWith('sb_publishable_')) return 'publica';
    const partes = chave.split('.');
    if (partes.length === 3) {
        try {
            const { role } = JSON.parse(Buffer.from(partes[1], 'base64url').toString('utf8'));
            if (role === 'service_role') return 'servidor';
            if (role === 'anon' || role === 'authenticated') return 'publica';
        } catch { /* não é JWT */ }
    }
    return 'desconhecida';
}

export function supabaseConfigurado() {
    return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function supabase(): SupabaseClient {
    if (typeof window !== 'undefined') throw new Error('O cliente service_role do Supabase só pode rodar no servidor.');
    if (!supabaseConfigurado()) throw new Error('Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente.');
    if (!cliente && tipoDaChave(process.env.SUPABASE_SERVICE_ROLE_KEY!) === 'publica') {
        console.error('[Tempo Ilha] SUPABASE_SERVICE_ROLE_KEY contém a chave pública (anon / publishable). '
            + 'O banco vai recusar tudo. Use a chave secreta: Project Settings > API Keys > "secret" (sb_secret_...) ou a "service_role" das chaves legadas.');
    }
    cliente ??= createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
    return cliente;
}
