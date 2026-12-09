# Fotos dos uniformes (Loja PCVP)

## Fotos reais (já no ar)

| Peça / cor | Arquivos |
|---|---|
| Regata Masculina · Laranja | `regata-masculina/laranja/{frente,costas}.png` |
| Manga Média Masculina · Laranja | `manga-media-masculina/laranja/{frente,costas}.png` |
| Short Masculino · Preto | `short-masculino/preto/{frente,costas}.png` |
| Looks do provador (corpo inteiro) | `looks/masculino-{regata,manga-media}-laranja-short-preto-{frente,costas}.png` |

Elas saem de fotos brutas em `raw-uniformes/` (fora do Git) com
`scripts/uniformes-fotos.py`, que remove o fundo (rembg) e padroniza o enquadramento:

```bash
uv venv --python 3.12 .venv-fotos && uv pip install --python .venv-fotos/bin/python "rembg[cpu]" pillow
.venv-fotos/bin/python scripts/uniformes-fotos.py
```

Nomes esperados em `raw-uniformes/`: `regata-close-{frente,costas}`,
`manga-media-close-{frente,costas}`, `look-regata-short-{frente,costas}`,
`look-manga-media-short-{frente,costas}` (`.jpg`/`.jpeg`/`.png`).

Cor com foto real: em `config/store.ts`, `photos: { <cor>: ["frente", "costas"] }`
(some o aviso "Prévia ilustrativa" e a Visão 3D vira frente/costas). Look real
novo: acrescente em `looks` no mesmo arquivo.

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

## 2. Recortes do provador "Monte seu Look"

```
public/uniformes/recortes/<peça>-<cor>.png
```

Exemplos: `recortes/regata-masculina-laranja.png`, `recortes/short-feminino-preto.png`.

- **Formato:** PNG **transparente** em **1200×1800 px** (recomendado: o provador amplia até ~2× nos modos
  "Só Camisa" e "Só Short") ou 600×900. Sempre na proporção 2:3, com o mesmo enquadre do guia.
- Só a peça, **de frente**, sem cabide/manequim/fundo.
- **Encaixe:** use os guias `recortes/_guia-masculino.png` e `recortes/_guia-feminino.png`
  (o modelo do provador em 600×900; em 1200×1800 é só dobrar as medidas):
  - **Camisas:** a linha dos ombros na **linha laranja** (y = 212 px) e centralizada na linha
    vertical do meio; a barra termina por volta de y = 545 px.
  - **Shorts:** o cós na **linha azul** (y = 488 px), centralizado; as pernas cabem no
    retângulo azul tracejado.
  - Dica: abra o guia no Photoshop/Photopea/Canva como camada de baixo, encaixe a peça,
    esconda o guia e exporte só a peça (fundo transparente) em 600×900.
- A camisa fica por cima do short no provador.

## 3. Modelos do provador (opcional)

`modelo/masculino.svg` e `modelo/feminino.svg` são os modelos ilustrados do provador
(gerados por `scripts/uniformes-modelo.mjs`). Dá para trocar por uma foto/ilustração
própria (SVG ou PNG transparente 1200×1800, ajustando a extensão em
`components/store/look-builder.tsx`), desde que mantenha o enquadre 2:3 e a mesma
posição dos ombros (y = 212 em 600×900), da cintura e do quadril, senão as peças saem
do lugar. Os modos "Só Camisa" / "Só Short" ampliam a região da cintura para cima / para baixo.

## 4. Novas peças, cores, preços e links

Edite `config/store.ts`:
- **Preço:** `price: 129.9` na peça (sem preço aparece "Sob consulta").
- **Nova cor:** acrescente em `COLORS` e na lista `colors` da peça, e crie a pasta
  `<peça>/<nova-cor>/` com as 4 fotos + `recortes/<peça>-<nova-cor>.png`.
- **Link de compra:** `externalBuyUrl` (padrão: WhatsApp da loja). `{mensagem}` no link é
  trocado pelo pedido (peça, gênero, cor e tamanho).
- **Esgotado:** `soldOut: ["preto"]` na peça marca a cor como esgotada.
