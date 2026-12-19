
// Funções puras de análise, usadas no navegador, nos scripts de validação e nos testes.
import { dataUTC, formatarDataHora, formatarNumero, horaLocal, indiceHorarioAtual } from './utilidades';
import { faseDaLua } from './lua';

export type NivelRisco = "Sem dados" | "Baixo" | "Moderado" | "Alto";

export interface ExtremoMare {
    horario: string;
    altura: number;
    tipo: "Preamar" | "Baixa-mar";
}

export interface RiscoAlagamento {
    nivel: NivelRisco;
    pontuacao: number;
    mareAtual: number | null;
    estadoMare: "enchendo" | "vazando" | null;
    chuvaUltimaHora: number;
    chuvaAcumulada6h: number;
    chuvaPrevista3h: number;
    fatorLocal: number;
    motivos: string[];
}

export interface AlertaSizigia {
    ativo: boolean;
    mensagem: string;
    horario?: string;
}

/** Monta um dicionário horário → valor para cruzar séries de APIs diferentes. */
export function porHorario(tempos: string[] = [], valores: (number | null)[] = []): Record<string, number> {
    const mapa: Record<string, number> = {};
    tempos.forEach((t, i) => {
        const v = valores[i];
        if (v !== null && v !== undefined) mapa[t] = v;
    });
    return mapa;
}

/** Encontra preamares e baixa-mares (máximos e mínimos locais) na série de nível do mar. */
export function extremosMare(tempos: string[] = [], alturas: (number | null)[] = []): ExtremoMare[] {
    const extremos: ExtremoMare[] = [];
    for (let i = 1; i < alturas.length - 1; i++) {
        const [a, b, c] = [alturas[i - 1], alturas[i], alturas[i + 1]];
        if (a === null || b === null || c === null) continue;
        if (b > a && b >= c) extremos.push({ horario: tempos[i], altura: b, tipo: "Preamar" });
        else if (b < a && b <= c) extremos.push({ horario: tempos[i], altura: b, tipo: "Baixa-mar" });
    }
    return extremos;
}

/** Extremos de maré a partir de agora (ou de `agora`), dentro das próximas `horas`. */
export function proximosExtremos(tempos: string[] = [], alturas: (number | null)[] = [], horas = 72, agora: Date = new Date()): ExtremoMare[] {
    const inicio = agora.getTime() - 3600000;
    const limite = inicio + horas * 3600000;
    return extremosMare(tempos, alturas).filter(e => {
        const t = dataUTC(e.horario).getTime();
        return t >= inicio && t <= limite;
    });
}

/**
 * Refina horário e altura de cada extremo com uma parábola nos três pontos em volta.
 * A série do modelo é horária; a tábua da Marinha tem minutos.
 */
export function refinarExtremos(tempos: string[], alturas: (number | null)[], extremos: ExtremoMare[]): ExtremoMare[] {
    return extremos.map(e => {
        const i = tempos.indexOf(e.horario);
        const [a, b, c] = [alturas[i - 1], alturas[i], alturas[i + 1]];
        if (i < 1 || a == null || b == null || c == null || a - 2 * b + c === 0) return e;
        const desvio = Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / (a - 2 * b + c))); // em horas
        const horario = new Date(dataUTC(e.horario).getTime() + desvio * 3600000).toISOString().slice(0, 16);
        return { ...e, horario, altura: Math.round((b - 0.25 * (a - c) * desvio) * 1000) / 1000 };
    });
}

/**
 * Próximos extremos com horário em minutos, para mostrar na tela (tábua, próxima preamar, praia).
 * Os cálculos que cruzam com a chuva hora a hora (risco, sizígia, praia) usam `proximosExtremos`.
 */
export function proximosExtremosRefinados(tempos: string[] = [], alturas: (number | null)[] = [], horas = 72, agora: Date = new Date()): ExtremoMare[] {
    return refinarExtremos(tempos, alturas, proximosExtremos(tempos, alturas, horas, agora));
}

export function estadoDaMare(tempos: string[] = [], alturas: (number | null)[] = [], agora: Date = new Date()): { atual: number | null; estado: "enchendo" | "vazando" | null } {
    if (!tempos.length) return { atual: null, estado: null };
    const i = indiceHorarioAtual(tempos, agora);
    const atual = alturas[i] ?? null;
    const seguinte = alturas[i + 1] ?? null;
    if (atual === null) return { atual: null, estado: null };
    return { atual, estado: seguinte === null ? null : seguinte >= atual ? "enchendo" : "vazando" };
}

