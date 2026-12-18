export type TipoRelato = "alagamento" | "rua_intransitavel" | "agua_baixou";

export const ROTULOS_RELATO: Record<TipoRelato, string> = {
    alagamento: "Rua alagada",
    rua_intransitavel: "Rua intransitável",
    agua_baixou: "Água já baixou",
};

/** novo: ninguém avaliou ainda · confirmado: outro morador confirmou · contestado: vizinhos disseram que não é verdade (fica oculto) */
export type SituacaoRelato = "novo" | "confirmado" | "contestado";

export type VotoRelato = "confirma" | "contesta";

export interface Relato {
    id: string;
    criadoEm: string;       // ISO UTC
    tipo: TipoRelato;
    bairro: string;
    municipio: string;
    ponto?: string;         // rua, avenida ou referência (opcional)
    latitude: number;       // arredondada (~100 m) para proteger a privacidade
    longitude: number;
    confirmacoes: number;   // outros moradores que disseram "também vejo"
    contestacoes: number;   // outros moradores que disseram "não está assim"
    situacao: SituacaoRelato;
}
