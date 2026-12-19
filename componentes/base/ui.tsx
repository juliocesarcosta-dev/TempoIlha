import type { ReactNode } from 'react';

/** Peças básicas de interface do Tempo Ilha. */

export type Tom = "neutro" | "bom" | "atencao" | "perigo" | "anil";

// Só azul: quanto mais grave, mais escuro e mais cheio o selo
const TONS: Record<Tom, string> = {
    neutro: "border-linha bg-cal-2 text-tinta-suave",
    bom: "border-linha bg-white text-anil-escuro",
    atencao: "border-anil/25 bg-anil-claro text-anil-escuro",
    perigo: "border-anil-escuro bg-anil-escuro text-cal",
    anil: "border-anil/25 bg-anil-claro text-anil",
};

/** Converte níveis de texto usados nas análises em um tom visual. */
export function tomDoNivel(nivel: string): Tom {
    const n = nivel.toLowerCase();
    if (["alto", "não recomendado", "perigo", "ruim", "muito ruim", "extremo", "muito alto"].includes(n)) return "perigo";
    if (["moderado", "atenção", "cautela extrema", "ruim para sensíveis", "moderada", "cautela"].includes(n)) return "atencao";
    if (["baixo", "condições seguras", "boa", "confortável"].includes(n)) return "bom";
    return "neutro";
}

export function Selo({ tom = "neutro", children }: { tom?: Tom; children: ReactNode }) {
    return (
        <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${TONS[tom]}`}>
            {children}
        </span>
    );
}

export function Secao({ id, sobretitulo, titulo, descricao, children, className = "" }: {
    id?: string;
    sobretitulo?: string;
    titulo: ReactNode;
    descricao?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section id={id} className={`scroll-mt-32 sm:scroll-mt-24 py-14 md:py-20 ${className}`}>
            <div className="mx-auto max-w-6xl px-5 md:px-8">
                <header className="mb-8 md:mb-10 max-w-2xl">
                    {sobretitulo && <p className="text-sm font-semibold text-anil mb-2">{sobretitulo}</p>}
                    <h2 className="font-display text-3xl md:text-4xl text-anil-escuro leading-tight">{titulo}</h2>
                    {descricao && <p className="mt-3 text-tinta-suave leading-relaxed">{descricao}</p>}
                </header>
                {children}
            </div>
        </section>
    );
}

export function Cartao({ children, className = "", destaque }: { children: ReactNode; className?: string; destaque?: Tom }) {
    // Só atenção e perigo mudam o fundo (em tons de azul); o resto fica neutro para o aviso se destacar
    const fundo = destaque === "perigo" ? "border-anil-escuro/60 bg-anil-claro"
        : destaque === "atencao" ? "border-anil/25 bg-anil-claro/50"
        : "border-linha bg-white/80";
    return (
        <div className={`min-w-0 rounded-2xl border p-5 md:p-6 ${fundo} ${className}`}>
            {children}
        </div>
    );
}

export function Rotulo({ children, className = "" }: { children: ReactNode; className?: string }) {
    return <p className={`text-sm font-medium text-tinta-suave ${className}`}>{children}</p>;
}

/** Valor numérico com unidade, usado nos indicadores. */
export function Valor({ valor, unidade, tamanho = "md" }: { valor: number | string | null | undefined; unidade?: string; tamanho?: "sm" | "md" | "lg" }) {
    const classe = { sm: "text-2xl", md: "text-3xl", lg: "text-6xl md:text-7xl" }[tamanho];
    const vazio = valor === null || valor === undefined || valor === "";
    return (
        <p className={`numero font-display ${classe} text-anil-escuro leading-none`}>
            {vazio ? <span className="text-linha">—</span> : typeof valor === "number" ? valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) : valor}
            {!vazio && unidade && <wbr />}
            {!vazio && unidade && <span className="ml-1 text-[0.45em] font-sans font-medium text-tinta-suave align-top">{unidade}</span>}
        </p>
    );
}

export function Esqueleto({ className = "" }: { className?: string }) {
    return <div className={`animate-pulse rounded-lg bg-cal-2 ${className}`} />;
}
