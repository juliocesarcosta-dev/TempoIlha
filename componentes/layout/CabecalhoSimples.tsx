import Link from 'next/link';
import Azulejo from '@/componentes/base/Azulejo';
import Marca from '@/componentes/base/Marca';

/** Cabeçalho das páginas internas (parceiros, privacidade, termos): marca e volta para o início. */
export default function CabecalhoSimples({ titulo }: { titulo?: string }) {
    return (
        <header className="sticky top-0 z-30 border-b border-linha bg-cal/90 backdrop-blur">
            <Azulejo tamanho={8} className="h-2" />
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3 sm:px-5 md:px-8">
                <Link href="/" className="shrink-0" aria-label="Tempo Ilha, voltar ao início">
                    <Marca />
                </Link>
                <div className="flex min-w-0 items-center gap-4 text-sm">
                    {titulo && <span className="hidden truncate text-tinta-suave sm:block">{titulo}</span>}
                    <Link href="/" className="shrink-0 rounded-full border border-linha bg-white px-4 py-1.5 font-semibold text-anil hover:border-anil">
                        Voltar ao início
                    </Link>
                </div>
            </div>
        </header>
    );
}
