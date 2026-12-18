// Consultas do servidor que pedem vários pontos de uma vez (usadas no disparo de alertas).
// O Open-Meteo aceita listas de coordenadas separadas por vírgula e devolve uma resposta por ponto.

export interface ChuvaDoPonto { time: string[]; rain: (number | null)[] }

const LOTE = 50;

function lotes<T>(itens: T[], tamanho = LOTE): T[][] {
    const saida: T[][] = [];
    for (let i = 0; i < itens.length; i += tamanho) saida.push(itens.slice(i, i + tamanho));
    return saida;
}

const coordenadas = (pontos: { latitude: number; longitude: number }[]) =>
    `latitude=${pontos.map(p => p.latitude).join(',')}&longitude=${pontos.map(p => p.longitude).join(',')}`;

/** Chuva horária (ontem até daqui a 3 dias) de cada ponto. Ponto sem resposta volta com listas vazias. */
export async function getChuvaEmPontos(pontos: { latitude: number; longitude: number }[]): Promise<ChuvaDoPonto[]> {
    const resultados = await Promise.all(lotes(pontos).map(async lote => {
        try {
            const resposta = await fetch(`https://api.open-meteo.com/v1/forecast?${coordenadas(lote)}&hourly=rain&past_days=1&forecast_days=3&timezone=GMT`);
            if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
            const dados = await resposta.json();
            const lista = Array.isArray(dados) ? dados : [dados];
            return lote.map((_, i) => ({ time: lista[i]?.hourly?.time ?? [], rain: lista[i]?.hourly?.rain ?? [] }));
        } catch (erro) {
            console.error('[Tempo Ilha] falha ao buscar chuva por ponto', erro);
            return lote.map(() => ({ time: [], rain: [] }));
        }
    }));
    return resultados.flat();
}

/** Altitude do terreno de cada ponto (null se a consulta falhar). */
export async function getAltitudes(pontos: { latitude: number; longitude: number }[]): Promise<(number | null)[]> {
    const resultados = await Promise.all(lotes(pontos, 100).map(async lote => {
        try {
            const resposta = await fetch(`https://api.open-meteo.com/v1/elevation?${coordenadas(lote)}`);
            if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
            const elevacao: (number | null)[] = (await resposta.json()).elevation ?? [];
            return lote.map((_, i) => elevacao[i] ?? null);
        } catch {
            return lote.map(() => null);
        }
    }));
    return resultados.flat();
}
