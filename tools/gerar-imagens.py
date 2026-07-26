#!/usr/bin/env python3
"""Gera as imagens SVG dos produtos e do editorial.

Uso: python3 tools/gerar-imagens.py
As imagens sao escritas em assets/img/.
"""

import os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESTINO = os.path.join(RAIZ, "assets", "img")

# Silhuetas desenhadas numa viewBox de 800x1000, centradas em x=400.
SILHUETAS = {
    "tshirt": {
        "corpo": "M300,220 L215,252 L152,342 L228,392 L268,330 L268,762 "
                 "L532,762 L532,330 L572,392 L648,342 L585,252 L500,220 "
                 "C482,272 318,272 300,220 Z",
        "detalhe": "M300,220 C330,268 470,268 500,220",
    },
    "camisola": {
        "corpo": "M300,225 L205,258 L152,585 L245,605 L288,352 L288,785 "
                 "L512,785 L512,352 L555,605 L648,585 L595,258 L500,225 "
                 "C482,275 318,275 300,225 Z",
        "detalhe": "M300,225 C330,272 470,272 500,225 M288,735 L512,735",
    },
    "hoodie": {
        "corpo": "M305,220 L205,256 L148,600 L246,620 L288,362 L288,795 "
                 "L512,795 L512,362 L554,620 L652,600 L595,256 L495,220 "
                 "C498,296 302,296 305,220 Z",
        "detalhe": "M305,220 C345,322 455,322 495,220 M368,326 L368,412 "
                   "M432,326 L432,412 M322,600 L478,600 M322,600 L322,662 "
                   "M478,600 L478,662",
    },
    "casaco": {
        "corpo": "M300,222 L200,256 L145,640 L242,660 L286,368 L286,850 "
                 "L514,850 L514,368 L558,660 L655,640 L600,256 L500,222 "
                 "L400,345 Z",
        "detalhe": "M300,222 L400,345 L500,222 M400,345 L400,850",
    },
    "camisa": {
        "corpo": "M312,228 L222,258 L172,600 L262,618 L300,360 L300,775 "
                 "L500,775 L500,360 L538,618 L628,600 L578,258 L488,228 "
                 "L400,312 Z",
        "detalhe": "M312,228 L400,312 L488,228 M400,330 L400,775",
    },
    "calcas": {
        "corpo": "M276,254 L524,254 L552,802 L438,802 L400,466 L362,802 "
                 "L248,802 Z",
        "detalhe": "M276,300 L524,300 M400,300 L400,466",
    },
    "vestido": {
        "corpo": "M320,230 L252,266 L206,362 L266,396 L296,342 L286,482 "
                 "L238,824 L562,824 L514,482 L504,342 L534,396 L594,362 "
                 "L548,266 L480,230 C466,286 334,286 320,230 Z",
        "detalhe": "M320,230 C348,278 452,278 480,230 M290,472 L510,472",
    },
    "saia": {
        "corpo": "M292,300 L508,300 L574,764 Q400,796 226,764 Z",
        "detalhe": "M292,340 L508,340",
    },
    "gorro": {
        "corpo": "M252,596 C244,392 556,392 548,596 Z",
        "detalhe": "M240,596 L560,596 L560,668 L240,668 Z M400,392 L400,352",
    },
    "saco": {
        "corpo": "M262,378 L538,378 L570,802 L230,802 Z",
        "detalhe": "M338,378 C338,268 462,268 462,378",
    },
}

# Cada produto: (silhueta, fundo, cor da peca, cor do traco)
PRODUTOS = {
    "p-camisola-mare": ("camisola", "#e8e2d8", "#2f3a3f", "#f4f1ea"),
    "p-tshirt-linha": ("tshirt", "#f1ece3", "#ffffff", "#1c1c1a"),
    "p-hoodie-nevoeiro": ("hoodie", "#dfe3e1", "#8d9691", "#f7f6f2"),
    "p-casaco-ourique": ("casaco", "#e6ddd1", "#4a3f35", "#efe7da"),
    "p-camisa-sal": ("camisa", "#eef0ef", "#d9d3c7", "#2a2a28"),
    "p-calcas-douro": ("calcas", "#e4e6e8", "#39424d", "#eceef0"),
    "p-vestido-alentejo": ("vestido", "#efe6dc", "#a8623f", "#f6efe6"),
    "p-saia-caravela": ("saia", "#e9e9e4", "#1f1f1d", "#e9e9e4"),
    "p-gorro-serra": ("gorro", "#e2e6ea", "#5c6b73", "#f2f4f6"),
    "p-saco-feira": ("saco", "#ece7dd", "#c8b79b", "#3b332a"),
}


def svg_produto(silhueta, fundo, peca, traco):
    s = SILHUETAS[silhueta]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" role="img">
  <rect width="800" height="1000" fill="{fundo}"/>
  <circle cx="400" cy="470" r="320" fill="#ffffff" opacity="0.35"/>
  <g>
    <path d="{s['corpo']}" fill="{peca}"/>
    <path d="{s['detalhe']}" fill="none" stroke="{traco}" stroke-width="6"
      stroke-linecap="round" stroke-linejoin="round" opacity="0.75"/>
  </g>
  <path d="{s['corpo']}" fill="none" stroke="#1c1c1a" stroke-width="4"
    stroke-linejoin="round" opacity="0.18"/>
