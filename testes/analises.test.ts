import { describe, expect, it } from 'vitest';
import {
    calcularCondicaoPesca, calcularRiscoAlagamento, classificarQualidadeAr, classificarSensacaoTermica, estadoDaMare,
    extremosMare, melhorHorarioPraia, mensagemAlerta, nivelDaPontuacao, PARAMETROS_RISCO, pontuacaoRisco, proximosExtremos,
    verificarAlertaSizigia,
} from '@/utils/analises';
import { faseDaLua } from '@/utils/lua';
import { horarios, mareSenoidal } from './apoio';

const AGORA = new Date('2026-03-10T15:20:00Z');
const tempos = horarios(AGORA);
const iAgora = tempos.indexOf('2026-03-10T15:00');
const semChuva = tempos.map(() => 0);
const mareZero = tempos.map(() => 0);

/** Chuva em mm por posição relativa a agora (0 = hora atual). */
function chuvaEm(valores: Record<number, number>) {
    const serie = tempos.map(() => 0);
    for (const [k, v] of Object.entries(valores)) serie[iAgora + Number(k)] = v;
    return serie;
}

describe('pontuacaoRisco e nivelDaPontuacao', () => {
    it('soma chuva com os pesos e multiplica pelo fator do local', () => {
        // 5×2 + 10×1 + 4×1,5 = 26; ×1,5 = 39
        expect(pontuacaoRisco({ chuvaUltimaHora: 5, chuvaAcumulada6h: 10, chuvaPrevista3h: 4, mareMax: 0, fatorLocal: 1.5 })).toBe(39);
    });
    it('sem chuva, a maré pesa só uma fração', () => {
        expect(pontuacaoRisco({ chuvaUltimaHora: 0, chuvaAcumulada6h: 0, chuvaPrevista3h: 0, mareMax: 2 })).toBe(2 * PARAMETROS_RISCO.pesoMare * PARAMETROS_RISCO.fracaoMareSemChuva);
    });
    it('garoa não libera o peso todo da maré (sem degrau)', () => {
        // 0,4 mm na última hora, maré 1,7 m, terreno muito baixo: antes dava Moderado (14,5)
        const garoa = pontuacaoRisco({ chuvaUltimaHora: 0.4, chuvaAcumulada6h: 0.7, chuvaPrevista3h: 0.9, mareMax: 1.7, fatorLocal: 1.5 });
        expect(nivelDaPontuacao(garoa)).toBe('Baixo');
        // o peso da maré cresce aos poucos: um pouco mais de chuva nunca reduz a pontuação
        let anterior = 0;
        for (let mm = 0; mm <= 12; mm += 0.5) {
            const atual = pontuacaoRisco({ chuvaUltimaHora: mm, chuvaAcumulada6h: mm, chuvaPrevista3h: 0, mareMax: 1.7 });
            expect(atual).toBeGreaterThanOrEqual(anterior);
            anterior = atual;
        }
    });
    it('com chuva forte, a maré conta inteira', () => {
        // 5×2 + 10×1 + 4×1,5 = 26 ≥ 20 → maré inteira: 26 + 1,5×4 = 32
        expect(pontuacaoRisco({ chuvaUltimaHora: 5, chuvaAcumulada6h: 10, chuvaPrevista3h: 4, mareMax: 1.5 })).toBe(32);
    });
    it('maré abaixo do nível médio não soma', () => {
        expect(pontuacaoRisco({ chuvaUltimaHora: 1, chuvaAcumulada6h: 1, chuvaPrevista3h: 0, mareMax: -1 })).toBe(3);
    });
    it('classifica nos limiares (estritamente acima)', () => {
        expect(nivelDaPontuacao(PARAMETROS_RISCO.limiarModerado)).toBe('Baixo');
        expect(nivelDaPontuacao(PARAMETROS_RISCO.limiarModerado + 0.1)).toBe('Moderado');
        expect(nivelDaPontuacao(PARAMETROS_RISCO.limiarAlto)).toBe('Moderado');
        expect(nivelDaPontuacao(PARAMETROS_RISCO.limiarAlto + 0.1)).toBe('Alto');
    });
});

