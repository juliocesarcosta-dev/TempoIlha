// Dados sintéticos para os testes: séries horárias no mesmo formato das APIs do Open-Meteo.
import { Relato } from '@/interfaces/Relatos';

/** Horários UTC "YYYY-MM-DDTHH:00" de `antes` horas antes até `depois` horas depois de `agora`. */
export function horarios(agora: Date, antes = 24, depois = 72): string[] {
    const base = Math.floor(agora.getTime() / 3600000) * 3600000;
    return Array.from({ length: antes + depois + 1 }, (_, i) => new Date(base + (i - antes) * 3600000).toISOString().slice(0, 16));
}

/** Maré semidiurna (período de 12,42 h) com a amplitude dada, em metros acima do nível médio. */
export function mareSenoidal(tempos: string[], amplitude = 1, fase = 0): number[] {
    return tempos.map(t => Math.round(amplitude * Math.cos((2 * Math.PI * (new Date(`${t}Z`).getTime() / 3600000)) / 12.42 + fase) * 1000) / 1000);
}

export function relato(parcial: Partial<Relato> = {}): Relato {
    return {
        id: crypto.randomUUID(),
        criadoEm: new Date().toISOString(),
        tipo: "alagamento",
        bairro: "Liberdade",
        municipio: "São Luís",
        latitude: -2.52,
        longitude: -44.29,
        confirmacoes: 0,
        contestacoes: 0,
        situacao: "novo",
        ...parcial,
    };
}
