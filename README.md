# Site do Advento

Landing page do Advento, o MMORPG cristão de guerra espiritual. Ela vai ser publicada em
`adventommorpg.github.io`. O objetivo principal é levar o visitante à
[Vakinha](https://www.vakinha.com.br/vaquinha/ajuda-para-criar-um-game-cristao-de-verdade).

HTML, CSS e JavaScript puros, sem build: o GitHub Pages serve a pasta como ela está.

## Abrir no computador

Abra `index.html` direto no navegador. Não precisa de servidor.

## Estrutura

| Arquivo | O que tem |
|---|---|
| `index.html` | Todo o conteúdo da página, em pt-BR |
| `styles.css` | Cores, tipografia e layout (tokens no início do arquivo) |
| `main.js` | Movimento: cabeçalho que se esconde, painel que abre, pilares fixos, cartas dos Dons, prévia dos lugares |
| `assets/` | Imagens, vídeo e fontes já reduzidos para a web |
| `tools/prepare_assets.py` | Gera o `assets/` a partir das pastas do workspace |

## Atualizar as imagens

As imagens vêm dos concepts aprovados em `advento-gdd/assets/` e do vídeo do devlog. Quando um
concept mudar, rode a partir desta pasta (precisa de Pillow e ffmpeg):

```
python tools/prepare_assets.py
```

Para trocar qual concept aparece em cada Dom ou lugar, edite os dicionários `DONS` e `WORLD` no
início do script.

## Fontes

Cinzel e Inter, ambas sob a licença SIL Open Font License. Os textos das licenças estão em
`assets/fonts/`.
