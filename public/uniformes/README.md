# Fotos da Loja PCVP (`/loja`)

```
public/uniformes/
├── campanhas/                     ← fotos de ATLETAS vestindo os uniformes (banners)
├── manga-media-oficial/{branco,preto,laranja}/
├── manga-media-masculina/laranja/
├── regata-masculina/{laranja,laranja-modelo2,preto}/
├── polos/{laranja,preto}/
├── moletons/{laranja,preto}/
├── manga-longa/{laranja,preto}/
├── acessorios/pulseira/{branco,laranja,preto}/   ← ângulos frente + cima
├── short-masculino/preto/
└── short-feminino/{laranja,preto}/
```

> Não salve renders brutos direto aqui (5–9 MB cada): coloque-os em
> `raw-pecas/` e rode o script abaixo, que gera as versões 1600×2000 otimizadas.
> A remessa 3 (pulseira, regata laranja modelo 2 e preta, polos, moletons e
> manga longa) está em `raw-pecas/remessa-3/`, com a mesma estrutura enviada;
> para reprocessar só ela: `python3 scripts/uniformes-fotos.py --so polos moletons ...`.

Pastas brutas (fora do Git e do deploy, em `/raw-pecas/`):

```
raw-pecas/                ← renders já processados (regata, manga média masc., short masc.)
raw-pecas/nova-remessa/   ← NOVA REMESSA: renders 2K do Flow (por ângulo) ou imagens duplas
```

Quais peças/cores têm **foto real** (e em que ângulos) fica em
`config/uniformes-fotos.json`. Os scripts atualizam esse arquivo sozinhos; cores
fora dele usam os placeholders ilustrativos (selo "Prévia" na vitrine).

---

## 1. Renders finais 2K do Flow (peças)

### a) Nova remessa (renders separados por ângulo — padrão atual)

Coloque os PNGs com fundo transparente em **`raw-pecas/nova-remessa/`** com estes
nomes. Só a **frente** é obrigatória; `-diagonal` e `-costa` entram no giro
quando existirem:

| Peça / cor na loja | Arquivos | Status |
|---|---|---|
| Manga Média Oficial · Branca | `media-branca-frente.png`, `media-branca-diagonal.png`, `media-branca-costa.png` | no ar |
| Manga Média Oficial · Preta | `media-preta-frente.png`, `media-preta-diagonal.png`, `media-preta-costa.png` | no ar |
| Manga Média Oficial · Laranja | `media-laranja-frente.png`, `media-laranja-diagonal.png`, `media-laranja-costa.png` | no ar |
| Short Feminino · Preto | `short-feminino-preto-frente.png`, `short-feminino-preto-diagonal.png`, `short-feminino-preto-costa.png` | no ar (3 ângulos) |
| Short Feminino · Laranja | `short-feminino-laranja-frente.png`, `short-feminino-laranja-diagonal.png`, `short-feminino-laranja-costa.png` | no ar (3 ângulos) |

Depois rode:

```bash
python3 scripts/uniformes-fotos.py --conferencia /tmp/conferencia.png
```

O script (só Pillow, sem remoção de fundo) corta a sobra transparente, deixa os
ângulos de cada peça na mesma altura e centralizados, salva 1600×2000 otimizado
em `public/uniformes/<peça>/<cor>/`, apaga os placeholders dessa cor e registra os
ângulos em `config/uniformes-fotos.json`. O mapeamento nome → pasta fica em `PIECES`.

**Imagem dupla** (frente | costas lado a lado, ex.: `short-fem-laranja-frente-costas.jpeg`):
use `python3 scripts/uniformes-dividir.py`, que corta ao meio e publica frente e costas.

### b) Mais ângulos e detalhe

Para acrescentar ângulos (`lateral`, `diagonal-2`) ou um close (`detalhe`, botão
"Detalhe" na ficha), inclua o arquivo no dicionário `PIECES` do
`scripts/uniformes-fotos.py` e rode o script de novo. Ordem do giro: `frente`,
`diagonal`, `lateral`, `costas`, `diagonal-2`. Os renders da primeira remessa
(regata, manga média masculina, short masculino) ficam direto em `raw-pecas/`.

| Já no ar (fotos reais) | Giro | Detalhe |
|---|---|---|
| Manga Média Masculina · Laranja | frente, diagonal, lateral, costas, diagonal-2 | sim |
| Regata Masculina · Laranja | frente, diagonal, costas, diagonal-2 | sim |
| Short Masculino · Preto | frente, diagonal, costas | — |
| Manga Média Oficial · Branca / Preta / Laranja | frente, diagonal, costas | — |
| Short Feminino · Preto | frente | — |

---

## 2. Fotos de atletas vestindo os uniformes (banners)

Salve em **`public/uniformes/campanhas/`** com o nome do banner. A foto é
detectada no build: basta salvar, fazer commit e publicar. Enquanto o arquivo não
existe, o banner mostra as fotos das peças flutuando.

| Arquivo | Onde aparece | Formato sugerido |
|---|---|---|
| `colecao-oficial.jpg` | Banner principal, no topo da loja | paisagem **16:9**, 2400×1350 |
| `masculino.jpg` | Banner "Em quadra · Masculino" (regata) | retrato **4:5**, 1600×2000 |
| `feminino.jpg` | Banner "Em quadra · Feminino" (short feminino) | retrato **4:5**, 1600×2000 |
| `manga-media.jpg` | Banner "Lançamento" (Manga Média nas 3 cores) | paisagem **16:9**, 2400×1350 |

- Aceita `.jpg`, `.jpeg`, `.png` ou `.webp` (JPG qualidade ~85 é o ideal; até ~1 MB).
- No banner principal e no de lançamento, o texto fica à **esquerda**: deixe o(a)
  atleta do centro para a direita. Nos banners 4:5, o texto fica **embaixo**:
  deixe o rosto no terço de cima.
- O ponto focal (`focus`, ex.: `"50% 25%"`), o texto, o botão e a peça que o
  botão abre ficam em `campaigns`, em `config/store.ts`.
- Use só fotos com autorização de uso de imagem dos(as) atletas.

---

## 3. Placeholders

`node scripts/uniformes-placeholders.mjs` recria os placeholders ilustrativos
(`frente`, `lado-dir`, `costas`, `lado-esq`) das cores que ainda não têm foto real.
Cores listadas em `config/uniformes-fotos.json` são puladas.

## 4. Peças, cores, preços e links

Edite `config/store.ts`:
- **Preço:** `price: 129.9` na peça (sem preço aparece "Sob consulta").
- **Nova cor:** acrescente em `COLORS` e na lista `colors` da peça, e crie a pasta
  `<peça>/<nova-cor>/` (ou acrescente ao `MAPA` do `uniformes-dividir.py`).
- **Selo:** `badge: "Novo"`.
- **Link de compra:** `externalBuyUrl` (padrão: WhatsApp da loja). `{mensagem}` no
  link é trocado pelo pedido (peça, gênero, cor e tamanho).
- **Esgotado:** `soldOut: ["preto"]` na peça marca a cor como esgotada.
- **Coleções** (cards que filtram a grade): `collections`.
