/** Validação da entrada das rotas /api: tudo que chega do navegador passa por aqui. */

// Caixa aproximada da Ilha do Maranhão (São Luís, São José de Ribamar, Paço do Lumiar, Raposa)
export const ILHA = { latMin: -2.85, latMax: -2.35, lonMin: -44.45, lonMax: -43.95 };

export function dentroDaIlha(latitude: number, longitude: number): boolean {
    return latitude >= ILHA.latMin && latitude <= ILHA.latMax && longitude >= ILHA.lonMin && longitude <= ILHA.lonMax;
}

/** Texto curto e sem marcação: remove < >, junta espaços e corta no tamanho máximo. */
export function limparTexto(texto: unknown, max: number): string {
    return typeof texto === 'string' ? texto.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

export function arredondar(valor: number, casas: number): number {
    const f = 10 ** casas;
    return Math.round(valor * f) / f;
}

/** Lê o corpo JSON; devolve null se não for um objeto válido. */
export async function lerCorpo(request: Request): Promise<Record<string, unknown> | null> {
    try {
        const corpo = await request.json();
        return corpo && typeof corpo === 'object' && !Array.isArray(corpo) ? corpo : null;
    } catch {
        return null;
    }
}

export const erro = (mensagem: string, status: number) => Response.json({ erro: mensagem }, { status });
