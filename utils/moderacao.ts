// Moderação comunitária dos relatos: outros moradores confirmam ou contestam.
// Funções puras, usadas no servidor (para ocultar relatos) e no navegador (para pesar o risco).
import { Relato, SituacaoRelato } from '@/interfaces/Relatos';
import { normalizarTexto } from './utilidades';

export const REGRAS_MODERACAO = {
    /** confirmações de outros moradores para o relato contar como "confirmado" */
    confirmacoesParaConfirmar: 1,
    /** contestações para ocultar o relato (se também forem mais que as confirmações) */
    contestacoesParaOcultar: 3,
    /** um relato ainda sem confirmação pesa isto no risco; confirmado pesa 1 */
    pesoRelatoNovo: 0.5,
};

export function situacaoRelato(confirmacoes: number, contestacoes: number, regras = REGRAS_MODERACAO): SituacaoRelato {
    if (contestacoes >= regras.contestacoesParaOcultar && contestacoes > confirmacoes) return "contestado";
    if (confirmacoes >= regras.confirmacoesParaConfirmar && confirmacoes > contestacoes) return "confirmado";
    return "novo";
}

/** Relatos contestados pela vizinhança somem da página e não entram no risco. */
export function relatoVisivel(relato: Pick<Relato, 'situacao'>): boolean {
    return relato.situacao !== "contestado";
}

/** Relatos de alagamento ativos num bairro, dentro da janela de tempo. */
export function resumoRelatosDoBairro(relatos: Relato[], bairro: string, agora: number, janelaMs = 3 * 3600000) {
    const alvo = normalizarTexto(bairro);
    const ativos = relatos.filter(r =>
        relatoVisivel(r) &&
        r.tipo !== "agua_baixou" &&
        normalizarTexto(r.bairro) === alvo &&
        agora - new Date(r.criadoEm).getTime() < janelaMs
    );
    const confirmados = ativos.filter(r => r.situacao === "confirmado").length;
    return { total: ativos.length, confirmados };
}
