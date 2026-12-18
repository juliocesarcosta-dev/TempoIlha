import { createHash } from 'crypto';
import { alterarColecao, lerColecao } from './armazenamento';
import { supabase, supabaseConfigurado } from './supabase';
import { Relato, VotoRelato } from '@/interfaces/Relatos';
import { Inscricao } from '@/interfaces/Alertas';
import { situacaoRelato } from '@/utils/moderacao';

/**
 * Acesso aos dados do Tempo Ilha (só no servidor).
 * Com SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY definidos, tudo vai para o Supabase.
 * Sem eles (só em desenvolvimento e nos testes), cai para arquivos JSON em /data, para o app rodar sem conta.
 */
const usarSupabase = supabaseConfigurado;
if (!supabaseConfigurado() && process.env.NODE_ENV === 'production') {
    console.warn('[Tempo Ilha] Supabase não configurado: relatos e inscrições vão para arquivos locais em /data.');
}

const ARQUIVO_RELATOS = 'relatos.json';
const ARQUIVO_AVALIACOES = 'avaliacoes.json';
const ARQUIVO_INSCRICOES = 'inscricoes.json';

/** Como o relato fica guardado: sem contagens (calculadas na leitura) e com o hash de origem. */
type RelatoGravado = Omit<Relato, 'confirmacoes' | 'contestacoes' | 'situacao'> & { origem?: string };
interface AvaliacaoGravada { relatoId: string; origem: string; voto: 1 | -1; criadoEm: string }

export type NovoRelato = Omit<Relato, 'id' | 'criadoEm' | 'confirmacoes' | 'contestacoes' | 'situacao'>;

interface LinhaRelato {
    id: string; criado_em: string; tipo: Relato['tipo']; bairro: string; municipio: string;
    ponto: string | null; latitude: number | string; longitude: number | string;
    avaliacoes_relatos?: { voto: number }[];
}
interface LinhaInscricao {
    telefone: string; bairro: string; criado_em: string; ultimo_alerta: string | null;
    latitude: number | string | null; longitude: number | string | null;
}

const COLUNAS_RELATO = 'id, criado_em, tipo, bairro, municipio, ponto, latitude, longitude, avaliacoes_relatos(voto)';

/** Junta o relato com a contagem de votos. O hash de origem nunca sai do servidor. */
function comVotos(r: RelatoGravado, votos: number[]): Relato {
    const { origem: _origem, ...publico } = r; // eslint-disable-line @typescript-eslint/no-unused-vars
    const confirmacoes = votos.filter(v => v > 0).length;
    const contestacoes = votos.filter(v => v < 0).length;
    return { ...publico, confirmacoes, contestacoes, situacao: situacaoRelato(confirmacoes, contestacoes) };
}

const paraRelato = (l: LinhaRelato): Relato => comVotos({
    id: l.id,
    criadoEm: new Date(l.criado_em).toISOString(),
    tipo: l.tipo,
    bairro: l.bairro,
    municipio: l.municipio,
    ...(l.ponto ? { ponto: l.ponto } : {}),
    latitude: Number(l.latitude),
    longitude: Number(l.longitude),
}, (l.avaliacoes_relatos ?? []).map(a => a.voto));

const paraInscricao = (l: LinhaInscricao): Inscricao => ({
    telefone: l.telefone,
    bairro: l.bairro,
    criadoEm: new Date(l.criado_em).toISOString(),
    ...(l.ultimo_alerta ? { ultimoAlerta: new Date(l.ultimo_alerta).toISOString() } : {}),
    ...(l.latitude !== null && l.longitude !== null ? { latitude: Number(l.latitude), longitude: Number(l.longitude) } : {}),
});

function falhou(operacao: string, erro: { message: string } | null): never {
    console.error(`[Tempo Ilha] Supabase: falha ao ${operacao}`, erro?.message);
    throw new Error(`Falha ao ${operacao}.`);
}

/** Hash do IP, para limitar envios e votos sem guardar o endereço. */
export function hashOrigem(ip: string) {
    return createHash('sha256').update(`${process.env.ORIGEM_SAL || 'tempo-ilha'}:${ip}`).digest('hex').slice(0, 32);
}

/** IP de quem fez o pedido, como informado pelo proxy da hospedagem. */
export function ipDoPedido(request: Request) {
    return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'local';
}

// ---------- Relatos ----------

