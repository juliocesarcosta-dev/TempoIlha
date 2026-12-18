'use client';

import { useEffect } from 'react';

/** Registra o service worker em produção para permitir instalar o app (PWA). */
export default function RegistrarServiceWorker() {
    useEffect(() => {
        if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
            navigator.serviceWorker.register('/sw.js').catch(erro => console.log('Falha ao registrar service worker', erro));
        }
    }, []);
    return null;
}
