import Image from 'next/image';
import Azulejo from '@/componentes/base/Azulejo';
import { FOTOS } from '@/lib/fotos';
import { Esqueleto, Selo, tomDoNivel, Valor } from '@/componentes/base/ui';

interface AberturaProps {
    situacao: "buscando" | "carregando" | "pronto";
    /** sem a localização da pessoa: os dados são do Centro de São Luís */
    aproximada: boolean;
    motivoFalha: string;
    local: string;
    temperatura?: number;
    sensacao?: number;
    chuvaAgora?: number;
    nivelRisco: string;
    aoPedirLocalizacao: () => void;
}

export default function Abertura({ situacao, aproximada, motivoFalha, local, temperatura, sensacao, chuvaAgora, nivelRisco, aoPedirLocalizacao }: AberturaProps) {
    const foto = FOTOS.ruaPortugal;

    return (
        <section id="inicio" className="scroll-mt-32 sm:scroll-mt-24">
            <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-10 pb-14 md:grid-cols-[1.05fr_1fr] md:gap-14 md:px-8 md:pt-16 md:pb-20">
                <div>
                    <p className="text-sm font-semibold text-anil">Ilha de Upaon-Açu, Maranhão</p>
                    <h1 className="mt-3 font-display text-[2.6rem] leading-[1.05] text-anil-escuro md:text-5xl lg:text-6xl">
                        O tempo da Ilha,<br />bairro a bairro.
                    </h1>
                    <p className="mt-5 max-w-md text-lg leading-relaxed text-tinta-suave">
                        Chuva, maré e risco de alagamento onde você está, com o que os vizinhos estão vendo na rua.
                    </p>

                    <div className="mt-8 rounded-2xl border border-linha bg-white/80 p-5">
                        {aproximada && (
                            <div className="mb-4 border-b border-linha pb-4 text-sm">
                                <p className="font-semibold text-anil-escuro">Mostrando o Centro de São Luís</p>
                                <p className="mt-1 text-tinta-suave">
                                    {motivoFalha || "Sua localização está demorando."} Para ver o seu bairro, permita a localização. Ela é usada só no seu aparelho e nunca é guardada.
                                </p>
                                <button onClick={aoPedirLocalizacao} className="mt-3 rounded-full bg-anil px-4 py-2 text-sm font-semibold text-cal hover:bg-anil-escuro">
                                    Usar minha localização
                                </button>
                            </div>
                        )}

                        {(situacao === "buscando" || situacao === "carregando") && (
                            <div aria-live="polite">
                                <p className="text-sm text-tinta-suave">{situacao === "buscando" ? "Aguardando permissão de localização…" : "Buscando dados da sua região…"}</p>
                                <div className="mt-3 flex items-end gap-4">
                                    <Esqueleto className="h-14 w-32" />
                                    <Esqueleto className="h-6 w-40" />
                                </div>
                            </div>
                        )}

                        {situacao === "pronto" && (
                            <div className="flex flex-wrap items-end justify-between gap-4">
                                <div>
                                    <p className="text-sm text-tinta-suave">Agora em <strong className="font-semibold text-tinta">{local}</strong></p>
                                    <div className="mt-2"><Valor valor={temperatura} unidade="°C" tamanho="lg" /></div>
                                    <p className="numero mt-2 text-sm text-tinta-suave">
                                        Sensação de {sensacao === null || sensacao === undefined ? "—" : sensacao.toLocaleString("pt-BR")}°C · {chuvaAgora ? `chovendo (${chuvaAgora.toLocaleString("pt-BR")} mm)` : "sem chuva agora"}
                                    </p>
                                </div>
                                <a href="#bairro" className="group text-right">
                                    <p className="text-xs text-tinta-suave">Risco de alagamento</p>
                                    <div className="mt-1"><Selo tom={tomDoNivel(nivelRisco)}>{nivelRisco}</Selo></div>
                                    <p className="mt-1 text-xs text-anil group-hover:underline">Ver detalhes</p>
                                </a>
                            </div>
                        )}
                    </div>
                    <p className="mt-3 max-w-md text-xs leading-relaxed text-tinta-suave">
                        Sua localização não é guardada. Só ficam salvos os relatos que você decidir enviar, por 24 h e com a posição aproximada.
                    </p>
                </div>

                <figure>
                    <div className="relative">
                        <div className="absolute -right-3 -bottom-3 hidden h-full w-full overflow-hidden rounded-3xl md:block"><Azulejo tamanho={64} className="h-full" /></div>
                        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-cal-2">
                            <Image src={foto.src} alt={foto.alt} fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
                        </div>
                    </div>
                    <figcaption className="mt-5 text-xs text-tinta-suave">
                        {foto.legenda}. Foto: <a href={foto.pagina} target="_blank" rel="noopener noreferrer" className="underline">{foto.autor}</a>, {foto.licenca}.
                    </figcaption>
                </figure>
            </div>
        </section>
    );
}
