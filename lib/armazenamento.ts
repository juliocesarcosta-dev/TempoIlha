import { promises as fs } from 'fs';
import path from 'path';

/**
 * Armazenamento simples em arquivos JSON na pasta /data (fora do git).
 * Funciona em servidor próprio (VPS, Docker, `npm start`). Em hospedagens serverless
 * (ex.: Vercel) o disco não é persistente: troque por um banco (Postgres, Redis, Supabase...).
 */
// Lida a cada uso para os testes poderem apontar para uma pasta temporária
const pasta = () => process.env.TEMPO_ILHA_DATA_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), 'data');
let fila: Promise<unknown> = Promise.resolve();

async function ler<T>(nome: string, padrao: T): Promise<T> {
    try {
        return JSON.parse(await fs.readFile(path.join(/*turbopackIgnore: true*/ pasta(), nome), 'utf8')) as T;
    } catch {
        return padrao;
    }
}

async function gravar<T>(nome: string, dados: T) {
    await fs.mkdir(pasta(), { recursive: true });
    const destino = path.join(/*turbopackIgnore: true*/ pasta(), nome);
    const temporario = `${destino}.tmp`;
    await fs.writeFile(temporario, JSON.stringify(dados, null, 2));
    await fs.rename(temporario, destino);
}

export function lerColecao<T>(nome: string): Promise<T[]> {
    return ler<T[]>(nome, []);
}

/** Lê, altera e grava uma coleção em sequência (evita perder escritas simultâneas). */
export function alterarColecao<T, R>(nome: string, alterar: (itens: T[]) => { itens: T[]; resultado: R }): Promise<R> {
    const tarefa = fila.then(async () => {
        const { itens, resultado } = alterar(await ler<T[]>(nome, []));
        await gravar(nome, itens);
        return resultado;
    });
    fila = tarefa.catch(() => undefined);
    return tarefa;
}
