import { contarRelatosDaOrigem, hashOrigem, inserirRelato, ipDoPedido, listarRelatos } from '@/lib/dados';
import { arredondar, dentroDaIlha, erro, lerCorpo, limparTexto } from '@/lib/entrada';
import { ROTULOS_RELATO, TipoRelato } from '@/interfaces/Relatos';
import { relatoVisivel } from '@/utils/moderacao';

export const dynamic = 'force-dynamic';

const VALIDADE_MS = 24 * 3600 * 1000;    // relatos somem após 24 h
const LIMITE_POR_JANELA = 5;                    // por origem, a cada 10 min
const JANELA_MS = 10 * 60 * 1000;

/** Relatos das últimas 24 h, sem os contestados pela vizinhança. */
export async function GET() {
    try {
        const relatos = (await listarRelatos(new Date(Date.now() - VALIDADE_MS))).filter(relatoVisivel);
        return Response.json({ relatos });
    } catch {
        return Response.json({ erro: 'Não foi possível carregar os relatos agora.', relatos: [] }, { status: 503 });
    }
}

/** Novo relato de morador. */
export async function POST(request: Request) {
    const origem = hashOrigem(ipDoPedido(request));
    const corpo = await lerCorpo(request);
    if (!corpo) return erro('Requisição inválida.', 400);

    const tipo = corpo.tipo as TipoRelato;
    const latitude = Number(corpo.latitude);
    const longitude = Number(corpo.longitude);
    const bairro = limparTexto(corpo.bairro, 60);
    const municipio = limparTexto(corpo.municipio, 60);
    const ponto = limparTexto(corpo.ponto, 80);

    if (typeof tipo !== 'string' || !Object.hasOwn(ROTULOS_RELATO, tipo)) return erro('Tipo de relato inválido.', 400);
    if (!bairro) return erro('Bairro não identificado.', 400);
    if (!dentroDaIlha(latitude, longitude)) return erro('Relatos só podem ser enviados de dentro da Ilha do Maranhão.', 400);

    try {
        // Limite por origem contado no banco: funciona também em hospedagem serverless
        if (await contarRelatosDaOrigem(origem, new Date(Date.now() - JANELA_MS)) >= LIMITE_POR_JANELA) {
            return erro('Muitos relatos em pouco tempo. Tente novamente em alguns minutos.', 429);
        }
        const relato = await inserirRelato({
            tipo,
            bairro,
            municipio,
            ...(ponto ? { ponto } : {}),
            latitude: arredondar(latitude, 3),   // ~100 m
            longitude: arredondar(longitude, 3),
        }, origem, VALIDADE_MS);
        return Response.json({ relato }, { status: 201 });
    } catch {
        return erro('Não foi possível salvar o relato agora. Tente de novo em instantes.', 503);
    }
}
