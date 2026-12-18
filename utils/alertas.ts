// Agrupamento das inscrições de alerta por ponto, para buscar a chuva de cada bairro.
// Funções puras (testadas em testes/alertas.test.ts).
import { Inscricao } from '@/interfaces/Alertas';
import { Relato } from '@/interfaces/Relatos';
import { normalizarTexto } from './utilidades';

/** Centro de São Luís: usado só quando não há como saber onde fica o bairro. */
export const CENTRO_ILHA = { latitude: -2.53, longitude: -44.28 };

/**
 * Tamanho da grade (graus). 0,02° ≈ 2,2 km, perto da resolução dos modelos de chuva:
 * inscrições na mesma célula usam a mesma consulta.
 */
export const PASSO_GRADE = 0.02;

export type OrigemPonto = "inscricao" | "relatos do bairro" | "centro da ilha";

export interface GrupoDePonto {
    chave: string;
    latitude: number;
    longitude: number;
    origem: OrigemPonto;
    inscricoes: Inscricao[];
}

const naGrade = (v: number, passo = PASSO_GRADE) => Math.round(Math.round(v / passo) * passo * 1000) / 1000;

export function chavePonto(latitude: number, longitude: number, passo = PASSO_GRADE): string {
    return `${naGrade(latitude, passo).toFixed(3)},${naGrade(longitude, passo).toFixed(3)}`;
}

/** Ponto médio dos relatos de um bairro: estimativa da localização de quem não informou a sua. */
export function pontoDoBairro(bairro: string, relatos: Relato[]): { latitude: number; longitude: number } | null {
    const alvo = normalizarTexto(bairro);
    const doBairro = relatos.filter(r => normalizarTexto(r.bairro) === alvo);
    if (!doBairro.length) return null;
    const media = (vals: number[]) => vals.reduce((s, v) => s + v, 0) / vals.length;
    return { latitude: media(doBairro.map(r => r.latitude)), longitude: media(doBairro.map(r => r.longitude)) };
}

/**
 * Junta as inscrições por célula da grade. A localização vem, em ordem de preferência:
 * 1. do ponto salvo na inscrição; 2. da média dos relatos do bairro; 3. do centro da ilha.
 */
export function agruparPorPonto(inscricoes: Inscricao[], relatos: Relato[] = []): GrupoDePonto[] {
    const grupos = new Map<string, GrupoDePonto>();
    for (const inscricao of inscricoes) {
        let ponto: { latitude: number; longitude: number } = CENTRO_ILHA;
        let origem: OrigemPonto = "centro da ilha";
        if (inscricao.latitude !== undefined && inscricao.longitude !== undefined) {
            ponto = { latitude: inscricao.latitude, longitude: inscricao.longitude };
            origem = "inscricao";
        } else {
            const estimado = pontoDoBairro(inscricao.bairro, relatos);
            if (estimado) { ponto = estimado; origem = "relatos do bairro"; }
        }
        const chave = `${chavePonto(ponto.latitude, ponto.longitude)}|${origem}`;
        const grupo = grupos.get(chave) ?? {
            chave,
            latitude: naGrade(ponto.latitude),
            longitude: naGrade(ponto.longitude),
            origem,
            inscricoes: [],
        };
        grupo.inscricoes.push(inscricao);
        grupos.set(chave, grupo);
    }
    return [...grupos.values()];
}
