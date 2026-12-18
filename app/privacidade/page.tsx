import type { Metadata } from 'next';
import Link from 'next/link';
import PaginaTexto from '@/componentes/layout/PaginaTexto';
import { ATUALIZACAO_TEXTOS_LEGAIS, RESPONSAVEL } from '@/lib/legal';

export const metadata: Metadata = {
    title: 'Política de privacidade · Tempo Ilha',
    description: 'Quais dados o Tempo Ilha usa, por quanto tempo guarda e como exercer seus direitos pela LGPD.',
};

const COLUNAS = ["Dado", "Para quê", "Por quanto tempo", "Base legal (LGPD)"];

/** Cada linha: dado, finalidade, prazo de guarda e base legal. */
const DADOS: [string, string, string, string][] = [
    ["Sua localização (GPS do aparelho)", "Buscar o clima, a maré e o bairro do lugar onde você está.", "Não é guardada pelo Tempo Ilha. Fica só no seu navegador enquanto a página está aberta.", "Consentimento, dado pelo próprio navegador (art. 7º, I)."],
    ["Relato de alagamento: tipo, bairro, município, referência opcional e local aproximado (~100 m)", "Avisar os vizinhos e calcular o risco do bairro.", "24 horas. Depois é apagado.", "Legítimo interesse e proteção da vida e da segurança física (art. 7º, IX e VII)."],
    ["Confirmação ou contestação de um relato", "Moderação pelos vizinhos: relatos contestados saem da página.", "Apagada junto com o relato (24 horas).", "Legítimo interesse (art. 7º, IX)."],
    ["Código derivado do endereço IP (hash, sem o IP)", "Limitar envios em excesso e impedir que alguém avalie o próprio relato.", "Junto com o relato ou a avaliação (24 horas).", "Legítimo interesse, para segurança do serviço (art. 7º, IX)."],
    ["Celular, bairro e local aproximado (~1 km) da inscrição de alertas", "Enviar alertas de alagamento pelo WhatsApp com a chuva do seu bairro.", "Até você sair da lista. O número é apagado na hora.", "Consentimento, marcado no formulário (art. 7º, I)."],
    ["Relatos que você avaliou (só neste aparelho)", "Mostrar o botão que você escolheu.", "Até você limpar os dados do navegador. Não sai do aparelho.", "Não é enviado ao Tempo Ilha."],
];

export default function Privacidade() {
    return (
        <PaginaTexto titulo="Política de privacidade" atualizadoEm={ATUALIZACAO_TEXTOS_LEGAIS}>
            <p>
                O Tempo Ilha mostra clima, marés e risco de alagamento na Ilha do Maranhão. Para isso, usa o mínimo de dados possível.
                Esta página explica o que é usado, por que, por quanto tempo e como você controla seus dados, conforme a
                Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018).
            </p>

            <h2>Quem é o responsável</h2>
            <p>
                O controlador dos dados é o responsável pelo projeto Tempo Ilha, {RESPONSAVEL.nome}. Para qualquer pedido sobre seus dados,
                fale pelo canal indicado em <a href={RESPONSAVEL.contato} target="_blank" rel="noopener noreferrer">{RESPONSAVEL.contato.replace('https://', '')}</a>.
            </p>

            <h2>O que usamos e por quanto tempo</h2>
            <table>
                <thead>
                    <tr>{COLUNAS.map(c => <th key={c}>{c}</th>)}</tr>
                </thead>
                <tbody>
                    {DADOS.map(linha => (
                        <tr key={linha[0]}>
                            {linha.map((celula, i) => <td key={COLUNAS[i]} data-rotulo={COLUNAS[i]}>{celula}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
            <p>
                Não pedimos nome, e-mail nem documento. Não usamos cookies de rastreamento, anúncios ou ferramentas de análise de audiência.
                Não escreva dados pessoais (seus ou de outras pessoas) no campo de referência do relato.
            </p>

            <h2>Com quem os dados são compartilhados</h2>
            <ul>
                <li><strong>Open-Meteo, BigDataCloud e OpenStreetMap (Nominatim)</strong>: recebem as coordenadas do seu aparelho, direto do seu navegador, para devolver clima, maré, município e bairro. Cada serviço tem sua própria política.</li>
                <li><strong>Supabase</strong>: banco de dados onde ficam os relatos e as inscrições, como operador. Os servidores podem ficar fora do Brasil (transferência internacional com as garantias do art. 33).</li>
                <li><strong>Meta (WhatsApp Cloud API)</strong>: recebe seu número e o texto do alerta só no momento do envio.</li>
                <li><strong>Hospedagem do site</strong>: registra acessos técnicos (como IP e horário) para manter o site no ar.</li>
                <li><strong>Público e parceiros</strong>: os relatos, sem nenhum dado pessoal, aparecem no site, no <Link href="/parceiros">painel de parceiros</Link> e na rota pública <code>/api/relatos</code>. Telefones nunca são mostrados nem compartilhados.</li>
            </ul>

            <h2>Seus direitos</h2>
            <p>
                Pela LGPD (art. 18), você pode pedir confirmação de que tratamos seus dados, acesso, correção, eliminação, informação sobre
                compartilhamento e revogar o consentimento. Na prática:
            </p>
            <ul>
                <li>Para sair dos alertas, use o botão <strong>Sair da lista</strong> com o mesmo número: a inscrição e o número são apagados na hora.</li>
                <li>Os relatos não são ligados a você (guardamos só um código do IP), então em geral não é possível localizar um relato específico seu. Eles somem sozinhos em 24 horas.</li>
                <li>Para outros pedidos, use o contato acima. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</li>
            </ul>

            <h2>Segurança</h2>
            <p>
                O banco de dados não pode ser acessado pelo navegador: só o servidor do Tempo Ilha lê e grava, depois de validar cada pedido.
                As coordenadas dos relatos são arredondadas antes de gravar, o IP é transformado em código, os envios têm limite por tempo e a
                conexão é sempre criptografada (HTTPS).
            </p>

            <h2>Crianças e adolescentes</h2>
            <p>A inscrição nos alertas por WhatsApp é para maiores de 18 anos ou com autorização de um responsável.</p>

            <h2>Mudanças nesta política</h2>
            <p>
                Se esta política mudar, a data no topo será atualizada. Mudanças que exijam novo consentimento serão avisadas antes.
                Veja também os <Link href="/termos">termos de uso</Link>.
            </p>
        </PaginaTexto>
    );
}
