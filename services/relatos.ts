// Chamadas do navegador para as rotas /api do próprio Tempo Ilha (relatos, moderação e alertas).
import { Relato, TipoRelato, VotoRelato } from "@/interfaces/Relatos";

type Resultado<T = object> = ({ ok: true } & T) | { ok: false; erro: string };

async function enviar<T = object>(url: string, metodo: string, corpo: unknown, erroPadrao: string): Promise<Resultado<T>> {
    try {
        const resposta = await fetch(url, { method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
        const dados = await resposta.json().catch(() => ({}));
        if (!resposta.ok) return { ok: false, erro: dados.erro ?? erroPadrao };
        return { ok: true, ...dados };
    } catch {
        return { ok: false, erro: 'Sem conexão com o servidor.' };
    }
}

export async function getRelatos(): Promise<Relato[]> {
    try {
        const resposta = await fetch('/api/relatos', { cache: 'no-store' });
        if (!resposta.ok) throw new Error("Falha ao buscar relatos");
        return (await resposta.json()).relatos ?? [];
    } catch (erro) {
        console.log(erro);
        return [];
    }
}

export function enviarRelato(dados: { tipo: TipoRelato; bairro: string; municipio: string; ponto?: string; latitude: number; longitude: number }) {
    return enviar('/api/relatos', 'POST', dados, 'Não foi possível enviar.');
}

/** "Também vejo" (confirma) ou "Não está assim" (contesta). */
export function avaliarRelato(id: string, voto: VotoRelato) {
    return enviar<{ relato: Relato }>(`/api/relatos/${id}/avaliacao`, 'POST', { voto }, 'Não foi possível registrar.');
}

export function inscreverAlertas(dados: { telefone: string; bairro: string; consentimento: boolean; latitude?: number; longitude?: number }) {
    return enviar('/api/alertas/inscricao', 'POST', dados, 'Não foi possível inscrever.');
}

export function cancelarAlertas(telefone: string) {
    return enviar('/api/alertas/inscricao', 'DELETE', { telefone }, 'Não foi possível cancelar.');
}
