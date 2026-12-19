# Componentes do Tempo Ilha

Tudo o que aparece na tela fica aqui, separado por área. Os componentes só desenham: os dados vêm dos
`hooks/` e os cálculos ficam em `utils/`.

## Onde fica cada parte da tela

### Página inicial (`app/page.tsx`)

| Na tela | Arquivo |
|---|---|
| Barra do topo com as abas "Para você" e "Pesca e marés" | `layout/Cabecalho.tsx` |
| Topo com a foto, a temperatura e o risco | `inicio/Abertura.tsx` |
| **Aba "Para você"** (junta as seções abaixo) | `para-voce/ParaVoce.tsx` |
| · Agora: condições atuais, calor, ar, sol, 7 dias | `para-voce/SecaoAgora.tsx`, `para-voce/PrevisaoDias.tsx` |
| · Seu bairro: risco de alagamento explicado | `para-voce/SecaoBairro.tsx` |
| · Mandar a situação no WhatsApp e alertas oficiais | `para-voce/CompartilharSituacao.tsx` |
| · Relatos dos vizinhos, confirmar e contestar | `para-voce/RelatosMoradores.tsx` |
| · Praias da ilha | `para-voce/SecaoPraias.tsx` |
| · Previsão hora a hora | `para-voce/SecaoPrevisao.tsx`, `graficos/Grafico.tsx`, `graficos/MapaTermico.tsx` |
| · Fotos da ilha | `inicio/Galeria.tsx` |
| **Aba "Pesca e marés"** | `pesca/ParaPescadores.tsx` |
| · Tábua de marés | `pesca/TabuaMares.tsx` |
| Rodapé (todas as páginas) | `layout/Rodape.tsx` |

### Outras páginas

| Página | Arquivo da rota | Componentes |
|---|---|---|
| `/parceiros` | `app/parceiros/page.tsx` | `layout/CabecalhoSimples.tsx`, `parceiros/PainelParceiros.tsx`, `parceiros/MapaRelatos.tsx` |
| `/privacidade` e `/termos` | `app/privacidade/page.tsx`, `app/termos/page.tsx` | `layout/PaginaTexto.tsx` |

### Peças reutilizáveis (`base/`)

| Peça | Para quê |
|---|---|
| `ui.tsx` → `Secao` | Bloco da página com sobretítulo, título e descrição |
| `ui.tsx` → `Cartao` | Caixa com borda; `destaque="perigo"` ou `"atencao"` muda o fundo |
| `ui.tsx` → `Selo` | Etiqueta com ponto colorido (use `tomDoNivel(nivel)` para a cor) |
| `ui.tsx` → `Valor`, `Rotulo`, `Esqueleto` | Número com unidade, legenda curta, placeholder de carregamento |
| `Marca.tsx` | Símbolo e nome do Tempo Ilha |
| `Azulejo.tsx` | Faixa com o padrão de azulejo (SVG) |

## Como os dados chegam

```
app/page.tsx
  ├─ useLocalizacao()   → latitude, longitude, falha
  ├─ useDadosDoLocal()  → clima, maré, ar, altitude, bairro
  ├─ useRelatos()       → relatos, atualizar, avaliar
  └─ useAnalises()      → riscoAlagamento, alertaSizigia, melhorHoraPraia, condicaoPesca
        ↓ props
  componentes/…
```

## Convenções

- Um componente por arquivo, com nome em português e em PascalCase (`SecaoPraias.tsx`).
- As props ficam declaradas no próprio arquivo do componente.
- `'use client'` só onde há estado, efeito ou clique.
- Cores sempre pelos tokens do tema (`anil`, `anil-escuro`, `anil-medio`, `anil-claro`, `cal`, `tinta`…), definidos em `app/globals.css`. Uma cor só, em tons: nada de âmbar, vermelho ou verde de semáforo.
- Sem bolinhas decorativas ao lado dos textos: listas usam linhas divisórias.
- Texto nunca vai por cima de foto: legenda e crédito ficam abaixo ou ao lado.
