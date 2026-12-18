/**
 * Valida o risco de alagamento com ocorrências reais (Defesa Civil, Cemaden, imprensa).
 *
 *   npm run validar:risco -- --arquivo dados-referencia/ocorrencias-alagamento.csv
 *
 * CSV (horário local da ilha):
 *   data_hora,bairro,municipio,latitude,longitude,fonte,alagou,descricao
 *   2025-03-14 16:30,Liberdade,São Luís,-2.520,-44.290,Defesa Civil,sim,Av. Senador Vitorino Freire
 * A coluna "alagou" é opcional (padrão "sim"). Para cada ocorrência, o script cria dois casos de controle
 * no mesmo lugar e hora, 7 e 14 dias antes (supondo que não alagou, se não houver registro nessas datas).
 *
 * Para cada caso, refaz o cálculo do site com a chuva e a maré daquela hora (modelos históricos do
 * Open-Meteo) e compara com o que aconteceu. A "chuva prevista para 3 h" usa a chuva que de fato caiu
 * (previsão perfeita), então o resultado mede o modelo de risco, não a qualidade da previsão.
 * Saída: reports/validacao-risco.md e .json (mude a pasta com --saida).
 */
import { mkdirSync, writeFileSync } from 'fs';
import { argumento, buscarJson, diaUTC, lerCsv, localParaUTC } from './comum';
import { calibrarDadosMaritimos, PONTO_MAR_ILHA } from '../services/mar';
import { fatorVulnerabilidade } from '../services/bairros';
import { calcularRiscoAlagamento, PARAMETROS_RISCO } from '../utils/analises';
import { avaliarLimiar, CasoValidacao, sugerirLimiares } from '../utils/validacao';
import { normalizarTexto } from '../utils/utilidades';

interface Caso {
    horario: string; bairro: string; municipio: string; latitude: number; longitude: number;
    fonte: string; alagou: boolean; descricao: string;
}

const cache = new Map<string, Promise<unknown>>();
const emCache = <T>(chave: string, buscar: () => Promise<T>) => {
    if (!cache.has(chave)) cache.set(chave, buscar());
    return cache.get(chave) as Promise<T>;
};

function janela(horario: string) {
    const t = new Date(`${horario}Z`);
    return { inicio: diaUTC(new Date(t.getTime() - 86400000)), fim: diaUTC(new Date(t.getTime() + 86400000)) };
}

async function chuva(lat: number, lon: number, horario: string) {
    const { inicio, fim } = janela(horario);
    return emCache(`chuva:${lat},${lon},${inicio}`, async () => {
        const params = `latitude=${lat}&longitude=${lon}&start_date=${inicio}&end_date=${fim}&hourly=rain&timezone=GMT`;
        // Modelos de alta resolução arquivados (desde 2022); se não houver, a reanálise ERA5
        for (const base of ['https://historical-forecast-api.open-meteo.com/v1/forecast', 'https://archive-api.open-meteo.com/v1/archive']) {
            try {
                const d = await buscarJson(`${base}?${params}`);
                if ((d.hourly?.rain ?? []).some((v: number | null) => v !== null)) return { time: d.hourly.time as string[], rain: d.hourly.rain as (number | null)[] };
            } catch { /* tenta a próxima fonte */ }
        }
        return { time: [] as string[], rain: [] as (number | null)[] };
    });
}

async function mare(horario: string) {
    const { inicio, fim } = janela(horario);
    return emCache(`mare:${inicio}`, async () => {
        const { latitude, longitude } = PONTO_MAR_ILHA;
        try {
            const d = await buscarJson(`https://marine-api.open-meteo.com/v1/marine?latitude=${latitude}&longitude=${longitude}&hourly=sea_level_height_msl,wave_height&cell_selection=sea&start_date=${inicio}&end_date=${fim}&timezone=GMT`);
            return calibrarDadosMaritimos(d);
        } catch {
            return {};
        }
    });
}

