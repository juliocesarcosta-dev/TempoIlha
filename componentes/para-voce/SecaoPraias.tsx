'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Cartao, Secao } from '@/componentes/base/ui';
import { Localizacao } from '@/hooks/useLocalizacao';
import { DadosMaritimos } from '@/services/mar';
import { ClimaPraia, getClimaPraia, MunicipioIlha, Praia, PRAIA_PADRAO, PRAIAS_ILHA, praiaMaisProxima, URL_BALNEABILIDADE } from '@/services/praia';
import { FOTOS } from '@/lib/fotos';
import { estadoDaMare, proximosExtremosRefinados } from '@/utils/analises';
import { formatarDataHora, indiceHorarioAtual } from '@/utils/utilidades';

const MUNICIPIOS: MunicipioIlha[] = ["São Luís", "São José de Ribamar", "Raposa"];

interface SecaoPraiasProps {
    localizacao: Localizacao;
    mar: DadosMaritimos;
    melhorHoraPraia: string;
}

/** "Praias": melhor hora para ir, lista das praias por município e as condições da praia escolhida. */
export default function SecaoPraias({ localizacao, mar, melhorHoraPraia }: SecaoPraiasProps) {
    // Até a pessoa escolher, mostra a praia mais perto dela
    const { latitude, longitude } = localizacao;
    const [praiaEscolhida, setPraiaSelecionada] = useState<Praia | null>(null);
    const [municipioEscolhido, setMunicipioPraias] = useState<MunicipioIlha | null>(null);
    const praiaSelecionada = praiaEscolhida ?? (latitude && longitude && !localizacao.aproximada ? praiaMaisProxima(latitude, longitude) : PRAIA_PADRAO);
    const municipioPraias = municipioEscolhido ?? praiaSelecionada.municipio;
    const [climaPraia, setClimaPraia] = useState<ClimaPraia>({});
    const indiceAgoraPraia = indiceHorarioAtual(climaPraia.hourly?.time || []);
    const praiasDoMunicipio = useMemo(() => PRAIAS_ILHA.filter(p => p.municipio === municipioPraias), [municipioPraias]);

    const mare = estadoDaMare(mar.hourly?.time, mar.hourly?.sea_level_height_msl);
    const proximaBaixaMar = proximosExtremosRefinados(mar.hourly?.time, mar.hourly?.sea_level_height_msl, 24).find(e => e.tipo === "Baixa-mar");

    useEffect(() => {
        getClimaPraia(praiaSelecionada.latitude, praiaSelecionada.longitude).then(setClimaPraia);
    }, [praiaSelecionada.latitude, praiaSelecionada.longitude]);

    return (
        <Secao id="praias" sobretitulo="Praias" titulo="Praias da ilha" descricao={`${PRAIAS_ILHA.length} praias de São Luís, São José de Ribamar e Raposa. A melhor hora é na maré baixa, de dia e sem chuva.`}>
            <figure className="mb-6 grid overflow-hidden rounded-3xl border border-linha bg-white/80 md:grid-cols-[1.2fr_1fr]">
                <div className="relative aspect-[16/9] bg-cal-2 md:aspect-auto md:min-h-56">
                    <Image src={FOTOS.calhau.src} alt={FOTOS.calhau.alt} fill sizes="(min-width: 768px) 55vw, 100vw" className="object-cover" />
                </div>
                <div className="flex flex-col justify-center p-6 md:p-8">
                    <p className="text-sm font-medium text-tinta-suave">Melhor hora para a praia</p>
                    <p className="mt-1 font-display text-3xl text-anil-escuro md:text-4xl">{melhorHoraPraia || "Calculando…"}</p>
                    <p className="mt-2 text-sm text-tinta-suave">Maré baixa durante o dia, sem chuva prevista.</p>
                    <figcaption className="mt-5 text-[11px] text-tinta-suave">{FOTOS.calhau.legenda}. Foto: {FOTOS.calhau.autor}, {FOTOS.calhau.licenca}</figcaption>
                </div>
            </figure>

            <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
                <Cartao>
                    <div role="tablist" aria-label="Município" className="flex flex-wrap gap-1.5">
                        {MUNICIPIOS.map(m => (
                            <button
                                key={m}
                                role="tab"
                                aria-selected={municipioPraias === m}
                                onClick={() => setMunicipioPraias(m)}
                                className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${municipioPraias === m ? "bg-anil-escuro text-cal" : "bg-cal-2 text-tinta-suave hover:text-anil"}`}
                            >
                                {m} <span className="numero font-normal opacity-70">{PRAIAS_ILHA.filter(p => p.municipio === m).length}</span>
                            </button>
                        ))}
                    </div>
                    <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {praiasDoMunicipio.map(praia => (
                            <li key={praia.nome}>
                                <button
                                    onClick={() => setPraiaSelecionada(praia)}
                                    aria-pressed={praiaSelecionada.nome === praia.nome}
                                    className={`w-full rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${praiaSelecionada.nome === praia.nome ? "border-anil bg-anil-claro font-semibold text-anil-escuro" : "border-linha bg-white hover:border-anil"}`}
                                >
                                    {praia.nome}
                                </button>
                            </li>
                        ))}
                    </ul>
                </Cartao>

                <Cartao destaque="anil">
                    <p className="text-xs text-tinta-suave">{praiaSelecionada.municipio}</p>
                    <p className="font-display text-3xl text-anil-escuro">{praiaSelecionada.nome}</p>
                    <dl className="mt-5 grid grid-cols-2 gap-4">
                        <div><dt className="text-xs text-tinta-suave">Chuva agora</dt><dd className="numero mt-1 text-lg font-semibold">{climaPraia.hourly?.rain?.[indiceAgoraPraia]?.toLocaleString("pt-BR") ?? "—"} mm</dd></div>
                        <div><dt className="text-xs text-tinta-suave">Vento agora</dt><dd className="numero mt-1 text-lg font-semibold">{climaPraia.hourly?.wind_speed_10m?.[indiceAgoraPraia]?.toLocaleString("pt-BR") ?? "—"} km/h</dd></div>
                        <div><dt className="text-xs text-tinta-suave">Maré</dt><dd className="mt-1 text-lg font-semibold">{mare.estado ?? "—"}</dd></div>
                        <div><dt className="text-xs text-tinta-suave">Próxima baixa-mar</dt><dd className="mt-1 text-lg font-semibold">{proximaBaixaMar ? formatarDataHora(proximaBaixaMar.horario).replace("Hoje, às ", "").replace("Amanhã, às ", "amanhã ") : "—"}</dd></div>
                    </dl>
                    <p className="mt-5 border-t border-linha pt-4 text-sm text-tinta-suave">
                        Antes do banho, veja se a praia está própria no{" "}
                        <a href={URL_BALNEABILIDADE} target="_blank" rel="noopener noreferrer" className="font-semibold text-anil underline">boletim de balneabilidade da SEMA</a>.
                    </p>
                </Cartao>
            </div>
        </Secao>
    );
}
