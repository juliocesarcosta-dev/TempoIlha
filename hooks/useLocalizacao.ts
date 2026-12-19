'use client';

import { useCallback, useEffect, useState } from 'react';
import { coordenadasUsuario } from '@/services/usuario';

/** Ponto usado enquanto a localização não chega: Praça Dom Pedro II, Centro de São Luís. */
export const PONTO_PADRAO = { latitude: -2.5283, longitude: -44.3044, nome: "Centro de São Luís" };

/** Quanto esperar o GPS antes de mostrar o ponto padrão (no celular, o GPS pode demorar ou nunca responder). */
const ESPERA_GPS_MS = 8000;

/**
 * Pede a localização ao navegador assim que a página abre.
 * Se a pessoa negar, o GPS estiver desligado ou demorar, usa o Centro de São Luís para a página não ficar sem dados.
 * Quando a localização real chega, ela substitui o ponto padrão.
 */
export function useLocalizacao() {
    const [latitudeReal, setLatitude] = useState(0);
    const [longitudeReal, setLongitude] = useState(0);
    // Motivo da falha (permissão negada, sem GPS...), vazio quando está tudo certo
    const [falha, setFalha] = useState("");
    const [esperouDemais, setEsperouDemais] = useState(false);

    // Primeira tentativa ao abrir a página (os setters só são chamados quando o GPS responde)
    useEffect(() => {
        coordenadasUsuario(setLatitude, setLongitude, setFalha);
        const espera = setTimeout(() => setEsperouDemais(true), ESPERA_GPS_MS);
        return () => clearTimeout(espera);
    }, []);

    const tentarDeNovo = useCallback(() => {
        setFalha("");
        coordenadasUsuario(setLatitude, setLongitude, setFalha);
    }, []);

    const temLocalizacaoReal = latitudeReal !== 0 && longitudeReal !== 0;
    // Sem a localização real, mas já sabemos que ela não veio (ou está demorando): usa o ponto padrão
    const aproximada = !temLocalizacaoReal && (falha !== "" || esperouDemais);
    const latitude = temLocalizacaoReal ? latitudeReal : aproximada ? PONTO_PADRAO.latitude : 0;
    const longitude = temLocalizacaoReal ? longitudeReal : aproximada ? PONTO_PADRAO.longitude : 0;

    return {
        latitude,
        longitude,
        temLocalizacao: latitude !== 0 && longitude !== 0,
        /** true quando a página mostra o Centro de São Luís, e não o lugar da pessoa */
        aproximada,
        falha,
        tentarDeNovo,
    };
}

export type Localizacao = ReturnType<typeof useLocalizacao>;
