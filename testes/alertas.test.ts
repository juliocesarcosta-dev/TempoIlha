import { describe, expect, it } from 'vitest';
import { agruparPorPonto, CENTRO_ILHA, chavePonto, pontoDoBairro } from '@/utils/alertas';
import { Inscricao } from '@/interfaces/Alertas';
import { relato } from './apoio';

const inscricao = (parcial: Partial<Inscricao>): Inscricao => ({ telefone: '5598999990000', bairro: 'Liberdade', criadoEm: '2026-01-01T00:00:00Z', ...parcial });

describe('agruparPorPonto', () => {
    it('junta inscrições próximas na mesma célula da grade', () => {
        const grupos = agruparPorPonto([
            inscricao({ telefone: '1', latitude: -2.52, longitude: -44.30 }),
            inscricao({ telefone: '2', latitude: -2.522, longitude: -44.302 }),
            inscricao({ telefone: '3', latitude: -2.60, longitude: -44.20 }),
        ]);
        expect(grupos).toHaveLength(2);
        expect(grupos.find(g => g.inscricoes.length === 2)?.origem).toBe('inscricao');
    });

    it('sem ponto na inscrição, usa a média dos relatos do bairro', () => {
        const relatos = [relato({ bairro: 'Camboa', latitude: -2.54, longitude: -44.30 }), relato({ bairro: 'camboa', latitude: -2.56, longitude: -44.30 })];
        const [grupo] = agruparPorPonto([inscricao({ bairro: 'Camboa' })], relatos);
        expect(grupo.origem).toBe('relatos do bairro');
        expect(grupo.latitude).toBeCloseTo(-2.54, 3);   // média −2,55 → célula −2,54 da grade de 0,02
    });

    it('sem nenhuma pista, cai no centro da ilha', () => {
        const [grupo] = agruparPorPonto([inscricao({ bairro: 'Desconhecido' })]);
        expect(grupo.origem).toBe('centro da ilha');
        expect(chavePonto(grupo.latitude, grupo.longitude)).toBe(chavePonto(CENTRO_ILHA.latitude, CENTRO_ILHA.longitude));
    });

    it('pontoDoBairro devolve null sem relatos', () => {
        expect(pontoDoBairro('Liberdade', [])).toBeNull();
    });
});
