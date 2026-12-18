import { describe, expect, it } from 'vitest';
import { avaliarLimiar, sugerirLimiares } from '@/utils/validacao';

const casos = [
    { pontuacao: 2, alagou: false }, { pontuacao: 4, alagou: false }, { pontuacao: 9, alagou: false },
    { pontuacao: 12, alagou: true }, { pontuacao: 18, alagou: true }, { pontuacao: 25, alagou: true }, { pontuacao: 6, alagou: true },
];

describe('avaliarLimiar', () => {
    it('monta a tabela de contingência e as métricas', () => {
        const m = avaliarLimiar(casos, 7);
        expect(m).toMatchObject({ acertos: 3, perdas: 1, falsosAlarmes: 1, negativosCorretos: 2 });
        expect(m.pod).toBe(0.75);
        expect(m.far).toBe(0.25);
        expect(m.csi).toBe(0.6);
    });
    it('sem alertas, FAR fica indefinido', () => {
        expect(avaliarLimiar(casos, 100).far).toBeNull();
    });
});

describe('sugerirLimiares', () => {
    it('escolhe o Alto com melhor CSI e o Moderado que detecta a maioria', () => {
        const { alto, moderado } = sugerirLimiares(casos);
        expect(alto.csi).toBeGreaterThanOrEqual(0.6);
        expect(moderado.limiar).toBeLessThanOrEqual(alto.limiar);
        expect(moderado.pod).toBeGreaterThanOrEqual(0.8);
    });
    it('exige ao menos uma ocorrência', () => {
        expect(() => sugerirLimiares([{ pontuacao: 1, alagou: false }])).toThrow();
    });
});
