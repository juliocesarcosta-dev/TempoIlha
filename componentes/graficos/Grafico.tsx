'use client';

import { useId, useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dataUTC, FUSO_ILHA, indiceHorarioAtual } from '@/utils/utilidades';
import { HistoricoClimatico } from '@/interfaces/informacoesClimaticas';

interface Variavel {
    chave: string;
    rotulo: string;
    unidade: string;
    cor: string;
    /** Limites fixos do eixo; quando ausente, o eixo se ajusta aos dados com folga. */
    dominio?: [number, number];
    minimoTeto?: number;
    casas: number;
}

const VARIAVEIS: Variavel[] = [
    { chave: "temperature_2m", rotulo: "Temperatura", unidade: "°C", cor: "#11285c", casas: 1 },
    { chave: "apparent_temperature", rotulo: "Sensação", unidade: "°C", cor: "#5a76bf", casas: 1 },
    { chave: "relative_humidity_2m", rotulo: "Umidade", unidade: "%", cor: "#1c3f94", dominio: [0, 100], casas: 0 },
    { chave: "rain", rotulo: "Chuva", unidade: "mm", cor: "#1c3f94", minimoTeto: 2, casas: 1 },
    { chave: "precipitation_probability", rotulo: "Chance de chuva", unidade: "%", cor: "#5a76bf", dominio: [0, 100], casas: 0 },
    { chave: "uv_index", rotulo: "Índice UV", unidade: "", cor: "#11285c", minimoTeto: 11, casas: 1 },
];

function arredondar(v: number, casas: number) {
    const f = 10 ** casas;
    return (Math.round(v * f) / f).toLocaleString("pt-BR");
}

/** Painel com uma variável por vez: evita seis gráficos empilhados e rótulos sobrepostos. */
export default function PainelGraficos({ dados }: { dados: HistoricoClimatico }) {
    const [selecionada, setSelecionada] = useState(VARIAVEIS[0]);
    const idGradiente = `grad-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

    const pontos = useMemo(() => {
        const tempos = (dados?.hourly?.time || []) as string[];
        const valores = (dados?.hourly?.[selecionada.chave as keyof NonNullable<HistoricoClimatico['hourly']>] || []) as (number | null)[];
        if (!tempos.length || !valores.length) return [];
        const inicio = indiceHorarioAtual(tempos);
        return tempos.slice(inicio, inicio + 24).map((t, i) => ({
            hora: dataUTC(t).toLocaleTimeString('pt-BR', { hour: '2-digit', timeZone: FUSO_ILHA }) + "h",
            valor: valores[inicio + i] ?? null,
        }));
    }, [dados, selecionada]);

    const numeros = pontos.map(p => p.valor).filter((v): v is number => v !== null);
    const minimo = numeros.length ? Math.min(...numeros) : 0;
    const maximo = numeros.length ? Math.max(...numeros) : 0;

    // Eixo Y: limites fixos, ou folga em volta dos dados (sem começar sempre do zero)
    // e sempre 5 marcas igualmente espaçadas
    const folga = Math.max(1, (maximo - minimo) * 0.15);
    const [base, topoBruto] = selecionada.dominio
        ?? (selecionada.minimoTeto !== undefined
            ? [0, Math.max(selecionada.minimoTeto, maximo * 1.15)]
            : [Math.floor(minimo - folga), maximo + folga]);
    const amplitude = topoBruto - base;
    const passo = selecionada.dominio ? amplitude / 4
        : selecionada.casas > 0 && amplitude <= 2.5 ? 0.5
        : Math.max(1, Math.ceil(amplitude / 4));
    const marcas = [0, 1, 2, 3, 4].map(i => base + passo * i);
    const dominio: [number, number] = [base, marcas[4]];

    const unidadeTexto = selecionada.unidade ? ` ${selecionada.unidade}` : "";

    return (
        <div className="rounded-2xl border border-linha bg-white/80 p-5 md:p-6">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                <div role="tablist" aria-label="Variável do gráfico" className="rolagem-fina -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
                    {VARIAVEIS.map(v => (
                        <button
                            key={v.chave}
                            role="tab"
                            aria-selected={selecionada.chave === v.chave}
                            onClick={() => setSelecionada(v)}
                            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${selecionada.chave === v.chave ? "border-anil bg-anil text-cal" : "border-linha bg-white text-tinta-suave hover:border-anil hover:text-anil"}`}
                        >
                            {v.rotulo}
                        </button>
                    ))}
                </div>
                {numeros.length > 0 && (
                    <dl className="numero flex shrink-0 gap-5 text-sm">
                        <div><dt className="text-tinta-suave">Agora</dt><dd className="font-semibold text-anil-escuro">{arredondar(numeros[0], selecionada.casas)}{unidadeTexto}</dd></div>
                        <div><dt className="text-tinta-suave">Mín.</dt><dd className="font-semibold text-anil-escuro">{arredondar(minimo, selecionada.casas)}{unidadeTexto}</dd></div>
                        <div><dt className="text-tinta-suave">Máx.</dt><dd className="font-semibold text-anil-escuro">{arredondar(maximo, selecionada.casas)}{unidadeTexto}</dd></div>
                    </dl>
                )}
            </div>

            <div className="mt-6 h-64 w-full md:h-72">
                {pontos.length === 0 ? (
                    <div className="flex h-full items-center justify-center rounded-xl bg-cal-2 text-sm text-tinta-suave">Carregando previsão…</div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={pontos} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                            <defs>
                                <linearGradient id={idGradiente} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor={selecionada.cor} stopOpacity={0.28} />
                                    <stop offset="100%" stopColor={selecionada.cor} stopOpacity={0.02} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid vertical={false} stroke="#ddd3bf" strokeDasharray="2 4" />
                            <XAxis
                                dataKey="hora"
                                interval={2}
                                tickLine={false}
                                axisLine={{ stroke: "#ddd3bf" }}
                                tick={{ fill: "#5b6272", fontSize: 12 }}
                                tickMargin={8}
                            />
                            <YAxis
                                domain={dominio}
                                ticks={marcas}
                                interval={0}
                                tickLine={false}
                                axisLine={false}
                                width={44}
                                tick={{ fill: "#5b6272", fontSize: 12 }}
                                tickFormatter={(v: number) => `${v}${selecionada.unidade === "%" ? "%" : selecionada.unidade === "°C" ? "°" : ""}`}
                            />
                            <Tooltip
                                cursor={{ stroke: "#1c3f94", strokeOpacity: 0.25 }}
                                contentStyle={{ background: "#fff", border: "1px solid #ddd3bf", borderRadius: 12, fontSize: 13, boxShadow: "0 6px 20px rgb(17 40 92 / 0.08)" }}
                                labelStyle={{ color: "#5b6272", marginBottom: 2 }}
                                formatter={(v) => [`${arredondar(Number(v), selecionada.casas)}${unidadeTexto}`, selecionada.rotulo]}
                            />
                            <Area
                                type="monotone"
                                dataKey="valor"
                                stroke={selecionada.cor}
                                strokeWidth={2.5}
                                fill={`url(#${idGradiente})`}
                                dot={false}
                                activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }}
                                isAnimationActive={false}
                                connectNulls
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                )}
            </div>
            <p className="mt-3 text-xs text-tinta-suave">Próximas 24 horas, no horário de São Luís.</p>
        </div>
    );
}