/** Todos os relatos desde a data, com confirmações e contestações (inclusive os contestados). */
export async function listarRelatos(desde: Date): Promise<Relato[]> {
    if (usarSupabase()) {
        const { data, error } = await supabase()
            .from('relatos')
            .select(COLUNAS_RELATO)
            .gte('criado_em', desde.toISOString())
            .order('criado_em', { ascending: false })
            .limit(2000);
        if (error) falhou('ler relatos', error);
        return (data as LinhaRelato[]).map(paraRelato);
    }
    const [relatos, avaliacoes] = await Promise.all([
        lerColecao<RelatoGravado>(ARQUIVO_RELATOS),
        lerColecao<AvaliacaoGravada>(ARQUIVO_AVALIACOES),
    ]);
    return relatos
        .filter(r => new Date(r.criadoEm) >= desde)
        .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
        .map(r => comVotos(r, avaliacoes.filter(a => a.relatoId === r.id).map(a => a.voto)));
}

export async function contarRelatosDaOrigem(origem: string, desde: Date): Promise<number> {
    if (usarSupabase()) {
        const { count, error } = await supabase()
            .from('relatos')
            .select('id', { count: 'exact', head: true })
            .eq('origem', origem)
            .gte('criado_em', desde.toISOString());
        if (error) falhou('verificar limite de envios', error);
        return count ?? 0;
    }
    return (await lerColecao<RelatoGravado>(ARQUIVO_RELATOS))
        .filter(r => r.origem === origem && new Date(r.criadoEm) >= desde).length;
}

/** Grava o relato e apaga os que passaram da validade (as avaliações vão junto). */
export async function inserirRelato(relato: NovoRelato, origem: string, validadeMs: number): Promise<Relato> {
    const limite = new Date(Date.now() - validadeMs);
    if (usarSupabase()) {
        const db = supabase();
        const { data, error } = await db
            .from('relatos')
            .insert({ ...relato, ponto: relato.ponto ?? null, origem })
            .select(COLUNAS_RELATO)
            .single();
        if (error) falhou('gravar relato', error);
        // Limpeza oportunista: relatos vencidos não precisam ficar guardados
        const { error: erroLimpeza } = await db.from('relatos').delete().lt('criado_em', limite.toISOString());
        if (erroLimpeza) console.error('[Tempo Ilha] Supabase: falha ao limpar relatos antigos', erroLimpeza.message);
        return paraRelato(data as LinhaRelato);
    }
    const novo: RelatoGravado = { id: crypto.randomUUID(), criadoEm: new Date().toISOString(), ...relato };
    const validos = await alterarColecao<RelatoGravado, Set<string>>(ARQUIVO_RELATOS, itens => {
        const restantes = [{ ...novo, origem }, ...itens.filter(r => new Date(r.criadoEm) >= limite)].slice(0, 2000);
        return { itens: restantes, resultado: new Set(restantes.map(r => r.id)) };
    });
    await alterarColecao<AvaliacaoGravada, void>(ARQUIVO_AVALIACOES, itens => ({
        itens: itens.filter(a => validos.has(a.relatoId)),
        resultado: undefined,
    }));
    return comVotos(novo, []);
}

// ---------- Moderação (confirmar / contestar) ----------

export type ResultadoAvaliacao =
    | { ok: true; relato: Relato }
    | { ok: false; motivo: 'nao_encontrado' | 'proprio_relato' };

/**
 * Registra o voto de um morador num relato. Cada origem tem um voto por relato
 * (votar de novo troca o voto). Quem enviou o relato não pode avaliá-lo.
 */
