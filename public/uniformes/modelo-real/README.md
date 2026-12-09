# Modelos reais do provador

Fotos de modelos (masculino e feminino) vestindo cada combinação. Enquanto esta
pasta não tiver fotos, o provador monta o look com as fotos das próprias peças.

- Nome: `<id>-frente.png` e `<id>-costas.png`, ex.:
  `masculino-regata-laranja-short-preto-frente.png`
- Formato: 2:3 (1200×1800), corpo inteiro centralizado, cabeça perto do topo e pés
  perto da base, fundo transparente ou neutro. Mesma escala/posição em todas.
- Depois de salvar, cadastre em `config/store.ts` → `modelPhotos`:

```ts
modelPhoto("masculino-regata-laranja-short-preto", "masculino",
  { slug: "regata-masculina", color: "laranja" },
  { slug: "short-masculino", color: "preto" }),
```

O 5º argumento (opcional) ajusta o enquadramento de "Só Camisa" / "Só Short"
(frações da altura da foto).
