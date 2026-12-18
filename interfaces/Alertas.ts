export interface Inscricao {
    telefone: string;
    bairro: string;
    criadoEm: string;
    ultimoAlerta?: string;
    /** Ponto aproximado (~1 km) de onde a pessoa se inscreveu: define de onde vem a chuva do alerta. */
    latitude?: number;
    longitude?: number;
}
