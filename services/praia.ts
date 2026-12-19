import { distancia, formatarDataHora } from "@/utils/utilidades";

export interface ClimaPraia { hourly?: { time: string[]; rain: (number | null)[]; wind_speed_10m: (number | null)[] } }

export async function getClimaPraia(latitude: number, longitude: number): Promise<ClimaPraia> {
    if (!latitude || !longitude) return {};
    const URL = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&hourly=rain,wind_speed_10m&timezone=GMT`;
    try {
        const resposta = await fetch(URL);
        if (!resposta.ok) throw new Error("Falha ao buscar clima da praia");
        return await resposta.json();
    } catch (erro) {
        console.log(erro);
        return {};
    }
}

// Mantido por compatibilidade: formata no horário local da ilha
export function formatarHorarioPraia(isoString: string | undefined): string {
    return formatarDataHora(isoString);
}

// Boletim oficial de balneabilidade das praias (Secretaria de Meio Ambiente do Maranhão)
export const URL_BALNEABILIDADE = "https://www.sema.ma.gov.br/laudos-de-balneabilidade";

export type MunicipioIlha = "São Luís" | "São José de Ribamar" | "Raposa";

export interface Praia {
    nome: string;
    municipio: MunicipioIlha;
    latitude: number;
    longitude: number;
}

/**
 * Praias da Ilha do Maranhão (Upaon-Açu), de oeste para leste e depois para o sul.
 * Nomes e coordenadas das áreas de praia mapeadas no OpenStreetMap (natural=beach), conferidos
 * em dez/2026 com o boletim de balneabilidade da SEMA e com geocodificação reversa do município.
 * "Araçagy" segue a grafia da SEMA (no mapa aparece como Araçagi). "Catatiua" conferido localmente (no mapa: Caratiua).
 * Paço do Lumiar tem um trecho curto de costa, entre o Araçagy e o Olho de Porco: a SEMA lista
 * um ponto do Olho de Porco no município, mas a praia fica quase toda em Raposa.
 * "Orla de Ribamar" e "Raposa" são as faixas de praia das sedes, sem nome próprio no mapa.
 */
export const PRAIAS_ILHA: Praia[] = [
    // São Luís
    { nome: "Boqueirão", municipio: "São Luís", latitude: -2.5487, longitude: -44.3542 },
    { nome: "Praia do Amor", municipio: "São Luís", latitude: -2.5322, longitude: -44.3512 },
    { nome: "Guia", municipio: "São Luís", latitude: -2.5314, longitude: -44.3398 },
    { nome: "Bonfim", municipio: "São Luís", latitude: -2.5296, longitude: -44.3211 },
    { nome: "Ponta d'Areia", municipio: "São Luís", latitude: -2.4969, longitude: -44.3087 },
    { nome: "Ponta do Farol", municipio: "São Luís", latitude: -2.4873, longitude: -44.2867 },
    { nome: "São Marcos", municipio: "São Luís", latitude: -2.4880, longitude: -44.2802 },
    { nome: "Calhau", municipio: "São Luís", latitude: -2.4830, longitude: -44.2540 },
    { nome: "Caolho", municipio: "São Luís", latitude: -2.4808, longitude: -44.2374 },
    { nome: "Olho d'Água", municipio: "São Luís", latitude: -2.4788, longitude: -44.2275 },
    // São José de Ribamar
    { nome: "Praia do Meio", municipio: "São José de Ribamar", latitude: -2.4704, longitude: -44.2081 },
    { nome: "Araçagy", municipio: "São José de Ribamar", latitude: -2.4650, longitude: -44.1914 },
    { nome: "Panaquatira", municipio: "São José de Ribamar", latitude: -2.4910, longitude: -44.0353 },
    { nome: "Caúra", municipio: "São José de Ribamar", latitude: -2.5549, longitude: -44.0387 },
    { nome: "Orla de Ribamar", municipio: "São José de Ribamar", latitude: -2.5598, longitude: -44.0539 },
    { nome: "Boa Viagem", municipio: "São José de Ribamar", latitude: -2.5769, longitude: -44.0942 },
    { nome: "Jaraúna", municipio: "São José de Ribamar", latitude: -2.5902, longitude: -44.1032 },
    { nome: "Unicamping", municipio: "São José de Ribamar", latitude: -2.6054, longitude: -44.1056 },
    { nome: "Juçatuba", municipio: "São José de Ribamar", latitude: -2.6112, longitude: -44.1069 },
    { nome: "Satuba", municipio: "São José de Ribamar", latitude: -2.6164, longitude: -44.1080 },
    { nome: "Tabuleiro", municipio: "São José de Ribamar", latitude: -2.6392, longitude: -44.1159 },
    { nome: "Catatiua", municipio: "São José de Ribamar", latitude: -2.6429, longitude: -44.1188 },
    // Raposa
    { nome: "Olho de Porco", municipio: "Raposa", latitude: -2.4595, longitude: -44.1734 },
    { nome: "Mangue Seco", municipio: "Raposa", latitude: -2.4522, longitude: -44.1611 },
    { nome: "Raposa", municipio: "Raposa", latitude: -2.4159, longitude: -44.0992 },
];

/** Ponta d'Areia como praia inicial (a mais conhecida da capital). */
export const PRAIA_PADRAO = PRAIAS_ILHA.find(p => p.nome === "Ponta d'Areia")!;

export function praiaMaisProxima(latitude: number, longitude: number): Praia {
    if (!latitude || !longitude) return PRAIA_PADRAO;
    return PRAIAS_ILHA.reduce((maisProxima, praia) => {
        const distAtual = distancia(latitude, longitude, praia.latitude, praia.longitude);
        const distMaisProxima = distancia(latitude, longitude, maisProxima.latitude, maisProxima.longitude);
        return distAtual < distMaisProxima ? praia : maisProxima;
    });
}