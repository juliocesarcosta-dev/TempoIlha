import CompartilharSituacao from './CompartilharSituacao';
import RelatosMoradores from './RelatosMoradores';
import { Cartao, Rotulo, Secao, tomDoNivel } from '@/componentes/base/ui';
import { Localizacao } from '@/hooks/useLocalizacao';
import { DadosDoLocal } from '@/hooks/useDadosDoLocal';
import { Analises } from '@/hooks/useAnalises';
import { RelatosDaVizinhanca } from '@/hooks/useRelatos';
import { estadoDaMare, mensagemAlerta, proximosExtremosRefinados } from '@/utils/analises';
import { formatarComSinal, formatarDataHora, formatarNumero } from '@/utils/utilidades';

interface SecaoBairroProps {
    localizacao: Localizacao;
    dados: DadosDoLocal;
    analises: Analises;
    vizinhanca: RelatosDaVizinhanca;
}

/** "Seu bairro": risco de alagamento explicado, compartilhar a situação e relatos dos vizinhos. */
export default function SecaoBairro({ localizacao, dados, analises, vizinhanca }: SecaoBairroProps) {
    const { carregando, bairro, municipio, mar } = dados;
    const { riscoAlagamento, alertaSizigia } = analises;

    const mare = estadoDaMare(mar.hourly?.time, mar.hourly?.sea_level_height_msl);
    const proximaPreamar = proximosExtremosRefinados(mar.hourly?.time, mar.hourly?.sea_level_height_msl, 24).find(e => e.tipo === "Preamar");
    const local = bairro ? `${bairro}${municipio ? `, ${municipio}` : ""}` : (municipio || "Ilha do Maranhão");

    return (
        <Secao
            id="bairro"
            sobretitulo="Seu bairro"
            titulo={carregando ? "Localizando seu bairro…" : (bairro || "Bairro não identificado")}
            descricao="Chuva, maré, altura do terreno e o que os vizinhos estão relatando, juntos numa estimativa só."
            className="bg-white/50 border-y border-linha"
        >
            {(alertaSizigia.ativo || riscoAlagamento.nivel === "Alto") && (
                <div role="alert" className="mb-4 rounded-2xl bg-anil-escuro p-4 text-sm text-cal">
                    <strong className="font-semibold">Atenção. </strong>
                    {alertaSizigia.ativo ? alertaSizigia.mensagem : "Risco alto de alagamento agora. Evite áreas baixas e canais."}
                </div>
            )}

            <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
                <Cartao destaque={tomDoNivel(riscoAlagamento.nivel)}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <Rotulo>Risco de alagamento</Rotulo>
                            <p className="mt-2 font-display text-5xl text-anil-escuro">{riscoAlagamento.nivel}</p>
                        </div>
                        <div className="numero text-right text-sm text-tinta-suave">
                            <p>Pontuação <strong className="text-tinta">{riscoAlagamento.pontuacao.toLocaleString("pt-BR")}</strong></p>
                            <p>Fator do local <strong className="text-tinta">×{riscoAlagamento.fatorLocal.toLocaleString("pt-BR")}</strong></p>
                        </div>
                    </div>

                    <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-linha pt-5 sm:grid-cols-4">
                        <div><dt className="text-xs text-tinta-suave">Chuva 1 h</dt><dd className="numero mt-1 font-semibold">{formatarNumero(riscoAlagamento.chuvaUltimaHora)} mm</dd></div>
                        <div><dt className="text-xs text-tinta-suave">Chuva 6 h</dt><dd className="numero mt-1 font-semibold">{formatarNumero(riscoAlagamento.chuvaAcumulada6h)} mm</dd></div>
                        <div><dt className="text-xs text-tinta-suave">Próximas 3 h</dt><dd className="numero mt-1 font-semibold">{formatarNumero(riscoAlagamento.chuvaPrevista3h)} mm</dd></div>
                        <div>
                            <dt className="text-xs text-tinta-suave">Maré</dt>
                            <dd className="numero mt-1 font-semibold">{mare.atual === null ? "—" : `${formatarComSinal(mare.atual)} m, ${mare.estado}`}</dd>
                        </div>
                    </dl>

                    {riscoAlagamento.motivos.length > 0 && (
                        <ul className="mt-5 divide-y divide-linha text-sm">
                            {riscoAlagamento.motivos.map(m => <li key={m} className="py-1.5">{m}</li>)}
                        </ul>
                    )}

                    <p className="mt-5 text-sm text-tinta-suave">
                        {proximaPreamar && <>Próxima preamar: <strong className="text-tinta">{formatarDataHora(proximaPreamar.horario).toLowerCase()}</strong>. </>}
                        {!alertaSizigia.ativo && alertaSizigia.mensagem}
                    </p>
                    <p className="mt-4 border-t border-linha pt-4 text-xs text-tinta-suave">
                        Estimativa do Tempo Ilha, não é alerta oficial. Emergência: <strong className="text-tinta">199</strong> (Defesa Civil) ou <strong className="text-tinta">193</strong> (Bombeiros).
                    </p>
                </Cartao>

                <CompartilharSituacao mensagem={mensagemAlerta(local, riscoAlagamento, alertaSizigia)} />
            </div>

            <div className="mt-4">
                <RelatosMoradores
                    bairro={bairro}
                    municipio={municipio}
                    // Sem a localização real não dá para relatar: o relato ficaria no Centro, e não onde a pessoa está
                    latitude={localizacao.aproximada ? 0 : localizacao.latitude}
                    longitude={localizacao.aproximada ? 0 : localizacao.longitude}
                    vizinhanca={vizinhanca}
                />
            </div>
        </Secao>
    );
}
