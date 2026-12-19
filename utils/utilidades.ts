
// Fuso horário da Ilha do Maranhão (UTC-3, sem horário de verão)
export const FUSO_ILHA = 'America/Fortaleza';

export function distancia(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * As APIs são consultadas com timezone=GMT e devolvem horários sem "Z".
 * Esta função interpreta esses horários corretamente como UTC.
 */
export function dataUTC(iso: string): Date {
    return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
}

/** Posição da hora atual (ou de `agora`) numa lista de horários UTC da API. */
export function indiceHorarioAtual(timeList: string[], agora: Date = new Date()): number {
    const chave = agora.toISOString().slice(0, 13);
    const indice = timeList.findIndex(t => t.startsWith(chave));
    return indice === -1 ? 0 : indice;
}

/** Hora local da ilha (0–23) de um horário UTC da API. */
export function horaLocal(iso: string): number {
    return Number(dataUTC(iso).toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: FUSO_ILHA }));
}

function chaveDia(data: Date) {
    return data.toLocaleDateString('en-CA', { timeZone: FUSO_ILHA });
}

/** Formata um horário UTC da API como "Hoje, às 14:00" no horário local da ilha. */
export function formatarDataHora(iso: string | undefined, hoje: Date = new Date()): string {
    if (!iso) return "";
    const data = dataUTC(iso);
    const amanha = new Date(hoje.getTime() + 86400000);
    const hora = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: FUSO_ILHA });

    if (chaveDia(data) === chaveDia(hoje)) return `Hoje, às ${hora}`;
    if (chaveDia(data) === chaveDia(amanha)) return `Amanhã, às ${hora}`;

    const dia = data.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: FUSO_ILHA });
    return `${dia}, às ${hora}`;
}

/** Remove acentos e padroniza para comparar nomes de bairros. */
export function normalizarTexto(texto: string): string {
    return (texto || "").normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** Número no formato brasileiro (vírgula decimal): formatarNumero(29.7) → "29,7". */
export function formatarNumero(valor: number, casas = 1): string {
    return valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

/** Altura com sinal (+1,2 / −0,4), para maré. */
export function formatarComSinal(valor: number, casas = 1): string {
    return `${valor > 0 ? "+" : ""}${formatarNumero(valor, casas)}`;
}