/**
 * Pesos e limiares do risco de alagamento. Calibração inicial: o script
 * `npm run validar:risco` mede o acerto com ocorrências reais e sugere novos valores.
 */
export const PARAMETROS_RISCO = {
    pesoChuva1h: 2,
    pesoChuva6h: 1,
    pesoChuvaPrevista3h: 1.5,
    /** pontos por metro de maré acima do nível médio */
    pesoMare: 4,
    /** sem chuva, a maré vale só esta fração (alaga só mangue e palafitas) */
    fracaoMareSemChuva: 0.25,
    /** pontos de chuva a partir dos quais a maré conta inteira (ex.: 5 mm/h + 6 mm em 6 h + 2 mm previstos) */
    chuvaParaMareCheia: 20,
    limiarModerado: 7,
    limiarAlto: 15,
};

/** Pontuação do risco a partir das variáveis já calculadas (útil na validação histórica). */
export function pontuacaoRisco(v: { chuvaUltimaHora: number; chuvaAcumulada6h: number; chuvaPrevista3h: number; mareMax: number; fatorLocal?: number }, p = PARAMETROS_RISCO): number {
    // Só a maré acima do nível médio "segura" a drenagem
    const componenteMare = Math.max(0, v.mareMax) * p.pesoMare;
    const componenteChuva = v.chuvaUltimaHora * p.pesoChuva1h + v.chuvaAcumulada6h * p.pesoChuva6h + v.chuvaPrevista3h * p.pesoChuvaPrevista3h;
    // A maré alta atrapalha a drenagem na medida em que há água para drenar: sem chuva vale só uma fração
    // (alaga mangue e palafitas), e o peso cresce aos poucos com a chuva até contar inteiro. Sem degraus:
    // uma garoa não pode, sozinha, liberar o peso todo da maré.
    const fracaoMare = Math.min(1, Math.max(p.fracaoMareSemChuva, componenteChuva / p.chuvaParaMareCheia));
    const base = componenteChuva + componenteMare * fracaoMare;
    return Math.round(base * (v.fatorLocal ?? 1) * 10) / 10;
}

export function nivelDaPontuacao(pontuacao: number, p = PARAMETROS_RISCO): NivelRisco {
    if (pontuacao > p.limiarAlto) return "Alto";
    if (pontuacao > p.limiarModerado) return "Moderado";
    return "Baixo";
}

/**
 * Risco de alagamento: chuva recente + chuva prevista + nível do mar (maré),
 * multiplicado pelo fator de vulnerabilidade do local (altitude, histórico e relatos).
 */
