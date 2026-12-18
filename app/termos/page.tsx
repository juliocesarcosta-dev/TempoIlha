import type { Metadata } from 'next';
import Link from 'next/link';
import PaginaTexto from '@/componentes/layout/PaginaTexto';
import { ATUALIZACAO_TEXTOS_LEGAIS, RESPONSAVEL } from '@/lib/legal';

export const metadata: Metadata = {
    title: 'Termos de uso · Tempo Ilha',
    description: 'Regras de uso do Tempo Ilha, dos relatos de moradores e dos alertas por WhatsApp.',
};

export default function Termos() {
    return (
        <PaginaTexto titulo="Termos de uso" atualizadoEm={ATUALIZACAO_TEXTOS_LEGAIS}>
            <p>
                Ao usar o Tempo Ilha você concorda com estes termos. Se não concordar, não use o serviço. O uso é gratuito.
            </p>

            <h2>1. O que é o Tempo Ilha</h2>
            <p>
                Uma plataforma que junta dados públicos de clima e maré, a altura do terreno e relatos de moradores para estimar o risco de
                alagamento e as condições de praia e pesca na Ilha do Maranhão (São Luís, São José de Ribamar, Paço do Lumiar e Raposa).
            </p>

            <h2>2. Não é alerta oficial</h2>
            <p>
                As informações são <strong>estimativas</strong> feitas por modelos e podem errar. Elas não substituem os avisos da Defesa Civil,
                do INMET, do Cemaden ou da Marinha. Não tome decisões de segurança só com base no Tempo Ilha.
                Em emergência, ligue <strong>199</strong> (Defesa Civil) ou <strong>193</strong> (Bombeiros). Para alertas oficiais por SMS,
                envie seu CEP para <strong>40199</strong>.
            </p>

            <h2>3. Relatos de moradores</h2>
            <ul>
                <li>Relate só o que você está vendo, no lugar onde está.</li>
                <li>É proibido enviar relatos falsos, usar o campo de referência para ofensas, propaganda ou dados pessoais, e automatizar envios ou votos.</li>
                <li>Os vizinhos podem confirmar ou contestar um relato. Relatos contestados por várias pessoas saem da página. O Tempo Ilha pode remover qualquer relato que viole estes termos.</li>
                <li>Ao enviar, você permite que o relato (sem dados pessoais) seja exibido no site, no <Link href="/parceiros">painel de parceiros</Link> e na rota pública <code>/api/relatos</code>, inclusive para uso pela Defesa Civil e pela imprensa.</li>
            </ul>

            <h2>4. Alertas por WhatsApp</h2>
            <ul>
                <li>A inscrição é voluntária, gratuita e pode ser cancelada a qualquer momento no próprio site.</li>
                <li>Use só um número que seja seu ou que você tenha autorização para cadastrar.</li>
                <li>O envio depende da plataforma do WhatsApp (Meta) e da sua conexão. Não garantimos que todo alerta chegue nem que chegue a tempo.</li>
                <li>Cada número recebe no máximo um alerta a cada 6 horas.</li>
            </ul>

            <h2>5. Disponibilidade</h2>
            <p>
                O serviço pode ficar fora do ar, mudar ou ser encerrado, por exemplo quando uma fonte de dados externa falhar.
                Na medida permitida pela lei, o Tempo Ilha não responde por danos decorrentes do uso das estimativas, de falhas de terceiros
                ou da indisponibilidade do serviço.
            </p>

            <h2>6. Propriedade intelectual</h2>
            <p>
                © Tempo Ilha. Todos os direitos reservados sobre o nome, a identidade visual, os textos e o código. As fotografias pertencem aos seus
                autores e seguem as licenças indicadas nos créditos. Os dados de clima e maré são do Open-Meteo (CC BY 4.0), e os de bairros e
                praias, do OpenStreetMap (ODbL).
            </p>

            <h2>7. Privacidade</h2>
            <p>O uso dos seus dados está descrito na <Link href="/privacidade">política de privacidade</Link>.</p>

            <h2>8. Lei aplicável e contato</h2>
            <p>
                Estes termos seguem as leis brasileiras, incluindo o Código de Defesa do Consumidor e a LGPD. Dúvidas e pedidos:{" "}
                <a href={RESPONSAVEL.contato} target="_blank" rel="noopener noreferrer">{RESPONSAVEL.contato.replace('https://', '')}</a>.
            </p>
        </PaginaTexto>
    );
}
