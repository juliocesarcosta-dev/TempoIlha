'use client';

import SecaoAgora from './SecaoAgora';
import SecaoBairro from './SecaoBairro';
import SecaoPraias from './SecaoPraias';
import SecaoPrevisao from './SecaoPrevisao';
import Galeria from '@/componentes/inicio/Galeria';
import { Localizacao } from '@/hooks/useLocalizacao';
import { DadosDoLocal } from '@/hooks/useDadosDoLocal';
import { Analises } from '@/hooks/useAnalises';
import { RelatosDaVizinhanca } from '@/hooks/useRelatos';

export interface ParaVoceProps {
    localizacao: Localizacao;
    dados: DadosDoLocal;
    analises: Analises;
    vizinhanca: RelatosDaVizinhanca;
}

/** Aba "Para você": as seções aparecem nesta ordem na página. */
export default function ParaVoce({ localizacao, dados, analises, vizinhanca }: ParaVoceProps) {
    return (
        <>
            <SecaoAgora dados={dados} />
            <SecaoBairro localizacao={localizacao} dados={dados} analises={analises} vizinhanca={vizinhanca} />
            <SecaoPraias localizacao={localizacao} mar={dados.mar} melhorHoraPraia={analises.melhorHoraPraia} />
            <SecaoPrevisao clima={dados.clima} />
            <Galeria />
        </>
    );
}
