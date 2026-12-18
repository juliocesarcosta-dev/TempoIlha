import PainelGraficos from '@/componentes/graficos/Grafico';
import MapaTermico from '@/componentes/graficos/MapaTermico';
import { Secao } from '@/componentes/base/ui';
import { HistoricoClimatico } from '@/interfaces/informacoesClimaticas';

/** "Próximas 24 horas": gráficos por variável e a faixa de temperatura hora a hora. */
export default function SecaoPrevisao({ clima }: { clima: HistoricoClimatico }) {
    return (
        <Secao id="previsao" sobretitulo="Próximas 24 horas" titulo="Previsão hora a hora" className="bg-white/50 border-y border-linha">
            <div className="space-y-4">
                <PainelGraficos dados={clima} />
                <MapaTermico dados={clima} tipo="temperature_2m" />
            </div>
        </Secao>
    );
}
