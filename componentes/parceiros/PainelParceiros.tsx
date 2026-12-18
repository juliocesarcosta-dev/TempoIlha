'use client';

import { useMemo, useState } from 'react';
import MapaRelatos, { CORES_RELATO } from './MapaRelatos';
import { Cartao, Rotulo } from '@/componentes/base/ui';
import { useRelatos } from '@/hooks/useRelatos';
import { ROTULOS_RELATO, TipoRelato } from '@/interfaces/Relatos';
import { contagemPorHora, FiltroPainel, filtrarRelatos, relatosParaCsv, resumirPorBairro } from '@/utils/painel';
import { FUSO_ILHA } from '@/utils/utilidades';

const PERIODOS = [3, 6, 12, 24];
const TIPOS = Object.keys(ROTULOS_RELATO) as TipoRelato[];

const hora = (iso: string | number) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: FUSO_ILHA });

/** Painel para Defesa Civil e imprensa: mapa, resumo por bairro, linha do tempo e exportação. */
export default function PainelParceiros() {
    // Atualiza a cada 2 minutos: quem acompanha uma chuva forte precisa de dado recente
    const { relatos, momento } = useRelatos(2 * 60 * 1000);
    const [filtro, setFiltro] = useState<FiltroPainel>({ horas: 24, tipo: "todos", soConfirmados: false });

    const filtrados = useMemo(() => filtrarRelatos(relatos, filtro, momento), [relatos, filtro, momento]);
    const bairros = useMemo(() => resumirPorBairro(filtrados), [filtrados]);
    const linhaDoTempo = useMemo(() => contagemPorHora(filtrados, momento, filtro.horas), [filtrados, momento, filtro.horas]);
    const maximoHora = Math.max(1, ...linhaDoTempo.map(h => h.alagamento + h.rua_intransitavel + h.agua_baixou));

    function exportar() {
        const url = URL.createObjectURL(new Blob([relatosParaCsv(filtrados)], { type: 'text/csv;charset=utf-8' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `tempo-ilha-relatos-${new Date().toISOString().slice(0, 16).replace(':', 'h')}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    }

    const indicadores = [
        { rotulo: "Relatos no período", valor: filtrados.length },
        { rotulo: "Confirmados por vizinhos", valor: filtrados.filter(r => r.situacao === "confirmado").length },
        { rotulo: "Bairros com água agora", valor: bairros.filter(b => b.ativo).length },
        { rotulo: "Último relato", valor: filtrados[0] ? hora(filtrados[0].criadoEm) : "—" },
    ];

    return (
        <div className="mx-auto max-w-6xl px-5 py-10 md:px-8 md:py-14">
            <p className="text-sm font-semibold text-anil">Painel de parceiros</p>
            <h1 className="mt-2 font-display text-4xl text-anil-escuro md:text-5xl">Relatos de alagamento na ilha</h1>
            <p className="mt-3 max-w-3xl text-tinta-suave">
                Para Defesa Civil, imprensa e quem acompanha a chuva na Ilha do Maranhão. Os relatos são enviados por moradores e confirmados
                ou contestados pelos vizinhos; os contestados saem do painel. Nenhum dado pessoal é mostrado. Atualiza a cada 2 minutos
                {momento ? <>, última vez às <span className="numero">{hora(momento)}</span></> : null}.
            </p>

            {/* FILTROS */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
                <div role="group" aria-label="Período" className="flex rounded-full border border-linha bg-white p-1">
                    {PERIODOS.map(h => (
                        <button key={h} onClick={() => setFiltro({ ...filtro, horas: h })} aria-pressed={filtro.horas === h}
                            className={`rounded-full px-3 py-1 text-sm font-semibold ${filtro.horas === h ? "bg-anil text-cal" : "text-tinta-suave hover:text-anil"}`}>
                            {h} h
                        </button>
                    ))}
                </div>
                <select
                    value={filtro.tipo}
                    onChange={e => setFiltro({ ...filtro, tipo: e.target.value as FiltroPainel["tipo"] })}
                    aria-label="Tipo de relato"
                    className="rounded-full border border-linha bg-white px-3 py-1.5 text-sm"
                >
                    <option value="todos">Todos os tipos</option>
                    {TIPOS.map(t => <option key={t} value={t}>{ROTULOS_RELATO[t]}</option>)}
                </select>
                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={filtro.soConfirmados} onChange={e => setFiltro({ ...filtro, soConfirmados: e.target.checked })} className="accent-anil" />
                    Só confirmados
                </label>
                <button onClick={exportar} disabled={!filtrados.length}
                    className="ml-auto rounded-full bg-anil px-4 py-2 text-sm font-semibold text-cal hover:bg-anil-escuro disabled:opacity-50">
                    Baixar CSV
                </button>
            </div>

            {/* INDICADORES */}
            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                {indicadores.map(i => (
                    <Cartao key={i.rotulo} className="p-4!">
                        <Rotulo>{i.rotulo}</Rotulo>
                        <p className="numero mt-3 font-display text-3xl leading-none text-anil-escuro">{i.valor}</p>
                    </Cartao>
                ))}
            </div>

            {/* MAPA */}
            <div className="mt-6">
                <MapaRelatos relatos={filtrados} />
                <ul className="mt-3 flex flex-wrap gap-4 text-sm text-tinta-suave">
                    {TIPOS.map(t => (
                        <li key={t} className="flex items-center gap-2">
                            <span className="h-3 w-5 rounded-sm" style={{ background: CORES_RELATO[t] }} aria-hidden="true" />{ROTULOS_RELATO[t]}
                        </li>
                    ))}
                    <li>Círculo maior = confirmado por vizinhos</li>
                </ul>
            </div>

            <div className="mt-8 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
                {/* POR BAIRRO (min-w-0: a tabela rola dentro do cartão em vez de alargar a página) */}
                <Cartao className="min-w-0">
                    <p className="font-semibold text-anil-escuro">Por bairro</p>
                    {bairros.length ? (
                        <div className="mt-3 overflow-x-auto">
                            <table className="w-full min-w-[520px] text-sm">
                                <thead className="text-left text-xs text-tinta-suave">
                                    <tr className="border-b border-linha">
                                        <th className="py-2 pr-3 font-medium">Bairro</th>
                                        <th className="py-2 pr-3 font-medium">Alagada</th>
                                        <th className="py-2 pr-3 font-medium">Intransitável</th>
                                        <th className="py-2 pr-3 font-medium">Baixou</th>
                                        <th className="py-2 pr-3 font-medium">Confirmados</th>
                                        <th className="py-2 font-medium">Último</th>
                                    </tr>
                                </thead>
                                <tbody className="numero">
                                    {bairros.map(b => (
                                        <tr key={`${b.bairro}|${b.municipio}`} className="border-b border-linha last:border-0">
                                            <td className="py-2 pr-3">
                                                <span className="font-semibold">{b.bairro}</span>
                                                <span className="block text-xs text-tinta-suave">{b.municipio}{b.ativo ? "" : " · água já baixou"}</span>
                                            </td>
                                            <td className="py-2 pr-3">{b.alagamento}</td>
                                            <td className="py-2 pr-3">{b.rua_intransitavel}</td>
                                            <td className="py-2 pr-3">{b.agua_baixou}</td>
                                            <td className="py-2 pr-3">{b.confirmados}</td>
                                            <td className="py-2">{hora(b.ultimo)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : <p className="mt-3 text-sm text-tinta-suave">Nenhum relato no período escolhido.</p>}
                </Cartao>

                {/* LINHA DO TEMPO */}
                <Cartao>
                    <p className="font-semibold text-anil-escuro">Relatos por hora</p>
                    <ol className="mt-4 space-y-1.5" aria-label="Relatos por hora">
                        {linhaDoTempo.slice(-12).map(h => {
                            const total = h.alagamento + h.rua_intransitavel + h.agua_baixou;
                            return (
                                <li key={h.hora} className="flex items-center gap-3 text-xs">
                                    <span className="numero w-11 shrink-0 text-tinta-suave">{hora(h.hora)}</span>
                                    <span className="flex h-3 flex-1 overflow-hidden rounded-full bg-cal-2">
                                        {TIPOS.map(t => h[t] > 0 && (
                                            <span key={t} style={{ width: `${(h[t] / maximoHora) * 100}%`, background: CORES_RELATO[t] }} />
                                        ))}
                                    </span>
                                    <span className="numero w-5 shrink-0 text-right">{total}</span>
                                </li>
                            );
                        })}
                    </ol>
                    <p className="mt-3 text-xs text-tinta-suave">Últimas 12 horas do período, horário local.</p>
                </Cartao>
            </div>

            <p className="mt-8 max-w-3xl text-sm text-tinta-suave">
                Os relatos ajudam a ver onde a água está, mas não são vistorias. Em emergência: <strong className="text-tinta">199</strong> (Defesa Civil)
                e <strong className="text-tinta">193</strong> (Bombeiros). Para integrar estes dados a um sistema, use a rota pública
                <code className="mx-1 rounded bg-cal-2 px-1.5 py-0.5 text-xs">GET /api/relatos</code>.
            </p>
        </div>
    );
}
