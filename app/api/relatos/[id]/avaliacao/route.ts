import { avaliarRelato, contarAvaliacoesDaOrigem, hashOrigem, ipDoPedido } from '@/lib/dados';
import { erro, lerCorpo } from '@/lib/entrada';
import { VotoRelato } from '@/interfaces/Relatos';

export const dynamic = 'force-dynamic';

const LIMITE_POR_JANELA = 30;                   // votos por origem, a cada 10 min
const JANELA_MS = 10 * 60 * 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Moderação pelos vizinhos: { voto: "confirma" } ("também vejo") ou { voto: "contesta" } ("não está assim").
 * Um voto por pessoa e relato (votar de novo troca o voto); quem enviou não avalia o próprio relato.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    if (!UUID.test(id)) return erro('Relato não encontrado.', 404);

    const corpo = await lerCorpo(request);
    const voto = corpo?.voto as VotoRelato;
    if (voto !== 'confirma' && voto !== 'contesta') return erro('Voto inválido.', 400);

    const origem = hashOrigem(ipDoPedido(request));
    try {
        if (await contarAvaliacoesDaOrigem(origem, new Date(Date.now() - JANELA_MS)) >= LIMITE_POR_JANELA) {
            return erro('Muitas avaliações em pouco tempo. Tente novamente em alguns minutos.', 429);
        }
        const resultado = await avaliarRelato(id, origem, voto);
        if (!resultado.ok) {
            return resultado.motivo === 'proprio_relato'
                ? erro('Você não pode avaliar o próprio relato.', 403)
                : erro('Relato não encontrado. Ele pode ter expirado.', 404);
        }
        return Response.json({ relato: resultado.relato });
    } catch {
        return erro('Não foi possível registrar agora. Tente de novo em instantes.', 503);
    }
}
