import { proximosExtremos } from '@/utils/analises';
import { dataUTC, FUSO_ILHA } from '@/utils/utilidades';
import { DadosMaritimos } from '@/services/mar';

interface TabuaMaresProps {
    dadosMar: DadosMaritimos;
    horas?: number;
}

/** Tábua de marés (preamar e baixa-mar) agrupada por dia, no horário local da ilha. */
export default function TabuaMares({ dadosMar, horas = 72 }: TabuaMaresProps) {
    const extremos = proximosExtremos(dadosMar.hourly?.time, dadosMar.hourly?.sea_level_height_msl, horas);
    if (!extremos.length) return <p className="text-sm text-tinta-suave">Carregando tábua de marés…</p>;

    const porDia: Record<string, typeof extremos> = {};
    extremos.forEach(e => {
        const dia = dataUTC(e.horario).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', timeZone: FUSO_ILHA });
        (porDia[dia] ||= []).push(e);
    });

    return (
        <div className="space-y-5">
            {Object.entries(porDia).map(([dia, lista]) => (
                <div key={dia} className="grid gap-2 sm:grid-cols-[9rem_1fr] sm:items-center">
                    <p className="text-sm font-semibold capitalize">{dia}</p>
                    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {lista.map(e => {
                            const preamar = e.tipo === "Preamar";
                            return (
                                <li key={e.horario} className={`rounded-xl px-3 py-2.5 ${preamar ? "bg-anil text-cal" : "bg-cal-2 text-anil-escuro"}`}>
                                    <p className={`text-xs ${preamar ? "text-cal/75" : "text-tinta-suave"}`}>{e.tipo}</p>
                                    <p className="numero font-display text-xl leading-tight">
                                        {dataUTC(e.horario).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: FUSO_ILHA })}
                                    </p>
                                    <p className={`numero text-xs ${preamar ? "text-cal/75" : "text-tinta-suave"}`}>{e.altura > 0 ? "+" : ""}{e.altura.toFixed(1)} m</p>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            ))}
            <p className="border-t border-linha pt-4 text-xs text-tinta-suave">
                Alturas em relação ao nível médio do mar, em intervalos de uma hora (modelo Open-Meteo). Dentro da Baía de São Marcos a amplitude real é maior.
                Para navegar, confira a <a className="underline" href="https://www.marinha.mil.br/chm/tabuas-de-mare" target="_blank" rel="noopener noreferrer">tábua oficial da Marinha</a>.
            </p>
        </div>
    );
}
