import { proximosExtremosRefinados } from '@/utils/analises';
import { dataUTC, formatarNumero, FUSO_ILHA } from '@/utils/utilidades';
import { alturaParaExibir, DadosMaritimos, NIVEL_MEDIO_TABUA } from '@/services/mar';

interface TabuaMaresProps {
    dadosMar: DadosMaritimos;
    horas?: number;
}

/** Tábua de marés (preamar e baixa-mar) agrupada por dia, no horário local da ilha. */
export default function TabuaMares({ dadosMar, horas = 72 }: TabuaMaresProps) {
    const extremos = proximosExtremosRefinados(dadosMar.hourly?.time, dadosMar.hourly?.sea_level_height_msl, horas);
    if (!extremos.length) return <p className="text-sm text-tinta-suave">Carregando tábua de marés…</p>;

    const porDia: Record<string, typeof extremos> = {};
    extremos.forEach(e => {
        const texto = dataUTC(e.horario).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', timeZone: FUSO_ILHA });
        const dia = texto.charAt(0).toUpperCase() + texto.slice(1); // "Segunda-feira, 21/12"
        (porDia[dia] ||= []).push(e);
    });

    return (
        <div className="space-y-5">
            {Object.entries(porDia).map(([dia, lista]) => (
                <div key={dia} className="grid gap-2 sm:grid-cols-[9rem_1fr] sm:items-center">
                    <p className="text-sm font-semibold">{dia}</p>
                    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {lista.map(e => {
                            const preamar = e.tipo === "Preamar";
                            return (
                                <li key={e.horario} className={`rounded-xl px-3 py-2.5 ${preamar ? "bg-anil text-cal" : "bg-cal-2 text-anil-escuro"}`}>
                                    <p className={`text-xs ${preamar ? "text-cal/75" : "text-tinta-suave"}`}>{e.tipo}</p>
                                    <p className="numero font-display text-xl leading-tight">
                                        {dataUTC(e.horario).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: FUSO_ILHA })}
                                    </p>
                                    <p className={`numero text-xs ${preamar ? "text-cal/75" : "text-tinta-suave"}`}>{alturaParaExibir(e.altura)} m</p>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            ))}
            <p className="border-t border-linha pt-4 text-xs text-tinta-suave">
                {NIVEL_MEDIO_TABUA === null
                    ? "Alturas em relação ao nível médio do mar (modelo Open-Meteo). "
                    : `Alturas acima do zero da carta, como na tábua da Marinha (nível médio: ${formatarNumero(NIVEL_MEDIO_TABUA, 2)} m). `}
                Para navegar, confira a <a className="underline" href="https://www.marinha.mil.br/chm/tabuas-de-mare" target="_blank" rel="noopener noreferrer">tábua oficial da Marinha</a>.
            </p>
        </div>
    );
}
