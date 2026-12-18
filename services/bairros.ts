
import { normalizarTexto } from "@/utils/utilidades";
import { REGRAS_MODERACAO } from "@/utils/moderacao";

/**
 * LISTA INICIAL, A SER VALIDADA com a Defesa Civil e com os relatos dos moradores.
 * Bairros em áreas baixas, de mangue ou de palafitas às margens dos rios Anil e Bacanga,
 * frequentemente citados em ocorrências de alagamento. Edite conforme surgirem dados oficiais.
 */
export const BAIRROS_COM_HISTORICO = [
    "Camboa",
    "Liberdade",
    "Fé em Deus",
    "Ilhinha",
    "Coroadinho",
    "Sá Viana",
    "Anjo da Guarda",
    "Vila Embratel",
];

export function temHistoricoDeAlagamento(bairro: string): boolean {
    const alvo = normalizarTexto(bairro);
    return !!alvo && BAIRROS_COM_HISTORICO.some(b => normalizarTexto(b) === alvo);
}

/** Altitude do terreno (modelo Copernicus DEM, ~90 m) pela API de elevação do Open-Meteo. */
export async function getAltitude(latitude: number, longitude: number): Promise<number | null> {
    if (!latitude || !longitude) return null;
    try {
        const resposta = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${latitude}&longitude=${longitude}`);
        if (!resposta.ok) throw new Error("Falha ao buscar altitude");
        const dados = await resposta.json();
        return dados.elevation?.[0] ?? null;
    } catch (erro) {
        console.log(erro);
        return null;
    }
}

/**
 * Fator de vulnerabilidade do local (multiplica a pontuação de risco).
 * 1 = neutro; acima de 1 = local mais propenso a alagar.
 */
export function fatorVulnerabilidade(
    altitude: number | null,
    bairro: string,
    relatosRecentes: { total: number; confirmados: number } = { total: 0, confirmados: 0 },
) {
    let fator = 1;
    const motivos: string[] = [];

    if (altitude !== null) {
        if (altitude < 5) { fator += 0.5; motivos.push(`Seu local está em área muito baixa (~${Math.round(altitude)} m de altitude)`); }
        else if (altitude < 10) { fator += 0.25; motivos.push(`Seu local está em área baixa (~${Math.round(altitude)} m de altitude)`); }
        else if (altitude > 25) { fator -= 0.2; }
    }
    if (temHistoricoDeAlagamento(bairro)) {
        fator += 0.25;
        motivos.push(`${bairro} tem histórico de alagamentos`);
    }
    if (relatosRecentes.total > 0) {
        // Relato confirmado por outro morador vale mais que um relato isolado
        const { total, confirmados } = relatosRecentes;
        const peso = confirmados + (total - confirmados) * REGRAS_MODERACAO.pesoRelatoNovo;
        fator += Math.min(0.5, 0.25 * peso);
        motivos.push(`${total} relato(s) de moradores nas últimas 3 h neste bairro${confirmados ? ` (${confirmados} confirmado(s) por vizinhos)` : ""}`);
    }
    return { fator: Math.round(fator * 100) / 100, motivos };
}
