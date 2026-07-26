#!/usr/bin/env python3
"""Junta o site todo num unico ficheiro HTML, para partilhar por link.

Uso: python3 tools/construir-pagina-unica.py [destino.html]

O resultado tem o CSS, o JavaScript e as imagens SVG la dentro, sem pedidos
a ficheiros externos. As cinco paginas ficam no mesmo documento e o fragmento
do endereco escolhe qual se ve: #/inicio, #/loja, #/produto?id=..., #/marca,
#/contacto. Trocar de pagina nao recarrega nada — o que faz com que funcione
tambem quando o ficheiro esta embebido noutra pagina.
"""

import base64
import io
import os
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ordem das paginas: nome da rota -> ficheiro
PAGINAS = [
    ("inicio", "index.html"),
    ("loja", "loja.html"),
    ("produto", "produto.html"),
    ("marca", "sobre.html"),
    ("contacto", "contacto.html"),
]

ESTILOS = ["assets/css/style.css"]
GUIOES = [
    "assets/js/produtos.js",
    "assets/js/superficie3d.js",
    "assets/js/animacoes.js",
    "assets/js/main.js",
]

# href do site multi-pagina -> rota da pagina unica
ROTAS = {
    "index.html": "#/inicio",
    "loja.html": "#/loja",
    "produto.html": "#/produto",
    "sobre.html": "#/marca",
    "contacto.html": "#/contacto",
}


def ler(caminho):
    with io.open(os.path.join(RAIZ, caminho), encoding="utf-8") as f:
        return f.read()


def extrair(texto, padrao, nome):
    achado = re.search(padrao, texto, re.S)
    if not achado:
        raise SystemExit("nao encontrei " + nome)
    return achado.group(1)


def extrair_elemento(texto, marcador, tag):
    """Devolve o elemento inteiro que comeca em `marcador`, contando as
    etiquetas abertas e fechadas ate' encontrar o fecho que lhe corresponde.

    Um regex nao chega: basta um <div> a mais la dentro para passar a apanhar
    metade do documento — foi assim que o cabecalho apareceu duas vezes.
    """
    inicio = texto.find(marcador)
    if inicio == -1:
        raise SystemExit("nao encontrei " + marcador)

    abre = re.compile(r"<" + tag + r"(?=[\s>])", re.I)
    fecha = re.compile(r"</" + tag + r"\s*>", re.I)

    profundidade = 0
    pos = inicio
    while True:
        m_abre = abre.search(texto, pos)
        m_fecha = fecha.search(texto, pos)
        if not m_fecha:
            raise SystemExit("<" + tag + "> sem fecho a partir de " + marcador)
        if m_abre and m_abre.start() < m_fecha.start():
            profundidade += 1
            pos = m_abre.end()
        else:
            profundidade -= 1
            pos = m_fecha.end()
            if profundidade == 0:
                return texto[inicio:pos]


def reescrever_ligacoes(html):
    """Troca os href das paginas pelas rotas da pagina unica."""

    def troca(m):
        alvo = m.group(1)
        ficheiro = alvo.split("?")[0].split("#")[0]
        if ficheiro not in ROTAS:
            return m.group(0)

        rota = ROTAS[ficheiro]
        resto = alvo[len(ficheiro):]
        consulta = ""
        ancora = ""
        if "#" in resto:
            resto, ancora = resto.split("#", 1)
            ancora = "#" + ancora
        if resto.startswith("?"):
            consulta = "?" + resto[1:]
        return 'href="' + rota + consulta + ancora + '"'

    return re.sub(r'href="([^"]+)"', troca, html)


def embutir_imagens(html):
    """Troca os caminhos das imagens por data URI, para nao haver pedidos.

    Apanha tanto os src do HTML como os caminhos escritos dentro do
    JavaScript (o catalogo guarda a imagem de cada peca como texto).
    """

    def troca(m):
        caminho = m.group(0)
        completo = os.path.join(RAIZ, caminho)
        if not os.path.exists(completo):
            return caminho
        with open(completo, "rb") as f:
            dados = base64.b64encode(f.read()).decode("ascii")
        return "data:image/svg+xml;base64," + dados

    return re.sub(r"assets/img/[\w.-]+\.svg", troca, html)


