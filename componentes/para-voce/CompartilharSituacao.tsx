'use client';

/** Mandar a situação do bairro pelo WhatsApp (só abre o app com o texto pronto; nada é guardado) e onde receber alertas oficiais. */
export default function CompartilharSituacao({ mensagem }: { mensagem: string }) {
    return (
        <div className="flex flex-col rounded-2xl border border-linha bg-white/80 p-5 md:p-6">
            <p className="font-semibold text-anil-escuro">Avise quem está com você</p>
            <p className="mt-1 text-sm text-tinta-suave">Mande a situação do bairro para a família ou para quem está a caminho.</p>

            {/* Botão, e não link: bloqueadores de anúncio (listas "social") escondem links para wa.me. */}
            <button
                type="button"
                onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener,noreferrer")}
                className="mt-4 block w-full rounded-full border border-anil py-2.5 text-center text-sm font-semibold text-anil hover:bg-anil-claro"
            >
                Enviar a situação no WhatsApp
            </button>

            <div className="mt-6 border-t border-linha pt-5 text-sm">
                <p className="font-semibold text-anil-escuro">Alertas oficiais</p>
                <p className="mt-1 text-tinta-suave">
                    Para receber os avisos da Defesa Civil no celular, envie seu CEP por SMS para <strong className="text-tinta">40199</strong>.
                    Em emergência, ligue <strong className="text-tinta">199</strong> (Defesa Civil) ou <strong className="text-tinta">193</strong> (Bombeiros).
                </p>
            </div>
        </div>
    );
}
