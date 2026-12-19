import Azulejo from '@/componentes/base/Azulejo';
import Marca from '@/componentes/base/Marca';

export type Aba = "geral" | "pescador";

interface CabecalhoProps {
    abaAtiva: Aba;
    setAbaAtiva: (aba: Aba) => void;
    /** bairro e município, mostrados em telas largas */
    local: string;
}

const ABAS: { id: Aba; rotulo: string }[] = [
    { id: "geral", rotulo: "Para você" },
    { id: "pescador", rotulo: "Pesca e marés" },
];

/** Cabeçalho da página inicial: marca, abas e o local da pessoa. */
export default function Cabecalho({ abaAtiva, setAbaAtiva, local }: CabecalhoProps) {
    return (
        <header className="sticky top-0 z-30 border-b border-linha bg-cal/90 backdrop-blur">
            <Azulejo tamanho={8} className="h-2" />
            {/* No celular as abas descem para uma segunda linha e ocupam a largura toda: cabe em qualquer tela e com fonte aumentada */}
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2.5 sm:flex-nowrap sm:py-3 sm:px-5 md:px-8">
                <a href="#inicio" className="shrink-0" aria-label="Tempo Ilha, início">
                    <Marca />
                </a>

                <nav aria-label="Seções" className="flex w-full rounded-full border border-linha bg-white p-1 sm:w-auto sm:shrink-0">
                    {ABAS.map(aba => (
                        <button
                            key={aba.id}
                            onClick={() => { setAbaAtiva(aba.id); window.scrollTo({ top: 0 }); }}
                            aria-current={abaAtiva === aba.id ? "page" : undefined}
                            className={`flex-1 rounded-full px-3 py-1.5 leading-tight sm:whitespace-nowrap text-sm font-semibold transition-colors sm:flex-none sm:px-3.5 md:px-5 ${abaAtiva === aba.id ? "bg-anil text-cal" : "text-tinta-suave hover:text-anil"}`}
                        >
                            {aba.rotulo}
                        </button>
                    ))}
                </nav>

                <p className="hidden min-w-0 truncate text-sm text-tinta-suave lg:block">{local}</p>
            </div>
        </header>
    );
}
