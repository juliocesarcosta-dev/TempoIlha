'use client';

import { useState } from 'react';
import Link from 'next/link';
import { cancelarAlertas, inscreverAlertas } from '@/services/relatos';

interface AlertasWhatsAppProps {
    bairro: string;
    /** ponto de quem se inscreve: o servidor guarda com ~1 km de precisão para buscar a chuva dali */
    latitude: number;
    longitude: number;
    mensagemCompartilhar: string;
}

/** Compartilhar a situação no WhatsApp e se inscrever nos alertas do bairro. */
export default function AlertasWhatsApp({ bairro, latitude, longitude, mensagemCompartilhar }: AlertasWhatsAppProps) {
    const [telefone, setTelefone] = useState("");
    const [consentimento, setConsentimento] = useState(false);
    const [enviando, setEnviando] = useState(false);
    const [retorno, setRetorno] = useState<{ ok: boolean; texto: string } | null>(null);

    async function inscrever() {
        setEnviando(true);
        const r = await inscreverAlertas({ telefone, bairro, consentimento, ...(latitude && longitude ? { latitude, longitude } : {}) });
        setEnviando(false);
        setRetorno(r.ok ? { ok: true, texto: `Pronto! Você receberá alertas de alagamento para ${bairro}.` } : { ok: false, texto: r.erro });
    }

    async function cancelar() {
        setEnviando(true);
        const r = await cancelarAlertas(telefone);
        setEnviando(false);
        setRetorno(r.ok ? { ok: true, texto: "Inscrição cancelada e número apagado." } : { ok: false, texto: r.erro });
    }

    return (
        <div className="rounded-2xl border border-linha bg-white/80 p-5 md:p-6">
            <p className="font-semibold text-anil-escuro">Avisos pelo WhatsApp</p>
            <p className="mt-1 text-sm text-tinta-suave">Mande a situação para a família ou receba um aviso quando o risco no bairro subir.</p>

            <a
                href={`https://wa.me/?text=${encodeURIComponent(mensagemCompartilhar)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 mb-6 block w-full rounded-full border border-anil py-2.5 text-center text-sm font-semibold text-anil hover:bg-anil-claro"
            >
                Enviar a situação no WhatsApp
            </a>

            <label className="text-sm font-medium" htmlFor="telefone-alerta">Receber alertas de {bairro || "seu bairro"}</label>
            <input
                id="telefone-alerta"
                value={telefone}
                onChange={e => setTelefone(e.target.value)}
                inputMode="tel"
                placeholder="(98) 99999-0000"
                className="mt-1.5 mb-3 w-full rounded-xl border border-linha bg-white px-3 py-2.5 text-sm"
            />
            <label className="mb-4 flex items-start gap-2 text-xs text-tinta-suave">
                <input type="checkbox" checked={consentimento} onChange={e => setConsentimento(e.target.checked)} className="mt-0.5 accent-anil" />
                <span>
                    Autorizo guardar meu número, bairro e local aproximado (~1 km) somente para envio de alertas de risco. Posso cancelar a qualquer momento, e o número é apagado.{" "}
                    <Link href="/privacidade" className="font-semibold text-anil underline">Política de privacidade</Link> e <Link href="/termos" className="font-semibold text-anil underline">termos de uso</Link>.
                </span>
            </label>
            <div className="flex gap-2">
                <button onClick={inscrever} disabled={enviando || !telefone || !bairro} className="flex-1 rounded-full bg-anil py-2.5 text-sm font-semibold text-cal hover:bg-anil-escuro disabled:opacity-50">
                    Quero receber
                </button>
                <button onClick={cancelar} disabled={enviando || !telefone} className="rounded-full border border-linha px-4 py-2.5 text-sm text-tinta-suave hover:border-anil disabled:opacity-50">
                    Sair da lista
                </button>
            </div>
            {retorno && <p role="status" className={`mt-3 text-sm ${retorno.ok ? "text-anil" : "font-semibold text-anil-escuro"}`}>{retorno.texto}</p>}
        </div>
    );
}
