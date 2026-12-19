'use client';

import { useMemo } from 'react';
import { dataUTC, FUSO_ILHA, indiceHorarioAtual } from '@/utils/utilidades';
import { HistoricoClimatico } from '@/interfaces/informacoesClimaticas';

interface MapaTermicoProps {
    dados: HistoricoClimatico;
    tipo: keyof NonNullable<HistoricoClimatico['hourly']>;
}

// Escala em tons de azulejo: do azul mais claro (mais fresco) ao cobalto escuro (mais quente)
const ESCALA = ["#eef2fa", "#dfe6f5", "#b9c8ea", "#8aa3d9", "#5a76bf", "#1c3f94"];

/** Faixa horária de temperatura: 24 células que rolam na horizontal no celular, sem vazar do card. */
export default function MapaTermico({ dados, tipo }: MapaTermicoProps) {
    const horas = useMemo(() => {
        const tempos = (dados?.hourly?.time || []) as string[];
        const valores = (dados?.hourly?.[tipo] || []) as (number | null)[];
        if (!tempos.length || !valores.length) return [];
        const inicio = indiceHorarioAtual(tempos);
        const janela = valores.slice(inicio, inicio + 24).map(v => v ?? 0);
        const min = Math.min(...janela);
        const max = Math.max(...janela);
        return tempos.slice(inicio, inicio + 24).map((t, i) => {
            const valor = janela[i];
            const posicao = max !== min ? (valor - min) / (max - min) : 0.5;
            const indiceCor = Math.min(ESCALA.length - 1, Math.floor(posicao * ESCALA.length));
            return {
                hora: dataUTC(t).toLocaleTimeString('pt-BR', { hour: '2-digit', timeZone: FUSO_ILHA }),
                valor: Math.round(valor),
                cor: ESCALA[indiceCor],
                escuro: indiceCor >= 4,
            };
        });
    }, [dados, tipo]);

    if (!horas.length) return null;

    return (
        <div className="rounded-2xl border border-linha bg-white/80 p-5 md:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="font-semibold text-anil-escuro">Temperatura hora a hora</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-tinta-suave">
                    <span>mais fresco</span>
                    <span className="flex overflow-hidden rounded-full">
                        {ESCALA.map(c => <span key={c} className="h-2.5 w-4" style={{ background: c }} />)}
                    </span>
                    <span>mais quente</span>
                </div>
            </div>
            <div className="rolagem-fina mt-4 overflow-x-auto pb-2">
                <ol className="grid min-w-[720px] grid-cols-[repeat(24,minmax(0,1fr))] gap-1">
                    {horas.map((h, i) => (
                        <li key={i} className="flex flex-col items-center">
                            <span
                                className={`numero flex h-14 w-full items-center justify-center rounded-md text-sm font-semibold ${h.escuro ? "text-white" : "text-anil-escuro"}`}
                                style={{ background: h.cor }}
                                title={`${h.hora}h: ${h.valor}°C`}
                            >
                                {h.valor}°
                            </span>
                            <span className="numero mt-1.5 text-[11px] text-tinta-suave">{i === 0 ? "agora" : `${h.hora}h`}</span>
                        </li>
                    ))}
                </ol>
            </div>
        </div>
    );
}
