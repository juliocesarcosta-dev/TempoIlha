import Image from 'next/image';
import { DadosDoLocal } from "@/hooks/useDadosDoLocal";
import { Analises } from "@/hooks/useAnalises";
import TabuaMares from "@/componentes/pesca/TabuaMares";
import { Cartao, Rotulo, Secao, Selo, tomDoNivel, Valor } from "@/componentes/base/ui";
import { FOTOS } from "@/lib/fotos";
import { estadoDaMare } from "@/utils/analises";
import { calibracaoAtiva } from "@/utils/calibracaoMare";
import { alturaParaExibir, CALIBRACAO_MARE, NIVEL_MEDIO_TABUA } from "@/services/mar";
import { faseDaLua } from "@/utils/lua";
import { formatarNumero, FUSO_ILHA, indiceHorarioAtual } from "@/utils/utilidades";

function formatarDia(data: Date) {
    return data.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: FUSO_ILHA });
}

/** Pontos de quebra (hífen invisível) para o nome da lua caber no cartão estreito do celular com fonte aumentada. */
function hifenizarLua(nome: string) {
    return nome.replace("Crescente", "Cres\u00ADcente").replace("Minguante", "Min\u00ADguante");
}

/** Aba "Pesca e marés": condição para sair, tábua de marés, lua, travessias e defeso. */
export default function ParaPescadores({ dados, analises }: { dados: DadosDoLocal; analises: Analises }) {
    const { carregando, municipio, bairro, mar: historicoMaritimo } = dados;
    const { condicaoPesca, riscoAlagamento } = analises;
    const velocidadeVento = dados.climaAtual["Velocidade do vento"];
    const lua = faseDaLua();
    const mes = new Date().getMonth() + 1;
    // No Maranhão, os defesos da "andada" do caranguejo-uçá caem de fevereiro a abril, perto das luas cheia e nova
    // (em 2026: Portaria Interministerial MPA/MMA nº 45). A captura de fêmeas é proibida de 1º/12 a 31/5 (Portaria IBAMA nº 34/2003).
    const periodoAndada = mes >= 2 && mes <= 4;
    const femeasProibidas = mes === 12 || mes <= 5;
    const iMar = indiceHorarioAtual(historicoMaritimo.hourly?.time || []);
    const ondas = (historicoMaritimo.hourly?.wave_height || []).slice(iMar, iMar + 24).filter((v): v is number => v !== null);
    const mare = estadoDaMare(historicoMaritimo.hourly?.time, historicoMaritimo.hourly?.sea_level_height_msl);
    const foto = FOTOS.palacioPorDoSol;

    return (
        <>
            {/* ABERTURA DA PESCA */}
            <section className="mx-auto max-w-6xl px-5 pt-8 md:px-8 md:pt-12">
                <div className="grid overflow-hidden rounded-3xl bg-anil-escuro text-cal md:grid-cols-[1fr_1.1fr]">
                    <div className="flex min-w-0 flex-col justify-end p-6 md:p-10">
                        <p className="text-sm text-cal/80">Pesca e marés · {carregando ? "localizando…" : (bairro || municipio || "Ilha do Maranhão")}</p>
                        <h1 className="mt-2 font-display text-4xl md:text-5xl lg:text-6xl">{condicaoPesca.nivel}</h1>
                        <p className="mt-3 max-w-xl text-cal/85">{condicaoPesca.mensagem}</p>
                    </div>
                    <figure className="flex min-w-0 flex-col">
                        <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[340px] md:flex-1">
                            <Image src={foto.src} alt={foto.alt} fill priority sizes="(min-width: 768px) 55vw, 100vw" className="object-cover" />
                        </div>
                        <figcaption className="bg-anil-escuro px-6 py-2 text-[11px] text-cal/70 md:px-4">{foto.legenda}. Foto: {foto.autor}, {foto.licenca}.</figcaption>
                    </figure>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <Cartao className="p-4!">
                        <Rotulo>Vento agora</Rotulo>
                        <div className="mt-3"><Valor valor={velocidadeVento} unidade="km/h" /></div>
                    </Cartao>
                    <Cartao className="p-4!">
                        <Rotulo>Ondas, máx. 24 h</Rotulo>
                        <div className="mt-3"><Valor valor={ondas.length ? formatarNumero(Math.max(...ondas)) : null} unidade="m" /></div>
                    </Cartao>
                    <Cartao className="p-4!">
                        <Rotulo>Maré agora</Rotulo>
                        <div className="mt-3"><Valor valor={mare.atual === null ? null : alturaParaExibir(mare.atual)} unidade="m" /></div>
                        <p className="mt-1.5 text-xs text-tinta-suave">{mare.estado ?? ""}</p>
                    </Cartao>
                    <Cartao className="p-4!">
                        <Rotulo>Lua</Rotulo>
                        <p className="mt-3 font-display text-lg leading-tight text-anil-escuro hyphens-manual sm:text-2xl sm:leading-none">{hifenizarLua(lua.nome)}</p>
                        <p className="numero mt-1.5 text-xs text-tinta-suave">{Math.round(lua.iluminacao * 100)}% iluminada</p>
                    </Cartao>
                </div>
                <p className="mt-3 text-sm text-tinta-suave">
                    Risco de alagamento em terra: <Selo tom={tomDoNivel(riscoAlagamento.nivel)}>{riscoAlagamento.nivel}</Selo>
                </p>
            </section>

            {/* TÁBUA */}
            <Secao
                sobretitulo="Tábua de marés"
                titulo="Preamar e baixa-mar, próximos 3 dias"
                descricao={<><strong className="text-tinta">Preamar</strong> é a maré cheia: o momento em que a água chega ao ponto mais alto. <strong className="text-tinta">Baixa-mar</strong> é a maré vazia, o ponto mais baixo. Na ilha, uma sucede a outra a cada 6 horas, mais ou menos, duas vezes por dia.</>}
            >
                <Cartao><TabuaMares dadosMar={historicoMaritimo} /></Cartao>
                <p className="mt-3 max-w-3xl text-sm text-tinta-suave">
                    {calibracaoAtiva(CALIBRACAO_MARE)
                        ? <>Estimativa calibrada com a {CALIBRACAO_MARE.referencia}: diferença média de {CALIBRACAO_MARE.erroMedioMinutos} min e {formatarNumero(CALIBRACAO_MARE.erroMedioAlturaM ?? 0, 2)} m.{NIVEL_MEDIO_TABUA !== null && <> Alturas acima do zero da carta, como na tábua (nível médio: {formatarNumero(NIVEL_MEDIO_TABUA, 2)} m).</>}</>
                        : <>Estimativa de um modelo oceânico, ainda sem calibração com a tábua oficial: a amplitude dentro da baía é maior. Alturas em relação ao nível médio do mar.</>}
                    {" "}Para navegar, use a <a href="https://www.marinha.mil.br/chm/tabuas-de-mare" target="_blank" rel="noopener noreferrer" className="font-semibold text-anil underline">tábua oficial da Marinha</a>.
                </p>
            </Secao>

            {/* SABER DO MAR */}
            <Secao sobretitulo="Saber do mar" titulo="Lua, travessias e defeso" className="bg-white/50 border-y border-linha">
                <div className="grid gap-4 md:grid-cols-3">
                    <Cartao destaque={lua.sizigia ? "atencao" : "anil"}>
                        <p className="font-semibold text-anil-escuro">{lua.sizigia ? "Maré de sizígia (maré grande)" : "Fora da sizígia (marés menores)"}</p>
                        <p className="mt-2 text-sm leading-relaxed">
                            {lua.sizigia
                                ? "Lua nova ou cheia: preamar mais alta e baixa-mar mais baixa. Correntes mais fortes na baía. Bom para despesca de curral e coleta no mangue na baixa-mar."
                                : "Longe da lua nova e da lua cheia: menos diferença entre preamar e baixa-mar e correntes mais fracas. A menor amplitude vem nos quartos crescente e minguante."}
                        </p>
                        <p className="mt-3 text-xs text-tinta-suave">Lua cheia {formatarDia(lua.proximaCheia)} · Lua nova {formatarDia(lua.proximaNova)}</p>
                    </Cartao>
                    <Cartao>
                        <p className="font-semibold text-anil-escuro">Travessias na baía</p>
                        <p className="mt-2 text-sm leading-relaxed">
                            Ferry-boat e lanchas para Alcântara e Cujupe dependem da maré. Use a tábua como referência e confirme os horários com a operadora.
                            Com vento forte ou maré grande, a travessia fica mais agitada.
                        </p>
                    </Cartao>
                    <Cartao destaque={periodoAndada && lua.sizigia ? "atencao" : undefined}>
                        <p className="font-semibold text-anil-escuro">Andada do caranguejo-uçá</p>
                        <p className="mt-2 text-sm leading-relaxed">
                            {periodoAndada
                                ? lua.sizigia
                                    ? "Época de andada e perto de lua cheia ou nova: é provável que a captura esteja proibida nestes dias."
                                    : "Época de andada (fevereiro a abril no Maranhão). A captura fica proibida em alguns dias perto das luas cheia e nova."
                                : "Fora da época de andada, que no Maranhão vai de fevereiro a abril."}
                        </p>
                        {femeasProibidas && (
                            <p className="mt-2 text-sm leading-relaxed">Até 31 de maio, a captura de fêmeas é proibida o tempo todo.</p>
                        )}
                        <p className="mt-3 text-xs text-tinta-suave">As datas exatas saem todo ano em portaria federal. Confirme com o IBAMA ou a colônia de pescadores.</p>
                    </Cartao>
                </div>
                <p className="mt-6 max-w-3xl text-sm text-tinta-suave">
                    Os limites usados aqui são estimativas baseadas em vento, ondas e modelo de marés. Confira sempre as condições reais antes de sair.
                    Avisos oficiais de mau tempo: Capitania dos Portos do Maranhão.
                </p>
            </Secao>
        </>
    );
}