describe('calcularRiscoAlagamento', () => {
    it('sem dados de chuva devolve "Sem dados"', () => {
        expect(calcularRiscoAlagamento({ temposChuva: [], chuva: [], temposMare: [], nivelMar: [], agora: AGORA }).nivel).toBe('Sem dados');
    });

    it('sem chuva e maré no nível médio, risco baixo e pontuação zero', () => {
        const r = calcularRiscoAlagamento({ temposChuva: tempos, chuva: semChuva, temposMare: tempos, nivelMar: mareZero, agora: AGORA });
        expect(r.nivel).toBe('Baixo');
        expect(r.pontuacao).toBe(0);
    });

    it('lê a chuva da última hora, das últimas 6 h e das próximas 3 h a partir de `agora`', () => {
        const chuva = chuvaEm({ [-6]: 50, [-5]: 1, [-1]: 2, 0: 3, 1: 1, 3: 1, 4: 50 });
        const r = calcularRiscoAlagamento({ temposChuva: tempos, chuva, temposMare: tempos, nivelMar: mareZero, agora: AGORA });
        expect(r.chuvaUltimaHora).toBe(3);
        expect(r.chuvaAcumulada6h).toBe(6);       // −5 … 0 (a hora −6 fica de fora)
        expect(r.chuvaPrevista3h).toBe(2);        // +1 … +3 (a hora +4 fica de fora)
    });

    it('chuva forte com maré alta dá risco alto e explica os motivos', () => {
        const chuva = chuvaEm({ [-2]: 8, [-1]: 6, 0: 10, 1: 5 });
        const nivelMar = tempos.map(() => 1.2);
        const r = calcularRiscoAlagamento({ temposChuva: tempos, chuva, temposMare: tempos, nivelMar, agora: AGORA, motivosLocais: ['teste'] });
        expect(r.nivel).toBe('Alto');
        expect(r.motivos.some(m => m.startsWith('Maré alta'))).toBe(true);
        expect(r.motivos).toContain('teste');
    });

    it('o fator do local multiplica a pontuação', () => {
        const chuva = chuvaEm({ 0: 3 });
        const base = calcularRiscoAlagamento({ temposChuva: tempos, chuva, temposMare: tempos, nivelMar: mareZero, agora: AGORA });
        const vulneravel = calcularRiscoAlagamento({ temposChuva: tempos, chuva, temposMare: tempos, nivelMar: mareZero, agora: AGORA, fatorLocal: 2 });
        expect(vulneravel.pontuacao).toBe(base.pontuacao * 2);
    });

    it('maré calibrada (escala 3) pontua igual à maré do modelo', () => {
        const chuva = chuvaEm({ 0: 3 });
        const modelo = calcularRiscoAlagamento({ temposChuva: tempos, chuva, temposMare: tempos, nivelMar: tempos.map(() => 1), agora: AGORA });
        const calibrada = calcularRiscoAlagamento({ temposChuva: tempos, chuva, temposMare: tempos, nivelMar: tempos.map(() => 3), agora: AGORA, escalaMare: 3 });
        expect(calibrada.pontuacao).toBe(modelo.pontuacao);
    });
});

describe('maré', () => {
    const nivel = mareSenoidal(tempos, 2);

    it('encontra preamares e baixa-mares alternadas', () => {
        const extremos = extremosMare(tempos, nivel);
        expect(extremos.length).toBeGreaterThan(10);
        extremos.slice(1).forEach((e, i) => expect(e.tipo).not.toBe(extremos[i].tipo));
        extremos.filter(e => e.tipo === 'Preamar').forEach(e => expect(e.altura).toBeGreaterThan(1.8));
    });

    it('ignora valores nulos', () => {
        expect(extremosMare(['a', 'b', 'c'], [1, null, 0])).toEqual([]);
    });

    it('proximosExtremos só devolve extremos dentro da janela a partir de agora', () => {
        const proximos = proximosExtremos(tempos, nivel, 24, AGORA);
        proximos.forEach(e => {
            const t = new Date(`${e.horario}Z`).getTime();
            expect(t).toBeGreaterThanOrEqual(AGORA.getTime() - 3600000);
            expect(t).toBeLessThanOrEqual(AGORA.getTime() + 23 * 3600000);
        });
        expect(proximos.length).toBeGreaterThanOrEqual(3);
    });

    it('estadoDaMare diz se está enchendo ou vazando', () => {
        const subindo = tempos.map((_, i) => i * 0.1);
        expect(estadoDaMare(tempos, subindo, AGORA)).toEqual({ atual: subindo[iAgora], estado: 'enchendo' });
        const descendo = tempos.map((_, i) => -i * 0.1);
        expect(estadoDaMare(tempos, descendo, AGORA).estado).toBe('vazando');
        expect(estadoDaMare([], [], AGORA)).toEqual({ atual: null, estado: null });
    });
});

