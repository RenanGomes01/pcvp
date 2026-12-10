# Fotos da Loja PCVP (`/loja`)

```
public/uniformes/
├── campanhas/                     ← fotos de ATLETAS vestindo os uniformes (banners)
├── manga-media-oficial/{branco,preto,laranja}/
├── manga-media-masculina/laranja/
├── regata-masculina/laranja/
├── short-masculino/preto/
└── short-feminino/{laranja,preto}/
```

Pastas brutas (fora do Git e do deploy, em `/raw-pecas/`):

```
raw-pecas/                ← renders já processados (regata, manga média masc., short masc.)
raw-pecas/nova-remessa/   ← NOVA REMESSA: imagens duplas e renders finais 2K do Flow
```

Quais peças/cores têm **foto real** (e em que ângulos) fica em
`config/uniformes-fotos.json`. Os scripts atualizam esse arquivo sozinhos; cores
fora dele usam os placeholders ilustrativos (selo "Prévia" na vitrine).

---

## 1. Renders finais 2K do Flow (peças)

### a) Nova remessa: frente e costas

Coloque em **`raw-pecas/nova-remessa/`** com estes nomes (PNG com fundo
transparente é o ideal: recorte limpo nos temas claro e escuro):

| Peça / cor na loja | Imagem dupla (frente \| costas lado a lado) | **ou** renders finais separados |
|---|---|---|
| Manga Média Oficial · Branca | `media-branca-frente-costas.jpg` | `media-branca-frente.png` + `media-branca-costas.png` |
| Manga Média Oficial · Preta | `media-preta-frente-costas.jpg` | `media-preta-frente.png` + `media-preta-costas.png` |
| Manga Média Oficial · Laranja | `media-laranja-frente-costas.jpeg` | `media-laranja-frente.png` + `media-laranja-costas.png` |
| Short Feminino · Laranja | `short-fem-laranja-frente-costas.jpeg` | `short-fem-laranja-frente.png` + `short-fem-laranja-costas.png` |
| Short Feminino · Preto | `short-fem-preto-frente-costas.jpeg` | `short-fem-preto-frente.png` + `short-fem-preto-costas.png` |

Aceita `.png`, `.jpg` ou `.jpeg`. Se existirem os dois, os **renders separados
têm prioridade** sobre a imagem dupla. Depois rode:

```bash
python3 scripts/uniformes-dividir.py --conferencia /tmp/conferencia-remessa.png
```

O script (só Pillow):
1. divide a imagem dupla **exatamente ao meio** (esquerda = frente, direita = costas);
2. recorta a sobra em volta da peça (pelo alfa ou pela cor do fundo);
3. deixa frente e costas na **mesma escala**, centralizadas, em 1600×2000;
4. salva em `public/uniformes/<peça>/<cor>/frente.png` e `costas.png`
   (ou `.jpg` se a foto tiver fundo, que é mantido);
5. apaga os placeholders daquela cor e registra a cor em `config/uniformes-fotos.json`.

Peças que ainda não chegaram são só listadas como "aguardando". O mapeamento
nome → pasta fica no dicionário `MAPA` do script.

### b) Giro completo (mais ângulos + detalhe)

Renders com fundo transparente e vários ângulos (como os da regata, manga média
masculina e short masculino) vão direto em **`raw-pecas/`** e são padronizados por:

```bash
python3 scripts/uniformes-fotos.py --conferencia /tmp/conferencia.png
```

Edite o dicionário `PIECES` (pasta de saída → ângulo → arquivo bruto) e ajuste
a entrada da cor em `config/uniformes-fotos.json`, ex.:

```json
"manga-media-oficial/laranja": { "angles": ["frente", "diagonal", "lateral", "costas", "diagonal-2"], "detail": true }
```

Ângulos aceitos, na ordem do giro: `frente`, `diagonal`, `lateral`, `costas`,
`diagonal-2`. `detail: true` usa `detalhe.png` (close do peito, botão "Detalhe").

| Já no ar (fotos reais) | Giro | Detalhe |
|---|---|---|
| Manga Média Masculina · Laranja | frente, diagonal, lateral, costas, diagonal-2 | sim |
| Regata Masculina · Laranja | frente, diagonal, costas, diagonal-2 | sim |
| Short Masculino · Preto | frente, diagonal, costas | — |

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
