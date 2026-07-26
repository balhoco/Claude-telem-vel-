/* ATLANTIC — comportamento partilhado por todas as paginas.
   Sem dependencias externas: menu, carrinho em localStorage, grelha da loja,
   pagina de produto e formularios. */

(function () {
  "use strict";

  var CHAVE_CARRINHO = "atlantic:carrinho";
  var ENVIO_GRATIS = 75;

  /* Endereços das páginas. A versão de ficheiro único do site (ver
     tools/construir-pagina-unica.py) substitui-os por rotas suas antes de
     carregar este ficheiro. */
  var LIGACOES = window.ATLANTIC_LIGACOES || {
    loja: "loja.html",
    produto: "produto.html?id=",
  };

  var produtos = window.ATLANTIC_PRODUTOS || [];
  var categorias = window.ATLANTIC_CATEGORIAS || [];

  /* De onde vêm a categoria e o id da peça. No site normal são os
     parâmetros do endereço; na versão de ficheiro único é o roteador que
     os fornece, porque aí a "página" vive toda no mesmo documento. */
  function parametrosUrl() {
    if (window.ATLANTIC_PARAMETROS) return window.ATLANTIC_PARAMETROS();
    return new URLSearchParams(window.location.search);
  }

  function guardarCategoriaNoUrl(categoria) {
    if (window.ATLANTIC_GUARDAR_CATEGORIA) {
      window.ATLANTIC_GUARDAR_CATEGORIA(categoria);
      return;
    }
    var url = new URL(window.location.href);
    if (categoria === "todos") url.searchParams.delete("categoria");
    else url.searchParams.set("categoria", categoria);
    history.replaceState(null, "", url);
  }

  /* --- Utilitarios ----------------------------------------------------- */

  function $(seletor, contexto) {
    return (contexto || document).querySelector(seletor);
  }

  function $$(seletor, contexto) {
    return Array.prototype.slice.call(
      (contexto || document).querySelectorAll(seletor)
    );
  }

  var formatador = new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  function euros(valor) {
    return formatador.format(valor);
  }

  function porId(id) {
    for (var i = 0; i < produtos.length; i++) {
      if (produtos[i].id === id) return produtos[i];
    }
    return null;
  }

  function escapar(texto) {
    return String(texto).replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c];
    });
  }

  /* --- Estado do carrinho ---------------------------------------------- */

  function lerCarrinho() {
    try {
      var bruto = JSON.parse(localStorage.getItem(CHAVE_CARRINHO));
      if (!Array.isArray(bruto)) return [];
      return bruto.filter(function (linha) {
        return linha && porId(linha.id) && linha.quantidade > 0;
      });
    } catch (erro) {
      return [];
    }
  }

  function guardarCarrinho(carrinho) {
    try {
      localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(carrinho));
    } catch (erro) {
      /* localStorage indisponivel (modo privado): o carrinho vive so na pagina */
    }
    desenharCarrinho(carrinho);
  }

  function adicionarAoCarrinho(id, tamanho, quantidade) {
    var carrinho = lerCarrinho();
    var existente = null;
    for (var i = 0; i < carrinho.length; i++) {
      if (carrinho[i].id === id && carrinho[i].tamanho === tamanho) {
        existente = carrinho[i];
        break;
      }
    }
    if (existente) {
      existente.quantidade += quantidade || 1;
    } else {
      carrinho.push({ id: id, tamanho: tamanho, quantidade: quantidade || 1 });
    }
    guardarCarrinho(carrinho);
    abrirGaveta();
  }

  function alterarQuantidade(indice, delta) {
    var carrinho = lerCarrinho();
    if (!carrinho[indice]) return;
    carrinho[indice].quantidade += delta;
    if (carrinho[indice].quantidade < 1) carrinho.splice(indice, 1);
    guardarCarrinho(carrinho);
  }

  function removerLinha(indice) {
    var carrinho = lerCarrinho();
    carrinho.splice(indice, 1);
    guardarCarrinho(carrinho);
  }

  function totalCarrinho(carrinho) {
    return carrinho.reduce(function (soma, linha) {
      var produto = porId(linha.id);
      return soma + (produto ? produto.preco * linha.quantidade : 0);
    }, 0);
  }

  function pecasCarrinho(carrinho) {
    return carrinho.reduce(function (soma, linha) {
      return soma + linha.quantidade;
    }, 0);
  }

  /* --- Gaveta do carrinho ---------------------------------------------- */

  var gaveta = $("#gaveta-carrinho");
  var veu = $("#veu");
  var abridorAnterior = null;

  function abrirGaveta() {
    if (!gaveta) return;
    abridorAnterior = document.activeElement;
    gaveta.classList.add("esta-aberta");
    gaveta.setAttribute("aria-hidden", "false");
    if (veu) veu.classList.add("esta-aberto");
    document.body.style.overflow = "hidden";
    var fechar = $(".fechar", gaveta);
    if (fechar) fechar.focus();
  }

  function fecharGaveta() {
    if (!gaveta) return;
    gaveta.classList.remove("esta-aberta");
    gaveta.setAttribute("aria-hidden", "true");
    if (veu) veu.classList.remove("esta-aberto");
    document.body.style.overflow = "";
    if (abridorAnterior && abridorAnterior.focus) abridorAnterior.focus();
  }

  function desenharCarrinho(carrinho) {
    carrinho = carrinho || lerCarrinho();

    $$("[data-contador-carrinho]").forEach(function (no) {
      var pecas = pecasCarrinho(carrinho);
      no.textContent = pecas;
      no.hidden = pecas === 0;
    });

    var lista = $("#lista-carrinho");
    if (!lista) return;

    if (carrinho.length === 0) {
      lista.innerHTML =
        '<li class="vazio"><p>O teu carrinho está vazio.</p>' +
        '<a class="ligacao-seta" href="' + LIGACOES.loja + '">Ver a loja</a></li>';
    } else {
      lista.innerHTML = carrinho
        .map(function (linha, indice) {
          var produto = porId(linha.id);
          return (
            '<li class="linha-carrinho">' +
            '<img src="' + produto.imagem + '" alt="" width="68" height="88">' +
            "<div>" +
            '<p class="linha-carrinho__nome">' + escapar(produto.nome) + "</p>" +
            '<p class="linha-carrinho__meta">Tamanho ' + escapar(linha.tamanho) + "</p>" +
            '<div class="quantidade">' +
            '<button type="button" data-acao="menos" data-indice="' + indice +
            '" aria-label="Diminuir quantidade de ' + escapar(produto.nome) + '">−</button>' +
            "<span>" + linha.quantidade + "</span>" +
            '<button type="button" data-acao="mais" data-indice="' + indice +
            '" aria-label="Aumentar quantidade de ' + escapar(produto.nome) + '">+</button>' +
            "</div>" +
            "</div>" +
            "<div>" +
            '<p class="preco">' + euros(produto.preco * linha.quantidade) + "</p>" +
            '<button type="button" class="remover" data-acao="remover" data-indice="' +
            indice + '">Remover</button>' +
            "</div>" +
            "</li>"
          );
        })
        .join("");
    }

    var total = totalCarrinho(carrinho);
    var noTotal = $("#total-carrinho");
    if (noTotal) noTotal.textContent = euros(total);

    var nota = $("#nota-envio");
    if (nota) {
      if (carrinho.length === 0) {
        nota.textContent = "Envio grátis em Portugal acima de " + euros(ENVIO_GRATIS) + ".";
      } else if (total >= ENVIO_GRATIS) {
        nota.textContent = "Envio grátis incluído.";
      } else {
        nota.textContent =
          "Faltam " + euros(ENVIO_GRATIS - total) + " para envio grátis.";
      }
    }

    var finalizar = $("#finalizar");
    if (finalizar) finalizar.disabled = carrinho.length === 0;
  }

  function ligarGaveta() {
    $$("[data-abrir-carrinho]").forEach(function (botao) {
      botao.addEventListener("click", abrirGaveta);
    });
    $$("[data-fechar-carrinho]").forEach(function (botao) {
      botao.addEventListener("click", fecharGaveta);
    });
    if (veu) veu.addEventListener("click", fecharGaveta);

    document.addEventListener("keydown", function (evento) {
      if (evento.key === "Escape") fecharGaveta();
    });

    var lista = $("#lista-carrinho");
    if (lista) {
      lista.addEventListener("click", function (evento) {
        var botao = evento.target.closest("button[data-acao]");
        if (!botao) return;
        var indice = Number(botao.dataset.indice);
        if (botao.dataset.acao === "mais") alterarQuantidade(indice, 1);
        if (botao.dataset.acao === "menos") alterarQuantidade(indice, -1);
        if (botao.dataset.acao === "remover") removerLinha(indice);
      });
    }

    var finalizar = $("#finalizar");
    if (finalizar) {
      finalizar.addEventListener("click", function () {
        var aviso = $("#aviso-finalizar");
        if (aviso) {
          aviso.hidden = false;
          aviso.textContent =
            "Esta é uma loja de demonstração — não há pagamentos reais.";
        }
      });
    }
  }

  /* --- Menu movel ------------------------------------------------------- */

  function ligarMenu() {
    var botao = $("#alternar-menu");
    var navegacao = $("#navegacao");
    if (!botao || !navegacao) return;

    botao.addEventListener("click", function () {
      var aberto = navegacao.classList.toggle("esta-aberta");
      botao.setAttribute("aria-expanded", String(aberto));
    });

    $$("a", navegacao).forEach(function (ligacao) {
      ligacao.addEventListener("click", function () {
        navegacao.classList.remove("esta-aberta");
        botao.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* --- Cartoes de produto ---------------------------------------------- */

  function cartaoProduto(produto) {
    var etiqueta = produto.etiqueta
      ? '<span class="etiqueta">' + escapar(produto.etiqueta) + "</span>"
      : "";
    var preco = produto.precoAntigo
      ? "<s>" + euros(produto.precoAntigo) + "</s>" + euros(produto.preco)
      : euros(produto.preco);
    var ligacao = LIGACOES.produto + encodeURIComponent(produto.id);

    return (
      '<article class="cartao-produto">' +
      '<a class="cartao-produto__media" href="' + ligacao + '">' +
      etiqueta +
      '<img src="' + produto.imagem + '" alt="' + escapar(produto.nome) +
      '" width="800" height="1000" loading="lazy">' +
      "</a>" +
      '<h3 class="cartao-produto__titulo"><a href="' + ligacao + '">' +
      escapar(produto.nome) + "</a></h3>" +
      '<p class="cartao-produto__categoria">' + escapar(produto.categoriaNome) + "</p>" +
      '<p class="preco">' + preco + "</p>" +
      '<a class="botao botao--vazio" href="' + ligacao + '">Ver peça</a>' +
      "</article>"
    );
  }

  /* Avisa o módulo de animações de que há cartões novos no DOM. */
  function animarNovos(raiz, imediato) {
    if (window.AtlanticAnim) {
      window.AtlanticAnim.observar(raiz, { imediato: !!imediato });
    }
  }

  /* --- Tecido em 3D ----------------------------------------------------- */

  function ligarSuperficies3D() {
    if (!window.AtlanticSuperficie3D) return;
    var montar = window.AtlanticSuperficie3D.montarQuandoVisivel;

    montar($("#tela-hero"), {
      modo: "tecido",
      corA: "#3d4b54",
      corB: "#c3b9a4",
      corLuz: "#f6f2e8",
      aoMontar: function () {
        var seccao = $("#hero");
        if (seccao) seccao.classList.add("tem-3d");
      },
    });

    montar($("#tela-loja"), {
      modo: "mar",
      corFunda: "#0e2c38",
      corRasa: "#4f868c",
      corCeu: "#d3dad4",
      corEspuma: "#f2f5f1",
      corLuz: "#fbf6ea",
      aoImpacto: mostrarSeloLoja,
    });
  }

  /* A marca sai do rebentamento das duas vagas, fica um momento e sai. */
  function mostrarSeloLoja() {
    var selo = $("#selo-loja");
    if (!selo) return;
    if (window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var banda = $("#cabecalho-loja");
    if (banda) banda.classList.add("esta-em-abertura");
    selo.classList.add("esta-a-surgir");

    window.setTimeout(function () {
      selo.classList.add("esta-a-sair");
      if (banda) banda.classList.remove("esta-em-abertura");
    }, 2200);
  }

  /* --- Pagina inicial --------------------------------------------------- */

  function ligarDestaques() {
    var alvo = $("#destaques");
    if (!alvo) return;
    var destaque = produtos.slice(0, 4);
    alvo.innerHTML = destaque.map(cartaoProduto).join("");
    animarNovos(alvo);
  }

  /* --- Loja ------------------------------------------------------------- */

  var recarregarLoja = null;

  function ligarLoja() {
    var grelha = $("#grelha-loja");
    if (!grelha) return;

    var filtros = $("#filtros");
    var ordenar = $("#ordenar");
    var contagem = $("#contagem");
    var conhecidas = categorias.map(function (c) { return c.id; });

    function categoriaDoUrl() {
      var c = parametrosUrl().get("categoria") || "todos";
      return conhecidas.indexOf(c) === -1 ? "todos" : c;
    }

    var categoriaAtiva = categoriaDoUrl();

    function marcarBotoes() {
      $$(".filtro", filtros).forEach(function (botao) {
        botao.setAttribute(
          "aria-pressed",
          String(botao.dataset.categoria === categoriaAtiva)
        );
      });
    }

    if (filtros) {
      filtros.innerHTML = categorias
        .map(function (categoria) {
          return (
            '<button type="button" class="filtro" data-categoria="' +
            categoria.id + '" aria-pressed="' +
            (categoria.id === categoriaAtiva) + '">' +
            escapar(categoria.nome) + "</button>"
          );
        })
        .join("");

      filtros.addEventListener("click", function (evento) {
        var botao = evento.target.closest(".filtro");
        if (!botao) return;
        categoriaAtiva = botao.dataset.categoria;
        marcarBotoes();
        guardarCategoriaNoUrl(categoriaAtiva);
        desenhar();
      });
    }

    if (ordenar) ordenar.addEventListener("change", desenhar);

    var primeiroDesenho = true;

    function desenhar() {
      var visiveis = produtos.filter(function (produto) {
        return categoriaAtiva === "todos" || produto.categoria === categoriaAtiva;
      });

      var criterio = ordenar ? ordenar.value : "destaque";
      if (criterio === "preco-asc") {
        visiveis.sort(function (a, b) { return a.preco - b.preco; });
      } else if (criterio === "preco-desc") {
        visiveis.sort(function (a, b) { return b.preco - a.preco; });
      } else if (criterio === "nome") {
        visiveis.sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt"); });
      }

      grelha.innerHTML = visiveis.length
        ? visiveis.map(cartaoProduto).join("")
        : '<p class="vazio">Não há peças nesta categoria de momento.</p>';

      if (contagem) {
        contagem.textContent =
          visiveis.length + (visiveis.length === 1 ? " peça" : " peças");
      }

      /* No primeiro desenho a grelha entra em cascata à medida que aparece;
         depois de um filtro, aparece já. */
      animarNovos(grelha, !primeiroDesenho);
      primeiroDesenho = false;
    }

    /* O roteador da versão de ficheiro único chama isto quando se volta à
       loja, para a grelha acompanhar a categoria que vem do endereço. */
    recarregarLoja = function () {
      categoriaAtiva = categoriaDoUrl();
      marcarBotoes();
      desenhar();
    };

    desenhar();
  }

  /* --- Pagina de produto ------------------------------------------------ */

  function ligarProduto() {
    var raiz = $("#pagina-produto");
    if (!raiz) return;

    var produto = porId(parametrosUrl().get("id") || "");

    if (!produto) {
      raiz.innerHTML =
        '<div class="vazio"><h1>Peça não encontrada</h1>' +
        "<p>O link pode estar errado ou a peça já não está disponível.</p>" +
        '<a class="botao" href="' + LIGACOES.loja + '">Voltar à loja</a></div>';
      return;
    }

    document.title = produto.nome + " — ATLANTIC";
    var meta = $('meta[name="description"]');
    if (meta) meta.setAttribute("content", produto.resumo);

    var disponiveis = produto.tamanhos.filter(function (tamanho) {
      return produto.esgotados.indexOf(tamanho) === -1;
    });
    var selecionado = disponiveis[0] || null;

    var preco = produto.precoAntigo
      ? "<s>" + euros(produto.precoAntigo) + "</s>" + euros(produto.preco)
      : euros(produto.preco);

    raiz.innerHTML =
      '<div class="produto__media">' +
      '<img src="' + produto.imagem + '" alt="' + escapar(produto.nome) +
      '" width="800" height="1000">' +
      "</div>" +
      "<div>" +
      '<p class="chapeu">' + escapar(produto.categoriaNome) + "</p>" +
      "<h1>" + escapar(produto.nome) + "</h1>" +
      '<p class="produto__preco">' + preco + "</p>" +
      "<p>" + escapar(produto.descricao) + "</p>" +
      '<div class="grupo-opcoes">' +
      '<p class="grupo-opcoes__titulo" id="titulo-tamanhos">Tamanho</p>' +
      '<div class="tamanhos" role="group" aria-labelledby="titulo-tamanhos">' +
      produto.tamanhos
        .map(function (tamanho) {
          var esgotado = produto.esgotados.indexOf(tamanho) !== -1;
          return (
            '<button type="button" class="tamanho" data-tamanho="' +
            escapar(tamanho) + '" aria-pressed="' +
            String(tamanho === selecionado) + '"' +
            (esgotado ? " disabled" : "") + ">" +
            escapar(tamanho) + "</button>"
          );
        })
        .join("") +
      "</div>" +
      "</div>" +
      '<button type="button" class="botao botao--largo" id="adicionar"' +
      (selecionado ? "" : " disabled") + ">" +
      (selecionado ? "Adicionar ao carrinho" : "Esgotado") +
      "</button>" +
      '<p class="nota-envio" style="margin-top:.9rem">Envio grátis acima de ' +
      euros(ENVIO_GRATIS) + " · Devoluções até 30 dias</p>" +
      '<div class="detalhes">' +
      "<details open><summary>Composição</summary><p>" +
      escapar(produto.composicao) + "</p></details>" +
      "<details><summary>Cuidados</summary><p>" +
      escapar(produto.cuidados) + "</p></details>" +
      "<details><summary>Envios e devoluções</summary><p>Expedimos em 24 h " +
      "úteis a partir do armazém de Aveiro. Entrega em 2–3 dias em Portugal " +
      "continental e 4–6 dias na Europa. Aceitamos devoluções durante 30 " +
      "dias, com a peça por usar e com etiqueta.</p></details>" +
      "</div>" +
      "</div>";

    var migalha = $("#migalha-produto");
    if (migalha) migalha.textContent = produto.nome;

    $$(".tamanho", raiz).forEach(function (botao) {
      botao.addEventListener("click", function () {
        selecionado = botao.dataset.tamanho;
        $$(".tamanho", raiz).forEach(function (outro) {
          outro.setAttribute(
            "aria-pressed",
            String(outro.dataset.tamanho === selecionado)
          );
        });
      });
    });

    var adicionar = $("#adicionar", raiz);
    if (adicionar) {
      adicionar.addEventListener("click", function () {
        if (!selecionado) return;
        adicionarAoCarrinho(produto.id, selecionado, 1);
      });
    }

    var relacionados = $("#relacionados");
    if (relacionados) {
      var sugestoes = produtos
        .filter(function (outro) {
          return outro.id !== produto.id && outro.categoria === produto.categoria;
        })
        .concat(
          produtos.filter(function (outro) {
            return outro.id !== produto.id && outro.categoria !== produto.categoria;
          })
        )
        .slice(0, 4);
      relacionados.innerHTML = sugestoes.map(cartaoProduto).join("");
      animarNovos(relacionados);
    }
  }

  /* --- Formularios ------------------------------------------------------ */

  function ligarFormularios() {
    $$("form[data-demo]").forEach(function (formulario) {
      formulario.addEventListener("submit", function (evento) {
        evento.preventDefault();
        var estado = $("[data-estado]", formulario);
        if (estado) {
          estado.hidden = false;
          estado.textContent = formulario.dataset.demo;
        }
        formulario.reset();
      });
    });
  }

  /* --- Ano no rodape ---------------------------------------------------- */

  function ligarAno() {
    $$("[data-ano]").forEach(function (no) {
      no.textContent = new Date().getFullYear();
    });
  }

  /* --- Arranque --------------------------------------------------------- */

  function iniciar() {
    ligarMenu();
    ligarGaveta();
    ligarSuperficies3D();
    ligarDestaques();
    ligarLoja();
    ligarProduto();
    ligarFormularios();
    ligarAno();
    desenharCarrinho();
  }

  /* Usado só pela versão de ficheiro único: quando a rota muda, o conteúdo
     da nova página é redesenhado e a tela 3D dessa página, que até aí
     estava escondida, é finalmente montada. */
  window.AtlanticApp = {
    aoMudarRota: function () {
      if (recarregarLoja) recarregarLoja();
      ligarProduto();
      ligarSuperficies3D();
    },
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
