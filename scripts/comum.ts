// Utilidades dos scripts de linha de comando (não entram no site).
import { readFileSync } from 'fs';

/** Lê um CSV simples (vírgula ou ponto e vírgula, aspas opcionais) e devolve objetos pelo cabeçalho. */
export function lerCsv(caminho: string): Record<string, string>[] {
    const texto = readFileSync(caminho, 'utf8').replace(/^﻿/, '');
    const linhas = texto.split(/\r?\n/).filter(l => l.trim() && !l.trim().startsWith('#'));
    if (!linhas.length) return [];
    const separador = linhas[0].includes(';') ? ';' : ',';
    const dividir = (linha: string) => {
        const campos: string[] = [];
        let atual = '', aspas = false;
        for (const ch of linha) {
            if (ch === '"') aspas = !aspas;
            else if (ch === separador && !aspas) { campos.push(atual.trim()); atual = ''; }
            else atual += ch;
        }
        campos.push(atual.trim());
        return campos;
    };
    const cabecalho = dividir(linhas[0]).map(c => c.toLowerCase());
    return linhas.slice(1).map(l => Object.fromEntries(dividir(l).map((v, i) => [cabecalho[i], v])));
}

/** "2025-03-14 16:30" no horário da ilha (UTC−3) → "2025-03-14T19:30" em UTC, no formato das APIs. */
export function localParaUTC(dataHora: string): string {
    const [data, hora = '00:00'] = dataHora.trim().split(/[ T]/);
    return new Date(`${data}T${hora.slice(0, 5)}:00-03:00`).toISOString().slice(0, 16);
}

export function argumento(nome: string, padrao?: string): string | undefined {
    const i = process.argv.indexOf(`--${nome}`);
    return i !== -1 ? process.argv[i + 1] : padrao;
}

export const diaUTC = (d: Date) => d.toISOString().slice(0, 10);

export async function buscarJson(url: string) {
    const resposta = await fetch(url);
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status} em ${url.split('?')[0]}: ${(await resposta.text()).slice(0, 200)}`);
    return resposta.json();
}
