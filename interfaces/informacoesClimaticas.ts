/** Condições atuais devolvidas por getInformacoesClimaticasAtuais (services/clima.ts). */
export interface InformacoesClimaticas {
    Temperatura?: number;
    Umidade?: number;
    Precipitação?: number;
    Chuva?: number;
    "Velocidade do vento"?: number;
    "Temperatura Aparente"?: number;
    "Índice UV"?: number;
}

/** Série horária do Open-Meteo usada nos gráficos e no risco (services/clima.ts → getHistoricoClimatico). */
export interface HistoricoClimatico {
    hourly?: {
        time: string[];
        temperature_2m?: (number | null)[];
        relative_humidity_2m?: (number | null)[];
        rain?: (number | null)[];
        apparent_temperature?: (number | null)[];
        precipitation_probability?: (number | null)[];
        wind_speed_10m?: (number | null)[];
        uv_index?: (number | null)[];
    };
}