export async function avaliarRelato(relatoId: string, origem: string, voto: VotoRelato): Promise<ResultadoAvaliacao> {
    const valor = voto === 'confirma' ? 1 : -1;
    if (usarSupabase()) {
        const db = supabase();
        const { data: dono, error: erroDono } = await db.from('relatos').select('origem').eq('id', relatoId).maybeSingle();
        if (erroDono) falhou('ler relato', erroDono);
        if (!dono) return { ok: false, motivo: 'nao_encontrado' };
        if (dono.origem === origem) return { ok: false, motivo: 'proprio_relato' };

        const { error } = await db.from('avaliacoes_relatos')
            .upsert({ relato_id: relatoId, origem, voto: valor, criado_em: new Date().toISOString() }, { onConflict: 'relato_id,origem' });
        if (error) falhou('gravar avaliação', error);

        const { data, error: erroLeitura } = await db.from('relatos').select(COLUNAS_RELATO).eq('id', relatoId).single();
        if (erroLeitura) falhou('ler relato', erroLeitura);
        return { ok: true, relato: paraRelato(data as LinhaRelato) };
    }

    const relato = (await lerColecao<RelatoGravado>(ARQUIVO_RELATOS)).find(r => r.id === relatoId);
    if (!relato) return { ok: false, motivo: 'nao_encontrado' };
    if (relato.origem === origem) return { ok: false, motivo: 'proprio_relato' };
    const votos = await alterarColecao<AvaliacaoGravada, number[]>(ARQUIVO_AVALIACOES, itens => {
        const restantes = [
            ...itens.filter(a => !(a.relatoId === relatoId && a.origem === origem)),
            { relatoId, origem, voto: valor as 1 | -1, criadoEm: new Date().toISOString() },
        ];
        return { itens: restantes, resultado: restantes.filter(a => a.relatoId === relatoId).map(a => a.voto) };
    });
    return { ok: true, relato: comVotos(relato, votos) };
}

/** Quantos votos a origem deu desde a data (para limitar abusos). */
export async function contarAvaliacoesDaOrigem(origem: string, desde: Date): Promise<number> {
    if (usarSupabase()) {
        const { count, error } = await supabase()
            .from('avaliacoes_relatos')
            .select('relato_id', { count: 'exact', head: true })
            .eq('origem', origem)
            .gte('criado_em', desde.toISOString());
        if (error) falhou('verificar limite de avaliações', error);
        return count ?? 0;
    }
    return (await lerColecao<AvaliacaoGravada>(ARQUIVO_AVALIACOES))
        .filter(a => a.origem === origem && new Date(a.criadoEm) >= desde).length;
}

// ---------- Inscrições de alerta ----------

export async function inscrever(telefone: string, bairro: string, ponto?: { latitude: number; longitude: number }): Promise<void> {
    const coordenadas = ponto ? { latitude: ponto.latitude, longitude: ponto.longitude } : { latitude: null, longitude: null };
    if (usarSupabase()) {
        const { error } = await supabase()
            .from('inscricoes_alertas')
            .upsert({ telefone, bairro, ...coordenadas, criado_em: new Date().toISOString(), ultimo_alerta: null }, { onConflict: 'telefone' });
        if (error) falhou('gravar inscrição', error);
        return;
    }
    await alterarColecao<Inscricao, void>(ARQUIVO_INSCRICOES, itens => ({
        itens: [...itens.filter(i => i.telefone !== telefone), { telefone, bairro, criadoEm: new Date().toISOString(), ...(ponto ?? {}) }],
        resultado: undefined,
    }));
}

export async function cancelarInscricao(telefone: string): Promise<boolean> {
    if (usarSupabase()) {
        const { data, error } = await supabase().from('inscricoes_alertas').delete().eq('telefone', telefone).select('telefone');
        if (error) falhou('cancelar inscrição', error);
        return (data?.length ?? 0) > 0;
    }
    return alterarColecao<Inscricao, boolean>(ARQUIVO_INSCRICOES, itens => {
        const restantes = itens.filter(i => i.telefone !== telefone);
        return { itens: restantes, resultado: restantes.length !== itens.length };
    });
}

export async function listarInscricoes(): Promise<Inscricao[]> {
    if (usarSupabase()) {
        const { data, error } = await supabase().from('inscricoes_alertas').select('telefone, bairro, criado_em, ultimo_alerta, latitude, longitude');
        if (error) falhou('ler inscrições', error);
        return (data as LinhaInscricao[]).map(paraInscricao);
    }
    return lerColecao<Inscricao>(ARQUIVO_INSCRICOES);
}

export async function marcarAlertados(telefones: string[], quando: Date): Promise<void> {
    if (!telefones.length) return;
    if (usarSupabase()) {
        const { error } = await supabase().from('inscricoes_alertas').update({ ultimo_alerta: quando.toISOString() }).in('telefone', telefones);
        if (error) falhou('registrar alertas enviados', error);
        return;
    }
    const conjunto = new Set(telefones);
    await alterarColecao<Inscricao, void>(ARQUIVO_INSCRICOES, itens => ({
        itens: itens.map(i => (conjunto.has(i.telefone) ? { ...i, ultimoAlerta: quando.toISOString() } : i)),
        resultado: undefined,
    }));
}
