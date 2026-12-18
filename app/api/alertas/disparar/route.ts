import { listarInscricoes, listarRelatos, marcarAlertados } from '@/lib/dados';
import { enviarWhatsApp, whatsappConfigurado } from '@/lib/whatsapp';
import { getHistoricoMaritimo } from '@/services/mar';
import { getAltitudes, getChuvaEmPontos } from '@/services/chuvaPorPonto';
import { fatorVulnerabilidade } from '@/services/bairros';
import { calcularRiscoAlagamento, mensagemAlerta, verificarAlertaSizigia } from '@/utils/analises';
import { agruparPorPonto } from '@/utils/alertas';
import { relatoVisivel, resumoRelatosDoBairro } from '@/utils/moderacao';

export const dynamic = 'force-dynamic';

const INTERVALO_MINIMO_MS = 6 * 3600 * 1000; // no máximo um alerta a cada 6 h por pessoa

/**
 * Verifica o risco e envia alertas pelo WhatsApp para os inscritos.
 * A chuva vem do ponto de cada inscrição (grade de ~2 km), não mais do centro da ilha.
 * Chame a cada 30–60 min por um agendador (cron do servidor, GitHub Actions, Vercel Cron...):
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://SEU_SITE/api/alertas/disparar
 * Adicione ?simular=1 para ver quem receberia e a mensagem, sem enviar nada.
 */
export async function GET(request: Request) {
    const segredo = process.env.CRON_SECRET;
    if (!segredo) return Response.json({ erro: 'Defina CRON_SECRET no ambiente para habilitar os disparos.' }, { status: 503 });
    if (request.headers.get('authorization') !== `Bearer ${segredo}`) return Response.json({ erro: 'Não autorizado.' }, { status: 401 });

    const simular = new URL(request.url).searchParams.get('simular') === '1' || !whatsappConfigurado();
    const agora = new Date();

    let inscricoes, relatos;
    try {
        [inscricoes, relatos] = await Promise.all([
            listarInscricoes(),
            listarRelatos(new Date(agora.getTime() - 24 * 3600 * 1000)),
        ]);
    } catch {
        return Response.json({ erro: 'Banco de dados indisponível.' }, { status: 503 });
    }
    relatos = relatos.filter(relatoVisivel);

    const pendentes = inscricoes.filter(i => !i.ultimoAlerta || agora.getTime() - new Date(i.ultimoAlerta).getTime() >= INTERVALO_MINIMO_MS);
    const grupos = agruparPorPonto(pendentes, relatos);

    const [chuvas, altitudes, mar] = await Promise.all([
        getChuvaEmPontos(grupos),
        getAltitudes(grupos),
        getHistoricoMaritimo(),
    ]);
    const temposMare = mar.hourly?.time || [];
    const nivelMar = mar.hourly?.sea_level_height_msl || [];
    if (grupos.length && chuvas.every(c => !c.rain.length)) {
        return Response.json({ erro: 'Sem dados de chuva no momento.' }, { status: 502 });
    }

    const envios: { bairro: string; nivel: string; pontoChuva: string; mensagem: string; enviado: boolean; erro?: string }[] = [];
    const enviadosAgora = new Set<string>();

    for (const [g, grupo] of grupos.entries()) {
        const series = { temposChuva: chuvas[g].time, chuva: chuvas[g].rain, temposMare, nivelMar, agora };
        if (!series.chuva.length) continue;
        // A sizígia depende da chuva perto da preamar, então também é calculada por ponto
        const sizigia = verificarAlertaSizigia(series);
        const pontoChuva = grupo.origem === 'inscricao' ? 'local da inscrição' : grupo.origem;

        for (const inscricao of grupo.inscricoes) {
            const resumo = resumoRelatosDoBairro(relatos, inscricao.bairro, agora.getTime());
            const { fator, motivos } = fatorVulnerabilidade(altitudes[g], inscricao.bairro, resumo);
            const risco = calcularRiscoAlagamento({ ...series, fatorLocal: fator, motivosLocais: motivos, escalaMare: mar.fatorAmplitude ?? 1 });
            if (risco.nivel !== 'Alto' && !sizigia.ativo) continue;

            const mensagem = mensagemAlerta(inscricao.bairro, risco, sizigia);
            if (simular) {
                envios.push({ bairro: inscricao.bairro, nivel: risco.nivel, pontoChuva, mensagem, enviado: false });
                continue;
            }
            const resultado = await enviarWhatsApp(inscricao.telefone, mensagem);
            envios.push({ bairro: inscricao.bairro, nivel: risco.nivel, pontoChuva, mensagem, enviado: resultado.ok, erro: resultado.erro });
            if (resultado.ok) enviadosAgora.add(inscricao.telefone);
        }
    }

    await marcarAlertados([...enviadosAgora], agora).catch(() => undefined);

    // Telefones nunca aparecem na resposta
    return Response.json({
        simulado: simular,
        inscritos: inscricoes.length,
        verificados: pendentes.length,
        pontosConsultados: grupos.map(g => ({ latitude: g.latitude, longitude: g.longitude, origem: g.origem, inscritos: g.inscricoes.length })),
        alertas: envios,
    });
}
