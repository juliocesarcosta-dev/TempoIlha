import Link from 'next/link';
import Azulejo from '@/componentes/base/Azulejo';
import Marca from '@/componentes/base/Marca';
import { FOTOS } from '@/lib/fotos';

const ANO = new Date().getFullYear();

/** Rodapé de todas as páginas: emergência, fontes, créditos das fotos e links institucionais. */
export default function Rodape() {
    return (
        <footer className="mt-10 bg-anil-escuro text-cal">
            <Azulejo tamanho={48} className="h-12" />
            <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.3fr_1fr_1fr] md:px-8">
                <div>
                    <Marca claro />
                    <p className="mt-4 max-w-sm text-sm leading-relaxed text-cal/75">
                        Clima, marés e risco de alagamento para São Luís, São José de Ribamar, Paço do Lumiar e Raposa.
                        As estimativas não substituem os alertas oficiais.
                    </p>
                    <p className="mt-4 text-sm">
                        Emergência: <strong>199</strong> Defesa Civil · <strong>193</strong> Bombeiros
                    </p>
                    <p className="mt-1 text-sm text-cal/75">
                        Receba alertas oficiais: envie seu CEP por SMS para <strong className="text-cal">40199</strong>.
                    </p>
                </div>

                <div>
                    <p className="text-sm font-semibold text-cal">Dados</p>
                    <ul className="mt-3 space-y-1.5 text-sm text-cal/75">
                        <li><a className="hover:text-cal hover:underline" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>: clima, maré, ondas, ar e altitude</li>
                        <li><a className="hover:text-cal hover:underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© colaboradores do OpenStreetMap</a>: bairros e praias</li>
                        <li><a className="hover:text-cal hover:underline" href="https://www.marinha.mil.br/chm/tabuas-de-mare" target="_blank" rel="noopener noreferrer">Tábuas de maré oficiais (Marinha)</a></li>
                    </ul>
                </div>

                <div>
                    <p className="text-sm font-semibold text-cal">Fotos</p>
                    <ul className="mt-3 space-y-1.5 text-xs text-cal/75">
                        {Object.values(FOTOS).map(f => (
                            <li key={f.src}>
                                <a className="hover:text-cal hover:underline" href={f.pagina} target="_blank" rel="noopener noreferrer">{f.legenda}</a>: {f.autor}, {f.licenca}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            <div className="border-t border-cal/15">
                <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-sm text-cal/75 md:flex-row md:items-center md:justify-between md:px-8">
                    <p>© {ANO} Tempo Ilha. Todos os direitos reservados.</p>
                    <nav aria-label="Institucional" className="flex flex-wrap gap-x-5 gap-y-1">
                        <Link href="/parceiros" className="hover:text-cal hover:underline">Painel de parceiros</Link>
                        <Link href="/privacidade" className="hover:text-cal hover:underline">Privacidade</Link>
                        <Link href="/termos" className="hover:text-cal hover:underline">Termos de uso</Link>
                    </nav>
                    <p>
                        Desenvolvido por{" "}
                        <a href="https://github.com/juliocesarcosta-dev" target="_blank" rel="noopener noreferrer" className="font-semibold text-cal hover:underline">
                            @juliocesarcosta-dev
                        </a>
                    </p>
                </div>
            </div>
        </footer>
    );
}
