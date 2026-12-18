import { cancelarInscricao, inscrever } from '@/lib/dados';
import { arredondar, dentroDaIlha, erro, lerCorpo, limparTexto } from '@/lib/entrada';
import { normalizarTelefone } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

/**
 * Inscreve um número para receber alertas de alagamento do seu bairro.
 * A localização é opcional e guardada com só 2 casas decimais (~1 km): serve para buscar a chuva daquele ponto.
 */
export async function POST(request: Request) {
    const corpo = await lerCorpo(request);
    if (!corpo) return erro('Requisição inválida.', 400);

    const telefone = normalizarTelefone(corpo.telefone);
    const bairro = limparTexto(corpo.bairro, 60);
    if (!telefone) return erro('Informe um celular válido com DDD, ex.: (98) 99999-0000.', 400);
    if (!bairro) return erro('Bairro não identificado.', 400);
    if (corpo.consentimento !== true) return erro('É preciso autorizar o uso do número para alertas.', 400);

    const latitude = Number(corpo.latitude);
    const longitude = Number(corpo.longitude);
    const ponto = dentroDaIlha(latitude, longitude)
        ? { latitude: arredondar(latitude, 2), longitude: arredondar(longitude, 2) }
        : undefined;

    try {
        await inscrever(telefone, bairro, ponto);
    } catch {
        return erro('Não foi possível salvar agora. Tente de novo em instantes.', 503);
    }
    return Response.json({ ok: true }, { status: 201 });
}

/** Cancela a inscrição e apaga o número. */
export async function DELETE(request: Request) {
    const corpo = await lerCorpo(request);
    if (!corpo) return erro('Requisição inválida.', 400);

    const telefone = normalizarTelefone(corpo.telefone);
    if (!telefone) return erro('Celular inválido.', 400);

    try {
        const removido = await cancelarInscricao(telefone);
        return Response.json({ ok: true, removido });
    } catch {
        return erro('Não foi possível cancelar agora. Tente de novo em instantes.', 503);
    }
}
