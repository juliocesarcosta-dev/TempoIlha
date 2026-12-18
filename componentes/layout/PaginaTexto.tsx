import type { ReactNode } from 'react';
import CabecalhoSimples from './CabecalhoSimples';
import Rodape from './Rodape';

/** Moldura das páginas de texto (privacidade, termos): título, data de atualização e o texto. */
export default function PaginaTexto({ titulo, atualizadoEm, children }: { titulo: string; atualizadoEm: string; children: ReactNode }) {
    return (
        <>
            <CabecalhoSimples titulo={titulo} />
            <main className="flex-1">
                <article className="texto-legal mx-auto max-w-3xl px-5 py-12 md:px-8 md:py-16">
                    <h1 className="font-display text-4xl text-anil-escuro md:text-5xl">{titulo}</h1>
                    <p className="mt-3 text-sm text-tinta-suave">Última atualização: {atualizadoEm}</p>
                    {children}
                </article>
            </main>
            <Rodape />
        </>
    );
}
