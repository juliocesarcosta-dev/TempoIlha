// Testes das rotas /api chamando os handlers de verdade, com o armazenamento em JSON numa pasta temporária.
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import * as rotaRelatos from '@/app/api/relatos/route';
import * as rotaAvaliacao from '@/app/api/relatos/[id]/avaliacao/route';

let pasta: string;
beforeEach(() => {
    pasta = mkdtempSync(path.join(tmpdir(), 'tempo-ilha-'));
    process.env.TEMPO_ILHA_DATA_DIR = pasta;
});
afterEach(() => {
    rmSync(pasta, { recursive: true, force: true });
});
afterAll(() => { delete process.env.TEMPO_ILHA_DATA_DIR; });

function pedido(url: string, metodo: string, corpo?: unknown, ip = '200.1.1.1') {
    return new Request(`http://localhost${url}`, {
        method: metodo,
        headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
        body: corpo === undefined ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo),
    });
}

const RELATO = { tipo: 'alagamento', bairro: 'Liberdade', municipio: 'São Luís', ponto: 'Rua <b>Nova</b>', latitude: -2.52345, longitude: -44.29876 };

async function criarRelato(ip = '200.1.1.1', dados: object = RELATO) {
    const r = await rotaRelatos.POST(pedido('/api/relatos', 'POST', dados, ip));
    return { status: r.status, corpo: await r.json() };
}

const avaliar = (id: string, voto: string, ip: string) =>
    rotaAvaliacao.POST(pedido(`/api/relatos/${id}/avaliacao`, 'POST', { voto }, ip), { params: Promise.resolve({ id }) });

describe('POST /api/relatos', () => {
    it('grava o relato arredondando a posição (~100 m) e limpando o texto', async () => {
        const { status, corpo } = await criarRelato();
        expect(status).toBe(201);
        expect(corpo.relato).toMatchObject({ tipo: 'alagamento', latitude: -2.523, longitude: -44.299, ponto: 'Rua bNova/b', situacao: 'novo', confirmacoes: 0 });
        expect(corpo.relato.origem).toBeUndefined();
    });

    it.each([
        ['tipo inválido', { ...RELATO, tipo: 'tsunami' }, 400],
        ['tipo herdado do protótipo', { ...RELATO, tipo: 'toString' }, 400],
        ['sem bairro', { ...RELATO, bairro: '  ' }, 400],
        ['fora da ilha', { ...RELATO, latitude: -3.1 }, 400],
        ['coordenada não numérica', { ...RELATO, longitude: 'abc' }, 400],
    ])('recusa %s', async (_, dados, status) => {
        expect((await criarRelato('200.1.1.1', dados)).status).toBe(status);
    });

    it('recusa corpo que não é JSON', async () => {
        expect((await rotaRelatos.POST(pedido('/api/relatos', 'POST', 'isso não é json'))).status).toBe(400);
    });

    it('limita a 5 relatos por origem a cada 10 minutos', async () => {
        for (let i = 0; i < 5; i++) expect((await criarRelato('10.0.0.1')).status).toBe(201);
        expect((await criarRelato('10.0.0.1')).status).toBe(429);
        expect((await criarRelato('10.0.0.2')).status).toBe(201);
    });

    it('nunca guarda o IP, só um hash', async () => {
        await criarRelato('203.0.113.77');
        const gravado = readFileSync(path.join(pasta, 'relatos.json'), 'utf8');
        expect(gravado).not.toContain('203.0.113.77');
        expect(JSON.parse(gravado)[0].origem).toMatch(/^[0-9a-f]{32}$/);
    });
});

describe('GET /api/relatos', () => {
    it('lista os relatos sem o hash de origem', async () => {
        await criarRelato();
        const corpo = await (await rotaRelatos.GET()).json();
        expect(corpo.relatos).toHaveLength(1);
        expect(corpo.relatos[0].origem).toBeUndefined();
    });
});

describe('POST /api/relatos/[id]/avaliacao (moderação)', () => {
    it('outro morador confirma e o relato vira "confirmado"', async () => {
        const { corpo } = await criarRelato('1.1.1.1');
        const r = await avaliar(corpo.relato.id, 'confirma', '2.2.2.2');
        expect(r.status).toBe(200);
        expect((await r.json()).relato).toMatchObject({ confirmacoes: 1, situacao: 'confirmado' });
    });

    it('quem enviou não avalia o próprio relato', async () => {
        const { corpo } = await criarRelato('1.1.1.1');
        expect((await avaliar(corpo.relato.id, 'confirma', '1.1.1.1')).status).toBe(403);
    });

    it('votar de novo troca o voto, sem somar', async () => {
        const { corpo } = await criarRelato('1.1.1.1');
        await avaliar(corpo.relato.id, 'confirma', '2.2.2.2');
        const r = await (await avaliar(corpo.relato.id, 'contesta', '2.2.2.2')).json();
        expect(r.relato).toMatchObject({ confirmacoes: 0, contestacoes: 1 });
    });

    it('três contestações tiram o relato da lista pública', async () => {
        const { corpo } = await criarRelato('1.1.1.1');
        for (const ip of ['3.3.3.1', '3.3.3.2', '3.3.3.3']) await avaliar(corpo.relato.id, 'contesta', ip);
        expect((await (await rotaRelatos.GET()).json()).relatos).toHaveLength(0);
    });

    it('recusa voto inválido, id malformado e relato inexistente', async () => {
        const { corpo } = await criarRelato();
        expect((await avaliar(corpo.relato.id, 'talvez', '9.9.9.9')).status).toBe(400);
        expect((await avaliar('../../etc', 'confirma', '9.9.9.9')).status).toBe(404);
        expect((await avaliar(crypto.randomUUID(), 'confirma', '9.9.9.9')).status).toBe(404);
    });
});

describe('tipoDaChave (diagnóstico do Supabase)', () => {
    const jwt = (role: string) => `x.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.y`;
    it('reconhece chave secreta e chave pública', async () => {
        const { tipoDaChave } = await import('@/lib/supabase');
        expect(tipoDaChave('sb_secret_abc')).toBe('servidor');
        expect(tipoDaChave('sb_publishable_abc')).toBe('publica');
        expect(tipoDaChave(jwt('service_role'))).toBe('servidor');
        expect(tipoDaChave(jwt('anon'))).toBe('publica');
        expect(tipoDaChave('qualquer-coisa')).toBe('desconhecida');
    });
});
