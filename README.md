# Tempo Ilha

**Aplicação web para consulta climática, marítima e análises de risco na Ilha do Maranhão.**

> Documentação completa (arquitetura, fluxos, regras de cálculo, banco, API, público-alvo e deploy): [docs/DOCUMENTACAO.md](docs/DOCUMENTACAO.md) · diagramas desenhados em [docs/diagramas.html](docs/diagramas.html).

## Sobre o Projeto

O **Tempo Ilha** é uma plataforma desenvolvida para moradores, visitantes e profissionais (como pescadores) da Ilha do Maranhão (São Luís e municípios vizinhos). O sistema oferece dados meteorológicos e marítimos em tempo real, combinando-os para calcular riscos locais e recomendações práticas para o dia a dia.

A aplicação vai além da previsão tradicional ao cruzar informações como acumulado de chuva e altura da maré para estimar o risco de alagamentos por bairro, além de avaliar condições de vento para a navegação e pesca artesanal.

### Funcionalidades

- **Localização Automática:** Geolocalização para identificação precisa do município e bairro do usuário.
- **Painel Geral (Para Você):**
  - **Risco de alagamento por bairro**, cruzando chuva (última hora, 6 h e próximas 3 h), **maré real** (nível do mar), **altitude do terreno** do seu ponto, histórico do bairro e relatos dos moradores, com a explicação de cada fator.
  - **Alerta de maré de sizígia**: avisa quando chuva forte está prevista perto da preamar em lua nova/cheia, o cenário típico de alagamento na ilha.
  - **Relatos dos moradores** ("rua alagada", "intransitável", "água baixou"), com lista de trechos a evitar e **moderação pelos vizinhos** ("Também vejo" / "Não está assim"): relatos confirmados pesam mais no risco, e os contestados saem da página.
  - **Compartilhar no WhatsApp**: botão que abre o WhatsApp com a situação do bairro pronta para enviar à família (nada é guardado), e o caminho para os alertas oficiais da Defesa Civil (SMS 40199).
  - Alerta de calor (sensação térmica), qualidade do ar e previsão de 7 dias.
  - Métricas climáticas atuais: temperatura, sensação térmica, umidade, velocidade do vento, precipitação e chuva.
  - Alertas do Índice UV com recomendações de exposição solar.
  - Comparativo com médias históricas mensais de temperatura e precipitação acumulada.
  - Indicador de risco de alagamento no bairro baseado em dados históricos e tempo real.
  - Monitoramento específico para as praias da ilha, incluindo identificação da praia mais próxima e cálculo do melhor horário para visitação (cruzando maré baixa e ausência de chuva).
- **Painel de Pesca (Para Pescadores):**
  - Avaliação automatizada de segurança para pesca com base no vento das próximas 12 h e na altura das ondas.
  - Tábua de marés (preamar/baixa-mar) dos próximos 3 dias, fase da Lua e maré de sizígia/quadratura.
  - Aviso sobre a época de andada/defeso do caranguejo-uçá e travessias na baía.
  - Alertas de prevenção e checagem de condições no mar.
- **Painel de parceiros** (`/parceiros`): mapa dos relatos, resumo por bairro, relatos por hora e exportação em CSV para a Defesa Civil e a imprensa.
- **Política de privacidade** (`/privacidade`) e **termos de uso** (`/termos`).
- **Visualização de Dados:**
  - Gráficos interativos para acompanhamento de tendências das variáveis climáticas.
  - Mapa térmico visual do histórico e previsão recente.
- **App instalável (PWA)** no celular, que abre mesmo sem internet (mostra a última versão da página).
- **Identidade visual:** inspirada nos azulejos portugueses do Centro Histórico de São Luís. Paleta de uma cor só: o azul-cobalto do azulejo em tons, sobre o branco da cal; a gravidade dos avisos aparece pela intensidade do azul; tipografia Fraunces + Instrument Sans; símbolo de um azulejo com o sol sobre a baía; padrão de azulejo em SVG (`public/azulejo.svg`).
- **Praias:** as 25 praias da ilha (São Luís, São José de Ribamar e Raposa, com o trecho de Paço do Lumiar no Olho de Porco), com dados de chuva, vento e maré.
- **Fotos da ilha:** imagens do Wikimedia Commons com licença livre (CC0, domínio público e CC BY 4.0), com créditos na página (`lib/fotos.ts`).
- **Responsividade:** Interface adaptada para dispositivos móveis e desktops.

## Tecnologias Utilizadas

- **Next.js** (React)
- **TypeScript**
- **Tailwind CSS**
- **Recharts** (visualização gráfica de dados)
- **Leaflet** + OpenStreetMap (mapa do painel de parceiros)
- **Vitest** (testes automatizados) e **tsx** (scripts de calibração e validação)
- **Supabase** (Postgres) para relatos de moradores e votos de moderação
- APIs e Serviços:
  - **Open-Meteo API** (dados meteorológicos e marítimos em tempo real e históricos)
  - **Open-Meteo Marine** (nível do mar/maré e ondas), **Elevation** (altitude) e **Air Quality** (qualidade do ar)
  - **BigDataCloud API** e **Nominatim/OpenStreetMap** (geocodificação reversa para município e bairro)

## Estrutura do Cálculo de Riscos

