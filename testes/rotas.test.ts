// Testes das rotas /api chamando os handlers de verdade, com o armazenamento em JSON numa pasta temporária.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import * as rotaRelatos from '@/app/api/relatos/route';
import * as rotaAvaliacao from '@/app/api/relatos/[id]/avaliacao/route';
import * as rotaInscricao from '@/app/api/alertas/inscricao/route';
import * as rotaDisparo from '@/app/api/alertas/disparar/route';
import { horarios } from './apoio';

let pasta: string;
beforeEach(() => {
    pasta = mkdtempSync(path.join(tmpdir(), 'tempo-ilha-'));
    process.env.TEMPO_ILHA_DATA_DIR = pasta;
});
afterEach(() => {
    rmSync(pasta, { recursive: true, force: true });
    vi.unstubAllGlobals();
    delete process.env.CRON_SECRET;
});
afterAll(() => { delete process.env.TEMPO_ILHA_DATA_DIR; });

function pedido(url: string, metodo: string, corpo?: unknown, ip = '200.1.1.1', cabecalhos: Record<string, string> = {}) {
    return new Request(`http://localhost${url}`, {
        method: metodo,
        headers: { 'content-type': 'application/json', 'x-forwarded-for': ip, ...cabecalhos },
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

describe('/api/alertas/inscricao', () => {
    const inscrever = (corpo: object) => rotaInscricao.POST(pedido('/api/alertas/inscricao', 'POST', corpo));

    it('exige celular válido, bairro e consentimento', async () => {
        expect((await inscrever({ telefone: '123', bairro: 'Liberdade', consentimento: true })).status).toBe(400);
        expect((await inscrever({ telefone: '(98) 99999-0000', bairro: '', consentimento: true })).status).toBe(400);
        expect((await inscrever({ telefone: '(98) 99999-0000', bairro: 'Liberdade', consentimento: false })).status).toBe(400);
    });

    it('guarda o ponto com só 2 casas (~1 km) e ignora ponto fora da ilha', async () => {
        expect((await inscrever({ telefone: '(98) 99999-0000', bairro: 'Liberdade', consentimento: true, latitude: -2.52345, longitude: -44.29876 })).status).toBe(201);
        expect((await inscrever({ telefone: '98988887777', bairro: 'Centro', consentimento: true, latitude: -23.5, longitude: -46.6 })).status).toBe(201);
        const gravadas = JSON.parse(readFileSync(path.join(pasta, 'inscricoes.json'), 'utf8'));
        expect(gravadas.find((i: { telefone: string }) => i.telefone === '5598999990000')).toMatchObject({ latitude: -2.52, longitude: -44.3 });
        expect(gravadas.find((i: { telefone: string }) => i.telefone === '5598988887777').latitude).toBeUndefined();
    });

    it('cancelar apaga o número', async () => {
        await inscrever({ telefone: '(98) 99999-0000', bairro: 'Liberdade', consentimento: true });
        const r = await rotaInscricao.DELETE(pedido('/api/alertas/inscricao', 'DELETE', { telefone: '98 99999 0000' }));
        expect(await r.json()).toEqual({ ok: true, removido: true });
        expect(readFileSync(path.join(pasta, 'inscricoes.json'), 'utf8')).not.toContain('5598999990000');
    });
});

describe('GET /api/alertas/disparar', () => {
    const disparar = (auth?: string) => rotaDisparo.GET(pedido('/api/alertas/disparar?simular=1', 'GET', undefined, '1.1.1.1', auth ? { authorization: auth } : {}));

    it('fica desligado sem CRON_SECRET e exige o segredo', async () => {
        expect((await disparar('Bearer x')).status).toBe(503);
        process.env.CRON_SECRET = 'segredo';
        expect((await disparar('Bearer errado')).status).toBe(401);
    });

    it('busca a chuva no ponto de cada inscrição e alerta só onde chove forte', async () => {
        process.env.CRON_SECRET = 'segredo';
        await rotaInscricao.POST(pedido('/api/alertas/inscricao', 'POST', { telefone: '98999990001', bairro: 'Liberdade', consentimento: true, latitude: -2.52, longitude: -44.30 }));
        await rotaInscricao.POST(pedido('/api/alertas/inscricao', 'POST', { telefone: '98999990002', bairro: 'Calhau', consentimento: true, latitude: -2.48, longitude: -44.24 }));

        const agora = new Date();
        const tempos = horarios(agora, 24, 72);
        const i = tempos.indexOf(agora.toISOString().slice(0, 13) + ':00');
        // Liberdade: tempestade; Calhau: seco
        const chuvaForte = tempos.map((_, k) => (k >= i - 2 && k <= i + 1 ? 15 : 0));
        const seco = tempos.map(() => 0);
        const urls: string[] = [];

        vi.stubGlobal('fetch', vi.fn(async (url: string) => {
            urls.push(url);
            const u = new URL(url);
            if (u.pathname === '/v1/forecast') {
                const lats = u.searchParams.get('latitude')!.split(',').map(Number);
                return Response.json(lats.map(lat => ({ hourly: { time: tempos, rain: lat > -2.5 ? seco : chuvaForte } })));
            }
            if (u.pathname === '/v1/elevation') return Response.json({ elevation: u.searchParams.get('latitude')!.split(',').map(() => 4) });
            if (u.pathname === '/v1/marine') return Response.json({ hourly: { time: tempos, sea_level_height_msl: tempos.map(() => 0), wave_height: tempos.map(() => 0.5) } });
            return new Response('não esperado', { status: 500 });
        }));

        const r = await disparar('Bearer segredo');
        expect(r.status).toBe(200);
        const corpo = await r.json();

        // Uma consulta de chuva com os dois pontos, e não o centro da ilha
        const consultaChuva = urls.find(u => u.includes('/v1/forecast'))!;
        expect(consultaChuva).toContain('latitude=-2.52,-2.48');
        expect(corpo.pontosConsultados).toHaveLength(2);
        expect(corpo.simulado).toBe(true);
        expect(corpo.alertas).toHaveLength(1);
        expect(corpo.alertas[0]).toMatchObject({ bairro: 'Liberdade', nivel: 'Alto', pontoChuva: 'local da inscrição', enviado: false });
        expect(JSON.stringify(corpo)).not.toContain('5598999990001');   // telefones nunca saem
    });
});
