// Calibração do modelo de maré do Open-Meteo com a tábua oficial da Marinha (DHN/CHM).
// O modelo acerta o ritmo da maré, mas usa um ponto oceânico ao norte da ilha:
// a preamar chega um pouco antes e a amplitude é bem menor que dentro da Baía de São Marcos.
// A calibração corrige as duas coisas: desloca o horário e multiplica a amplitude.
import { dataUTC } from './utilidades';
import { ExtremoMare, extremosMare, refinarExtremos } from './analises';

export interface CalibracaoMare {
    /** altura calibrada = altura do modelo × fator + ajusteNivelM (em relação ao nível médio) */
    fatorAmplitude: number;
    /** correção de nível, em metros: o nível médio do modelo não coincide com o da tábua */
    ajusteNivelM?: number;
    /** nível médio da estação acima do zero da carta (ex.: 3,27 m em São Luís), para mostrar alturas como na tábua */
    nivelMedioTabuaM?: number | null;
    /** minutos somados ao horário do modelo (positivo = a maré real chega depois) */
    deslocamentoMinutos: number;
    /** de onde vieram os dados de referência, ex.: "Tábua da Marinha, Porto de São Luís, jan–mar/2026" */
    referencia: string | null;
    /** quantos pares preamar/baixa-mar foram usados no ajuste */
    pares: number;
    /** erro médio depois da calibração */
    erroMedioMinutos: number | null;
    erroMedioAlturaM: number | null;
    atualizadoEm: string | null;
}

export const SEM_CALIBRACAO: CalibracaoMare = {
    fatorAmplitude: 1, deslocamentoMinutos: 0, referencia: null, pares: 0,
    erroMedioMinutos: null, erroMedioAlturaM: null, atualizadoEm: null,
};

export const calibracaoAtiva = (c: CalibracaoMare) => c.pares > 0 && (c.fatorAmplitude !== 1 || c.deslocamentoMinutos !== 0 || !!c.ajusteNivelM);

/**
 * Aplica a calibração mantendo a mesma grade de horários (para continuar cruzando com a chuva hora a hora).
 * O valor calibrado em t é o do modelo em t − deslocamento, interpolado, vezes o fator.
 */
export function aplicarCalibracao(tempos: string[], alturas: (number | null)[], c: CalibracaoMare): (number | null)[] {
    if (!calibracaoAtiva(c)) return alturas;
    const ms = tempos.map(t => dataUTC(t).getTime());
    const desloc = c.deslocamentoMinutos * 60000;
    return ms.map(t => {
        const alvo = t - desloc;
        const j = ms.findIndex((m, k) => k < ms.length - 1 && m <= alvo && ms[k + 1] >= alvo);
        if (j === -1) return null;
        const [a, b] = [alturas[j], alturas[j + 1]];
        if (a === null || b === null) return null;
        const f = (alvo - ms[j]) / (ms[j + 1] - ms[j]);
        return Math.round(((a + (b - a) * f) * c.fatorAmplitude + (c.ajusteNivelM ?? 0)) * 100) / 100;
    });
}

export interface ExtremoReferencia { horario: string; altura: number; tipo: ExtremoMare['tipo'] }

/** Classifica uma lista de alturas da tábua (já em ordem) em preamar e baixa-mar comparando vizinhos. */
export function classificarExtremos(lista: { horario: string; altura: number }[]): ExtremoReferencia[] {
    return lista.map((e, i) => {
        const vizinhos = [lista[i - 1]?.altura, lista[i + 1]?.altura].filter((v): v is number => v !== undefined);
        const media = vizinhos.reduce((s, v) => s + v, 0) / (vizinhos.length || 1);
        return { ...e, tipo: e.altura >= media ? "Preamar" : "Baixa-mar" };
    });
}

/** Junta cada extremo da tábua com o extremo do modelo do mesmo tipo mais próximo (até `toleranciaHoras`). */
export function parearExtremos(modelo: ExtremoMare[], referencia: ExtremoReferencia[], toleranciaHoras = 3) {
    const pares: { modelo: ExtremoMare; referencia: ExtremoReferencia; diferencaMin: number }[] = [];
    for (const ref of referencia) {
        const tRef = dataUTC(ref.horario).getTime();
        let melhor: { e: ExtremoMare; d: number } | null = null;
        for (const e of modelo) {
            if (e.tipo !== ref.tipo) continue;
            const d = (tRef - dataUTC(e.horario).getTime()) / 60000;
            if (Math.abs(d) <= toleranciaHoras * 60 && (!melhor || Math.abs(d) < Math.abs(melhor.d))) melhor = { e, d };
        }
        if (melhor) pares.push({ modelo: melhor.e, referencia: ref, diferencaMin: melhor.d });
    }
    return pares;
}

const media = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
const mediana = (v: number[]) => {
    const o = [...v].sort((a, b) => a - b);
    const m = Math.floor(o.length / 2);
    return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
};

/**
 * Ajuste a partir dos pares:
 * - deslocamento = mediana das diferenças de horário (robusta a um ou outro par ruim);
 * - fator = inclinação por mínimos quadrados entre as alturas centradas (a tábua usa o nível de redução,
 *   o modelo usa o nível médio; centrar as duas séries elimina essa diferença de referência);
 * - com o nível médio da estação (`nivelMedioTabuaM`, no cabeçalho da tábua), calcula também o ajuste de
 *   nível, para a altura calibrada ficar na mesma referência da tábua menos o nível médio.
 */
export function ajustarCalibracao(pares: ReturnType<typeof parearExtremos>, referencia: string, agora = new Date(), nivelMedioTabuaM: number | null = null): CalibracaoMare {
    if (pares.length < 4) throw new Error(`Poucos pares para calibrar (${pares.length}); use pelo menos 4 preamares/baixa-mares.`);
    const deslocamentoMinutos = Math.round(mediana(pares.map(p => p.diferencaMin)));
    const hm = pares.map(p => p.modelo.altura);
    const hr = pares.map(p => p.referencia.altura);
    const [mm, mr] = [media(hm), media(hr)];
    const cov = hm.reduce((s, h, i) => s + (h - mm) * (hr[i] - mr), 0);
    const varM = hm.reduce((s, h) => s + (h - mm) ** 2, 0);
    if (varM === 0) throw new Error('As alturas do modelo não variam; confira os dados.');
    const fatorAmplitude = Math.round((cov / varM) * 100) / 100;

    const ajusteNivelM = nivelMedioTabuaM === null ? 0 : Math.round((mr - nivelMedioTabuaM - fatorAmplitude * mm) * 100) / 100;

    const erroMedioMinutos = Math.round(media(pares.map(p => Math.abs(p.diferencaMin - deslocamentoMinutos))));
    const erroMedioAlturaM = Math.round(media(hm.map((h, i) => nivelMedioTabuaM === null
        ? Math.abs((h - mm) * fatorAmplitude - (hr[i] - mr))
        : Math.abs(h * fatorAmplitude + ajusteNivelM - (hr[i] - nivelMedioTabuaM)))) * 100) / 100;

    return {
        fatorAmplitude, deslocamentoMinutos, ajusteNivelM, nivelMedioTabuaM, referencia, pares: pares.length,
        erroMedioMinutos, erroMedioAlturaM, atualizadoEm: agora.toISOString(),
    };
}

/** Extremos do modelo com horário e altura refinados (a série é horária; a tábua da Marinha tem minutos). */
export function extremosRefinados(tempos: string[], alturas: (number | null)[]): ExtremoMare[] {
    return refinarExtremos(tempos, alturas, extremosMare(tempos, alturas));
}