const altitude = (lat: number, lon: number) => emCache(`alt:${lat},${lon}`, async () => {
    try { return ((await buscarJson(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`)).elevation?.[0] ?? null) as number | null; }
    catch { return null; }
});

function lerCasos(arquivo: string): Caso[] {
    const ocorrencias: Caso[] = lerCsv(arquivo)
        .filter(l => l.data_hora && l.latitude && l.longitude)
        .map(l => ({
            horario: localParaUTC(l.data_hora),
            bairro: l.bairro ?? '', municipio: l.municipio ?? '',
            latitude: Number(l.latitude.replace(',', '.')), longitude: Number(l.longitude.replace(',', '.')),
            fonte: l.fonte ?? '', alagou: !/^n(ao|ão)?$/i.test(l.alagou ?? 'sim'), descricao: l.descricao ?? '',
        }));
    const controles: Caso[] = [];
    for (const o of ocorrencias.filter(o => o.alagou)) {
        for (const dias of [7, 14]) {
            const horario = new Date(new Date(`${o.horario}Z`).getTime() - dias * 86400000).toISOString().slice(0, 16);
            const registrado = ocorrencias.some(x => normalizarTexto(x.bairro) === normalizarTexto(o.bairro) && Math.abs(new Date(`${x.horario}Z`).getTime() - new Date(`${horario}Z`).getTime()) < 2 * 86400000);
            if (!registrado) controles.push({ ...o, horario, fonte: 'controle', alagou: false, descricao: `${dias} dias antes de ${o.horario}` });
        }
    }
    return [...ocorrencias, ...controles];
}

async function principal() {
    const arquivo = argumento('arquivo', 'dados-referencia/ocorrencias-alagamento.csv')!;
    const saida = argumento('saida', 'reports')!;
    const casos = lerCasos(arquivo);
    if (!casos.some(c => c.alagou)) throw new Error(`${arquivo}: nenhuma ocorrência de alagamento. Preencha o CSV com registros reais.`);

    const resultados = [];
    for (const caso of casos) {
        const [c, m, alt] = await Promise.all([chuva(caso.latitude, caso.longitude, caso.horario), mare(caso.horario), altitude(caso.latitude, caso.longitude)]);
        const { fator, motivos } = fatorVulnerabilidade(alt, caso.bairro);
        const risco = calcularRiscoAlagamento({
            temposChuva: c.time, chuva: c.rain,
            temposMare: m.hourly?.time ?? [], nivelMar: m.hourly?.sea_level_height_msl ?? [],
            fatorLocal: fator, motivosLocais: motivos, escalaMare: m.fatorAmplitude ?? 1,
            agora: new Date(`${caso.horario}Z`),
        });
        resultados.push({ ...caso, altitude: alt, ...risco, semDados: !c.rain.length });
        process.stdout.write('.');
    }
    console.log();

    const validos = resultados.filter(r => !r.semDados);
    const pontuados: CasoValidacao[] = validos.map(r => ({ pontuacao: r.pontuacao, alagou: r.alagou }));
    const moderado = avaliarLimiar(pontuados, PARAMETROS_RISCO.limiarModerado);
    const alto = avaliarLimiar(pontuados, PARAMETROS_RISCO.limiarAlto);
    const sugestao = sugerirLimiares(pontuados);

    const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);
    const linhaMetrica = (nome: string, m: typeof alto) => `| ${nome} | > ${m.limiar} | ${m.acertos} | ${m.perdas} | ${m.falsosAlarmes} | ${m.negativosCorretos} | ${pct(m.pod)} | ${pct(m.far)} | ${pct(m.csi)} |`;
    const md = [
        '# Validação do risco de alagamento',
        '',
        `Gerado em ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC a partir de \`${arquivo}\`.`,
        `Casos: ${resultados.length} (${resultados.filter(r => r.alagou).length} ocorrências, ${resultados.filter(r => !r.alagou).length} sem alagamento). Sem dados de chuva: ${resultados.length - validos.length}.`,
        '',
        '## Acerto com os limiares atuais',
        '',
        '| Nível | Alerta quando | Acertos | Perdas | Falsos alarmes | Negativos corretos | POD | FAR | CSI |',
        '|---|---|---|---|---|---|---|---|---|',
        linhaMetrica('Moderado ou mais', moderado),
        linhaMetrica('Alto', alto),
        '',
        'POD: parte das ocorrências que o modelo detectou. FAR: parte dos alertas que foram alarme falso. CSI: acerto geral (1 = perfeito).',
        '',
        '## Limiares sugeridos',
        '',
        '| Nível | Alerta quando | POD | FAR | CSI |',
        '|---|---|---|---|---|',
        `| Moderado | > ${sugestao.moderado.limiar} | ${pct(sugestao.moderado.pod)} | ${pct(sugestao.moderado.far)} | ${pct(sugestao.moderado.csi)} |`,
        `| Alto | > ${sugestao.alto.limiar} | ${pct(sugestao.alto.pod)} | ${pct(sugestao.alto.far)} | ${pct(sugestao.alto.csi)} |`,
        '',
        'Para adotar, edite `limiarModerado` e `limiarAlto` em `PARAMETROS_RISCO` (utils/analises.ts). Com poucos casos a sugestão é instável: junte pelo menos 30 ocorrências antes de mudar.',
        '',
        '## Casos',
        '',
        '| Data e hora (UTC) | Bairro | Fonte | Alagou | Chuva 1 h | Chuva 6 h | 3 h seguintes | Fator | Pontuação | Nível |',
        '|---|---|---|---|---|---|---|---|---|---|',
        ...resultados.map(r => `| ${r.horario.replace('T', ' ')} | ${r.bairro} | ${r.fonte} | ${r.alagou ? 'sim' : 'não'} | ${r.chuvaUltimaHora.toFixed(1)} | ${r.chuvaAcumulada6h.toFixed(1)} | ${r.chuvaPrevista3h.toFixed(1)} | ×${r.fatorLocal} | ${r.semDados ? '—' : r.pontuacao} | ${r.semDados ? 'sem dados' : r.nivel} |`),
        '',
    ].join('\n');

    mkdirSync(saida, { recursive: true });
    writeFileSync(`${saida}/validacao-risco.md`, md);
    writeFileSync(`${saida}/validacao-risco.json`, JSON.stringify({ parametros: PARAMETROS_RISCO, moderado, alto, sugestao, casos: resultados }, null, 2));
    console.log(`Moderado: POD ${pct(moderado.pod)} · FAR ${pct(moderado.far)} · CSI ${pct(moderado.csi)}`);
    console.log(`Alto:     POD ${pct(alto.pod)} · FAR ${pct(alto.far)} · CSI ${pct(alto.csi)}`);
    console.log(`Sugestão: Moderado > ${sugestao.moderado.limiar}, Alto > ${sugestao.alto.limiar}`);
    console.log(`Relatório: ${saida}/validacao-risco.md`);
}

principal().catch(e => { console.error(`Erro: ${e.message}`); process.exit(1); });
