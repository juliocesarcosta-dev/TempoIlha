
export interface QualidadeAr {
    aqi: number | null;
    pm2_5: number | null;
    pm10: number | null;
}

/** Qualidade do ar (modelo CAMS) pela API do Open-Meteo. Útil na época de queimadas. */
export async function getQualidadeAr(latitude: number, longitude: number): Promise<QualidadeAr> {
    const vazio = { aqi: null, pm2_5: null, pm10: null };
    if (!latitude || !longitude) return vazio;
    const URL = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi,pm2_5,pm10&timezone=GMT`;
    try {
        const resposta = await fetch(URL);
        if (!resposta.ok) throw new Error("Falha ao buscar qualidade do ar");
        const dados = await resposta.json();
        return { aqi: dados.current?.us_aqi ?? null, pm2_5: dados.current?.pm2_5 ?? null, pm10: dados.current?.pm10 ?? null };
    } catch (erro) {
        console.log(erro);
        return vazio;
    }
}