</svg>
"""


def peca_hero(silhueta, transformacao, peca, traco):
    """Coloca uma silhueta na composicao do hero."""
    s = SILHUETAS[silhueta]
    return (
        f'  <g transform="{transformacao}">\n'
        f'    <path d="{s["corpo"]}" fill="{peca}"/>\n'
        f'    <path d="{s["detalhe"]}" fill="none" stroke="{traco}"\n'
        f'      stroke-width="6" stroke-linecap="round" opacity="0.65"/>\n'
        f'  </g>\n'
    )


def svg_hero():
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1100" role="img">\n'
        "  <defs>\n"
        '    <linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1">\n'
        '      <stop offset="0%" stop-color="#e7e0d4"/>\n'
        '      <stop offset="100%" stop-color="#cfc6b6"/>\n'
        "    </linearGradient>\n"
        "  </defs>\n"
        '  <rect width="1600" height="1100" fill="url(#ceu)"/>\n'
        '  <circle cx="1180" cy="290" r="190" fill="#f3ede1" opacity="0.9"/>\n'
        '  <path d="M0,820 Q400,720 800,800 T1600,780 L1600,1100 L0,1100 Z"'
        ' fill="#b9ae9b"/>\n'
        '  <path d="M0,900 Q420,830 860,890 T1600,880 L1600,1100 L0,1100 Z"'
        ' fill="#8f8674"/>\n'
        + peca_hero("camisola", "translate(290 130) scale(0.82)", "#2f3a3f", "#f4f1ea")
        + peca_hero("calcas", "translate(760 200) scale(0.78)", "#39424d", "#eceef0")
        + peca_hero("casaco", "translate(1030 170) scale(0.72)", "#4a3f35", "#efe7da")
        + "</svg>\n"
    )

ATELIER = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" role="img">
  <rect width="1200" height="900" fill="#e9e3d8"/>
  <rect x="0" y="640" width="1200" height="260" fill="#c6bba7"/>
  <rect x="120" y="180" width="420" height="460" rx="8" fill="#f4efe5"/>
  <rect x="120" y="180" width="420" height="460" rx="8" fill="none"
    stroke="#3b332a" stroke-width="5" opacity="0.35"/>
  <path d="M170,300 L490,300 M170,370 L430,370 M170,440 L470,440 M170,510 L380,510"
    stroke="#3b332a" stroke-width="7" opacity="0.25" stroke-linecap="round"/>
  <circle cx="840" cy="330" r="150" fill="#d9cdb8"/>
  <path d="M700,640 L980,640 L940,420 L740,420 Z" fill="#4a3f35"/>
  <path d="M760,420 L760,640 M880,420 L880,640" stroke="#efe7da" stroke-width="6"
    opacity="0.5"/>
  <path d="M0,640 L1200,640" stroke="#3b332a" stroke-width="6" opacity="0.3"/>
</svg>
"""

TECIDO = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" role="img">
  <rect width="1200" height="900" fill="#dfe3e1"/>
  <g stroke="#8d9691" stroke-width="10" opacity="0.45">
    <path d="M0,120 Q300,40 600,120 T1200,120"/>
    <path d="M0,260 Q300,180 600,260 T1200,260"/>
    <path d="M0,400 Q300,320 600,400 T1200,400"/>
    <path d="M0,540 Q300,460 600,540 T1200,540"/>
    <path d="M0,680 Q300,600 600,680 T1200,680"/>
    <path d="M0,820 Q300,740 600,820 T1200,820"/>
  </g>
  <g stroke="#2f3a3f" stroke-width="4" opacity="0.2">
    <path d="M150,0 L150,900"/><path d="M450,0 L450,900"/>
    <path d="M750,0 L750,900"/><path d="M1050,0 L1050,900"/>
  </g>
</svg>
"""

LOGO = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img">
  <rect width="64" height="64" rx="14" fill="#1c1c1a"/>
  <g fill="none" stroke="#f4f1ea" stroke-width="4.4" stroke-linecap="round">
    <path d="M32,9 L32,54"/>
    <path d="M16,31 C15,22 14,17 13,12"/>
    <path d="M48,31 C49,22 50,17 51,12"/>
  </g>
  <path d="M16,31 L48,31" fill="none" stroke="#c8a06a" stroke-width="4.4"
    stroke-linecap="round"/>
</svg>
"""


# O tridente sozinho, sem a chapa escura: usado na abertura da loja, por
# cima do mar.
TRIDENTE = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 104" role="img">
  <g fill="none" stroke="#f4f1ea" stroke-width="5.4" stroke-linecap="round">
    <path d="M36,8 L36,97"/>
    <path d="M15,35 C13,25 11,17 9,8"/>
    <path d="M57,35 C59,25 61,17 63,8"/>
  </g>
  <path d="M15,35 L57,35" fill="none" stroke="#c8a06a" stroke-width="5.4"
    stroke-linecap="round"/>
</svg>
"""


def escrever(nome, conteudo):
    caminho = os.path.join(DESTINO, nome)
    with open(caminho, "w", encoding="utf-8") as f:
        f.write(conteudo)
    print("escrito", os.path.relpath(caminho, RAIZ))


def main():
    os.makedirs(DESTINO, exist_ok=True)
    for nome, (silhueta, fundo, peca, traco) in PRODUTOS.items():
        escrever(nome + ".svg", svg_produto(silhueta, fundo, peca, traco))
    escrever("hero.svg", svg_hero())
    escrever("atelier.svg", ATELIER)
    escrever("tecido.svg", TECIDO)
    escrever("logo.svg", LOGO)
    escrever("tridente.svg", TRIDENTE)


if __name__ == "__main__":
    main()
