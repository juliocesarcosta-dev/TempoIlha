/**
 * Calibra a maré do modelo com a tábua da Marinha.
 *
 *   npm run calibrar:mare -- --arquivo dados-referencia/mare-marinha.csv --nivel-medio 3.27 --referencia "Tábua da Marinha, Porto de São Luís, jan–mar/2026"
 *
 * O CSV tem uma linha por preamar/baixa-mar, copiada da tábua oficial (horário local da ilha):
 *   data,hora,altura_m
 *   2026-01-05,04:12,6.1
 * --nivel-medio é o "Nível Médio" do cabeçalho da tábua (São Luís: 3,27 m). Com ele, o site mostra as alturas
 * como na tábua da Marinha (acima do zero da carta) e corrige a diferença de nível do modelo.
 * Resultado: lib/calibracao-mare.json (lido pelo site em services/mar.ts).
 */
import { writeFileSync } from 'fs';
import { argumento, buscarJson, diaUTC, lerCsv, localParaUTC } from './comum';
import { PONTO_MAR_ILHA } from '../services/mar';
import { ajustarCalibracao, classificarExtremos, extremosRefinados, parearExtremos } from '../utils/calibracaoMare';

async function principal() {
    const arquivo = argumento('arquivo', 'dados-referencia/mare-marinha.csv')!;
    const referencia = argumento('referencia', 'Tábua de marés da Marinha (DHN/CHM)')!;
    const saida = argumento('saida', 'lib/calibracao-mare.json')!;
    const nivelTexto = argumento('nivel-medio', '');
    const nivelMedio = nivelTexto ? Number(nivelTexto.replace(',', '.')) : null;
    if (nivelMedio !== null && !Number.isFinite(nivelMedio)) throw new Error(`--nivel-medio inválido: ${nivelTexto}`);

    const linhas = lerCsv(arquivo).filter(l => l.data && l.hora && l.altura_m);
    if (linhas.length < 4) throw new Error(`${arquivo}: preencha pelo menos 4 linhas (data,hora,altura_m) com dados da tábua.`);
    const tabua = classificarExtremos(linhas
        .map(l => ({ horario: localParaUTC(`${l.data} ${l.hora}`), altura: Number(l.altura_m.replace(',', '.')) }))
        .sort((a, b) => a.horario.localeCompare(b.horario)));

    const inicio = new Date(`${tabua[0].horario}Z`); inicio.setUTCDate(inicio.getUTCDate() - 1);
    const fim = new Date(`${tabua.at(-1)!.horario}Z`); fim.setUTCDate(fim.getUTCDate() + 1);
    const { latitude, longitude } = PONTO_MAR_ILHA;
    const mar = await buscarJson(`https://marine-api.open-meteo.com/v1/marine?latitude=${latitude}&longitude=${longitude}&hourly=sea_level_height_msl&cell_selection=sea&start_date=${diaUTC(inicio)}&end_date=${diaUTC(fim)}&timezone=GMT`);

    const modelo = extremosRefinados(mar.hourly?.time ?? [], mar.hourly?.sea_level_height_msl ?? []);
    const pares = parearExtremos(modelo, tabua);
    const calibracao = ajustarCalibracao(pares, referencia, new Date(), nivelMedio);
    writeFileSync(saida, `${JSON.stringify(calibracao, null, 2)}\n`);

    console.log(`Tábua: ${tabua.length} extremos · modelo: ${modelo.length} · pares: ${pares.length}`);
    console.log(`Deslocamento: ${calibracao.deslocamentoMinutos} min · fator de amplitude: ×${calibracao.fatorAmplitude} · ajuste de nível: ${calibracao.ajusteNivelM} m`);
    console.log(`Erro médio depois da calibração: ${calibracao.erroMedioMinutos} min e ${calibracao.erroMedioAlturaM} m`);
    console.log(`Gravado em ${saida}. Rode o build de novo para o site usar a calibração.`);
}

principal().catch(e => { console.error(`Erro: ${e.message}`); process.exit(1); });
