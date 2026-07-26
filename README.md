# VERTA — site de marca de roupa

Site estático completo para uma marca de roupa fictícia portuguesa. Sem
dependências, sem build: são ficheiros HTML, CSS e JavaScript que abrem
diretamente no browser.

## Páginas

| Ficheiro        | O que é                                                        |
| --------------- | -------------------------------------------------------------- |
| `index.html`    | Página inicial: hero, peças em destaque, atelier, newsletter    |
| `loja.html`     | Catálogo com filtros por categoria e ordenação                  |
| `produto.html`  | Ficha de produto (`?id=camisola-atlantico`), tamanhos, sugestões|
| `sobre.html`    | A marca, matéria-prima, oficinas, números                       |
| `contacto.html` | Formulário, guia de tamanhos e perguntas frequentes             |

## Funcionalidades

- Carrinho com gaveta lateral, guardado em `localStorage` — persiste entre
  páginas e sessões.
- Filtros por categoria refletidos no URL (`loja.html?categoria=casacos`),
  partilháveis e recarregáveis.
- Ordenação por preço e por nome.
- Seleção de tamanhos com esgotados desativados; peças sem stock não podem
  ser adicionadas.
- Modo claro e escuro automático, conforme a preferência do sistema.
- Responsivo, com menu móvel, navegação por teclado e `prefers-reduced-motion`.

Os formulários e o botão de finalizar compra são de demonstração: mostram uma
confirmação, mas não enviam nada nem processam pagamentos.

## Ver localmente

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```

Um servidor é necessário porque a ficha de produto lê o `id` do URL.

## Estrutura

```
assets/css/style.css     folha de estilos única
assets/js/produtos.js    catálogo (preços, tamanhos, textos)
assets/js/main.js        carrinho, filtros, ficha de produto, formulários
assets/img/*.svg         ilustrações geradas
tools/gerar-imagens.py   gera as imagens SVG a partir das silhuetas
```

Para acrescentar uma peça, basta juntar uma entrada em `assets/js/produtos.js`
e uma imagem em `assets/img/`. Para regerar as ilustrações:

```bash
python3 tools/gerar-imagens.py
```