1. **Risco de Alagamento** (`utils/analises.ts`):
   `pontuação = (chuva 1 h × 2 + chuva 6 h + chuva prevista 3 h × 1,5 + maré acima do nível médio × 4) × fator do local`.
   Sem chuva, a maré pesa só 25% (maré sozinha não alaga as ruas); o peso cresce aos poucos com a chuva e chega a 100% quando a pontuação da chuva passa de 20 (chuva forte). O **fator do local** (`services/bairros.ts`) sobe em terreno abaixo de 5–10 m, em bairros da lista de histórico e com relatos recentes de moradores. Acima de 7 = Moderado; acima de 15 = Alto.
   Relatos confirmados por vizinhos pesam o dobro dos não confirmados. Pesos e limiares ficam em `PARAMETROS_RISCO`.
2. **Maré de sizígia:** fase da Lua calculada em `utils/lua.ts`; alerta quando há ≥ 5 mm de chuva previstos entre 2 h antes e 2 h depois de uma preamar de sizígia.
3. **Condição de Pesca:** vento atual, pico de vento nas próximas 12 h e onda máxima.

> Os limiares e a lista de bairros com histórico (`BAIRROS_COM_HISTORICO`) são uma **calibração inicial**. Para medir o acerto com ocorrências reais, preencha `dados-referencia/ocorrencias-alagamento.csv` e rode `npm run validar:risco` (relatório em `reports/validacao-risco.md`).
>
> **Maré calibrada com a tábua oficial da Marinha** (DHN, estação São Luís, 2026). O modelo do Open-Meteo usa um ponto oceânico ao norte da ilha: chegava 66 min adiantado e com amplitude 28% menor. Com a calibração (421 preamares e baixa-mares de set–dez/2026), a diferença média caiu para 8 min e 0,14 m, e o resultado se repete num período independente (jan–ago/2026: 67 min, ×1,27). A aba de pesca mostra os horários em minutos e as alturas acima do zero da carta, como na tábua. A tábua completa de 2026 está em `dados-referencia/tabua-marinha-sao-luis-2026.csv`. Para recalibrar com a tábua de 2027: `npm run calibrar:mare -- --nivel-medio 3.27 --referencia "…"`.

## Objetivo

Fornecer dados climáticos e marítimos integrados em uma única plataforma simples, auxiliando na prevenção de incidentes em áreas sujeitas a alagamento e promovendo maior segurança para atividades de lazer e trabalho no litoral da ilha.

## Desenvolvido por [@juliocesarcosta-dev](https://github.com/juliocesarcosta-dev)

Projeto pessoal com foco em utilidade pública local, análise de dados e design inspirado na cultura maranhense.

## Dados salvos e privacidade

- A localização do usuário **não** é guardada.
- **Relatos**: bairro, referência opcional e coordenada arredondada (~100 m), apagados após 24 h. Sem nome ou telefone; do IP fica só um hash, usado para limitar envios (5 a cada 10 min) e votos (30 a cada 10 min).
- Detalhes na página `/privacidade`.
- Os dados ficam no **Supabase**, com RLS ligado e nenhuma política pública: o navegador nunca acessa as tabelas, só as rotas `/api` do servidor (chave `service_role`), depois de validar cada pedido.

## Banco de dados (Supabase)

1. Crie um projeto em [supabase.com](https://supabase.com).
2. No **SQL Editor**, rode as migrações de `supabase/migrations/` em ordem: `20261218000000_tempo_ilha.sql` (relatos), `20261218120000_moderacao_dos_relatos.sql` (votos nos relatos) `20261218180000_remove_alertas_whatsapp.sql` (apaga a antiga tabela de inscrições de alerta, se existir) e `20261218200000_permissoes_do_servidor.sql` (dá ao servidor a permissão das tabelas; sem ela aparece "permission denied for table relatos").
3. Em **Project Settings > API**, copie a URL e a chave `service_role` para o `.env.local`:

```bash
SUPABASE_URL=https://SEU_PROJETO.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
ORIGEM_SAL=um-texto-aleatorio-longo
```

A chave `service_role` dá acesso total ao banco: use só no servidor, nunca com prefixo `NEXT_PUBLIC_`, e não faça commit dela. Sem essas variáveis, em desenvolvimento, o app grava em arquivos JSON na pasta `data/`.

## Estrutura do código

| Pasta | O que tem |
|---|---|
| `app/` | Páginas (`/`, `/parceiros`, `/privacidade`, `/termos`) e rotas `/api` |
| `componentes/` | O que aparece na tela, por área; mapa tela → arquivo em [componentes/README.md](componentes/README.md) |
| `hooks/` | Estado e dados da página (localização, dados do local, relatos, análises) |
| `services/` | Chamadas às APIs externas e às rotas internas |
| `utils/` | Cálculos puros e testados (risco, moderação, maré, validação) |
| `lib/` | Só servidor: banco e validação de entrada |
| `scripts/` e `dados-referencia/` | Calibração da maré e validação do risco |
| `testes/` | Testes automatizados (Vitest) |

## Como Executar

```bash
# Instalar dependências
npm install

# Rodar em desenvolvimento
npm run dev

# Testes automatizados
npm test
```

---

© 2026 @juliocesarcosta-dev. Todos os direitos reservados: o código está aberto para consulta, mas não pode ser copiado, modificado ou publicado sem autorização. Veja o arquivo [LICENSE](LICENSE). As fotografias, os dados do OpenStreetMap, a tábua da Marinha e as bibliotecas seguem as próprias licenças.
