/* ATLANTIC — animações de entrada.

   Três peças independentes, todas desligadas se o utilizador tiver
   "prefers-reduced-motion" ligado no sistema:

     1. cortina  — abertura da marca na primeira visita de cada sessão;
     2. revelar  — conteúdo que sobe e aparece ao entrar no ecrã;
     3. inclinar — cartões de produto que rodam em 3D com o ponteiro.

   O conteúdo nunca depende destas animações para ficar visível: o CSS só
   esconde os elementos quando o JavaScript confirma que está a correr. */

window.AtlanticAnim = (function () {
  "use strict";

  var CHAVE_CORTINA = "atlantic:cortina";

  var menosMovimento = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $$(seletor, contexto) {
    return Array.prototype.slice.call(
      (contexto || document).querySelectorAll(seletor)
    );
  }

  /* --- 1. Cortina de entrada -------------------------------------------- */

  function cortina() {
    var no = document.getElementById("cortina");
    if (!no) return;

    var jaVista = false;
    try {
      jaVista = sessionStorage.getItem(CHAVE_CORTINA) === "1";
    } catch (erro) {
      jaVista = false;
    }

    if (menosMovimento || jaVista) {
      no.parentNode.removeChild(no);
      return;
    }

    try {
      sessionStorage.setItem(CHAVE_CORTINA, "1");
    } catch (erro) {
      /* modo privado: a cortina volta a aparecer, não é grave */
    }

    document.body.classList.add("com-cortina");
    no.classList.add("esta-a-entrar");

    function levantar() {
      no.classList.add("esta-a-sair");
      document.body.classList.remove("com-cortina");
      window.setTimeout(function () {
        if (no.parentNode) no.parentNode.removeChild(no);
      }, 900);
    }

    var temporizador = window.setTimeout(levantar, 1900);

    /* Quem não quiser esperar salta com um clique ou uma tecla. */
    function saltar() {
      window.clearTimeout(temporizador);
      levantar();
    }
    no.addEventListener("click", saltar);
    document.addEventListener("keydown", function aoTeclar(evento) {
      if (evento.key === "Escape" || evento.key === "Enter") {
        document.removeEventListener("keydown", aoTeclar);
        saltar();
      }
    });
  }

  /* --- 2. Revelar ao entrar no ecrã ------------------------------------- */

  var observador = null;

  function prepararObservador() {
    if (observador || !window.IntersectionObserver) return;
    observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add("revelado");
        observador.unobserve(entrada.target);
      });
    }, { threshold: 0.05, rootMargin: "0px 0px -4% 0px" });
  }

  /* Marca os filhos com um atraso crescente, para entrarem em cascata. */
  function escalonar(raiz) {
    var grupos = $$("[data-revelar-grupo]", raiz);
    if (raiz.hasAttribute && raiz.hasAttribute("data-revelar-grupo")) {
      grupos.push(raiz);
    }
    grupos.forEach(function (grupo) {
      $$(":scope > *", grupo).forEach(function (filho, indice) {
        filho.setAttribute("data-revelar", "");
        filho.style.setProperty("--atraso", (indice % 8) * 70 + "ms");
      });
    });
  }

  /* `imediato` serve para conteúdo que acabou de ser trocado por acção do
     utilizador — por exemplo os filtros da loja. Nesse caso não faz sentido
     esperar que a grelha entre no ecrã: ela já está debaixo dos olhos de
     quem carregou no botão, e ficaria em branco até alguém deslizar. */
  function observar(raiz, opcoes) {
    raiz = raiz || document;
    escalonar(raiz);

    var alvos = $$("[data-revelar]", raiz);
    if (raiz !== document && raiz.hasAttribute &&
        raiz.hasAttribute("data-revelar")) {
      alvos.push(raiz);
    }

    var imediato = !!(opcoes && opcoes.imediato);

    if (menosMovimento || !observador || imediato) {
      /* Um fotograma de intervalo para o browser registar o estado escondido
         e a transição correr, em vez de o conteúdo saltar já visível. */
      requestAnimationFrame(function () {
        alvos.forEach(function (no) { no.classList.add("revelado"); });
      });
      return;
    }

    alvos.forEach(function (no) {
      if (!no.classList.contains("revelado")) observador.observe(no);
    });
  }

  /* --- 3. Inclinação 3D dos cartões ------------------------------------- */

  function inclinar(raiz) {
    if (menosMovimento) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    $$(".cartao-produto", raiz || document).forEach(function (cartao) {
      if (cartao.dataset.inclinavel === "1") return;
      cartao.dataset.inclinavel = "1";

      var media = cartao.querySelector(".cartao-produto__media");
      if (!media) return;

      var pedido = null;
      var alvoX = 0;
      var alvoY = 0;

      function aplicar() {
        pedido = null;
        media.style.transform =
          "perspective(900px) rotateX(" + alvoX.toFixed(2) + "deg) rotateY(" +
          alvoY.toFixed(2) + "deg) scale(1.02)";
      }

      cartao.addEventListener("mousemove", function (evento) {
        var caixa = media.getBoundingClientRect();
        if (!caixa.width || !caixa.height) return;
        var x = (evento.clientX - caixa.left) / caixa.width - 0.5;
        var y = (evento.clientY - caixa.top) / caixa.height - 0.5;
        alvoY = x * 13;
        alvoX = -y * 13;
        if (pedido === null) pedido = requestAnimationFrame(aplicar);
      });

      cartao.addEventListener("mouseleave", function () {
        if (pedido !== null) {
          cancelAnimationFrame(pedido);
          pedido = null;
        }
        media.style.transform = "";
      });
    });
  }

  /* --- Arranque --------------------------------------------------------- */

  function iniciar() {
    document.documentElement.classList.add("com-animacoes");
    prepararObservador();
    cortina();
    observar(document);
    inclinar(document);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }

  /* main.js chama isto depois de desenhar produtos novos na loja. */
  return {
    observar: function (raiz, opcoes) {
      prepararObservador();
      observar(raiz, opcoes);
      inclinar(raiz);
    },
  };
})();
