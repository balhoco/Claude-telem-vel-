/* Catalogo da VERTA. Partilhado pela loja, pela pagina de produto e pelo
   carrinho. Precos em euros. */

window.VERTA_PRODUTOS = [
  {
    id: "camisola-atlantico",
    nome: "Camisola Atlântico",
    categoria: "malhas",
    categoriaNome: "Malhas",
    preco: 129,
    precoAntigo: null,
    etiqueta: "Novo",
    imagem: "assets/img/p-camisola-atlantico.svg",
    tamanhos: ["XS", "S", "M", "L", "XL"],
    esgotados: ["XS"],
    resumo: "Malha grossa de lã merino, tricotada em Barcelos.",
    descricao:
      "Uma camisola pesada, feita para o vento do norte. A lã merino é " +
      "escovada duas vezes para ficar macia junto à pele sem perder " +
      "estrutura. Os ombros descaídos e as mangas ligeiramente largas dão-lhe " +
      "um caimento descontraído por cima de uma camisa.",
    composicao: "100% lã merino mulesing-free. Tricotada em Barcelos, Portugal.",
    cuidados: "Lavar à mão a 30°C ou limpeza a seco. Secar na horizontal.",
  },
  {
    id: "tshirt-linha",
    nome: "T-shirt Linha",
    categoria: "essenciais",
    categoriaNome: "Essenciais",
    preco: 39,
    precoAntigo: null,
    etiqueta: null,
    imagem: "assets/img/p-tshirt-linha.svg",
    tamanhos: ["XS", "S", "M", "L", "XL"],
    esgotados: [],
    resumo: "Jersey de algodão orgânico de 240 g, gola reforçada.",
    descricao:
      "A peça base de todo o guarda-roupa. Algodão orgânico fiado longo, " +
      "com 240 g/m² — pesado o suficiente para cair a direito e não " +
      "transparecer. A gola leva uma fita interior que evita que ceda com " +
      "as lavagens.",
    composicao: "100% algodão orgânico certificado GOTS. Confecionada em Guimarães.",
    cuidados: "Máquina a 30°C, com cores semelhantes. Não usar secador.",
  },
  {
    id: "hoodie-nevoeiro",
    nome: "Hoodie Nevoeiro",
    categoria: "essenciais",
    categoriaNome: "Essenciais",
    preco: 89,
    precoAntigo: 109,
    etiqueta: "Promoção",
    imagem: "assets/img/p-hoodie-nevoeiro.svg",
    tamanhos: ["S", "M", "L", "XL"],
    esgotados: ["XL"],
    resumo: "Moletão escovado por dentro, corte largo e capuz duplo.",
    descricao:
      "Moletão de 400 g escovado no avesso, com capuz de duas camadas que " +
      "se mantém de pé. Os punhos e a cintura levam elastano para aguentarem " +
      "anos de uso. Tingido em tons baixos, inspirado no nevoeiro da ria.",
    composicao: "85% algodão orgânico, 15% poliéster reciclado.",
    cuidados: "Máquina a 30°C do avesso. Não passar a ferro sobre o logótipo.",
  },
  {
    id: "casaco-ourique",
    nome: "Casaco Ourique",
    categoria: "casacos",
    categoriaNome: "Casacos",
    preco: 289,
    precoAntigo: null,
    etiqueta: "Edição limitada",
    imagem: "assets/img/p-casaco-ourique.svg",
    tamanhos: ["S", "M", "L", "XL"],
    esgotados: [],
    resumo: "Sobretudo de lã com forro em cupro e bolsos de foles.",
    descricao:
      "Um sobretudo comprido, de lapelas largas e cintura solta. A lã é " +
      "tecida na Covilhã a partir de fio reciclado, e o forro em cupro " +
      "desliza sobre camadas de malha sem prender. Fecha com três botões " +
      "de corozo.",
    composicao: "70% lã reciclada, 30% poliamida. Forro 100% cupro.",
    cuidados: "Apenas limpeza a seco. Escovar após cada uso.",
  },
  {
    id: "camisa-sal",
    nome: "Camisa Sal",
    categoria: "essenciais",
    categoriaNome: "Essenciais",
    preco: 79,
    precoAntigo: null,
    etiqueta: null,
    imagem: "assets/img/p-camisa-sal.svg",
    tamanhos: ["XS", "S", "M", "L", "XL"],
    esgotados: ["S"],
    resumo: "Linho lavado com gola macia e costuras francesas.",
    descricao:
      "Linho europeu lavado em pedra, que sai da caixa já com o toque de " +
      "uma camisa usada há anos. As costuras francesas escondem os remates " +
      "e deixam o interior tão limpo como o exterior.",
    composicao: "100% linho europeu. Confecionada em São João da Madeira.",
    cuidados: "Máquina a 30°C, ciclo suave. Passar a ferro ainda húmida.",
  },
  {
    id: "calcas-douro",
    nome: "Calças Douro",
    categoria: "calcas",
    categoriaNome: "Calças",
    preco: 119,
    precoAntigo: null,
    etiqueta: null,
    imagem: "assets/img/p-calcas-douro.svg",
    tamanhos: ["36", "38", "40", "42", "44"],
    esgotados: ["44"],
    resumo: "Ganga seca de 13 oz, corte direito e cintura alta.",
    descricao:
      "Ganga seca de tear estreito, 13 oz, que ganha a marca de quem a usa " +
      "ao fim de alguns meses. Corte direito da anca ao tornozelo, cintura " +
      "ligeiramente alta e cinco bolsos com rebites escondidos.",
    composicao: "100% algodão. Ganga tecida em Itália, confecionada em Braga.",
    cuidados: "Primeiras lavagens só ao fim de seis meses, do avesso, a frio.",
  },
  {
    id: "vestido-alentejo",
    nome: "Vestido Alentejo",
    categoria: "vestidos",
    categoriaNome: "Vestidos",
    preco: 149,
    precoAntigo: null,
    etiqueta: "Novo",
    imagem: "assets/img/p-vestido-alentejo.svg",
    tamanhos: ["XS", "S", "M", "L"],
    esgotados: [],
    resumo: "Vestido comprido em popelina, com cintura franzida.",
    descricao:
      "Popelina de algodão com um leve corpo, franzida à cintura e a cair " +
      "até meio da perna. Tem bolsos laterais fundos e abotoa até acima. " +
      "Tingido com pigmento de terra numa tinturaria de circuito fechado.",
    composicao: "100% algodão orgânico. Tingimento com água em circuito fechado.",
    cuidados: "Máquina a 30°C, ciclo suave. Passar a ferro a temperatura média.",
  },
  {
    id: "saia-caravela",
    nome: "Saia Caravela",
    categoria: "vestidos",
    categoriaNome: "Vestidos",
    preco: 99,
    precoAntigo: 129,
    etiqueta: "Promoção",
    imagem: "assets/img/p-saia-caravela.svg",
    tamanhos: ["XS", "S", "M", "L"],
    esgotados: ["XS", "L"],
    resumo: "Saia midi plissada em sarja fluida.",
    descricao:
      "Plissado permanente numa sarja leve que se move sem amarrotar. " +
      "A cintura é elástica por trás e lisa à frente, para assentar sem " +
      "marcar. Cai abaixo do joelho.",
    composicao: "68% viscose de bambu, 32% poliéster reciclado.",
    cuidados: "Lavar à mão a frio. Pendurar a secar. Não torcer.",
  },
  {
    id: "gorro-serra",
    nome: "Gorro Serra",
    categoria: "acessorios",
    categoriaNome: "Acessórios",
    preco: 35,
    precoAntigo: null,
    etiqueta: null,
    imagem: "assets/img/p-gorro-serra.svg",
    tamanhos: ["Tamanho único"],
    esgotados: [],
    resumo: "Gorro canelado em lã, com dobra dupla.",
    descricao:
      "Canelado 2x2 numa lã fina que não pica. A dobra dupla tapa as " +
      "orelhas quando é preciso e fica discreta quando não é.",
    composicao: "80% lã, 20% poliamida. Tricotado na Serra da Estrela.",
    cuidados: "Lavar à mão a frio. Secar na horizontal.",
  },
  {
    id: "saco-feira",
    nome: "Saco Feira",
    categoria: "acessorios",
    categoriaNome: "Acessórios",
    preco: 49,
    precoAntigo: null,
    etiqueta: null,
    imagem: "assets/img/p-saco-feira.svg",
    tamanhos: ["Tamanho único"],
    esgotados: [],
    resumo: "Tote em lona de algodão de 500 g, com bolso interior.",
    descricao:
      "Lona pesada, costurada com reforço em todos os pontos de tensão. " +
      "Aguenta a compra da semana e um portátil ao mesmo tempo. Bolso " +
      "interior com fecho para as chaves.",
    composicao: "100% algodão reciclado. Cosido em Alcanena.",
    cuidados: "Máquina a 30°C. Secar ao ar.",
  },
];

window.VERTA_CATEGORIAS = [
  { id: "todos", nome: "Tudo" },
  { id: "essenciais", nome: "Essenciais" },
  { id: "malhas", nome: "Malhas" },
  { id: "casacos", nome: "Casacos" },
  { id: "calcas", nome: "Calças" },
  { id: "vestidos", nome: "Vestidos" },
  { id: "acessorios", nome: "Acessórios" },
];
