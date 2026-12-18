'use client';

// Página inicial. Só junta as peças:
//   hooks/        → buscam os dados e fazem as análises
//   componentes/  → desenham cada parte da tela
// Veja componentes/README.md para o mapa de onde fica cada coisa.

import { useState } from 'react';

import Cabecalho, { Aba } from '@/componentes/layout/Cabecalho';
import Rodape from '@/componentes/layout/Rodape';
import Abertura from '@/componentes/inicio/Abertura';
import ParaVoce from '@/componentes/para-voce/ParaVoce';
import ParaPescadores from '@/componentes/pesca/ParaPescadores';

import { useLocalizacao } from '@/hooks/useLocalizacao';
import { useDadosDoLocal } from '@/hooks/useDadosDoLocal';
import { useRelatos } from '@/hooks/useRelatos';
import { useAnalises } from '@/hooks/useAnalises';

export default function PaginaInicial() {
    const [aba, setAba] = useState<Aba>("geral");

    const localizacao = useLocalizacao();
    const dados = useDadosDoLocal(localizacao.latitude, localizacao.longitude);
    const vizinhanca = useRelatos();
    const analises = useAnalises(dados, vizinhanca.relatos, vizinhanca.momento);

    const situacao = localizacao.falha && !localizacao.temLocalizacao ? "sem-localizacao"
        : !localizacao.temLocalizacao ? "buscando"
        : dados.carregando ? "carregando"
        : "pronto";
    const local = [dados.bairro, dados.municipio].filter(Boolean).join(", ");

    return (
        <>
            <Cabecalho abaAtiva={aba} setAbaAtiva={setAba} local={local} />

            <main className="flex-1">
                {aba === "geral" && (
                    <>
                        <Abertura
                            situacao={situacao}
                            motivoFalha={localizacao.falha}
                            local={local || "sua região"}
                            temperatura={dados.climaAtual.Temperatura}
                            sensacao={dados.climaAtual["Temperatura Aparente"]}
                            chuvaAgora={dados.climaAtual.Chuva}
                            nivelRisco={analises.riscoAlagamento.nivel}
                            aoPedirLocalizacao={localizacao.tentarDeNovo}
                        />
                        <ParaVoce localizacao={localizacao} dados={dados} analises={analises} vizinhanca={vizinhanca} />
                    </>
                )}

                {aba === "pescador" && <ParaPescadores dados={dados} analises={analises} />}
            </main>

            <Rodape />
        </>
    );
}
