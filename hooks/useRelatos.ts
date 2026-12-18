'use client';

import { useCallback, useEffect, useState } from 'react';
import { Relato, VotoRelato } from '@/interfaces/Relatos';
import { avaliarRelato, getRelatos } from '@/services/relatos';

const ATUALIZAR_A_CADA_MS = 5 * 60 * 1000;

/** Relatos dos moradores, atualizados a cada 5 minutos, e o voto de moderação. */
export function useRelatos(intervaloMs = ATUALIZAR_A_CADA_MS) {
    const [relatos, setRelatos] = useState<Relato[]>([]);
    // Momento da última busca: referência para "nas últimas 3 horas"
    const [momento, setMomento] = useState(0);

    const atualizar = useCallback(() => {
        getRelatos().then(lista => { setRelatos(lista); setMomento(Date.now()); });
    }, []);

    useEffect(() => {
        atualizar();
        const intervalo = setInterval(atualizar, intervaloMs);
        return () => clearInterval(intervalo);
    }, [atualizar, intervaloMs]);

    /** Confirma ou contesta um relato e já atualiza a lista com a nova contagem. */
    const avaliar = useCallback(async (id: string, voto: VotoRelato) => {
        const resultado = await avaliarRelato(id, voto);
        if (resultado.ok) {
            setRelatos(lista => resultado.relato.situacao === "contestado"
                ? lista.filter(r => r.id !== id)
                : lista.map(r => (r.id === id ? resultado.relato : r)));
        }
        return resultado;
    }, []);

    return { relatos, momento, atualizar, avaliar };
}

export type RelatosDaVizinhanca = ReturnType<typeof useRelatos>;
