/**
 * Fotografias da Ilha de Upaon-Açu (Wikimedia Commons, licenças livres), servidas de /public/fotos.
 * `pagina` aponta para o arquivo original e a licença.
 * Os créditos são exibidos junto às fotos e no rodapé, como pedem as licenças CC BY.
 */
export interface Foto {
    src: string;
    alt: string;
    legenda: string;
    autor: string;
    licenca: string;
    pagina: string;
}

export const FOTOS = {
    ruaPortugal: {
        src: "/fotos/rua-portugal.webp",
        alt: "Fachada coberta de azulejos azuis e brancos com três portas em arco na Rua Portugal",
        legenda: "Rua Portugal, Centro Histórico",
        autor: "Prburley",
        licenca: "CC BY 4.0",
        pagina: "https://commons.wikimedia.org/wiki/File:Rua_Portugal_S%C3%A3o_Lu%C3%ADs_Maranh%C3%A3o_2025-6049.jpg",
    },
    azulejo: {
        src: "/fotos/azulejo-couto-fernandes.webp",
        alt: "Detalhe de azulejos azul-cobalto com flores brancas",
        legenda: "Azulejos da Travessa Couto Fernandes",
        autor: "Prburley (recorte de Aristeas)",
        licenca: "CC BY 4.0",
        pagina: "https://commons.wikimedia.org/wiki/File:Travessa_Couto_Fernandes_60_Centro_S%C3%A3o_Lu%C3%ADs_2025-6016_(pcorr,_crop).jpg",
    },
    palacioPorDoSol: {
        src: "/fotos/por-do-sol-palacio-dos-leoes.webp",
        alt: "Pôr do sol sobre a baía em maré baixa, visto do Palácio dos Leões, com palmeiras em primeiro plano",
        legenda: "Pôr do sol na baía, do Palácio dos Leões",
        autor: "Gerda Arendt",
        licenca: "CC0",
        pagina: "https://commons.wikimedia.org/wiki/File:S%C3%A3o_Lu%C3%ADs,_Pal%C3%A1cio_dos_Le%C3%B5es,_sunset.jpg",
    },
    calhau: {
        src: "/fotos/praia-do-calhau.webp",
        alt: "Ondas na Praia do Calhau com prédios da orla ao fundo",
        legenda: "Praia do Calhau",
        autor: "Douglas Junior / MTur Destinos",
        licenca: "Domínio público",
        pagina: "https://commons.wikimedia.org/wiki/File:DouglasJunior_Praia_do_Calhau_S%C3%A3o_Luis_MA_(25992414547).jpg",
    },
    lagoaJansen: {
        src: "/fotos/lagoa-da-jansen.webp",
        alt: "Vista aérea da Lagoa da Jansen cercada de prédios e mangue",
        legenda: "Lagoa da Jansen",
        autor: "Douglas Junior / MTur Destinos",
        licenca: "Domínio público",
        pagina: "https://commons.wikimedia.org/wiki/File:DouglasJunior_lagoa_da_Jansen_S%C3%A3o_Luis_MA_(26994358828).jpg",
    },
    fonteRibeirao: {
        src: "/fotos/fonte-do-ribeirao.webp",
        alt: "Fonte do Ribeirão, construção colonial de pedra cercada pelo casario",
        legenda: "Fonte do Ribeirão (1796)",
        autor: "Ridiculopathy",
        licenca: "CC0",
        pagina: "https://commons.wikimedia.org/wiki/File:Ribeir%C3%A3o_Fountain_aka_Fonte_do_Ribeir%C3%A3o,_S%C3%A3o_Lu%C3%ADs,_Maranh%C3%A3o_01.jpg",
    },
} satisfies Record<string, Foto>;
