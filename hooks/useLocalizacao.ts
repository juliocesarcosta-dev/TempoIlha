'use client';

import { useCallback, useEffect, useState } from 'react';
import { coordenadasUsuario } from '@/services/usuario';

/** Pede a localização ao navegador assim que a página abre. */
export function useLocalizacao() {
    const [latitude, setLatitude] = useState(0);
    const [longitude, setLongitude] = useState(0);
    // Motivo da falha (permissão negada, sem GPS...), vazio quando está tudo certo
    const [falha, setFalha] = useState("");

    // Primeira tentativa ao abrir a página (os setters só são chamados quando o GPS responde)
    useEffect(() => { coordenadasUsuario(setLatitude, setLongitude, setFalha); }, []);

    const tentarDeNovo = useCallback(() => {
        setFalha("");
        coordenadasUsuario(setLatitude, setLongitude, setFalha);
    }, []);

    const temLocalizacao = latitude !== 0 && longitude !== 0;
    return { latitude, longitude, temLocalizacao, falha, tentarDeNovo };
}

export type Localizacao = ReturnType<typeof useLocalizacao>;
