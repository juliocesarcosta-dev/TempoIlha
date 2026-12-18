import type { Metadata } from 'next';
import CabecalhoSimples from '@/componentes/layout/CabecalhoSimples';
import Rodape from '@/componentes/layout/Rodape';
import PainelParceiros from '@/componentes/parceiros/PainelParceiros';

export const metadata: Metadata = {
    title: 'Painel de parceiros · Tempo Ilha',
    description: 'Mapa e resumo por bairro dos relatos de alagamento enviados por moradores da Ilha do Maranhão, para Defesa Civil e imprensa.',
};

export default function PaginaParceiros() {
    return (
        <>
            <CabecalhoSimples titulo="Painel de parceiros" />
            <main className="flex-1">
                <PainelParceiros />
            </main>
            <Rodape />
        </>
    );
}
