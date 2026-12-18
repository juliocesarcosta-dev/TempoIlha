import { describe, expect, it } from 'vitest';
import { relatoVisivel, resumoRelatosDoBairro, situacaoRelato } from '@/utils/moderacao';
import { fatorVulnerabilidade } from '@/services/bairros';
import { relato } from './apoio';

describe('situacaoRelato', () => {
    it.each([
        [0, 0, 'novo'],
        [1, 0, 'confirmado'],
        [1, 1, 'novo'],
        [2, 1, 'confirmado'],
        [0, 2, 'novo'],
        [0, 3, 'contestado'],
        [3, 3, 'novo'],
        [2, 4, 'contestado'],
    ])('%i confirmações e %i contestações → %s', (conf, cont, esperado) => {
        expect(situacaoRelato(conf, cont)).toBe(esperado);
    });

    it('só os contestados ficam ocultos', () => {
        expect(relatoVisivel({ situacao: 'novo' })).toBe(true);
        expect(relatoVisivel({ situacao: 'confirmado' })).toBe(true);
        expect(relatoVisivel({ situacao: 'contestado' })).toBe(false);
    });
});

describe('resumoRelatosDoBairro', () => {
    const agora = Date.now();
    const horasAtras = (h: number) => new Date(agora - h * 3600000).toISOString();

    it('conta só relatos ativos do bairro, nas últimas 3 h e não contestados', () => {
        const relatos = [
            relato({ bairro: 'Liberdade', criadoEm: horasAtras(1) }),
            relato({ bairro: 'liberdade ', criadoEm: horasAtras(2), situacao: 'confirmado', confirmacoes: 2 }),
            relato({ bairro: 'Liberdade', criadoEm: horasAtras(4) }),                 // velho
            relato({ bairro: 'Liberdade', tipo: 'agua_baixou', criadoEm: horasAtras(1) }),
            relato({ bairro: 'Liberdade', situacao: 'contestado', criadoEm: horasAtras(1) }),
            relato({ bairro: 'Camboa', criadoEm: horasAtras(1) }),
        ];
        expect(resumoRelatosDoBairro(relatos, 'Liberdade', agora)).toEqual({ total: 2, confirmados: 1 });
    });
});

describe('fatorVulnerabilidade', () => {
    it('é neutro sem informação', () => {
        expect(fatorVulnerabilidade(null, '').fator).toBe(1);
    });
    it('sobe em área baixa e em bairro com histórico, e desce em área alta', () => {
        expect(fatorVulnerabilidade(3, '').fator).toBe(1.5);
        expect(fatorVulnerabilidade(8, '').fator).toBe(1.25);
        expect(fatorVulnerabilidade(30, '').fator).toBe(0.8);
        expect(fatorVulnerabilidade(null, 'Fé em Deus').fator).toBe(1.25);
        expect(fatorVulnerabilidade(null, 'fe em deus').motivos[0]).toMatch(/histórico/);
    });
    it('relato confirmado pesa mais que relato isolado, com teto', () => {
        const novo = fatorVulnerabilidade(null, '', { total: 1, confirmados: 0 }).fator;
        const confirmado = fatorVulnerabilidade(null, '', { total: 1, confirmados: 1 }).fator;
        expect(confirmado).toBeGreaterThan(novo);
        expect(fatorVulnerabilidade(null, '', { total: 10, confirmados: 10 }).fator).toBe(1.5);
        expect(fatorVulnerabilidade(null, '', { total: 2, confirmados: 1 }).motivos[0]).toMatch(/1 confirmado/);
    });
});
