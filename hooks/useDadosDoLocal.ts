'use client';

import { useEffect, useState } from 'react';
import { getHistoricoClimatico, getInformacoesClimaticasAtuais, getMediaHistoricaTemperaturaEChuva, getPrevisaoDiaria, PrevisaoDiaria } from '@/services/clima';
import { DadosMaritimos, getHistoricoMaritimo } from '@/services/mar';
import { getQualidadeAr, QualidadeAr } from '@/services/ar';
import { getAltitude } from '@/services/bairros';
import { getBairroDoUsuario, getMunicipioDoUsuario } from '@/services/usuario';
import { HistoricoClimatico, InformacoesClimaticas } from '@/interfaces/informacoesClimaticas';

export interface DadosDoLocal {
    carregando: boolean;
    municipio: string;
    bairro: string;
    /** altitude do terreno em metros (null se a consulta falhar) */
    altitude: number | null;
    climaAtual: InformacoesClimaticas;
    /** série horária de ontem até daqui a 4 dias */
    clima: HistoricoClimatico;
    /** maré e ondas (já calibradas com a tábua da Marinha quando houver calibração) */
    mar: DadosMaritimos;
    medias: { temperaturaMedia: number | null; chuvaTotalMedia: number | null };
    previsao: PrevisaoDiaria | null;
    ar: QualidadeAr;
}

const VAZIO: Omit<DadosDoLocal, 'carregando'> = { municipio: "", bairro: "", altitude: null, climaAtual: {}, clima: {}, mar: {},
    medias: { temperaturaMedia: null, chuvaTotalMedia: null }, previsao: null, ar: { aqi: null, pm2_5: null, pm10: null },
};

/** Busca, de uma vez, tudo o que a página mostra sobre o lugar onde a pessoa está. */
export function useDadosDoLocal(latitude: number, longitude: number): DadosDoLocal {
    // Guarda para qual ponto os dados foram buscados: enquanto não bate com o ponto atual, está carregando
    const chave = latitude && longitude ? `${latitude},${longitude}` : "";
    const [dados, setDados] = useState<Omit<DadosDoLocal, 'carregando'> & { chave: string }>({ ...VAZIO, chave: "" });

    useEffect(() => {
        if (!latitude || !longitude) return;
        let cancelado = false;
        const ponto = `${latitude},${longitude}`;
        Promise.all([
            getMunicipioDoUsuario(latitude, longitude),
            getBairroDoUsuario(latitude, longitude),
            getInformacoesClimaticasAtuais(latitude, longitude),
            getHistoricoClimatico(latitude, longitude),
            getHistoricoMaritimo(),
            getMediaHistoricaTemperaturaEChuva(latitude, longitude),
            getAltitude(latitude, longitude),
            getPrevisaoDiaria(latitude, longitude),
            getQualidadeAr(latitude, longitude),
        ]).then(([municipio, bairro, climaAtual, clima, mar, medias, altitude, previsao, ar]) => {
            if (!cancelado) setDados({ chave: ponto, municipio, bairro, climaAtual, clima, mar, medias, altitude, previsao, ar });
        }).catch(erro => {
            console.error("Erro ao buscar dados", erro);
            if (!cancelado) setDados(atual => ({ ...atual, chave: ponto }));
        });
        return () => { cancelado = true; };
    }, [latitude, longitude]);

    const { chave: carregadoPara, ...resto } = dados;
    return { ...resto, carregando: carregadoPara !== chave || !chave };
}
