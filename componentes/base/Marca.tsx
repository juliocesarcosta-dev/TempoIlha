/** Marca do Tempo Ilha: um azulejo com o sol sobre as ondas da baía. */
export function Simbolo({ tamanho = 36, className = "" }: { tamanho?: number; className?: string }) {
    return (
        <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true" className={className}>
            <rect width="64" height="64" rx="14" fill="#1c3f94" />
            <g fill="#f7f3ea">
                <path d="M6 6h8a8 8 0 0 1-8 8z" />
                <path d="M58 6v8a8 8 0 0 1-8-8z" />
                <path d="M6 58v-8a8 8 0 0 1 8 8z" />
                <path d="M58 58h-8a8 8 0 0 1 8-8z" />
            </g>
            <circle cx="32" cy="27" r="9" fill="#f7f3ea" />
            <path d="M12 40q5-4 10 0t10 0t10 0t10 0" fill="none" stroke="#f7f3ea" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M16 48q4-3.2 8 0t8 0t8 0t8 0" fill="none" stroke="#f7f3ea" strokeWidth="3.2" strokeLinecap="round" opacity=".7" />
        </svg>
    );
}

export default function Marca({ claro = false }: { claro?: boolean }) {
    return (
        <span className="inline-flex items-center gap-2.5">
            <Simbolo tamanho={32} />
            <span className={`font-display text-[1.2rem] sm:text-[1.35rem] leading-none tracking-tight ${claro ? "text-cal" : "text-anil-escuro"}`}>
                Tempo <em className="not-italic font-semibold">Ilha</em>
            </span>
        </span>
    );
}
