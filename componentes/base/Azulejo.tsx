import { useId } from 'react';

/**
 * Azulejo do Tempo Ilha desenhado direto no HTML (SVG embutido).
 * Não depende de arquivo externo nem de CSS: a faixa aparece mesmo com cache antigo,
 * bloqueador ou conexão lenta.
 */
function Ladrilho() {
    return (
        <>
            <rect width="100" height="100" fill="#f7f3ea" />
            <g fill="#1c3f94">
                <path d="M0 0h22a22 22 0 0 1-22 22z" />
                <path d="M100 0v22a22 22 0 0 1-22-22z" />
                <path d="M0 100v-22a22 22 0 0 1 22 22z" />
                <path d="M100 100h-22a22 22 0 0 1 22-22z" />
                <ellipse cx="50" cy="34" rx="7" ry="13" />
                <ellipse cx="50" cy="66" rx="7" ry="13" />
                <ellipse cx="34" cy="50" rx="13" ry="7" />
                <ellipse cx="66" cy="50" rx="13" ry="7" />
                <path d="M30 30q8 2 12 12q-10-2-12-12z" />
                <path d="M70 30q-8 2-12 12q10-2 12-12z" />
                <path d="M30 70q8-2 12-12q-10 2-12 12z" />
                <path d="M70 70q-8-2-12-12q10 2 12 12z" />
                <circle cx="50" cy="0" r="5" />
                <circle cx="50" cy="100" r="5" />
                <circle cx="0" cy="50" r="5" />
                <circle cx="100" cy="50" r="5" />
            </g>
            <circle cx="50" cy="50" r="6" fill="#f7f3ea" />
            <circle cx="50" cy="50" r="3" fill="#1c3f94" />
            <rect width="100" height="100" fill="none" stroke="#ddd3bf" strokeWidth="1" />
        </>
    );
}

/** Superfície coberta de azulejos. `tamanho` é o lado de cada ladrilho em pixels. */
export default function Azulejo({ tamanho = 48, className = "" }: { tamanho?: number; className?: string }) {
    const id = `azulejo-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
    return (
        <svg className={`block w-full ${className}`} aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <pattern id={id} width={tamanho} height={tamanho} patternUnits="userSpaceOnUse">
                    <g transform={`scale(${tamanho / 100})`}><Ladrilho /></g>
                </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${id})`} />
        </svg>
    );
}
