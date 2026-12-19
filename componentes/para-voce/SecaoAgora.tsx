import PrevisaoDias from './PrevisaoDias';
import { Cartao, Rotulo, Secao, Selo, tomDoNivel, Valor } from '@/componentes/base/ui';
import { DadosDoLocal } from '@/hooks/useDadosDoLocal';
import { classificarUV } from '@/services/clima';
import { classificarQualidadeAr, classificarSensacaoTermica } from '@/utils/analises';

/** "Agora": condições do momento, calor, qualidade do ar, sol e os próximos 7 dias. */
export default function SecaoAgora({ dados }: { dados: DadosDoLocal }) {
    const { carregando, municipio, climaAtual, ar: qualidadeAr, previsao, medias } = dados;
    const {
        Temperatura,
        Umidade,
        Chuva,
        "Velocidade do vento": velocidadeVento,
        "Temperatura Aparente": temperaturaAparente,
        "Índice UV": indiceUV,
    } = climaAtual;

    const uv = classificarUV(indiceUV ?? null);
    const calor = classificarSensacaoTermica(temperaturaAparente);
    const ar = classificarQualidadeAr(qualidadeAr.aqi);
    const mesAtual = new Date().toLocaleDateString('pt-BR', { month: 'long' });

    return (
        <Secao id="agora" sobretitulo="Agora" titulo={<>Como está o tempo em {carregando ? "…" : (municipio || "sua região")}</>} className="border-t border-linha">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                    { rotulo: "Temperatura", valor: Temperatura, unidade: "°C" },
                    { rotulo: "Sensação", valor: temperaturaAparente, unidade: "°C" },
                    { rotulo: "Umidade", valor: Umidade, unidade: "%" },
                    { rotulo: "Vento", valor: velocidadeVento, unidade: "km/h" },
                    { rotulo: "Chuva agora", valor: Chuva, unidade: "mm" },
                    { rotulo: "Índice UV", valor: indiceUV, unidade: "" },
                ].map(item => (
                    <Cartao key={item.rotulo} className="p-4!">
                        <Rotulo>{item.rotulo}</Rotulo>
                        <div className="mt-3"><Valor valor={item.valor} unidade={item.unidade} /></div>
                    </Cartao>
                ))}
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
                <Cartao destaque={tomDoNivel(calor.nivel)}>
                    <div className="flex items-center justify-between gap-3">
                        <Rotulo>Calor</Rotulo>
                        <Selo tom={tomDoNivel(calor.nivel)}>{calor.nivel}</Selo>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed">{calor.mensagem || "Aguardando dados."}</p>
                </Cartao>
                <Cartao destaque={tomDoNivel(ar.nivel)}>
                    <div className="flex items-center justify-between gap-3">
                        <Rotulo>Qualidade do ar</Rotulo>
                        <Selo tom={tomDoNivel(ar.nivel)}>{ar.nivel}</Selo>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed">{ar.mensagem || "Aguardando dados."}</p>
                    {qualidadeAr.aqi !== null && <p className="numero mt-2 text-xs text-tinta-suave">Índice {qualidadeAr.aqi} · PM2,5 {qualidadeAr.pm2_5?.toLocaleString("pt-BR") ?? "—"} µg/m³</p>}
                </Cartao>
                <Cartao destaque={tomDoNivel(uv.nivel)}>
                    <div className="flex items-center justify-between gap-3">
                        <Rotulo>Sol</Rotulo>
                        <Selo tom={tomDoNivel(uv.nivel)}>UV {uv.nivel.toLowerCase()}</Selo>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed">
                        {["Alto", "Muito Alto", "Extremo"].includes(uv.nivel) ? "Use protetor solar e evite o sol forte entre 10h e 16h." : "Exposição tranquila com proteção básica."}
                    </p>
                </Cartao>
            </div>

            <div className="mt-4">
                <PrevisaoDias previsao={previsao} />
            </div>

            {medias.temperaturaMedia !== null && (
                <p className="numero mt-4 text-sm text-tinta-suave">
                    Em {mesAtual}, a média dos últimos cinco anos é de {medias.temperaturaMedia.toLocaleString("pt-BR")}°C e {(medias.chuvaTotalMedia ?? 0).toLocaleString("pt-BR")} mm de chuva no mês.
                </p>
            )}
        </Secao>
    );
}