def escapar_html(texto):
    """Referencias numericas para tudo o que nao seja ASCII."""
    return "".join(c if ord(c) < 128 else "&#%d;" % ord(c) for c in texto)


def escapar_js(texto):
    return "".join(c if ord(c) < 128 else "\\u%04x" % ord(c) for c in texto)


def escapar_css(texto):
    return "".join(c if ord(c) < 128 else "\\%06X" % ord(c) for c in texto)


ESTILO_ROTEADOR = """
/* --- Pagina unica: so uma das paginas e' mostrada de cada vez --------- */
.pagina { display: none; }
.pagina.esta-visivel { display: block; }
"""

ROTEADOR = """
/* Roteador da versao de ficheiro unico.

   Trabalha so' com o fragmento do endereco (#/loja?categoria=casacos). Um
   fragmento nunca recarrega o documento nem sai da pagina, por isso isto
   funciona na mesma quando o ficheiro esta embebido noutra pagina, onde
   uma navegacao a serio podia nao chegar a lado nenhum.

   Corre antes do main.js para que a pagina certa ja esteja visivel quando
   ele arranca — assim as telas 3D escondidas nao chegam a ser montadas. */
(function () {
  "use strict";

  var PADRAO = "inicio";

  window.ATLANTIC_LIGACOES = {
    loja: "#/loja",
    produto: "#/produto?id=",
  };

  /* "#/loja?categoria=casacos#oficinas" -> nome, parametros e ancora. */
  function lerRota() {
    var bruto = window.location.hash.replace(/^#\\/?/, "");
    var ancora = "";
    var corte = bruto.indexOf("#");
    if (corte !== -1) {
      ancora = bruto.slice(corte + 1);
      bruto = bruto.slice(0, corte);
    }
    var consulta = "";
    var interro = bruto.indexOf("?");
    if (interro !== -1) {
      consulta = bruto.slice(interro + 1);
      bruto = bruto.slice(0, interro);
    }
    return {
      nome: bruto || PADRAO,
      parametros: new URLSearchParams(consulta),
      ancora: ancora,
    };
  }

  var rota = lerRota();

  window.ATLANTIC_PARAMETROS = function () {
    return rota.parametros;
  };

  /* Os filtros da loja escrevem a categoria no endereco sem provocar uma
     mudanca de rota — dai o replaceState em vez de mexer no hash. */
  window.ATLANTIC_GUARDAR_CATEGORIA = function (categoria) {
    if (categoria === "todos") rota.parametros.delete("categoria");
    else rota.parametros.set("categoria", categoria);
    var consulta = rota.parametros.toString();
    var novo = "#/" + rota.nome + (consulta ? "?" + consulta : "");
    try {
      history.replaceState(null, "", novo);
    } catch (erro) {
      /* Alguns contextos embebidos nao deixam mexer no historico: a
         categoria continua a funcionar, so nao fica no endereco. */
    }
  };

  function mostrar(primeiraVez) {
    var pagina = document.getElementById("rota-" + rota.nome) ||
                 document.getElementById("rota-" + PADRAO);

    var todas = document.querySelectorAll(".pagina");
    for (var i = 0; i < todas.length; i++) {
      todas[i].classList.toggle("esta-visivel", todas[i] === pagina);
    }

    var atual = pagina.id.replace("rota-", "");
    var ligacoes = document.querySelectorAll(".navegacao a");
    for (var j = 0; j < ligacoes.length; j++) {
      if (ligacoes[j].getAttribute("data-rota") === atual) {
        ligacoes[j].setAttribute("aria-current", "page");
      } else {
        ligacoes[j].removeAttribute("aria-current");
      }
    }

    if (primeiraVez) return;

    if (window.AtlanticApp) window.AtlanticApp.aoMudarRota();

    /* Uma ancora so' pode ser alcancada depois de a pagina que a contem
       ficar visivel; sem ancora, quem muda de pagina espera comecar do
       principio. */
    var alvo = rota.ancora && document.getElementById(rota.ancora);
    if (alvo) alvo.scrollIntoView();
    else window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", function () {
    rota = lerRota();
    mostrar(false);
  });

  mostrar(true);

  document.addEventListener("DOMContentLoaded", function () {
    var alvo = rota.ancora && document.getElementById(rota.ancora);
    if (alvo) alvo.scrollIntoView();
  });
})();
"""


