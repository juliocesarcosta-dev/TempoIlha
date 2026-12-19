import { PrevisaoDiaria } from '@/services/clima';
import { formatarNumero } from '@/utils/utilidades';

/** Datas culturais da ilha em que a previsão pesa na programação. */
function dataCultural(data: Date): string | null {
    const mes = data.getMonth() + 1;
    const dia = data.getDate();
    if (mes === 6 || (mes === 7 && dia <= 15)) return "São João";
    if (mes === 9 && dia === 8) return "Aniversário de São Luís";
    if (mes === 12 && dia === 24) return "Véspera de Natal";
    if (mes === 12 && dia === 25) return "Natal";
    if (mes === 12 && dia === 31) return "Réveillon";
    return null;
}

export default function PrevisaoDias({ previsao }: { previsao: PrevisaoDiaria | null }) {
    if (!previsao?.time?.length) return null;

    const minimas = previsao.temperature_2m_min;
    const maximas = previsao.temperature_2m_max;
    const piso = Math.min(...minimas);
    const teto = Math.max(...maximas);
    const escala = (v: number) => ((v - piso) / Math.max(1, teto - piso)) * 100;

    return (
        <div className="rounded-2xl border border-linha bg-white/80 p-5 md:p-6">
            <p className="font-semibold text-anil-escuro">Próximos 7 dias</p>
            <ul className="mt-4 divide-y divide-linha">
                {previsao.time.map((dia, i) => {
                    const data = new Date(`${dia}T12:00:00`);
                    const prob = previsao.precipitation_probability_max[i] ?? 0;
                    const evento = dataCultural(data);
                    return (
                        <li key={dia} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3 py-2.5 sm:grid-cols-[6rem_7rem_1fr_auto] sm:gap-5">
                            <div>
                                <p className="text-sm font-semibold capitalize">{i === 0 ? "Hoje" : data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</p>
                                <p className="numero text-xs text-tinta-suave">{data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</p>
                            </div>
                            <div className="hidden items-center gap-2 sm:flex" title={`${prob}% de chance de chuva`}>
                                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-cal-2">
                                    <span className="block h-full rounded-full bg-anil" style={{ width: `${prob}%` }} />
                                </span>
                                <span className="numero w-9 text-right text-xs text-tinta-suave">{prob}%</span>
                            </div>
                            <div className="flex min-w-0 items-center gap-2">
                                <span className="numero w-7 text-right text-sm text-tinta-suave">{Math.round(minimas[i])}°</span>
                                <span className="relative h-1.5 flex-1 rounded-full bg-cal-2">
                                    <span
                                        className="absolute inset-y-0 rounded-full bg-gradient-to-r from-anil-medio to-anil-escuro"
                                        style={{ left: `${escala(minimas[i])}%`, right: `${100 - escala(maximas[i])}%` }}
                                    />
                                </span>
                                <span className="numero w-7 text-sm font-semibold">{Math.round(maximas[i])}°</span>
                            </div>
                            <div className="text-right">
                                <p className="numero text-sm text-anil"><span className="sm:hidden">{prob}% · </span>{formatarNumero(previsao.precipitation_sum[i] ?? 0)} mm</p>
                                {evento && <p className="text-[11px] font-semibold text-anil-escuro">{evento}</p>}
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
