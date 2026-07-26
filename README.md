# ATLANTIC — site de marca de roupa

Site estático completo para uma marca de roupa fictícia portuguesa. Sem
dependências, sem build: são ficheiros HTML, CSS e JavaScript que abrem
diretamente no browser.

## Páginas

| Ficheiro        | O que é                                                        |
| --------------- | -------------------------------------------------------------- |
| `index.html`    | Página inicial: hero, peças em destaque, atelier, newsletter    |
| `loja.html`     | Catálogo com filtros por categoria e ordenação                  |
| `produto.html`  | Ficha de produto (`?id=camisola-mare`), tamanhos, sugestões|
| `sobre.html`    | A marca, matéria-prima, oficinas, números                       |
| `contacto.html` | Formulário, guia de tamanhos e perguntas frequentes             |

## 3D e animações

- **Tecido em 3D** no hero da página inicial: WebGL escrito de raiz em
  `assets/js/superficie3d.js`, sem bibliotecas. Um pano subdividido ondula
  com sinusoides sobrepostas no vertex shader; a normal é calculada por
  diferenças finitas, o que faz a luz correr sobre o tecido.
- **Abertura da loja**: ao entrar, duas vagas entram pelos lados, caminham uma
  para a outra e batem ao centro; do rebentamento sai o tridente com o nome da
  marca, que fica um momento e devolve a faixa ao cabeçalho. O mar de fundo usa
  ondas de Gerstner — a malha não sobe apenas, também se desloca na direção em
  que cada onda viaja, o que afila as cristas e alarga as cavas como na água a
  sério. As duas vagas têm o perfil `sech²` de uma onda solitária, e a espuma
  nasce da inclinação da superfície, que é onde a água rebenta.

- **Abertura do site**: a página abre no mar. Duas vagas batem uma na outra,
  o nome da marca sobe da água, e a cortina levanta. Corre a
  cada carregamento — como trocar de página não recarrega o documento, não se
  repete a cada clique na navegação — e salta-se com um toque ou uma tecla.
- **Revelação ao deslizar**: secções e cartões sobem e aparecem em cascata
  quando entram no ecrã.
- **Cartões de produto inclinam em 3D** conforme a posição do rato.

Para afinar a abertura sem depender da velocidade a que a máquina desenha,
`window.ATLANTIC_TEMPO_INTRO = 2.5` congela-a nesse instante, e
`window.ATLANTIC_FORCAR_2D = true` mostra o que aparece a quem não tem WebGL.

Tudo isto tem alternativa: sem WebGL o mar passa a uma versão em Canvas 2D —
camadas de água a profundidades diferentes, com as mesmas duas vagas a bater
uma na outra — e o hero fica pela ilustração fixa; sem
`IntersectionObserver` o conteúdo aparece logo; e com `prefers-reduced-motion`
ligado no sistema não há cortina, nem cascata, nem inclinação, e o tecido
desenha um único fotograma parado. O CSS só esconde o conteúdo depois de o
JavaScript confirmar que está a correr, por isso uma falha de script nunca
deixa a página em branco. As cenas 3D também param sozinhas quando saem do
ecrã ou o separador fica escondido.

## Logótipo

O logótipo é só o nome: `ATLANTIC`, uma risca fina e `Est · 2023` por baixo.
Não é uma imagem — é texto com CSS (`.marca`), por isso fica nítido em
qualquer ecrã e acompanha o tema. Onde há espaço leva a risca e o ano
(`.marca--completa`, no rodapé, na abertura e no selo da loja); no cabeçalho
fica só a palavra.

A única imagem de marca é `assets/img/logo.svg`, o "A" para o ícone do
separador — onde uma palavra não cabe.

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