def construir():
    indice = ler("index.html")

    cortina = extrair_elemento(indice, '<div class="cortina"', "div")
    aviso = extrair(indice, r'(<p class="aviso-topo">.*?</p>)', "aviso")
    cabecalho = extrair_elemento(indice, '<header class="cabecalho">', "header")
    rodape = extrair_elemento(indice, '<footer class="rodape">', "footer")
    veu = extrair(indice, r'(<div class="veu" id="veu"></div>)', "veu")
    gaveta = extrair_elemento(indice, '<aside class="gaveta"', "aside")

    # Marca cada ligacao da navegacao com a rota a que corresponde.
    for ficheiro, rota in [("index.html", "inicio"), ("loja.html", "loja"),
                           ("sobre.html", "marca"), ("contacto.html", "contacto")]:
        cabecalho = cabecalho.replace(
            '<a href="' + ficheiro + '"',
            '<a data-rota="' + rota + '" href="' + ficheiro + '"')
    cabecalho = re.sub(r'\s*aria-current="page"', "", cabecalho)

    corpos = []
    for rota, ficheiro in PAGINAS:
        conteudo = extrair(ler(ficheiro), r'<main id="conteudo">(.*?)</main>',
                           "main de " + ficheiro)
        # O prefixo "rota-" evita colidir com ids que ja existem nas paginas
        # (produto.html tem um #pagina-produto seu).
        corpos.append(
            '<div class="pagina" id="rota-' + rota + '">' + conteudo + "</div>"
        )

    css = "\n".join(ler(c) for c in ESTILOS) + ESTILO_ROTEADOR
    js = "\n".join(ler(g) for g in GUIOES)
    # Um "</script>" dentro do codigo fecharia o bloco a meio.
    js = js.replace("</script", "<\\/script")

    # O ficheiro nao traz <head> proprio — quem o publica e' que o embrulha —
    # por isso nao ha onde declarar a codificacao. Deixa-se tudo em ASCII e a
    # questao deixa de existir, venha o ficheiro servido como vier.
    html_partes = [
        "<title>ATLANTIC — Roupa feita para durar</title>",
        cortina, aviso, cabecalho,
        '<main id="conteudo">', "\n".join(corpos), "</main>",
        rodape, veu, gaveta,
    ]

    partes = (
        [escapar_html(html_partes[0])] +
        ["<style>\n" + escapar_css(css) + "\n</style>"] +
        [escapar_html(p) for p in html_partes[1:]] +
        ["<script>\n" + ROTEADOR + "\n</script>",
         "<script>\n" + escapar_js(js) + "\n</script>"]
    )

    html = "\n".join(partes)
    html = reescrever_ligacoes(html)
    html = embutir_imagens(html)

    # Se a extraccao voltar a apanhar de mais, isto denuncia-o logo em vez de
    # sair um ficheiro com o cabecalho repetido.
    for marca, esperado in [('<header class="cabecalho">', 1),
                            ('<p class="aviso-topo">', 1),
                            ('<footer class="rodape">', 1),
                            ('<div class="cortina"', 1),
                            ('<main id="conteudo">', 1),
                            ('class="pagina"', len(PAGINAS))]:
        visto = html.count(marca)
        if visto != esperado:
            raise SystemExit(
                "esperava %d de %r, encontrei %d" % (esperado, marca, visto))

    return html


def main():
    destino = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, "atlantic.html")
    html = construir()
    with io.open(destino, "w", encoding="utf-8") as f:
        f.write(html)
    print("escrito", destino, "(" + str(round(len(html.encode()) / 1024)) + " KB)")


if __name__ == "__main__":
    main()
