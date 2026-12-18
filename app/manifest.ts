import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'Tempo Ilha — Clima, Marés e Alagamentos na Ilha do Maranhão',
        short_name: 'Tempo Ilha',
        description: 'Clima, marés, risco de alagamento por bairro e condições de pesca em São Luís e na Ilha do Maranhão.',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        background_color: "#f7f3ea",
        theme_color: "#1c3f94",
        icons: [
            { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icone.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
    };
}
