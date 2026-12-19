import calibracaoSalva from '@/lib/calibracao-mare.json';
import { aplicarCalibracao, calibracaoAtiva, CalibracaoMare } from '@/utils/calibracaoMare';
import { formatarComSinal, formatarNumero } from '@/utils/utilidades';

// Ponto no mar ao norte da ilha (Baía de São Marcos / Atlântico). O modelo de maré do Open-Meteo
// tem resolução de ~8 km, então usamos uma célula oceânica (cell_selection=sea).
// Dentro da baía a amplitude real é maior (pode passar de 6 m). Por isso a série passa pela
// calibração com a tábua da Marinha (lib/calibracao-mare.json, gerada por `npm run calibrar:mare`).
export const PONTO_MAR_ILHA = { latitude: -2.29, longitude: -44.21 };

export const CALIBRACAO_MARE = calibracaoSalva as CalibracaoMare;

/**
 * Nível médio da estação acima do zero da carta (São Luís: 3,27 m), quando a calibração o informa.
 * Somado à altura (em relação ao nível médio), dá a altura como aparece na tábua da Marinha.
 */
export const NIVEL_MEDIO_TABUA: number | null =
    calibracaoAtiva(CALIBRACAO_MARE) && CALIBRACAO_MARE.nivelMedioTabuaM ? CALIBRACAO_MARE.nivelMedioTabuaM : null;

/** Altura para mostrar na aba de pesca: como na tábua da Marinha se houver o nível médio, senão com sinal. */
export function alturaParaExibir(alturaNivelMedio: number): string {
    return NIVEL_MEDIO_TABUA === null ? formatarComSinal(alturaNivelMedio) : formatarNumero(alturaNivelMedio + NIVEL_MEDIO_TABUA);
}

export interface DadosMaritimos {
    hourly?: {
        time: string[];
        /** nível do mar em relação ao nível médio, já calibrado quando há calibração */
        sea_level_height_msl: (number | null)[];
        wave_height: (number | null)[];
    };
    /** fator usado na calibração (1 = sem calibração); o risco divide a maré por ele, veja utils/analises.ts */
    fatorAmplitude?: number;
}

export function calibrarDadosMaritimos(dados: DadosMaritimos, calibracao: CalibracaoMare = CALIBRACAO_MARE): DadosMaritimos {
    if (!dados.hourly || !calibracaoAtiva(calibracao)) return { ...dados, fatorAmplitude: 1 };
    return {
        ...dados,
        hourly: { ...dados.hourly, sea_level_height_msl: aplicarCalibracao(dados.hourly.time, dados.hourly.sea_level_height_msl, calibracao) },
        fatorAmplitude: calibracao.fatorAmplitude,
    };
}

export async function getHistoricoMaritimo(): Promise<DadosMaritimos> {
    const { latitude, longitude } = PONTO_MAR_ILHA;
    const URL = `https://marine-api.open-meteo.com/v1/marine?latitude=${latitude}&longitude=${longitude}&hourly=sea_level_height_msl,wave_height&cell_selection=sea&past_days=1&forecast_days=4&timezone=GMT`;
    try {
        const resposta = await fetch(URL);
        if (!resposta.ok) throw new Error("Falha ao buscar dados de maré");
        return calibrarDadosMaritimos(await resposta.json());
    } catch (erro) {
        console.log(erro);
        return {};
    }
}
