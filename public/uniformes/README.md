# Fotos dos uniformes (Loja PCVP)

Tudo aqui é **placeholder ilustrativo**: a loja já funciona com eles. Para usar as
fotos reais, **substitua cada arquivo mantendo exatamente o mesmo nome e a mesma
pasta**. Não precisa mexer em código.

> ⚠️ Não rode `node scripts/uniformes-placeholders.mjs` depois de colocar as fotos
> reais: ele recria os placeholders e **sobrescreve** os PNGs.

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

- **Formato:** PNG **transparente**, exatamente **600×900 px** (pode ser 1200×1800, mesma proporção 2:3).
- Só a peça, **de frente**, sem cabide/manequim/fundo.
- **Encaixe:** use os guias `recortes/_guia-masculino.png` e `recortes/_guia-feminino.png`
  (o manequim do provador em tamanho real):
  - **Camisas:** a linha dos ombros na **linha laranja** (y = 212 px) e centralizada na linha
    vertical do meio; a barra termina por volta de y = 545 px.
  - **Shorts:** o cós na **linha azul** (y = 488 px), centralizado; as pernas cabem no
    retângulo azul tracejado.
  - Dica: abra o guia no Photoshop/Photopea/Canva como camada de baixo, encaixe a peça,
    esconda o guia e exporte só a peça (fundo transparente) em 600×900.
- A camisa fica por cima do short no provador.

## 3. Manequim (opcional)

`manequim/masculino.svg` e `manequim/feminino.svg` são a silhueta do provador (usada como
máscara: a cor vem do tema do site). Se trocar, mantenha o `viewBox="0 0 600 900"` e
a mesma posição dos ombros e do quadril, senão os recortes saem do lugar.

## 4. Novas peças, cores, preços e links

Edite `config/store.ts`:
- **Preço:** `price: 129.9` na peça (sem preço aparece "Sob consulta").
- **Nova cor:** acrescente em `COLORS` e na lista `colors` da peça, e crie a pasta
  `<peça>/<nova-cor>/` com as 4 fotos + `recortes/<peça>-<nova-cor>.png`.
- **Link de compra:** `externalBuyUrl` (padrão: WhatsApp da loja). `{mensagem}` no link é
  trocado pelo pedido (peça, gênero, cor e tamanho).
- **Esgotado:** `soldOut: ["preto"]` na peça marca a cor como esgotada.