describe('verificarAlertaSizigia', () => {
    // Procura um dia de lua cheia/nova e um dia de quadratura para testar os dois casos
    const dias = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 2, 1 + i, 12)));
    const diaSizigia = dias.find(d => faseDaLua(d).sizigia && faseDaLua(new Date(d.getTime() + 2 * 86400000)).sizigia)!;
    const diaQuadratura = dias.find(d => !faseDaLua(d).sizigia && !faseDaLua(new Date(d.getTime() + 2 * 86400000)).sizigia)!;

    function cenario(agora: Date, chuvaNaPreamar: number) {
        const t = horarios(agora);
        const nivel = mareSenoidal(t, 1.5);
        const chuva = t.map(() => 0);
        const preamar = proximosExtremos(t, nivel, 48, agora).find(e => e.tipo === 'Preamar')!;
        chuva[t.indexOf(preamar.horario)] = chuvaNaPreamar;
        return verificarAlertaSizigia({ temposChuva: t, chuva, temposMare: t, nivelMar: nivel, agora });
    }

    it('alerta com chuva forte perto da preamar em maré de sizígia', () => {
        const alerta = cenario(diaSizigia, 12);
        expect(alerta.ativo).toBe(true);
        expect(alerta.mensagem).toMatch(/sizígia/);
    });
    it('não alerta com pouca chuva', () => {
        expect(cenario(diaSizigia, 2).ativo).toBe(false);
    });
    it('não alerta em quadratura, mesmo com chuva', () => {
        const alerta = cenario(diaQuadratura, 20);
        expect(alerta.ativo).toBe(false);
        expect(alerta.mensagem).toMatch(/Longe da sizígia/);
    });
});

describe('melhorHorarioPraia', () => {
    const nivel = mareSenoidal(tempos, 1.5);
    it('escolhe uma baixa-mar de dia e sem chuva', () => {
        const horario = melhorHorarioPraia(tempos, nivel, tempos, semChuva, AGORA);
        expect(horario).not.toBeNull();
        const horaLocal = (new Date(`${horario}Z`).getUTCHours() + 21) % 24;
        expect(horaLocal).toBeGreaterThanOrEqual(7);
        expect(horaLocal).toBeLessThanOrEqual(17);
        expect(extremosMare(tempos, nivel).find(e => e.horario === horario)?.tipo).toBe('Baixa-mar');
    });
    it('pula a baixa-mar com chuva por perto', () => {
        const primeira = melhorHorarioPraia(tempos, nivel, tempos, semChuva, AGORA)!;
        const chuva = tempos.map(t => (t === primeira ? 3 : 0));
        expect(melhorHorarioPraia(tempos, nivel, tempos, chuva, AGORA)).not.toBe(primeira);
    });
});

describe('calcularCondicaoPesca', () => {
    it('sem vento informado, aguarda dados', () => {
        expect(calcularCondicaoPesca(undefined, [], null).nivel).toBe('Sem dados');
    });
    it('usa o pior vento previsto, não só o atual', () => {
        expect(calcularCondicaoPesca(10, [12, 45], 0.5).nivel).toBe('Não recomendado');
        expect(calcularCondicaoPesca(10, [26], 0.5).nivel).toBe('Atenção');
        expect(calcularCondicaoPesca(10, [15], 0.5).nivel).toBe('Condições seguras');
    });
    it('ondas altas pesam mesmo com pouco vento', () => {
        expect(calcularCondicaoPesca(5, [5], 2.6).nivel).toBe('Não recomendado');
        expect(calcularCondicaoPesca(5, [5], 1.6).nivel).toBe('Atenção');
    });
});

describe('classificações de calor e ar', () => {
    it.each([[25, 'Confortável'], [28, 'Cautela'], [35, 'Cautela extrema'], [42, 'Perigo']])('sensação %s °C → %s', (v, nivel) => {
        expect(classificarSensacaoTermica(v).nivel).toBe(nivel);
    });
    it.each([[30, 'Boa'], [80, 'Moderada'], [120, 'Ruim para sensíveis'], [180, 'Ruim'], [250, 'Muito ruim']])('AQI %s → %s', (v, nivel) => {
        expect(classificarQualidadeAr(v).nivel).toBe(nivel);
    });
    it('sem dado', () => {
        expect(classificarSensacaoTermica(null).nivel).toBe('Sem dados');
        expect(classificarQualidadeAr(undefined).nivel).toBe('Sem dados');
    });
});

describe('mensagemAlerta', () => {
    it('inclui nível, até 3 motivos e o telefone da Defesa Civil', () => {
        const risco = { ...calcularRiscoAlagamento({ temposChuva: tempos, chuva: chuvaEm({ 0: 20 }), temposMare: tempos, nivelMar: mareZero, agora: AGORA }), motivos: ['a', 'b', 'c', 'd'] };
        const texto = mensagemAlerta('Liberdade', risco, { ativo: false, mensagem: '' });
        expect(texto).toContain('*ALTO*');
        expect(texto).toContain('• c');
        expect(texto).not.toContain('• d');
        expect(texto).toContain('199');
    });
});