export function calcularRiscoAlagamento(params: {
    temposChuva: string[];
    chuva: (number | null)[];
    temposMare: string[];
    nivelMar: (number | null)[];
    fatorLocal?: number;
    motivosLocais?: string[];
    /** Momento da análise. Padrão: agora. A validação histórica passa a data da ocorrência. */
    agora?: Date;
    /**
     * Fator de amplitude da calibração da maré (1 = maré do modelo). Os pesos do risco foram
     * definidos na escala do modelo, então a maré calibrada é dividida por ele antes de pontuar.
     */
    escalaMare?: number;
}): RiscoAlagamento {
    const { temposChuva, chuva, temposMare, nivelMar, fatorLocal = 1, motivosLocais = [], agora = new Date(), escalaMare = 1 } = params;
    const vazio: RiscoAlagamento = {
        nivel: "Sem dados", pontuacao: 0, mareAtual: null, estadoMare: null,
        chuvaUltimaHora: 0, chuvaAcumulada6h: 0, chuvaPrevista3h: 0, fatorLocal, motivos: [],
    };
    if (!chuva?.length) return vazio;

    const i = indiceHorarioAtual(temposChuva, agora);
    const soma = (de: number, ate: number) => chuva.slice(Math.max(0, de), ate).reduce<number>((s, v) => s + (v || 0), 0);
    const chuvaUltimaHora = chuva[i] || 0;
    const chuvaAcumulada6h = soma(i - 5, i + 1);
    const chuvaPrevista3h = soma(i + 1, i + 4);

    const marePorHora = porHorario(temposMare, nivelMar);
    const mareAtual = marePorHora[temposChuva[i]] ?? null;
    // Maior nível de maré nas próximas 3 horas: a água da chuva não escoa com a maré cheia
    const mareProximas = [0, 1, 2, 3].map(k => marePorHora[temposChuva[i + k]]).filter(v => v !== undefined);
    const mareMax = mareProximas.length ? Math.max(...mareProximas) : 0;
    const { estado } = estadoDaMare(temposMare, nivelMar, agora);

    const pontuacao = pontuacaoRisco({ chuvaUltimaHora, chuvaAcumulada6h, chuvaPrevista3h, mareMax: mareMax / escalaMare, fatorLocal });
    const nivel = nivelDaPontuacao(pontuacao);

    const motivos: string[] = [];
    if (chuvaUltimaHora > 0) motivos.push(`Chuva na última hora: ${formatarNumero(chuvaUltimaHora)} mm`);
    if (chuvaAcumulada6h > 0) motivos.push(`Acumulado em 6 h: ${formatarNumero(chuvaAcumulada6h)} mm`);
    if (chuvaPrevista3h > 0) motivos.push(`Previsão para as próximas 3 h: ${formatarNumero(chuvaPrevista3h)} mm`);
    if (mareMax / escalaMare > 0.8) motivos.push(`Maré alta nas próximas horas (${formatarNumero(mareMax)} m acima do nível médio)`);
    motivos.push(...motivosLocais);

    return {
        nivel, pontuacao, mareAtual, estadoMare: estado,
        chuvaUltimaHora, chuvaAcumulada6h, chuvaPrevista3h, fatorLocal, motivos,
    };
}

/**
 * Alerta para o cenário clássico de alagamento na ilha:
 * chuva forte prevista perto da preamar em período de maré de sizígia (lua nova ou cheia).
 */
export function verificarAlertaSizigia(params: {
    temposChuva: string[];
    chuva: (number | null)[];
    temposMare: string[];
    nivelMar: (number | null)[];
    agora?: Date;
}): AlertaSizigia {
    const { temposChuva, chuva, temposMare, nivelMar, agora = new Date() } = params;
    const chuvaPorHora = porHorario(temposChuva, chuva);
    const preamares = proximosExtremos(temposMare, nivelMar, 48, agora).filter(e => e.tipo === "Preamar");

    for (const preamar of preamares) {
        const lua = faseDaLua(dataUTC(preamar.horario));
        const t = dataUTC(preamar.horario).getTime();
        // Chuva somada de 2 h antes até 2 h depois da preamar
        let chuvaJanela = 0;
        for (let h = -2; h <= 2; h++) {
            const chave = new Date(t + h * 3600000).toISOString().slice(0, 16);
            chuvaJanela += chuvaPorHora[chave] || 0;
        }
        if (lua.sizigia && chuvaJanela >= 5) {
            return {
                ativo: true,
                horario: preamar.horario,
                mensagem: `Maré de sizígia (${lua.nome}) com preamar ${formatarDataHora(preamar.horario, agora).toLowerCase()} e cerca de ${formatarNumero(chuvaJanela, 0)} mm de chuva previstos perto desse horário. Risco elevado de alagamento nas áreas baixas.`,
            };
        }
    }
    const luaHoje = faseDaLua(agora);
    return {
        ativo: false,
        mensagem: luaHoje.sizigia
            ? `Período de maré de sizígia (${luaHoje.nome}): as marés estão mais altas que o normal. Se chover forte perto da preamar, a chance de alagamento aumenta.`
            : `Longe da sizígia (${luaHoje.nome.toLowerCase()}): marés menores que nas luas nova e cheia.`,
    };
}

