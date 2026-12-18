import Image from 'next/image';
import { FOTOS } from '@/lib/fotos';
import { Secao } from '@/componentes/base/ui';

const SELECAO = [FOTOS.palacioPorDoSol, FOTOS.lagoaJansen, FOTOS.fonteRibeirao, FOTOS.azulejo];

export default function Galeria() {
    return (
        <Secao
            id="ilha"
            sobretitulo="Upaon-Açu"
            titulo="A ilha que a gente acompanha"
            descricao="Azulejos, casario, mangue e baía: o tempo aqui é medido pela chuva e pela maré."
        >
            <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                {SELECAO.map(foto => (
                    <figure key={foto.src}>
                        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-cal-2">
                            <Image src={foto.src} alt={foto.alt} fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
                        </div>
                        <figcaption className="mt-3">
                            <p className="text-sm font-semibold text-anil-escuro">{foto.legenda}</p>
                            <p className="mt-0.5 text-xs text-tinta-suave">
                                Foto: <a href={foto.pagina} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">{foto.autor}</a>, {foto.licenca}
                            </p>
                        </figcaption>
                    </figure>
                ))}
            </div>
        </Secao>
    );
}
