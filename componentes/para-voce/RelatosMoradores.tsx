'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Relato, ROTULOS_RELATO, TipoRelato, VotoRelato } from '@/interfaces/Relatos';
import { RelatosDaVizinhanca } from '@/hooks/useRelatos';
import { enviarRelato } from '@/services/relatos';
import { normalizarTexto } from '@/utils/utilidades';

interface RelatosMoradoresProps {
    bairro: string;
    municipio: string;
    latitude: number;
    longitude: number;
    vizinhanca: RelatosDaVizinhanca;
}

const CHAVE_VOTOS = 'tempo-ilha:votos';

function lerVotosSalvos(): Record<string, VotoRelato> {
    if (typeof window === 'undefined') return {};
    try { return JSON.parse(localStorage.getItem(CHAVE_VOTOS) || "{}"); } catch { return {}; }
}

function tempoAtras(iso: string, agora: number) {
    const minutos = Math.max(1, Math.round((agora - new Date(iso).getTime()) / 60000));
    if (minutos < 60) return `há ${minutos} min`;
    return `há ${Math.round(minutos / 60)} h`;
}

/** Relatos dos vizinhos (com confirmação comunitária) e o formulário para enviar um relato. */
export default function RelatosMoradores({ bairro, municipio, latitude, longitude, vizinhanca }: RelatosMoradoresProps) {
    const { relatos, momento: agora, atualizar, avaliar } = vizinhanca;
    const [aberto, setAberto] = useState(false);
    const [tipo, setTipo] = useState<TipoRelato>("alagamento");
    const [ponto, setPonto] = useState("");
    const [enviando, setEnviando] = useState(false);
    const [retorno, setRetorno] = useState<{ ok: boolean; texto: string } | null>(null);
    // Votos dados neste aparelho, só para mostrar o botão marcado (o servidor guarda o voto de verdade)
    const [meusVotos, setMeusVotos] = useState<Record<string, VotoRelato>>(lerVotosSalvos);

    const doBairro = relatos.filter(r => normalizarTexto(r.bairro) === normalizarTexto(bairro));
    const outros = relatos.filter(r => normalizarTexto(r.bairro) !== normalizarTexto(bairro));
    // Pontos (ruas/avenidas) relatados como alagados nas últimas horas: as "rotas a evitar"
    const pontosAlagados = Array.from(new Set(
        relatos.filter(r => r.ponto && r.tipo !== "agua_baixou" && agora - new Date(r.criadoEm).getTime() < 6 * 3600000)
            .map(r => `${r.ponto} (${r.bairro})${r.situacao === "confirmado" ? " · confirmado" : ""}`)
    )).slice(0, 8);

    async function enviar() {
        setEnviando(true);
        const resultado = await enviarRelato({ tipo, bairro, municipio, ponto: ponto || undefined, latitude, longitude });
        setEnviando(false);
        setRetorno(resultado.ok ? { ok: true, texto: "Obrigado! Seu relato ajuda seus vizinhos." } : { ok: false, texto: resultado.erro });
        if (resultado.ok) { setAberto(false); setPonto(""); atualizar(); }
    }

    async function votar(relato: Relato, voto: VotoRelato) {
        const resultado = await avaliar(relato.id, voto);
        if (resultado.ok) {
            const novos = { ...meusVotos, [relato.id]: voto };
            setMeusVotos(novos);
            try { localStorage.setItem(CHAVE_VOTOS, JSON.stringify(novos)); } catch { /* ignora */ }
            setRetorno({ ok: true, texto: voto === "confirma" ? "Confirmação registrada. Obrigado!" : "Registrado. Se outros vizinhos concordarem, o relato sai da lista." });
        } else {
            setRetorno({ ok: false, texto: resultado.erro });
        }
    }

    const itemRelato = (r: Relato) => (
        <li key={r.id} className="border-b border-linha py-3 text-sm last:border-0">
            <div className="flex justify-between gap-3">
                <span>
                    <strong className={r.tipo === "agua_baixou" ? "text-tinta-suave" : "text-anil-escuro"}>{ROTULOS_RELATO[r.tipo]}</strong>
                    {" · "}{r.bairro}{r.ponto ? ` · ${r.ponto}` : ""}
                </span>
                <span className="numero whitespace-nowrap text-tinta-suave">{tempoAtras(r.criadoEm, agora)}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                {r.situacao === "confirmado"
                    ? <span className="rounded-full bg-anil-claro px-2 py-0.5 font-semibold text-anil-escuro">Confirmado por {r.confirmacoes} vizinho{r.confirmacoes > 1 ? "s" : ""}</span>
                    : <span className="text-tinta-suave">Ainda sem confirmação</span>}
                <span className="ml-auto flex gap-1.5">
                    <button
                        onClick={() => votar(r, "confirma")}
                        aria-pressed={meusVotos[r.id] === "confirma"}
                        className={`rounded-full border px-2.5 py-1 font-medium ${meusVotos[r.id] === "confirma" ? "border-anil bg-anil text-cal" : "border-linha bg-white text-tinta-suave hover:border-anil hover:text-anil"}`}
                    >
                        Também vejo
                    </button>
                    <button
                        onClick={() => votar(r, "contesta")}
                        aria-pressed={meusVotos[r.id] === "contesta"}
                        className={`rounded-full border px-2.5 py-1 font-medium ${meusVotos[r.id] === "contesta" ? "border-anil-escuro bg-anil-escuro text-cal" : "border-linha bg-white text-tinta-suave hover:border-anil-escuro hover:text-anil-escuro"}`}
                    >
                        Não está assim
                    </button>
                </span>
            </div>
        </li>
    );

    return (
        <div className="rounded-2xl border border-linha bg-white/80 p-5 md:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold text-anil-escuro">O que os vizinhos estão vendo</p>
                <p className="text-xs text-tinta-suave">Relatos das últimas 24 h · confirme ou conteste o que você vê</p>
            </div>

            {pontosAlagados.length > 0 && (
                <div className="mt-4 rounded-xl bg-anil-claro p-3 text-anil-escuro">
                    <p className="text-sm font-semibold">Evite estes trechos</p>
                    <ul className="mt-1 divide-y divide-anil/15 text-sm">
                        {pontosAlagados.map(p => <li key={p} className="py-1">{p}</li>)}
                    </ul>
                </div>
            )}

            {doBairro.length > 0 ? (
                <ul className="mt-3 mb-3">{doBairro.slice(0, 5).map(itemRelato)}</ul>
            ) : (
                <p className="mt-4 mb-3 text-sm text-tinta-suave">Nenhum relato em {bairro || "seu bairro"} nas últimas 24 h.</p>
            )}
            {outros.length > 0 && (
                <details className="mb-4">
                    <summary className="cursor-pointer text-sm font-medium text-anil">Ver {outros.length} relato(s) em outros bairros</summary>
                    <ul className="mt-2">{outros.slice(0, 20).map(itemRelato)}</ul>
                </details>
            )}

            {!aberto && !latitude && (
                <p className="mb-3 text-sm text-tinta-suave">Para relatar, permita a localização: o relato fica marcado onde você está.</p>
            )}
            {!aberto ? (
                <button
                    onClick={() => { setAberto(true); setRetorno(null); }}
                    disabled={!bairro || !latitude}
                    className="rounded-full bg-anil px-5 py-2.5 text-sm font-semibold text-cal hover:bg-anil-escuro disabled:opacity-50"
                >
                    Relatar o que está vendo
                </button>
            ) : (
                <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                        {(Object.keys(ROTULOS_RELATO) as TipoRelato[]).map(t => (
                            <button key={t} onClick={() => setTipo(t)} aria-pressed={tipo === t}
                                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${tipo === t ? "border-anil bg-anil text-cal" : "border-linha bg-white text-tinta-suave hover:border-anil"}`}>
                                {ROTULOS_RELATO[t]}
                            </button>
                        ))}
                    </div>
                    <input
                        value={ponto}
                        onChange={e => setPonto(e.target.value)}
                        maxLength={80}
                        placeholder="Rua, avenida ou referência (opcional)"
                        aria-label="Rua, avenida ou referência"
                        className="w-full rounded-xl border border-linha bg-white px-3 py-2.5 text-sm focus:border-anil"
                    />
                    <p className="text-xs text-tinta-suave">
                        Guardamos só o bairro, a referência e a localização aproximada (~100 m), por 24 h. Nada que identifique você.{" "}
                        <Link href="/privacidade" className="font-semibold text-anil underline">Política de privacidade</Link>.
                    </p>
                    <div className="flex gap-2">
                        <button onClick={enviar} disabled={enviando} className="flex-1 rounded-full bg-anil py-2.5 text-sm font-semibold text-cal hover:bg-anil-escuro disabled:opacity-50">
                            {enviando ? "Enviando..." : `Enviar relato em ${bairro}`}
                        </button>
                        <button onClick={() => setAberto(false)} className="rounded-full border border-linha px-4 py-2.5 text-sm text-tinta-suave hover:border-anil">Cancelar</button>
                    </div>
                </div>
            )}
            {retorno && <p role="status" className={`mt-3 text-sm ${retorno.ok ? "text-anil" : "font-semibold text-anil-escuro"}`}>{retorno.texto}</p>}
        </div>
    );
}