/** Segurança para pesca e navegação: vento atual, rajadas previstas e altura das ondas. */
export function calcularCondicaoPesca(ventoAtual: number | null | undefined, ventoProximas: number[], ondaMaxima: number | null) {
    if (ventoAtual === null || ventoAtual === undefined) return { nivel: "Sem dados", mensagem: "Aguardando dados de vento." };
    const ventoMaximo = ventoProximas.length ? Math.max(ventoAtual, ...ventoProximas) : ventoAtual;
    const onda = ondaMaxima ?? 0;

    if (ventoMaximo >= 40 || onda >= 2.5) return { nivel: "Não recomendado", mensagem: `Vento de até ${Math.round(ventoMaximo)} km/h e ondas de até ${formatarNumero(onda)} m previstos. Evite sair para pescar.` };
    if (ventoMaximo >= 25 || onda >= 1.5) return { nivel: "Atenção", mensagem: `Vento de até ${Math.round(ventoMaximo)} km/h e ondas de até ${formatarNumero(onda)} m. Redobre o cuidado no mar.` };
    return { nivel: "Condições seguras", mensagem: `Vento de até ${Math.round(ventoMaximo)} km/h e ondas de até ${formatarNumero(onda)} m. Condições favoráveis.` };
}

/**
 * Melhor horário para praia: baixa-mar durante o dia (7h–17h), sem chuva prevista por perto.
 * Na ilha a maré baixa abre a faixa de areia e deixa o banho mais seguro.
 */
export function melhorHorarioPraia(temposMare: string[], nivelMar: (number | null)[], temposChuva: string[], chuva: (number | null)[], agora: Date = new Date()): string | null {
    const chuvaPorHora = porHorario(temposChuva, chuva);
    const candidatas = proximosExtremos(temposMare, nivelMar, 72, agora)
        .filter(e => e.tipo === "Baixa-mar")
        .filter(e => { const h = horaLocal(e.horario); return h >= 7 && h <= 17; })
        .filter(e => {
            const t = dataUTC(e.horario).getTime();
            return [-1, 0, 1].every(h => (chuvaPorHora[new Date(t + h * 3600000).toISOString().slice(0, 16)] || 0) < 0.5);
        });
    return candidatas[0]?.horario ?? null;
}

/** Categorias do índice de calor (sensação térmica) usadas pela NOAA. */
export function classificarSensacaoTermica(sensacao: number | null | undefined) {
    if (sensacao === null || sensacao === undefined) return { nivel: "Sem dados", mensagem: "" };
    if (sensacao >= 41) return { nivel: "Perigo", mensagem: "Risco alto de insolação. Evite o sol entre 10h e 16h, beba água e procure lugares frescos." };
    if (sensacao >= 32) return { nivel: "Cautela extrema", mensagem: "Calor intenso. Hidrate-se e evite esforço físico ao ar livre." };
    if (sensacao >= 27) return { nivel: "Cautela", mensagem: "Fadiga possível com exposição prolongada ao sol." };
    return { nivel: "Confortável", mensagem: "Sem risco relevante de calor." };
}

/** Faixas do índice de qualidade do ar (US AQI). */
export function classificarQualidadeAr(aqi: number | null | undefined) {
    if (aqi === null || aqi === undefined) return { nivel: "Sem dados", mensagem: "" };
    if (aqi <= 50) return { nivel: "Boa", mensagem: "Ar limpo, sem restrições." };
    if (aqi <= 100) return { nivel: "Moderada", mensagem: "Pessoas muito sensíveis devem evitar esforço prolongado ao ar livre." };
    if (aqi <= 150) return { nivel: "Ruim para sensíveis", mensagem: "Crianças, idosos e pessoas com asma devem reduzir atividades ao ar livre." };
    if (aqi <= 200) return { nivel: "Ruim", mensagem: "Evite atividades ao ar livre. Possível fumaça de queimadas." };
    return { nivel: "Muito ruim", mensagem: "Fique em ambientes fechados sempre que possível." };
}

/** Texto curto para a pessoa compartilhar a situação pelo WhatsApp. */
export function mensagemAlerta(local: string, risco: RiscoAlagamento, sizigia: AlertaSizigia): string {
    const linhas = [`*Tempo Ilha*: risco de alagamento *${risco.nivel.toUpperCase()}* em ${local}.`];
    if (risco.motivos.length) linhas.push(...risco.motivos.slice(0, 3).map(m => `• ${m}`));
    if (sizigia.ativo) linhas.push(`⚠️ ${sizigia.mensagem}`);
    linhas.push("Em emergência, ligue para a Defesa Civil: 199.");
    return linhas.join("\n");
}
