# Tempo Ilha — Documentação da plataforma

Versão 0.2 · dezembro de 2026 · Desenvolvido por [@juliocesarcosta-dev](https://github.com/juliocesarcosta-dev)

O Tempo Ilha é um site (instalável como app) que mostra chuva, maré e risco de alagamento por bairro na Ilha de Upaon-Açu: São Luís, São José de Ribamar, Paço do Lumiar e Raposa. Ele cruza a previsão do tempo com o nível do mar, a altitude do terreno e relatos de moradores, e avisa pelo WhatsApp quem pedir.

Os diagramas estão em [Mermaid](https://mermaid.js.org) e aparecem desenhados no GitHub e no VS Code. Os mesmos diagramas, já desenhados, estão em [docs/diagramas.html](diagramas.html).

## Sumário

1. [O problema](#1-o-problema)
2. [Público-alvo](#2-público-alvo)
3. [O que a plataforma faz](#3-o-que-a-plataforma-faz)
4. [Visão geral da arquitetura](#4-visão-geral-da-arquitetura)
5. [Como funciona: fluxos principais](#5-como-funciona-fluxos-principais)
6. [Regras de cálculo](#6-regras-de-cálculo)
7. [Banco de dados](#7-banco-de-dados)
8. [API interna](#8-api-interna)
9. [Fontes de dados externas](#9-fontes-de-dados-externas)
10. [Estrutura do código](#10-estrutura-do-código)
11. [Interface e identidade visual](#11-interface-e-identidade-visual)
12. [Privacidade e segurança](#12-privacidade-e-segurança)
13. [Instalação, configuração e deploy](#13-instalação-configuração-e-deploy)
14. [Testes, validação e calibração](#14-testes-validação-e-calibração)
15. [Limitações conhecidas](#15-limitações-conhecidas)
16. [Próximos passos](#16-próximos-passos)
17. [Créditos e direitos](#17-créditos-e-direitos)

---

## 1. O problema

Em São Luís a rua alaga quando a chuva forte coincide com a maré alta, principalmente na maré de sizígia (lua nova ou cheia). Com a maré cheia, a água da chuva não tem para onde escoar. Isso acontece todo ano e quase sempre nos mesmos bairros.

Os canais oficiais existem e são gratuitos: SMS 40199, Defesa Civil Alerta (cell broadcast), WhatsApp da Defesa Civil Nacional, avisos do INMET, tábuas de maré da Marinha. Mas cada um cobre um tema e uma escala:

| Serviço | Escala | Considera maré? | Recebe relatos? |
|---|---|---|---|
| SMS 40199 | CEP | Não | Não |
| Defesa Civil Alerta | Antena / área | Não | Não |
| INMET / Google Alertas | Vários municípios | Não | Não |
| Tábuas da Marinha | Estação de referência | Sim (astronômica) | Não |
| **Tempo Ilha** | **Bairro** | **Sim, cruzada com chuva e altitude** | **Sim** |

Pelo Censo 2022, São Luís tem 100 favelas e comunidades urbanas com mais de 358 mil moradores, e só 30,1% dos domicílios dessas áreas ficam em ruas com bueiro. A pesquisa completa, com fontes, está em [reports/Importância do TempoIlha e similares.md](../reports/Importância%20do%20TempoIlha%20e%20similares.md).

## 2. Público-alvo

| Público | O que precisa saber | Onde está no Tempo Ilha |
|---|---|---|
| **Moradores de bairros baixos** (Camboa, Liberdade, Coroadinho, Sá Viana, Anjo da Guarda, Vila Embratel…) | Se vai alagar na minha rua nas próximas horas | Risco de alagamento, relatos, alerta de sizígia, aviso no WhatsApp |
| **Quem se desloca pela cidade** (trabalhadores, estudantes, motoristas de app) | Se dá para sair agora ou esperar a chuva passar | Previsão hora a hora, relatos de rua intransitável |
| **Pescadores artesanais e marisqueiras** (Raposa, Ribamar, Vila Embratel, Anjo da Guarda) | Vento, ondas e horário de preamar e baixa-mar | Aba "Pesca e marés", tábua de 3 dias, fase da lua, aviso de defeso |
| **Quem faz travessia na baía** (ferry e lanchas para Alcântara e Cujupe) | Se o mar está agitado | Condição do mar, vento, maré |
| **Banhistas e turistas** | Qual praia e qual horário | 23 praias, melhor horário (maré baixa, de dia, sem chuva), link da balneabilidade |
| **Pessoas sensíveis ao calor e ao ar** (idosos, crianças, asmáticos) | Sensação térmica, UV e qualidade do ar | Cards de calor, sol e qualidade do ar |
| **Defesa Civil, imprensa, associações de moradores** (parceiros) | Onde as pessoas estão relatando alagamento | [Painel de parceiros](#páginas) em `/parceiros`: mapa, resumo por bairro, linha do tempo e CSV |

O Maranhão tem o maior número de pescadores profissionais do país (267.626 registrados em 2023, 56% mulheres), e a Raposa é uma das maiores colônias do estado.

## 3. O que a plataforma faz

### Aba "Para você"

- **Abertura**: temperatura, sensação, chuva agora e risco de alagamento do bairro onde a pessoa está.
- **Agora**: temperatura, sensação, umidade, vento, chuva e índice UV; cards de calor, qualidade do ar e sol; previsão de 7 dias com datas da cultura local (São João, Aniversário de São Luís, Natal, Réveillon); média histórica do mês.
- **Seu bairro**:
  - risco de alagamento (Baixo, Moderado ou Alto), com os fatores que pesaram;
  - maré atual e próxima preamar;
  - alerta de sizígia;
  - inscrição para avisos no WhatsApp;
  - relatos dos vizinhos, com os botões **Também vejo** e **Não está assim** (moderação pelos vizinhos).
- **Praias**: 23 praias agrupadas por município, a mais próxima já selecionada, melhor horário e link do boletim de balneabilidade da SEMA.
- **Previsão hora a hora**: um gráfico com seis variáveis para escolher (temperatura, sensação, umidade, chuva, chance de chuva, UV) e uma faixa térmica de 24 horas.
- **Galeria**: fotos da ilha com créditos.

### Aba "Pesca e marés"

- Condição geral do mar: Condições seguras, Atenção ou Não recomendado.
- Vento agora, ondas máximas em 24 h, maré agora (enchendo ou vazando) e fase da lua.
- Tábua de marés dos próximos 3 dias.
- Orientações: sizígia ou quadratura, travessias e andada do caranguejo-uçá (defeso).

### Páginas

| Endereço | Para quem | O que tem |
|---|---|---|
| `/` | todo mundo | As abas "Para você" e "Pesca e marés" |
| `/parceiros` | Defesa Civil, imprensa, associações | Mapa dos relatos (Leaflet + OpenStreetMap), filtros por período, tipo e confirmação, resumo por bairro, relatos por hora e exportação em CSV. Atualiza a cada 2 min. |
| `/privacidade` | todo mundo | Política de privacidade (LGPD): dados, finalidade, prazo, base legal e direitos |
| `/termos` | todo mundo | Termos de uso: não é alerta oficial, regras dos relatos e dos alertas |

### Fora da tela

- **Alertas por WhatsApp**: um agendador chama `/api/alertas/disparar`, que busca a chuva **no ponto de cada inscrição** (grade de ~2 km), recalcula o risco e envia mensagem a quem se inscreveu.
- **App instalável (PWA)**: manifesto, ícones e service worker, que abre a última versão mesmo sem internet.

## 4. Visão geral da arquitetura

### 4.1 Contexto

```mermaid
flowchart LR
    morador([Morador / pescador / banhista])
    cron([Agendador<br/>cron, Vercel Cron, GitHub Actions])

    subgraph TI[Tempo Ilha]
        web[Site Next.js<br/>navegador]
        api[Rotas /api<br/>servidor Next.js]
    end

    db[(Supabase<br/>Postgres)]
    om[Open-Meteo<br/>clima, mar, ar,<br/>altitude, histórico]
    geo[BigDataCloud +<br/>Nominatim/OSM<br/>município e bairro]
    wa[WhatsApp<br/>Cloud API]

    morador -- usa --> web
    web -- previsão e maré --> om
    web -- endereço --> geo
    web -- relatos e inscrições --> api
    cron -- a cada 30–60 min --> api
    api -- lê e grava --> db
    api -- chuva e maré --> om
    api -- envia alerta --> wa
    wa -- mensagem --> morador
```

Os dados públicos (clima, maré, geocodificação) são buscados **direto do navegador**. O servidor só entra no que precisa guardar ou proteger: relatos, inscrições e envio de alertas.

### 4.2 Componentes

```mermaid
flowchart LR
    subgraph NAV[Navegador]
        direction TB
        page[app/page.tsx<br/>só junta as peças]
        hooks[hooks/<br/>useLocalizacao · useDadosDoLocal<br/>useRelatos · useAnalises]
        ui[componentes/<br/>layout · inicio · para-voce<br/>pesca · graficos · parceiros]
        utils[utils/<br/>analises · moderacao · lua<br/>calibracaoMare · painel]
        svc[services/<br/>clima · mar · ar · usuario<br/>bairros · praia · relatos]
        page --> hooks
        page --> ui
        hooks --> svc
        hooks --> utils
    end

    subgraph SRV[Servidor Next.js]
        direction TB
        rotas[Rotas /api<br/>relatos · relatos/id/avaliacao<br/>alertas/inscricao · alertas/disparar]
        dados[lib/dados.ts]
        zap[lib/whatsapp.ts]
        rotas --> dados
        rotas --> zap
    end

    ext[APIs públicas<br/>Open-Meteo, BigDataCloud,<br/>Nominatim, tiles OSM]
    supa[(Supabase)]
    json[(JSON em data/<br/>desenvolvimento e testes)]
    meta[WhatsApp Cloud API]

    svc -- dados públicos --> ext
    svc -- relatos, votos e inscrições --> rotas
    rotas -- chuva por ponto e maré --> ext
    dados --> supa
    dados -. sem Supabase .-> json
    zap --> meta
```

A regra de dependência é de cima para baixo: `componentes` e `hooks` usam `services` e `utils`; `utils` não depende de nada do React nem da rede, por isso é a parte coberta por testes. O mesmo `utils/analises.ts` roda no navegador e nas rotas do servidor.

### 4.3 Tecnologias

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19 |
| Linguagem | TypeScript |
| Estilo | Tailwind CSS v4 com tokens próprios (`@theme` em `app/globals.css`) |
| Gráficos | Recharts 3 |
| Mapa (parceiros) | Leaflet 1.9 com tiles do OpenStreetMap |
| Testes | Vitest |
| Scripts | tsx (calibração da maré e validação do risco) |
| Banco | Supabase (Postgres) com `@supabase/supabase-js` |
| Mensagens | WhatsApp Cloud API (Meta) |
| Fontes | Fraunces (títulos) e Instrument Sans (texto), via `next/font` |
| App instalável | Web App Manifest + service worker |

## 5. Como funciona: fluxos principais

### 5.1 Abrir o site

```mermaid
sequenceDiagram
    autonumber
    actor P as Pessoa
    participant N as Navegador (page.tsx + hooks)
    participant G as GPS do aparelho
    participant API as /api/relatos
    participant OM as Open-Meteo
    participant GEO as BigDataCloud / Nominatim

    P->>N: abre o site
    N->>G: pede a localização
    N->>API: GET relatos das últimas 24 h
    API-->>N: lista de relatos
    alt permissão negada ou sem GPS
        G-->>N: erro
        N-->>P: "Não conseguimos sua localização" + botão tentar de novo
    else localização obtida
        G-->>N: latitude e longitude
        par busca em paralelo
            N->>GEO: município e bairro
            N->>OM: tempo atual, 4 dias hora a hora, 7 dias
            N->>OM: maré e ondas (ponto da baía)
            N->>OM: altitude, qualidade do ar, média de 5 anos
        end
        OM-->>N: dados
        GEO-->>N: endereço
        N->>N: calcula risco, sizígia, pesca, melhor hora de praia
        N-->>P: mostra a página
    end
    loop a cada 5 minutos
        N->>API: GET relatos
    end
```

Todas as horas vêm das APIs em UTC (`timezone=GMT`) e são convertidas para o fuso `America/Fortaleza` na hora de exibir. Assim, o "agora" do gráfico e da tábua de marés é sempre o horário real de São Luís.

### 5.2 Enviar um relato

```mermaid
sequenceDiagram
    autonumber
    actor P as Morador
    participant N as Navegador
    participant R as POST /api/relatos
    participant D as lib/dados.ts
    participant S as Supabase

    P->>N: escolhe "Rua alagada" e, se quiser, a rua
    N->>R: tipo, bairro, município, ponto, lat, lon
    R->>R: valida tipo, bairro e se o ponto está dentro da ilha
    R->>R: arredonda lat/lon para 3 casas (~100 m)
    R->>D: conta envios do hash do IP nos últimos 10 min
    D->>S: HEAD relatos?origem=eq.hash
    alt 5 ou mais
        R-->>N: 429 "Muitos relatos em pouco tempo"
    else dentro do limite
        D->>S: INSERT relato
        D->>S: DELETE relatos com mais de 24 h
        R-->>N: 201 relato criado
        N->>R: GET relatos (atualiza a lista)
    end
    Note over N: o relato entra no cálculo de risco do bairro por 3 h
```

### 5.3 Confirmar ou contestar um relato

```mermaid
sequenceDiagram
    autonumber
    actor V as Vizinho
    participant N as Navegador
    participant R as POST /api/relatos/id/avaliacao
    participant D as lib/dados.ts
    participant S as Supabase

    V->>N: "Também vejo" ou "Não está assim"
    N->>R: voto (confirma ou contesta)
    R->>D: conta votos do hash do IP nos últimos 10 min
    alt 30 ou mais
        R-->>N: 429
    else dentro do limite
        D->>S: origem do relato
        alt relato não existe (expirou)
            R-->>N: 404
        else é o próprio autor
            R-->>N: 403 "Você não pode avaliar o próprio relato"
        else outro morador
            D->>S: UPSERT avaliacoes_relatos (um voto por pessoa)
            D->>S: relato com a contagem de votos
            R-->>N: 200 relato com confirmações, contestações e situação
        end
    end
    Note over N: confirmado pesa mais no risco · contestado some da página e do painel
```

### 5.4 Inscrição e disparo de alertas no WhatsApp

```mermaid
sequenceDiagram
    autonumber
    actor P as Morador
    participant N as Navegador
    participant I as /api/alertas/inscricao
    participant C as Agendador
    participant A as /api/alertas/disparar
    participant S as Supabase
    participant OM as Open-Meteo
    participant W as WhatsApp Cloud API

    P->>N: informa celular e marca a autorização
    N->>I: POST telefone, bairro, consentimento, lat/lon
    I->>I: arredonda o ponto para 2 casas (~1 km)
    I->>S: UPSERT inscricoes_alertas
    I-->>N: 201

    C->>A: GET com Authorization: Bearer CRON_SECRET
    A->>S: inscrições + relatos das últimas 24 h
    A->>A: agrupa inscrições por célula de ~2 km
    A->>OM: chuva de todos os pontos numa consulta só
    A->>OM: altitude dos pontos e maré da baía
    loop cada ponto
        A->>A: sizígia com a chuva daquele ponto
        loop cada inscrito do ponto
            A->>A: risco do bairro (chuva local, maré, altitude, histórico, relatos)
            opt risco Alto ou alerta de sizígia
                A->>W: envia a mensagem
                W-->>P: "Risco ALTO de alagamento em ..."
            end
        end
    end
    A->>S: UPDATE ultimo_alerta dos que receberam
    A-->>C: resumo (sem telefones)

    P->>N: "Sair da lista"
    N->>I: DELETE telefone
    I->>S: DELETE inscrição
```

Inscrições só entram na verificação se não receberam alerta nas últimas 6 h. De onde vem a chuva de cada inscrição, em ordem de preferência (`utils/alertas.ts`):

1. do ponto salvo na inscrição;
2. da média dos relatos do mesmo bairro, para inscrições antigas sem ponto;
3. do centro da ilha, se não houver nenhuma pista.

Com `?simular=1`, ou sem as variáveis do WhatsApp configuradas, o disparo só devolve quem receberia e o texto da mensagem, sem enviar nada.

## 6. Regras de cálculo

Todas as regras ficam em `utils/analises.ts`, `utils/moderacao.ts` e `services/bairros.ts`. Pesos e limiares estão juntos em `PARAMETROS_RISCO` (`utils/analises.ts`), para a validação poder ajustá-los num lugar só. São estimativas que **não substituem** os alertas da Defesa Civil.

### 6.1 Risco de alagamento

```mermaid
flowchart TD
    A[Chuva hora a hora<br/>Open-Meteo] --> C1[Chuva da última hora × 2]
    A --> C2[Acumulado das últimas 6 h]
    A --> C3[Prevista nas próximas 3 h × 1,5]
    B[Nível do mar<br/>Open-Meteo Marine] --> M[Maior maré nas próximas 3 h<br/>acima do nível médio × 4]
    C1 & C2 & C3 --> CH[Componente chuva]
    CH --> Q{Chuva < 1?}
    M --> Q
    Q -- sim --> B1[base = chuva + maré × 0,25<br/>maré sozinha pesa pouco]
    Q -- não --> B2[base = chuva + maré]
    B1 & B2 --> P[pontuação = base × fator local]
    F[Fator local] --> P
    ALT[Altitude: menos de 5 m +0,5<br/>menos de 10 m +0,25 · mais de 25 m −0,2] --> F
    HIST[Bairro com histórico de alagamento +0,25] --> F
    REL[Relatos no bairro nas últimas 3 h<br/>confirmado +0,25 · sem confirmação +0,125<br/>até +0,5 · contestados não contam] --> F
    P --> N{pontuação}
    N -- até 7 --> Baixo
    N -- de 7 a 15 --> Moderado
    N -- acima de 15 --> Alto
```

Bairros com histórico (lista preliminar, a validar com a Defesa Civil): Camboa, Liberdade, Fé em Deus, Ilhinha, Coroadinho, Sá Viana, Anjo da Guarda e Vila Embratel.

Quando a maré está calibrada (seção 6.4), a altura entra no risco dividida pelo fator de amplitude. Os pesos foram definidos na escala do modelo, e assim a calibração muda os horários sem inflar a pontuação.

### 6.2 Alerta de sizígia

Para cada preamar das próximas 48 h, o sistema calcula a fase da lua (`utils/lua.ts`, pelo ciclo sinódico de 29,53 dias). O alerta acende se a preamar cai em lua nova ou cheia **e** a chuva prevista entre 2 h antes e 2 h depois dela soma 5 mm ou mais.

### 6.3 Condição de pesca e navegação

| Condição | Vento máximo (agora + 12 h) | Onda máxima (12 h) |
|---|---|---|
| Não recomendado | 40 km/h ou mais | 2,5 m ou mais |
| Atenção | 25 km/h ou mais | 1,5 m ou mais |
| Condições seguras | abaixo disso | abaixo disso |

### 6.4 Maré, tábua e praia

- **Preamar e baixa-mar**: máximos e mínimos locais da série horária de `sea_level_height_msl`. As alturas são relativas ao nível médio do mar, não ao zero da tábua da Marinha.
- **Calibração com a tábua da Marinha** (`utils/calibracaoMare.ts`, arquivo `lib/calibracao-mare.json`): desloca o horário do modelo em N minutos e multiplica a amplitude por um fator, mantendo a grade horária por interpolação. Sem calibração (o estado atual), o fator é 1 e o deslocamento é 0, e a aba de pesca avisa que a maré não está calibrada. Como gerar a calibração: seção 14.
- **Maré enchendo ou vazando**: compara a hora atual com a seguinte.
- **Melhor hora de praia**: primeira baixa-mar das próximas 72 h entre 7h e 17h, sem chuva (menos de 0,5 mm) uma hora antes, na hora e uma hora depois.

### 6.5 Calor e qualidade do ar

| Sensação térmica | Nível |
|---|---|
| 41 °C ou mais | Perigo |
| 32 a 40 °C | Cautela extrema |
| 27 a 31 °C | Cautela |
| abaixo de 27 °C | Confortável |

| Índice de qualidade do ar (US AQI) | Nível |
|---|---|
| até 50 | Boa |
| 51 a 100 | Moderada |
| 101 a 150 | Ruim para sensíveis |
| 151 a 200 | Ruim |
| acima de 200 | Muito ruim |

### 6.6 Moderação dos relatos

| Situação | Regra (`REGRAS_MODERACAO`) | Efeito |
|---|---|---|
| Novo | sem votos, ou empate | aparece; pesa 0,5 no risco |
| Confirmado | ao menos 1 confirmação e mais confirmações que contestações | aparece com o selo "Confirmado por N vizinhos"; pesa 1 no risco; aparece maior no mapa |
| Contestado | ao menos 3 contestações e mais contestações que confirmações | some da página, do painel e da API pública; não conta no risco nem nos alertas |

Cada pessoa (hash do IP) tem um voto por relato; votar de novo troca o voto. O autor não vota no próprio relato. Limite: 30 votos a cada 10 min por origem.

## 7. Banco de dados

O banco é o Supabase (Postgres). O esquema está em duas migrações, rodadas em ordem:

1. [20261218000000_tempo_ilha.sql](../supabase/migrations/20261218000000_tempo_ilha.sql): relatos e inscrições.
2. [20261218120000_moderacao_e_alertas_por_bairro.sql](../supabase/migrations/20261218120000_moderacao_e_alertas_por_bairro.sql): votos nos relatos e ponto aproximado das inscrições.

```mermaid
erDiagram
    RELATOS {
        uuid id PK "gen_random_uuid()"
        timestamptz criado_em "default now()"
        text tipo "alagamento | rua_intransitavel | agua_baixou"
        text bairro "1 a 60 caracteres"
        text municipio "até 60"
        text ponto "rua ou referência, opcional, até 80"
        numeric latitude "3 casas, entre -2.85 e -2.35"
        numeric longitude "3 casas, entre -44.45 e -43.95"
        text origem "hash SHA-256 do IP, nunca exibido"
    }
    AVALIACOES_RELATOS {
        uuid relato_id PK,FK "apagada junto com o relato"
        text origem PK "hash do IP de quem votou"
        smallint voto "+1 confirma · -1 contesta"
        timestamptz criado_em
    }
    INSCRICOES_ALERTAS {
        text telefone PK "55 + DDD + número"
        text bairro "1 a 60 caracteres"
        timestamptz criado_em
        timestamptz ultimo_alerta "controle de 6 h"
        numeric latitude "2 casas (~1 km), opcional"
        numeric longitude "2 casas (~1 km), opcional"
    }
    RELATOS ||--o{ AVALIACOES_RELATOS : "recebe votos"
```

Os votos dependem do relato (`on delete cascade`): quando o relato expira, os votos vão junto. A inscrição não tem ligação com relatos.

**Regras de acesso:**
- RLS (Row Level Security) está ligado nas três tabelas, **sem nenhuma política**. Os papéis `anon` e `authenticated` não têm permissão de leitura nem de escrita.
- Só o servidor acessa, com a chave `service_role`, depois de validar cada pedido nas rotas `/api`.
- Relatos com mais de 24 h são apagados a cada novo envio.

Sem `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`, em desenvolvimento, `lib/dados.ts` grava em arquivos JSON na pasta `data/` (fora do git). Assim dá para rodar o projeto sem conta no Supabase.

## 8. API interna

Todas as rotas respondem JSON. Os erros têm a forma `{ "erro": "mensagem para a pessoa" }`.

### `GET /api/relatos`

Relatos das últimas 24 h, do mais novo para o mais antigo.

Relatos contestados pela vizinhança não aparecem.

```json
{ "relatos": [ { "id": "…", "criadoEm": "2026-12-18T12:00:00.000Z", "tipo": "alagamento",
  "bairro": "Centro", "municipio": "São Luís", "ponto": "Rua Grande", "latitude": -2.536, "longitude": -44.291,
  "confirmacoes": 2, "contestacoes": 0, "situacao": "confirmado" } ] }
```

| Status | Quando |
|---|---|
| 200 | ok |
| 503 | banco indisponível (devolve `relatos: []`) |

### `POST /api/relatos`

Corpo: `{ tipo, bairro, municipio, ponto?, latitude, longitude }`

| Status | Quando |
|---|---|
| 201 | relato criado: `{ relato }` |
| 400 | tipo inválido, sem bairro ou ponto fora da ilha |
| 429 | mais de 5 relatos da mesma origem em 10 min |
| 503 | banco indisponível |

### `POST /api/relatos/{id}/avaliacao`

Corpo: `{ voto: "confirma" | "contesta" }`

| Status | Quando |
|---|---|
| 200 | voto registrado: `{ relato }` com a contagem nova |
| 400 | voto inválido |
| 403 | quem votou é o autor do relato |
| 404 | id malformado ou relato expirado |
| 429 | mais de 30 votos da mesma origem em 10 min |
| 503 | banco indisponível |

### `POST /api/alertas/inscricao`

Corpo: `{ telefone: "(98) 99999-0000", bairro, consentimento: true, latitude?, longitude? }`. O ponto é guardado com 2 casas decimais (~1 km) e ignorado se estiver fora da ilha.

| Status | Quando |
|---|---|
| 201 | inscrição criada ou atualizada |
| 400 | celular inválido, sem bairro ou sem consentimento |
| 503 | banco indisponível |

### `DELETE /api/alertas/inscricao`

Corpo: `{ telefone }`. Devolve `{ ok: true, removido: boolean }`.

### `GET /api/alertas/disparar`

Cabeçalho `Authorization: Bearer <CRON_SECRET>`. O parâmetro opcional `?simular=1` faz o disparo sem enviar nada.

```json
{ "simulado": true, "inscritos": 12, "verificados": 9,
  "pontosConsultados": [ { "latitude": -2.52, "longitude": -44.3, "origem": "inscricao", "inscritos": 3 } ],
  "alertas": [ { "bairro": "Camboa", "nivel": "Alto", "pontoChuva": "local da inscrição", "mensagem": "…", "enviado": false } ] }
```

| Status | Quando |
|---|---|
| 200 | verificação feita |
| 401 | segredo errado |
| 502 | Open-Meteo sem dados de chuva para nenhum ponto |
| 503 | `CRON_SECRET` não configurado ou banco indisponível |

## 9. Fontes de dados externas

| Fonte | Uso | Chamado por |
|---|---|---|
| Open-Meteo Forecast | Tempo atual, hora a hora (4 dias), diário (7 dias); chuva de vários pontos numa consulta no disparo | navegador e `/api/alertas/disparar` |
| Open-Meteo Marine | Nível do mar e ondas no ponto −2,29, −44,21 (baía de São Marcos) | navegador e disparo |
| Open-Meteo Archive | Média de temperatura e chuva do mês nos últimos 5 anos | navegador |
| Open-Meteo Elevation | Altitude do local (fator de risco) | navegador, disparo e validação |
| Open-Meteo Historical Forecast e Archive | Chuva horária de datas passadas | script `validar:risco` |
| Open-Meteo Air Quality | US AQI, PM2,5 e PM10 | navegador |
| BigDataCloud | Município a partir da coordenada | navegador |
| Nominatim / OpenStreetMap | Bairro a partir da coordenada | navegador |
| OpenStreetMap (Overpass) | Coordenadas das 23 praias, levantadas uma vez e fixadas em `services/praia.ts` | — |
| SEMA-MA | Link do boletim de balneabilidade | link |
| Marinha (CHM) | Link da tábua oficial de marés | link |
| Tiles do OpenStreetMap | Fundo do mapa do painel de parceiros | navegador (`/parceiros`) |
| Wikimedia Commons | Fotos da ilha, guardadas em `public/fotos` | — |

Nenhuma dessas fontes pede chave. O Open-Meteo é gratuito para uso não comercial; para uso comercial, veja o plano pago deles.

## 10. Estrutura do código

Cada pasta tem uma responsabilidade só. Para achar algo, pergunte "isso desenha, busca, calcula ou guarda?":

| Pergunta | Pasta |
|---|---|
| Desenha uma parte da tela? | `componentes/` (mapa tela → arquivo em [componentes/README.md](../componentes/README.md)) |
| Junta dados e estado para a tela? | `hooks/` |
| Busca dados em uma API? | `services/` |
| Calcula algo (sem rede, sem React)? | `utils/` (coberto por testes) |
| Roda só no servidor (banco, WhatsApp)? | `lib/` |
| É uma página ou rota? | `app/` |

```
app/                         Páginas e rotas (Next.js App Router)
  page.tsx                   Página inicial: só junta hooks e componentes
  parceiros/page.tsx         Painel de parceiros
  privacidade/page.tsx       Política de privacidade
  termos/page.tsx            Termos de uso
  layout.tsx · manifest.ts · globals.css
  api/
    relatos/route.ts                  GET e POST de relatos
    relatos/[id]/avaliacao/route.ts   Confirmar ou contestar
    alertas/inscricao/route.ts        POST e DELETE de inscrição
    alertas/disparar/route.ts         Verificação e envio de alertas (agendador)
componentes/                 O que aparece na tela, por área
  base/                      Peças reutilizáveis: ui.tsx (Cartao, Secao, Selo, Valor), Marca, Azulejo
  layout/                    Cabecalho, CabecalhoSimples, Rodape, PaginaTexto
  inicio/                    Abertura (topo da página) e Galeria
  para-voce/                 Aba "Para você": ParaVoce + uma seção por arquivo
                             (SecaoAgora, SecaoBairro, SecaoPraias, SecaoPrevisao),
                             RelatosMoradores, AlertasWhatsApp, PrevisaoDias
  pesca/                     Aba "Pesca e marés": ParaPescadores, TabuaMares
  graficos/                  Grafico (Recharts) e MapaTermico
  parceiros/                 PainelParceiros e MapaRelatos (Leaflet)
  pwa/                       RegistrarServiceWorker
hooks/                       Estado e dados da página
  useLocalizacao.ts          GPS e "tentar de novo"
  useDadosDoLocal.ts         Clima, maré, ar, altitude, bairro do ponto
  useRelatos.ts              Relatos, atualização periódica e votos
  useAnalises.ts             Risco, sizígia, praia e pesca a partir dos dados
services/                    Chamadas às APIs externas e às rotas internas
utils/                       Cálculos puros (rodam no navegador, no servidor e nos testes)
  analises.ts                Risco, sizígia, pesca, praia, calor, qualidade do ar
  moderacao.ts               Situação dos relatos e resumo por bairro
  alertas.ts                 Agrupamento das inscrições por ponto
  calibracaoMare.ts          Calibração da maré com a tábua da Marinha
  validacao.ts               POD, FAR, CSI e sugestão de limiares
  painel.ts                  Filtros, resumo e CSV do painel de parceiros
  lua.ts · utilidades.ts     Fase da lua; fuso, datas, distância, texto
lib/                         Só servidor (e dados fixos)
  dados.ts                   Acesso a dados (Supabase ou JSON local)
  entrada.ts                 Validação do que chega nas rotas
  supabase.ts · armazenamento.ts · whatsapp.ts
  calibracao-mare.json       Calibração em uso (gerada pelo script)
  fotos.ts · legal.ts        Fotos e créditos; data e contato dos textos legais
interfaces/                  Tipos compartilhados (Relato, Inscricao, clima)
scripts/                     calibrar-mare.ts e validar-risco.ts (linha de comando)
dados-referencia/            CSVs para preencher: tábua da Marinha e ocorrências reais
testes/                      Testes (Vitest)
supabase/migrations/         Esquema do banco
public/                      Ícones, fotos, padrão de azulejo, service worker
```

### Árvore de componentes

```mermaid
flowchart TD
    L[layout.tsx] --> SW[pwa/RegistrarServiceWorker]
    L --> P[page.tsx]
    L --> PAR[parceiros/page.tsx]
    L --> LEG[privacidade · termos]
    P --> C[layout/Cabecalho]
    P --> AB[inicio/Abertura]
    P --> PV[para-voce/ParaVoce]
    P --> PP[pesca/ParaPescadores]
    P --> R[layout/Rodape]
    PV --> SA[SecaoAgora] --> PD[PrevisaoDias]
    PV --> SB[SecaoBairro]
    SB --> AW[AlertasWhatsApp]
    SB --> RM[RelatosMoradores]
    PV --> SP[SecaoPraias]
    PV --> SPR[SecaoPrevisao]
    SPR --> G[graficos/Grafico]
    SPR --> MT[graficos/MapaTermico]
    PV --> GA[inicio/Galeria]
    PP --> TM[pesca/TabuaMares]
    PAR --> CS[layout/CabecalhoSimples]
    PAR --> PNL[parceiros/PainelParceiros] --> MR[parceiros/MapaRelatos]
    LEG --> PT[layout/PaginaTexto] --> CS
```

## 11. Interface e identidade visual

A identidade parte dos **azulejos portugueses do Centro Histórico de São Luís**, Patrimônio Mundial da UNESCO.

Uma cor só, o azul-cobalto do azulejo, em tons. Não há âmbar, vermelho nem verde de semáforo: a gravidade de um aviso aparece pela intensidade do azul.

| Token | Cor | Uso |
|---|---|---|
| `anil` | #1c3f94 | marca, botões, títulos, sobretítulos |
| `anil-escuro` | #11285c | rodapé, textos fortes, risco alto e avisos importantes (fundo sólido) |
| `anil-medio` | #5a76bf | tons intermediários em gráficos e mapas |
| `anil-claro` | #dfe6f5 | atenção, selos e destaques leves |
| `cal` | #f7f3ea | fundo (parede caiada) |
| `tinta` / `tinta-suave` | #1b2130 / #5b6272 | texto |

- **Tipografia**: Fraunces (serifada, títulos) e Instrument Sans (dados e textos), com números tabulares para os valores não "pularem".
- **Símbolo**: um azulejo com o sol sobre duas ondas da baía (`app/icon.svg`).
- **Azulejo**: ladrilho desenhado em SVG e embutido na página (`componentes/base/Azulejo.tsx`). Aparece como barrado no topo e no rodapé, como nos rodapés das fachadas.
- **Cores com função**: a cor forte aparece só quando há algo a avisar: atenção em azul-claro, perigo em azul-escuro sólido. O resto da página fica neutro para o aviso se destacar.
- **Sem bolinhas decorativas**: selos não têm ponto colorido e listas usam linhas divisórias em vez de marcadores.
- **Fotos**: textos nunca ficam sobre a imagem; legenda e crédito vão abaixo ou ao lado.
- **Responsivo**: testado em 375 px (celular) e em desktop, sem rolagem lateral. A faixa térmica de 24 h rola dentro do próprio card.

## 12. Privacidade e segurança

| Dado | Guardado? | Onde | Por quanto tempo |
|---|---|---|---|
| Localização de quem usa | Não | Só no navegador | — |
| Relato | Sim | Supabase | 24 h |
| Coordenada do relato | Arredondada (~100 m) | Supabase | 24 h |
| IP de quem relata ou vota | Só um hash SHA-256 com sal | Supabase | 24 h (some com o relato) |
| Voto num relato | Sim (+1 ou −1 e o hash) | Supabase | 24 h (some com o relato) |
| Celular para alertas | Sim, com consentimento | Supabase | Até a pessoa sair da lista |
| Ponto da inscrição | Arredondado (~1 km), opcional | Supabase | Até a pessoa sair da lista |
| Relatos em que a pessoa votou | Só no aparelho (`localStorage`) | Navegador | Até limpar o navegador |

**Medidas:**
- **Validação dupla**: cada pedido é validado na rota `/api` e de novo por restrições `check` no banco.
- **Acesso ao banco**: RLS sem políticas públicas; a chave `service_role` só existe no servidor, e `lib/supabase.ts` se recusa a rodar no navegador.
- **Telefones**: nunca saem do servidor, nem na resposta do disparo.
- **Spam**: limite de 5 relatos e 30 votos a cada 10 min por origem, contado no banco (funciona em serverless). O autor não vota no próprio relato.
- **CSV do painel**: células que começam com `=`, `+`, `-` ou `@` recebem um apóstrofo, para a planilha não executar fórmulas.
- **Mapa**: textos dos relatos são escapados antes de entrar no balão do Leaflet.
- **Disparo de alertas**: protegido por `CRON_SECRET`, com no máximo um alerta a cada 6 h por pessoa.
- **Textos enviados**: `<` e `>` são removidos e o tamanho é limitado.
- **Cache offline**: o service worker nunca guarda respostas de `/api` nem de APIs externas, porque um risco desatualizado seria enganoso.

**LGPD:**
- A base legal da inscrição é o consentimento, com uma caixa de autorização explícita que leva à política de privacidade e aos termos.
- "Sair da lista" apaga o número.
- A [política de privacidade](../app/privacidade/page.tsx) (`/privacidade`) lista cada dado, finalidade, prazo e base legal, os operadores (Supabase, Meta, hospedagem) e como exercer os direitos do art. 18. Os [termos de uso](../app/termos/page.tsx) (`/termos`) deixam claro que o serviço não é alerta oficial. A data e o contato ficam em `lib/legal.ts`.
- Antes do lançamento, os dois textos devem passar por revisão jurídica.

## 13. Instalação, configuração e deploy

### Rodar localmente

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abra http://localhost:3000. Sem nenhuma variável preenchida, o app funciona: os dados vão para a pasta `data/` e o WhatsApp fica em simulação.

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` e `npm start` | Build e servidor de produção |
| `npm test` | Todos os testes (Vitest) |
| `npm run lint` | ESLint |
| `npm run calibrar:mare` | Calibra a maré com a tábua da Marinha (seção 14) |
| `npm run validar:risco` | Mede o acerto do risco com ocorrências reais (seção 14) |

### Variáveis de ambiente

| Variável | Obrigatória | Para quê |
|---|---|---|
| `SUPABASE_URL` | em produção | URL do projeto Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | em produção | Chave de servidor (nunca com `NEXT_PUBLIC_`) |
| `ORIGEM_SAL` | recomendada | Sal do hash de IP |
| `CRON_SECRET` | para alertas | Protege `/api/alertas/disparar` |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | para alertas | WhatsApp Cloud API |
| `WHATSAPP_TEMPLATE`, `WHATSAPP_TEMPLATE_LANG` | para alertas | Template aprovado com uma variável `{{1}}` |
| `TEMPO_ILHA_DATA_DIR` | não | Pasta dos JSON locais (só sem Supabase) |

### Supabase

1. Crie o projeto em supabase.com.
2. Rode as duas migrações de `supabase/migrations/`, em ordem, no SQL Editor (ou `supabase db push`).
3. Copie a URL e a chave `service_role` (Project Settings > API) para as variáveis.

### Deploy (exemplo: Vercel)

1. Importe o repositório e cadastre as variáveis de ambiente.
2. Crie um cron que chame `/api/alertas/disparar` a cada 30–60 min com o cabeçalho `Authorization: Bearer <CRON_SECRET>`. Pode ser o Vercel Cron, o GitHub Actions ou o cron de um servidor.

Para testar o disparo sem enviar mensagens:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" "https://SEU_SITE/api/alertas/disparar?simular=1"
```

## 14. Testes, validação e calibração

### Testes automatizados

`npm test` roda 83 testes em `testes/`:

| Arquivo | Cobre |
|---|---|
| `analises.test.ts` | Pontuação e níveis do risco, janelas de chuva, maré calibrada, extremos e estado da maré, sizígia (sizígia × quadratura), melhor hora de praia, pesca, calor, ar, mensagem de alerta |
| `moderacao.test.ts` | Situação dos relatos, resumo por bairro, fator de vulnerabilidade com relatos confirmados |
| `alertas.test.ts` | Agrupamento das inscrições por ponto e as três origens do ponto |
| `calibracaoMare.test.ts` | Recupera atraso e amplitude de uma tábua sintética; aplicação na grade horária |
| `validacao.test.ts` | Tabela de contingência, POD, FAR, CSI e sugestão de limiares |
| `painel.test.ts` | Filtros, resumo por bairro, contagem por hora, CSV seguro |
| `rotas.test.ts` | As quatro rotas `/api` de verdade, com JSON numa pasta temporária: validação, arredondamento, limite de envios, hash do IP, moderação (autor, troca de voto, ocultação), inscrição com ponto, disparo com chuva por ponto (APIs externas simuladas) e telefones fora da resposta |

Os testes usam um "agora" fixo, por isso todas as funções de `utils/analises.ts` aceitam o parâmetro `agora`.

### Validar o risco com ocorrências reais

1. Preencha `dados-referencia/ocorrencias-alagamento.csv` com ocorrências de 2024 a 2026: data e hora local, bairro, município, latitude e longitude, e fonte. Fontes possíveis: Defesa Civil de São Luís e de São José de Ribamar (pedido pela Lei de Acesso à Informação), Cemaden, S2ID e imprensa local.
2. Rode `npm run validar:risco`.
3. Para cada ocorrência, o script cria dois casos de controle no mesmo lugar e hora, 7 e 14 dias antes. Depois refaz o cálculo do site com a chuva e a maré históricas daquela hora.
4. O resultado sai em `reports/validacao-risco.md`:
   - acertos, perdas e falsos alarmes;
   - POD, FAR e CSI com os limiares atuais;
   - limiares sugeridos.
5. Com pelo menos 30 ocorrências, ajuste `PARAMETROS_RISCO` em `utils/analises.ts`.

A "chuva das próximas 3 h" usa a chuva que de fato caiu. Por isso o relatório mede o modelo de risco, não a qualidade da previsão.

### Calibrar a maré com a tábua da Marinha

1. Copie para `dados-referencia/mare-marinha.csv` as preamares e baixa-mares da tábua oficial (data, hora local, altura). Use a estação do Porto de São Luís ou de Itaqui, de preferência 2 a 3 meses.
2. Rode `npm run calibrar:mare -- --referencia "Tábua da Marinha, Porto de São Luís, jan–mar/2026"`.
3. O script cruza cada extremo da tábua com o do modelo e calcula o atraso (mediana) e o fator de amplitude (mínimos quadrados). Depois grava `lib/calibracao-mare.json`.
4. Faça um novo build. A aba de pesca passa a mostrar a fonte e o erro médio da calibração.

## 15. Limitações conhecidas

- **Maré ainda não calibrada**: o mecanismo de calibração existe, mas `lib/calibracao-mare.json` ainda não tem dados da tábua oficial. Até lá, as alturas do modelo são menores que as reais dentro da baía.
- **Risco ainda não validado**: o script de validação está pronto, mas falta preencher as ocorrências reais. Os limiares atuais são a calibração inicial.
- **Chuva por ponto de grade**: mesmo com a chuva por bairro, a previsão não enxerga diferenças de poucas ruas.
- **Inscrições antigas**: quem se inscreveu antes desta versão não tem ponto salvo. Nesse caso o alerta usa a média dos relatos do bairro ou, sem relatos, o centro da ilha. Inscrever-se de novo resolve.
- **Lista de bairros preliminar**: a lista de bairros com histórico precisa ser validada com a Defesa Civil.
- **Geocodificação**: o Nominatim pode não reconhecer o nome popular do bairro.
- **Moderação por IP**: o voto é limitado por hash do IP. Quem trocar de rede pode votar de novo. É uma barreira simples, não uma verificação de identidade.
- **Painel público**: o painel mostra os mesmos dados da página inicial, sem login. Exportações históricas ou dados mais sensíveis exigiriam acesso autenticado.
- **WhatsApp**: é preciso aprovar um template na Meta para enviar a quem não falou com o número nas últimas 24 h.

## 16. Próximos passos

- Preencher os CSVs de `dados-referencia/` com dados oficiais, rodar a calibração e a validação, e ajustar `PARAMETROS_RISCO`.
- Guardar um histórico agregado e anônimo dos relatos (bairro, hora, tipo, confirmações), para a validação não depender só de fontes externas.
- Acesso autenticado ao painel para a Defesa Civil, com exportação de períodos maiores.
- Testes de interface de ponta a ponta (Playwright) para os fluxos de relato, voto e inscrição.
- Revisão jurídica da política de privacidade e dos termos antes do lançamento.

## 17. Créditos e direitos

© 2026 Tempo Ilha. Todos os direitos reservados.

Desenvolvido por [@juliocesarcosta-dev](https://github.com/juliocesarcosta-dev).

**Dados:**
- [Open-Meteo](https://open-meteo.com) (CC BY 4.0);
- © colaboradores do [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL);
- BigDataCloud.

**Fotos** (Wikimedia Commons; autores e licenças em `lib/fotos.ts` e no rodapé do site):
- Prburley (CC BY 4.0);
- Gerda Arendt (CC0);
- Douglas Junior / MTur Destinos (domínio público);
- Ridiculopathy (CC0).
