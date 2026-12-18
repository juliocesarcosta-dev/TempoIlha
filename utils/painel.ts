// Resumos do painel de parceiros (Defesa Civil, imprensa). Funções puras, testadas em testes/painel.test.ts.
import { Relato, ROTULOS_RELATO, TipoRelato } from '@/interfaces/Relatos';
import { normalizarTexto } from './utilidades';

export interface FiltroPainel {
    horas: number;
    tipo: TipoRelato | "todos";
    soConfirmados: boolean;
}

export function filtrarRelatos(relatos: Relato[], filtro: FiltroPainel, agora: number): Relato[] {
    return relatos.filter(r =>
        agora - new Date(r.criadoEm).getTime() <= filtro.horas * 3600000 &&
        (filtro.tipo === "todos" || r.tipo === filtro.tipo) &&
        (!filtro.soConfirmados || r.situacao === "confirmado"));
}

export interface ResumoBairro {
    bairro: string;
    municipio: string;
    alagamento: number;
    rua_intransitavel: number;
    agua_baixou: number;
    confirmados: number;
    ultimo: string;
    /** a água ainda está lá? (o relato mais recente não é "água já baixou") */
    ativo: boolean;
}

/** Um resumo por bairro, do mais afetado para o menos afetado. */
export function resumirPorBairro(relatos: Relato[]): ResumoBairro[] {
    const mapa = new Map<string, ResumoBairro>();
    const ordenados = [...relatos].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    for (const r of ordenados) {
        const chave = `${normalizarTexto(r.bairro)}|${normalizarTexto(r.municipio)}`;
        const item = mapa.get(chave) ?? {
            bairro: r.bairro, municipio: r.municipio, alagamento: 0, rua_intransitavel: 0, agua_baixou: 0,
            confirmados: 0, ultimo: r.criadoEm, ativo: r.tipo !== "agua_baixou",
        };
        item[r.tipo]++;
        if (r.situacao === "confirmado") item.confirmados++;
        mapa.set(chave, item);
    }
    return [...mapa.values()].sort((a, b) =>
        Number(b.ativo) - Number(a.ativo) ||
        (b.alagamento + b.rua_intransitavel) - (a.alagamento + a.rua_intransitavel) ||
        b.ultimo.localeCompare(a.ultimo));
}

/** Contagem por hora (horário local), para o gráfico de linha do tempo. */
export function contagemPorHora(relatos: Relato[], agora: number, horas: number) {
    const inicio = Math.floor(agora / 3600000) - horas + 1;
    const baldes = Array.from({ length: horas }, (_, i) => ({ hora: (inicio + i) * 3600000, alagamento: 0, rua_intransitavel: 0, agua_baixou: 0 }));
    for (const r of relatos) {
        const i = Math.floor(new Date(r.criadoEm).getTime() / 3600000) - inicio;
        if (i >= 0 && i < horas) baldes[i][r.tipo]++;
    }
    return baldes;
}

const celula = (v: string | number) => {
    const texto = String(v);
    // Evita fórmulas ao abrir no Excel/Planilhas
    const seguro = /^[=+\-@]/.test(texto) ? `'${texto}` : texto;
    return /[",;\n]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
};

/** CSV para a Defesa Civil abrir em planilha (UTF-8 com BOM). */
export function relatosParaCsv(relatos: Relato[]): string {
    const cabecalho = ["criado_em_utc", "tipo", "bairro", "municipio", "referencia", "latitude", "longitude", "confirmacoes", "contestacoes", "situacao"];
    const linhas = relatos.map(r => [
        r.criadoEm, ROTULOS_RELATO[r.tipo], r.bairro, r.municipio, r.ponto ?? "", r.latitude, r.longitude, r.confirmacoes, r.contestacoes, r.situacao,
    ].map(celula).join(","));
    return `﻿${[cabecalho.join(","), ...linhas].join("\n")}\n`;
}
