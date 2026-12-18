'use client';

import { useMemo } from 'react';
import { DadosDoLocal } from './useDadosDoLocal';
import { Relato } from '@/interfaces/Relatos';
import { fatorVulnerabilidade } from '@/services/bairros';
import { formatarHorarioPraia } from '@/services/praia';
import { calcularCondicaoPesca, calcularRiscoAlagamento, melhorHorarioPraia, verificarAlertaSizigia } from '@/utils/analises';
import { resumoRelatosDoBairro } from '@/utils/moderacao';
import { indiceHorarioAtual } from '@/utils/utilidades';

/**
 * Junta os dados do local e os relatos nas análises que a página mostra.
 * Os cálculos em si ficam em utils/analises.ts (funções puras e testadas).
 */
export function useAnalises(dados: DadosDoLocal, relatos: Relato[], momentoRelatos: number) {
    const { clima, mar, climaAtual, altitude, bairro } = dados;

    const series = useMemo(() => ({
        temposChuva: clima.hourly?.time || [],
        chuva: clima.hourly?.rain || [],
        temposMare: mar.hourly?.time || [],
        nivelMar: mar.hourly?.sea_level_height_msl || [],
    }), [clima, mar]);

    const riscoAlagamento = useMemo(() => {
        const resumo = resumoRelatosDoBairro(relatos, bairro, momentoRelatos);
        const { fator, motivos } = fatorVulnerabilidade(altitude, bairro, resumo);
        return calcularRiscoAlagamento({ ...series, fatorLocal: fator, motivosLocais: motivos, escalaMare: mar.fatorAmplitude ?? 1 });
    }, [series, altitude, bairro, relatos, momentoRelatos, mar.fatorAmplitude]);

    const alertaSizigia = useMemo(() => verificarAlertaSizigia(series), [series]);

    const melhorHoraPraia = useMemo(() => {
        const horario = melhorHorarioPraia(series.temposMare, series.nivelMar, series.temposChuva, series.chuva);
        return horario ? formatarHorarioPraia(horario) : "";
    }, [series]);

    const condicaoPesca = useMemo(() => {
        // Vento e ondas das próximas 12 horas a partir de agora
        const i = indiceHorarioAtual(clima.hourly?.time || []);
        const ventos = (clima.hourly?.wind_speed_10m || []).slice(i, i + 12).filter((v): v is number => v !== null);
        const iMar = indiceHorarioAtual(mar.hourly?.time || []);
        const ondas = (mar.hourly?.wave_height || []).slice(iMar, iMar + 12).filter((v): v is number => v !== null);
        return calcularCondicaoPesca(climaAtual["Velocidade do vento"], ventos, ondas.length ? Math.max(...ondas) : null);
    }, [clima, mar, climaAtual]);

    return { riscoAlagamento, alertaSizigia, melhorHoraPraia, condicaoPesca };
}

export type Analises = ReturnType<typeof useAnalises>;
