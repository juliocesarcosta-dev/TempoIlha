
// Cálculo astronômico aproximado da fase da Lua (precisão de algumas horas, suficiente para marés).
const MES_SINODICO = 29.530588853;
// Lua nova de referência: 6 de janeiro de 2000, 18:14 UTC
const LUA_NOVA_REFERENCIA = Date.UTC(2000, 0, 6, 18, 14);
const DIA_MS = 86400000;

export interface FaseLua {
    nome: string;
    idade: number;          // dias desde a última lua nova
    iluminacao: number;     // 0 a 1
    sizigia: boolean;       // perto de lua nova ou cheia → marés mais altas e mais baixas
    proximaCheia: Date;
    proximaNova: Date;
}

export function faseDaLua(data: Date = new Date()): FaseLua {
    const dias = (data.getTime() - LUA_NOVA_REFERENCIA) / DIA_MS;
    const idade = ((dias % MES_SINODICO) + MES_SINODICO) % MES_SINODICO;
    const iluminacao = (1 - Math.cos((2 * Math.PI * idade) / MES_SINODICO)) / 2;

    const oitavo = MES_SINODICO / 8;
    const nomes = ["Lua Nova", "Lua Crescente", "Quarto Crescente", "Crescente Gibosa", "Lua Cheia", "Minguante Gibosa", "Quarto Minguante", "Lua Minguante"];
    const nome = nomes[Math.floor((idade + oitavo / 2) / oitavo) % 8];

    // A maré de sizígia acontece de ~1 dia antes até ~2 dias depois da lua nova/cheia
    const metade = MES_SINODICO / 2;
    const depoisDaSizigia = idade < metade ? idade : idade - metade;
    const sizigia = depoisDaSizigia <= 2.5 || depoisDaSizigia >= metade - 1;

    const diasAteCheia = ((metade - idade) + MES_SINODICO) % MES_SINODICO;
    const diasAteNova = MES_SINODICO - idade;

    return {
        nome,
        idade,
        iluminacao,
        sizigia,
        proximaCheia: new Date(data.getTime() + diasAteCheia * DIA_MS),
        proximaNova: new Date(data.getTime() + diasAteNova * DIA_MS),
    };
}
