
/**
 * Envio de mensagens pela WhatsApp Cloud API (Meta).
 * Variáveis de ambiente (veja .env.example):
 *  - WHATSAPP_TOKEN        token de acesso permanente do app na Meta
 *  - WHATSAPP_PHONE_ID     ID do número de telefone do WhatsApp Business
 *  - WHATSAPP_TEMPLATE     nome do template aprovado (obrigatório para iniciar conversa;
 *                          o template deve ter UMA variável no corpo: {{1}} = texto do alerta)
 *  - WHATSAPP_TEMPLATE_LANG idioma do template (padrão pt_BR)
 */
export function whatsappConfigurado(): boolean {
    return !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);
}

export async function enviarWhatsApp(telefone: string, texto: string): Promise<{ ok: boolean; erro?: string }> {
    if (!whatsappConfigurado()) return { ok: false, erro: 'WhatsApp não configurado' };

    const versao = process.env.WHATSAPP_API_VERSION || 'v21.0';
    const url = `https://graph.facebook.com/${versao}/${process.env.WHATSAPP_PHONE_ID}/messages`;
    const template = process.env.WHATSAPP_TEMPLATE;

    // Templates não aceitam quebras de linha nas variáveis
    const corpo = template
        ? {
            messaging_product: 'whatsapp',
            to: telefone,
            type: 'template',
            template: {
                name: template,
                language: { code: process.env.WHATSAPP_TEMPLATE_LANG || 'pt_BR' },
                components: [{ type: 'body', parameters: [{ type: 'text', text: texto.replace(/\n+/g, ' ').slice(0, 1000) }] }],
            },
        }
        : { messaging_product: 'whatsapp', to: telefone, type: 'text', text: { body: texto } };

    try {
        const resposta = await fetch(url, {
            method: 'POST',
            headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(corpo),
        });
        if (!resposta.ok) return { ok: false, erro: `HTTP ${resposta.status}: ${(await resposta.text()).slice(0, 200)}` };
        return { ok: true };
    } catch (erro) {
        return { ok: false, erro: String(erro) };
    }
}

/** Aceita "(98) 99999-0000", "98999990000" ou "+55 98 99999-0000" e devolve "5598999990000". */
export function normalizarTelefone(entrada: unknown): string | null {
    if (typeof entrada !== 'string') return null;
    let digitos = entrada.replace(/\D/g, '');
    if (digitos.length === 10 || digitos.length === 11) digitos = `55${digitos}`;
    return /^55\d{10,11}$/.test(digitos) ? digitos : null;
}
