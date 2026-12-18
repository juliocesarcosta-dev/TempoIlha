// Métricas para validar o risco de alagamento contra ocorrências reais (Defesa Civil, Cemaden).
// Usadas pelo script scripts/validar-risco.ts. São as métricas usuais de verificação de alertas:
//   POD (probabilidade de detecção) = acertos / ocorrências reais
//   FAR (taxa de falso alarme)      = falsos alarmes / alertas emitidos
//   CSI (índice de sucesso crítico) = acertos / (acertos + perdas + falsos alarmes)

export interface CasoValidacao {
    pontuacao: number;
    /** true = houve alagamento registrado naquele local e hora */
    alagou: boolean;
}

export interface Metricas {
    limiar: number;
    acertos: number;
    perdas: number;
    falsosAlarmes: number;
    negativosCorretos: number;
    pod: number | null;
    far: number | null;
    csi: number | null;
}

const razao = (a: number, b: number) => (b === 0 ? null : Math.round((a / b) * 1000) / 1000);

/** Tabela de contingência para "alerta quando pontuação > limiar". */
export function avaliarLimiar(casos: CasoValidacao[], limiar: number): Metricas {
    let acertos = 0, perdas = 0, falsosAlarmes = 0, negativosCorretos = 0;
    for (const c of casos) {
        const alerta = c.pontuacao > limiar;
        if (alerta && c.alagou) acertos++;
        else if (!alerta && c.alagou) perdas++;
        else if (alerta && !c.alagou) falsosAlarmes++;
        else negativosCorretos++;
    }
    return {
        limiar, acertos, perdas, falsosAlarmes, negativosCorretos,
        pod: razao(acertos, acertos + perdas),
        far: razao(falsosAlarmes, acertos + falsosAlarmes),
        csi: razao(acertos, acertos + perdas + falsosAlarmes),
    };
}

/**
 * Sugere limiares a partir dos casos:
 * - Alto: o limiar com maior CSI (equilíbrio entre acertar e não alarmar à toa);
 * - Moderado: o maior limiar abaixo do Alto que ainda detecta pelo menos `podMinimoModerado` das ocorrências.
 */
export function sugerirLimiares(casos: CasoValidacao[], podMinimoModerado = 0.8) {
    if (!casos.some(c => c.alagou)) throw new Error('É preciso ao menos uma ocorrência de alagamento para sugerir limiares.');
    const candidatos = [...new Set(casos.map(c => c.pontuacao))].sort((a, b) => a - b);
    // Testa logo abaixo de cada pontuação observada, para o caso entrar como alerta
    const limiares = [0, ...candidatos.map(p => Math.max(0, Math.round((p - 0.1) * 10) / 10))];
    const avaliados = [...new Set(limiares)].map(l => avaliarLimiar(casos, l));

    const alto = avaliados.reduce((melhor, m) => ((m.csi ?? -1) > (melhor.csi ?? -1) || ((m.csi ?? -1) === (melhor.csi ?? -1) && m.limiar > melhor.limiar) ? m : melhor));
    const moderado = avaliados
        .filter(m => m.limiar <= alto.limiar && (m.pod ?? 0) >= podMinimoModerado)
        .reduce<Metricas | null>((melhor, m) => (!melhor || m.limiar > melhor.limiar ? m : melhor), null)
        ?? avaliados[0];

    return { alto, moderado };
}
