import { describe, expect, it } from 'vitest';
import { contagemPorHora, filtrarRelatos, relatosParaCsv, resumirPorBairro } from '@/utils/painel';
import { relato } from './apoio';

const agora = Date.UTC(2026, 2, 10, 15, 30);
const horasAtras = (h: number) => new Date(agora - h * 3600000).toISOString();

const relatos = [
    relato({ bairro: 'Liberdade', criadoEm: horasAtras(0.5), situacao: 'confirmado', confirmacoes: 2 }),
    relato({ bairro: 'Liberdade', criadoEm: horasAtras(1), tipo: 'rua_intransitavel' }),
    relato({ bairro: 'Camboa', criadoEm: horasAtras(0.2), tipo: 'agua_baixou' }),
    relato({ bairro: 'Camboa', criadoEm: horasAtras(2) }),
    relato({ bairro: 'Anil', criadoEm: horasAtras(10), ponto: '=HYPERLINK("x")' }),
];

describe('painel de parceiros', () => {
    it('filtra por período, tipo e confirmação', () => {
        expect(filtrarRelatos(relatos, { horas: 3, tipo: 'todos', soConfirmados: false }, agora)).toHaveLength(4);
        expect(filtrarRelatos(relatos, { horas: 24, tipo: 'alagamento', soConfirmados: false }, agora)).toHaveLength(3);
        expect(filtrarRelatos(relatos, { horas: 24, tipo: 'todos', soConfirmados: true }, agora)).toHaveLength(1);
    });

    it('resume por bairro e põe primeiro onde ainda há água', () => {
        const resumo = resumirPorBairro(relatos);
        expect(resumo[0]).toMatchObject({ bairro: 'Liberdade', alagamento: 1, rua_intransitavel: 1, confirmados: 1, ativo: true });
        expect(resumo.find(b => b.bairro === 'Camboa')?.ativo).toBe(false);   // o relato mais recente é "água baixou"
    });

    it('conta relatos por hora', () => {
        const horas = contagemPorHora(relatos, agora, 3);
        expect(horas).toHaveLength(3);
        expect(horas.reduce((s, h) => s + h.alagamento + h.rua_intransitavel + h.agua_baixou, 0)).toBe(4);
    });

    it('gera CSV com BOM e neutraliza fórmulas', () => {
        const csv = relatosParaCsv(relatos);
        expect(csv.startsWith('﻿criado_em_utc,')).toBe(true);
        expect(csv.split('\n').filter(Boolean)).toHaveLength(relatos.length + 1);
        expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    });
});
