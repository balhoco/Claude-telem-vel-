# ATLANTIC — site de marca de roupa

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

## 3D e animações

- **Tecido em 3D** no hero da página inicial: WebGL escrito de raiz em
  `assets/js/superficie3d.js`, sem bibliotecas. Um pano subdividido ondula
  com sinusoides sobrepostas no vertex shader; a normal é calculada por
  diferenças finitas, o que faz a luz correr sobre o tecido.
- **Mar em 3D** no cabeçalho da loja, com ondas de Gerstner: a malha não sobe
  apenas, também se desloca na direção em que cada onda viaja, o que afila as
  cristas e alarga as cavas como na água a sério. Somam-se cinco trens de onda,
  dois deles quase opostos, por isso cruzam-se e batem um no outro — e é
  exatamente nesses encontros, onde a altura soma, que aparece a espuma.
  Ambas as cenas reagem ao ponteiro e têm animação de entrada.
- **Cortina de entrada** na primeira visita de cada sessão: a marca aparece,
  a linha cresce e a cortina levanta. Salta-se com um clique ou uma tecla.
- **Revelação ao deslizar**: secções e cartões sobem e aparecem em cascata
  quando entram no ecrã.
- **Cartões de produto inclinam em 3D** conforme a posição do rato.

Tudo isto tem alternativa: sem WebGL fica a ilustração fixa do hero; sem
`IntersectionObserver` o conteúdo aparece logo; e com `prefers-reduced-motion`
ligado no sistema não há cortina, nem cascata, nem inclinação, e o tecido
desenha um único fotograma parado. O CSS só esconde o conteúdo depois de o
JavaScript confirmar que está a correr, por isso uma falha de script nunca
deixa a página em branco. As cenas 3D também param sozinhas quando saem do
ecrã ou o separador fica escondido.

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
assets/js/superficie3d.js  motor WebGL: tecido (hero) e mar (loja)
assets/js/animacoes.js   cortina, revelação ao deslizar, inclinação dos cartões
assets/js/main.js        carrinho, filtros, ficha de produto, formulários
assets/img/*.svg         ilustrações geradas
tools/gerar-imagens.py   gera as imagens SVG a partir das silhuetas
```

Para acrescentar uma peça, basta juntar uma entrada em `assets/js/produtos.js`
e uma imagem em `assets/img/`. Para regerar as ilustrações:

```bash
python3 tools/gerar-imagens.py
```

## Versão de ficheiro único

Para partilhar o site por link, sem servidor nem pasta de ficheiros:

```bash
python3 tools/construir-pagina-unica.py        # escreve atlantic.html
```

O resultado é um só ficheiro HTML com o CSS, o JavaScript e as imagens lá
dentro, em ASCII puro (não tem `<head>` próprio onde declarar a codificação).
As cinco páginas ficam no mesmo documento e o fragmento do endereço escolhe
qual se vê: `#/inicio`, `#/loja`, `#/produto?id=...`, `#/marca`, `#/contacto`.
Os filtros e as âncoras continuam a funcionar (`#/loja?categoria=casacos`,
`#/contacto#tamanhos`).

Trocar de página não recarrega o documento — é só o fragmento a mudar. É o que
faz com que funcione também quando o ficheiro está embebido noutra página, onde
uma navegação a sério pode não chegar a lado nenhum.
