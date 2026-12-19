import { describe, expect, it } from 'vitest';
import { ajustarCalibracao, aplicarCalibracao, classificarExtremos, extremosRefinados, parearExtremos, SEM_CALIBRACAO } from '@/utils/calibracaoMare';
import { horarios, mareSenoidal } from './apoio';

const AGORA = new Date('2026-02-01T00:00:00Z');
const tempos = horarios(AGORA, 0, 24 * 15);
const modelo = mareSenoidal(tempos, 1.2);

/** "Tábua" sintética: o modelo atrasado 50 min, com amplitude ×2,5 e nível de redução 3,4 m abaixo. */
function tabuaSintetica() {
    const minutos = tempos.flatMap(t => Array.from({ length: 60 }, (_, m) => new Date(new Date(`${t}Z`).getTime() + m * 60000)));
    const altura = (d: Date) => 3.4 + 2.5 * 1.2 * Math.cos((2 * Math.PI * ((d.getTime() - 50 * 60000) / 3600000)) / 12.42);
    const pontos = minutos.map(d => ({ d, h: altura(d) }));
    const extremos = pontos.filter((p, i) => i > 0 && i < pontos.length - 1 && ((p.h > pontos[i - 1].h && p.h >= pontos[i + 1].h) || (p.h < pontos[i - 1].h && p.h <= pontos[i + 1].h)));
    return classificarExtremos(extremos.map(p => ({ horario: p.d.toISOString().slice(0, 16), altura: Math.round(p.h * 10) / 10 })));
}

describe('calibração da maré', () => {
    it('classifica a tábua em preamar e baixa-mar alternadas', () => {
        const tabua = tabuaSintetica();
        expect(tabua.length).toBeGreaterThan(20);
        tabua.slice(1).forEach((e, i) => expect(e.tipo).not.toBe(tabua[i].tipo));
    });

    it('recupera o atraso e o fator de amplitude', () => {
        const pares = parearExtremos(extremosRefinados(tempos, modelo), tabuaSintetica());
        const c = ajustarCalibracao(pares, 'teste', AGORA);
        expect(Math.abs(c.deslocamentoMinutos - 50)).toBeLessThanOrEqual(5);
        expect(c.fatorAmplitude).toBeCloseTo(2.5, 1);
        expect(c.erroMedioMinutos).toBeLessThanOrEqual(5);
        expect(c.referencia).toBe('teste');
    });

    it('com o nível médio da tábua, calcula o ajuste de nível', () => {
        // A tábua sintética tem nível médio 3,4 m acima do zero da carta; o modelo oscila em torno de 0.
        const pares = parearExtremos(extremosRefinados(tempos, modelo), tabuaSintetica());
        const c = ajustarCalibracao(pares, 'teste', AGORA, 3.4);
        expect(Math.abs(c.ajusteNivelM ?? 9)).toBeLessThanOrEqual(0.1);
        expect(c.nivelMedioTabuaM).toBe(3.4);
        // Se a estação informada tiver nível médio 0,3 m menor, o modelo precisa subir 0,3 m
        const outro = ajustarCalibracao(pares, 'teste', AGORA, 3.1);
        expect((outro.ajusteNivelM ?? 0) - (c.ajusteNivelM ?? 0)).toBeCloseTo(0.3, 2);
    });

    it('soma o ajuste de nível ao aplicar', () => {
        const c = { ...SEM_CALIBRACAO, pares: 10, fatorAmplitude: 1, deslocamentoMinutos: 0, ajusteNivelM: -0.5 };
        expect(aplicarCalibracao(tempos, modelo, c)[5]).toBeCloseTo((modelo[5] ?? 0) - 0.5, 2);
    });

    it('extremos refinados têm minutos, não só a hora cheia', () => {
        const comMinutos = extremosRefinados(tempos, modelo).filter(e => !e.horario.endsWith(':00'));
        expect(comMinutos.length).toBeGreaterThan(10);
    });

    it('recusa calibrar com poucos pares', () => {
        expect(() => ajustarCalibracao([], 'x')).toThrow(/Poucos pares/);
    });

    it('sem calibração, devolve a série igual', () => {
        expect(aplicarCalibracao(tempos, modelo, SEM_CALIBRACAO)).toBe(modelo);
    });

    it('aplica atraso e fator mantendo a grade horária', () => {
        const c = { ...SEM_CALIBRACAO, pares: 10, fatorAmplitude: 2, deslocamentoMinutos: 60 };
        const calibrada = aplicarCalibracao(tempos, modelo, c);
        expect(calibrada).toHaveLength(tempos.length);
        expect(calibrada[0]).toBeNull();                         // não há modelo uma hora antes do início
        expect(calibrada[5]).toBeCloseTo(modelo[4] * 2, 2);      // valor de 1 h antes, dobrado
    });
});
