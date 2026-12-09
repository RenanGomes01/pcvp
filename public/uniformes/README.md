# Fotos dos uniformes (Loja PCVP)

## Fotos reais (já no ar)

Renders profissionais (fundo já transparente), padronizados a partir de
`raw-pecas/` (fora do Git) por `scripts/uniformes-fotos.py`, **só com Pillow**
(sem remoção de fundo: a transparência original é preservada).

| Peça / cor | Giro (nesta ordem) | Detalhe |
|---|---|---|
| Manga Média Masculina · Laranja | frente, diagonal, lateral, costas, diagonal-2 | `detalhe.png` |
| Regata Masculina · Laranja | frente, diagonal, costas, diagonal-2 | `detalhe.png` |
| Short Masculino · Preto | frente, diagonal, costas | — |

O script corta as sobras transparentes, deixa todos os ângulos de cada peça na
mesma altura e centralizados (o giro não pula), redimensiona para 1600×2000 e
comprime (paleta de 256 cores com alfa via libimagequant: ~0,7–1,5 MB por foto,
visualmente igual). O site ainda entrega WebP/AVIF no tamanho da tela.

```bash
python3 scripts/uniformes-fotos.py --conferencia /tmp/conferencia.png
```

Para trocar/acrescentar renders: edite o dicionário `PIECES` no script (ângulo →
arquivo em `raw-pecas/`) e a lista `photos` da peça em `config/store.ts`, ex.:
`photos: { laranja: { angles: ["frente", "diagonal", "costas"], detail: true } }`.

## Placeholders

O restante é **placeholder ilustrativo**. Para usar fotos reais, substitua cada
arquivo mantendo o mesmo nome e pasta (ou siga o fluxo acima).

> `node scripts/uniformes-placeholders.mjs` recria os placeholders, mas **pula** as
> cores com foto real (lista `REAL` no script) para não sobrescrevê-las.

## 1. Fotos da Visão 3D (giro 360°)

```
public/uniformes/<peça>/<cor>/frente.png
public/uniformes/<peça>/<cor>/lado-dir.png
public/uniformes/<peça>/<cor>/costas.png
public/uniformes/<peça>/<cor>/lado-esq.png
```

- **Peças** (pastas): `regata-masculina`, `regata-feminina`,
  `manga-media-masculina`, `manga-media-feminina`, `manga-longa-masculina`,
  `manga-longa-feminina`, `short-masculino`, `short-feminino`.
- **Cores** (subpastas): `laranja` e `preto`.
- A ordem do giro é: frente → lado direito → costas → lado esquerdo.
  "Lado direito" é o lado direito **de quem veste** (a peça vista girando para a esquerda).
- **Formato:** PNG, retrato **4:5** (recomendado 1600×2000 px; mínimo 800×1000).
- **Fundo:** transparente (ideal, combina com os temas claro e escuro) ou cinza bem claro e liso.
- **Enquadre:** a peça centralizada e do **mesmo tamanho nas 4 fotos** (mesma distância
  e altura da câmera), deixando ~6% de margem em volta. Assim o giro não "pula".
- A foto `frente.png` da 1ª cor é a capa do card; no hover o card mostra `costas.png`.

## 2. Provador "Monte seu Look"

- **Com modelo real:** fotos em `modelo-real/` (ver `modelo-real/README.md`) e
  cadastro em `modelPhotos` (`config/store.ts`). A combinação escolhida mostra a foto
  do(a) modelo, de frente ou de costas.
- **Sem modelo (padrão atual):** o provador monta o look com as fotos frente/costas
  das próprias peças (camisa sobre a cintura do short). Não há boneco desenhado.

## 3. Novas peças, cores, preços e links

Edite `config/store.ts`:
- **Preço:** `price: 129.9` na peça (sem preço aparece "Sob consulta").
- **Nova cor:** acrescente em `COLORS` e na lista `colors` da peça, e crie a pasta
  `<peça>/<nova-cor>/` com as fotos (frente e costas, ou os 4 ângulos).
- **Link de compra:** `externalBuyUrl` (padrão: WhatsApp da loja). `{mensagem}` no link é
  trocado pelo pedido (peça, gênero, cor e tamanho).
- **Esgotado:** `soldOut: ["preto"]` na peça marca a cor como esgotada.
