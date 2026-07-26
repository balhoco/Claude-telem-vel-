/* ATLANTIC — superficies em 3D.

   WebGL escrito de raiz, sem bibliotecas. Uma malha subdividida e dois
   modos de a deformar:

     modo "tecido" — um pano que ondula, para o hero da pagina inicial;
     modo "mar"    — mar aberto com ondas de Gerstner, para a loja.

   No modo "mar" as ondas sao trocoidais (formulacao de Gerstner): a malha
   nao sobe apenas, tambem se desloca na horizontal na direccao de cada
   onda, o que afila as cristas e alarga as cavas como acontece na agua a
   serio. Somam-se cinco trens de onda, dois deles quase opostos, por isso
   cruzam-se e batem um no outro; onde os dois se encontram a crista sobe
   mais e ganha espuma.

   Uso:
     var cena = AtlanticSuperficie3D.montar(canvas, { modo: "mar", ... });
     if (!cena) { ... o browser nao tem WebGL, fica o fundo estatico ... }

   A cena para sozinha quando sai do ecra ou o separador fica escondido, e
   desenha um unico fotograma parado se o utilizador pediu menos animacao. */

window.AtlanticSuperficie3D = (function () {
  "use strict";

  /* --- Shaders: tecido --------------------------------------------------- */

  var TECIDO_VERTICE = [
    "precision highp float;",
    "attribute vec2 grelha;",
    "uniform mat4 modelo;",
    "uniform mat4 vistaProjecao;",
    "uniform float tempo;",
    "uniform float progresso;",
    "uniform float amplitude;",
    "varying vec3 vNormal;",
    "varying vec3 vMundo;",
    "varying float vAltura;",

    "float onda(vec2 p, float t) {",
    "  float h = 0.115 * sin(p.x * 2.3 + t * 0.85);",
    "  h += 0.080 * sin(p.y * 3.1 - t * 0.70);",
    "  h += 0.052 * sin((p.x + p.y) * 4.3 + t * 1.25);",
    "  h += 0.026 * sin((p.x - p.y) * 6.9 - t * 1.65);",
    "  return h;",
    "}",

    "float relevo(vec2 p, float t, float amp) {",
    "  float cair = 0.22 * (1.0 - p.x * p.x);",
    "  return onda(p, t) * amp + cair;",
    "}",

    "void main() {",
    "  float amp = amplitude * mix(2.4, 1.0, progresso);",
    "  vec2 p = grelha * mix(0.72, 1.0, progresso);",
    "  float z = relevo(p, tempo, amp);",
    "  float e = 0.012;",
    "  vec3 dx = vec3(2.0 * e, 0.0, relevo(p + vec2(e, 0.0), tempo, amp)",
    "                              - relevo(p - vec2(e, 0.0), tempo, amp));",
    "  vec3 dy = vec3(0.0, 2.0 * e, relevo(p + vec2(0.0, e), tempo, amp)",
    "                              - relevo(p - vec2(0.0, e), tempo, amp));",
    "  vec3 n = normalize(cross(dx, dy));",
    "  vec4 mundo = modelo * vec4(p.x, p.y, z, 1.0);",
    "  vMundo = mundo.xyz;",
    "  vNormal = normalize(mat3(modelo) * n);",
    "  vAltura = z;",
    "  gl_Position = vistaProjecao * mundo;",
    "}",
  ].join("\n");

  var TECIDO_FRAGMENTO = [
    "precision highp float;",
    "uniform vec3 corA;",
    "uniform vec3 corB;",
    "uniform vec3 corLuz;",
    "uniform vec3 camara;",
    "uniform float progresso;",
    "varying vec3 vNormal;",
    "varying vec3 vMundo;",
    "varying float vAltura;",

    "void main() {",
    "  vec3 N = normalize(vNormal);",
    "  vec3 V = normalize(camara - vMundo);",
    "  if (dot(N, V) < 0.0) N = -N;",
    "  vec3 L = normalize(vec3(-0.45, 0.75, 0.85));",
    "  float difusa = max(dot(N, L), 0.0);",
    "  vec3 H = normalize(L + V);",
    "  float especular = pow(max(dot(N, H), 0.0), 28.0) * 0.22;",
    "  float contorno = pow(1.0 - max(dot(N, V), 0.0), 2.6) * 0.40;",
    "  vec3 cor = mix(corA, corB, clamp(vAltura * 1.8 + 0.5, 0.0, 1.0));",
    "  cor = cor * (0.42 + 0.72 * difusa);",
    "  cor += corLuz * (especular + contorno);",
    "  gl_FragColor = vec4(cor, progresso);",
    "}",
  ].join("\n");

  /* --- Shaders: mar ------------------------------------------------------ */

  var MAR_VERTICE = [
    "precision highp float;",
    "attribute vec2 grelha;",
    "uniform mat4 vistaProjecao;",
    "uniform float tempo;",
    "uniform float progresso;",
    "uniform float amplitude;",
    "varying vec3 vNormal;",
    "varying vec3 vMundo;",
    "varying float vAltura;",

    /* Um trem de onda de Gerstner. Alem de subir, empurra a malha na
       direccao em que viaja — e' isso que afila a crista. */
    "void onda(vec2 dir, float amp, float comprimento, float inclinacao,",
    "          vec2 p, float t, inout vec3 desloc, inout vec3 normal) {",
    "  float k = 6.2831853 / comprimento;",
    "  float velocidade = sqrt(9.81 / k);",          // agua funda
    "  vec2 d = normalize(dir);",
    "  float fase = k * (dot(d, p) - velocidade * t);",
    "  float S = sin(fase);",
    "  float C = cos(fase);",
    "  float Q = inclinacao / (k * amp * 5.0);",     // trava a inclinacao
    "  desloc.x += Q * amp * d.x * C;",
    "  desloc.z += Q * amp * d.y * C;",
    "  desloc.y += amp * S;",
    "  float ka = k * amp;",
    "  normal.x -= d.x * ka * C;",
    "  normal.z -= d.y * ka * C;",
    "  normal.y -= Q * ka * S;",
    "}",

    "void main() {",
    "  float amp = amplitude * progresso;",
    "  vec2 base = vec2(grelha.x * 6.5,",
    "                   mix(2.2, -9.5, grelha.y * 0.5 + 0.5));",

    "  vec3 desloc = vec3(0.0);",
    "  vec3 normal = vec3(0.0, 1.0, 0.0);",
    "  float t = tempo;",

    /* Os dois primeiros trens viajam quase um contra o outro: cruzam-se e
       batem, e onde as cristas coincidem a agua sobe a dobrar. */
    "  onda(vec2( 1.00,  0.22), 0.105 * amp, 3.10, 0.90, base, t, desloc, normal);",
    "  onda(vec2(-0.94,  0.34), 0.086 * amp, 2.35, 0.85, base, t, desloc, normal);",
    "  onda(vec2( 0.30,  1.00), 0.048 * amp, 1.40, 0.75, base, t, desloc, normal);",
    "  onda(vec2(-0.48,  0.86), 0.030 * amp, 0.85, 0.65, base, t, desloc, normal);",
    "  onda(vec2( 0.88, -0.46), 0.017 * amp, 0.52, 0.55, base, t, desloc, normal);",

    "  vec3 pos = vec3(base.x + desloc.x, desloc.y, base.y + desloc.z);",
    "  vMundo = pos;",
    "  vNormal = normalize(normal);",
    "  vAltura = desloc.y;",
    "  gl_Position = vistaProjecao * vec4(pos, 1.0);",
    "}",
  ].join("\n");

  var MAR_FRAGMENTO = [
    "precision highp float;",
    "uniform vec3 corFunda;",
    "uniform vec3 corRasa;",
    "uniform vec3 corCeu;",
    "uniform vec3 corEspuma;",
    "uniform vec3 corLuz;",
    "uniform vec3 camara;",
    "uniform float progresso;",
    "varying vec3 vNormal;",
    "varying vec3 vMundo;",
    "varying float vAltura;",

    "void main() {",
    "  vec3 N = normalize(vNormal);",
    "  vec3 V = normalize(camara - vMundo);",
    "  vec3 L = normalize(vec3(-0.35, 0.66, 0.68));",

    /* Quanto mais rasante o olhar, mais a agua reflecte o ceu. */
    "  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);",
    "  vec3 agua = mix(corFunda, corRasa, clamp(vAltura * 3.4 + 0.5, 0.0, 1.0));",
    "  vec3 cor = mix(agua, corCeu, clamp(fresnel * 0.7, 0.0, 1.0));",

    "  float difusa = max(dot(N, L), 0.0);",
    "  cor *= 0.58 + 0.55 * difusa;",

    "  vec3 H = normalize(L + V);",
    "  cor += corLuz * pow(max(dot(N, H), 0.0), 110.0) * 0.85;",

    /* Espuma nas cristas — e' nos encontros entre trens que ela aparece,
       porque e' ai que a altura soma. */
    "  float espuma = smoothstep(0.055, 0.115, vAltura);",
    "  cor = mix(cor, corEspuma, espuma * 0.8);",

    /* O mar dissolve-se ao longe em vez de acabar num corte. */
    "  float distancia = -vMundo.z;",
    "  float neblina = 1.0 - smoothstep(3.5, 8.8, distancia);",
    "  gl_FragColor = vec4(cor, neblina * progresso);",
    "}",
  ].join("\n");

  var MODOS = {
    tecido: {
      vertice: TECIDO_VERTICE,
      fragmento: TECIDO_FRAGMENTO,
      uniformes: ["modelo", "vistaProjecao", "tempo", "progresso", "amplitude",
                  "corA", "corB", "corLuz", "camara"],
    },
    mar: {
      vertice: MAR_VERTICE,
      fragmento: MAR_FRAGMENTO,
      uniformes: ["vistaProjecao", "tempo", "progresso", "amplitude",
                  "corFunda", "corRasa", "corCeu", "corEspuma", "corLuz",
                  "camara"],
    },
  };

  /* --- Matrizes 4x4 (coluna-maior, como o WebGL espera) ------------------ */

  function perspetiva(campo, proporcao, perto, longe) {
    var f = 1 / Math.tan(campo / 2);
    var d = 1 / (perto - longe);
    return [
      f / proporcao, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (longe + perto) * d, -1,
      0, 0, 2 * longe * perto * d, 0,
    ];
  }

  function olhar(olho, alvo, cima) {
    var z = normalizar(subtrair(olho, alvo));
    var x = normalizar(produtoExterno(cima, z));
    var y = produtoExterno(z, x);
    return [
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -produtoInterno(x, olho), -produtoInterno(y, olho), -produtoInterno(z, olho), 1,
    ];
  }

  function rodarYX(anguloY, anguloX) {
    var cy = Math.cos(anguloY), sy = Math.sin(anguloY);
    var cx = Math.cos(anguloX), sx = Math.sin(anguloX);
    return [
      cy, sy * sx, -sy * cx, 0,
      0, cx, sx, 0,
      sy, -cy * sx, cy * cx, 0,
      0, 0, 0, 1,
    ];
  }

  function multiplicar(a, b) {
    var r = new Array(16);
    for (var c = 0; c < 4; c++) {
      for (var l = 0; l < 4; l++) {
        r[c * 4 + l] =
          a[l] * b[c * 4] +
          a[4 + l] * b[c * 4 + 1] +
          a[8 + l] * b[c * 4 + 2] +
          a[12 + l] * b[c * 4 + 3];
      }
    }
    return r;
  }

  function subtrair(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function produtoInterno(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function produtoExterno(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }
  function normalizar(v) {
    var m = Math.sqrt(produtoInterno(v, v)) || 1;
    return [v[0] / m, v[1] / m, v[2] / m];
  }

  /* --- Auxiliares ------------------------------------------------------- */

  function corParaVetor(texto, alternativa) {
    var t = String(texto || alternativa || "#ffffff").replace("#", "");
    if (t.length === 3) t = t[0] + t[0] + t[1] + t[1] + t[2] + t[2];
    var n = parseInt(t, 16);
    if (isNaN(n)) return [1, 1, 1];
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function compilar(gl, tipo, fonte) {
    var s = gl.createShader(tipo);
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  function programa(gl, modo) {
    var v = compilar(gl, gl.VERTEX_SHADER, modo.vertice);
    var f = compilar(gl, gl.FRAGMENT_SHADER, modo.fragmento);
    if (!v || !f) return null;
    var p = gl.createProgram();
    gl.attachShader(p, v);
    gl.attachShader(p, f);
    gl.linkProgram(p);
    gl.deleteShader(v);
    gl.deleteShader(f);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    return p;
  }

  function malha(lado) {
    var vertices = new Float32Array((lado + 1) * (lado + 1) * 2);
    var k = 0;
    for (var j = 0; j <= lado; j++) {
      for (var i = 0; i <= lado; i++) {
        vertices[k++] = (i / lado) * 2 - 1;
        vertices[k++] = (j / lado) * 2 - 1;
      }
    }
    var indices = [];
    for (var y = 0; y < lado; y++) {
      for (var x = 0; x < lado; x++) {
        var a = y * (lado + 1) + x;
        var b = a + 1;
        var c = a + lado + 1;
        var d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    return {
      vertices: vertices,
      indices: new Uint16Array(indices),
      total: indices.length,
    };
  }

  function suavizar(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /* --- Montagem --------------------------------------------------------- */

  function montar(canvas, opcoes) {
    if (!canvas) return null;
    opcoes = opcoes || {};

    var modo = MODOS[opcoes.modo] || MODOS.tecido;
    var eMar = modo === MODOS.mar;

    var gl;
    try {
      var atributos = { alpha: true, antialias: true, premultipliedAlpha: false };
      gl = canvas.getContext("webgl", atributos) ||
           canvas.getContext("experimental-webgl", atributos);
    } catch (erro) {
      return null;
    }
    if (!gl) return null;

    var prog = programa(gl, modo);
    if (!prog) return null;

    var menosMovimento = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var estreito = window.innerWidth < 720;
    var lado = opcoes.densidade || (eMar ? (estreito ? 96 : 150)
                                         : (estreito ? 56 : 96));
    var geometria = malha(lado);

    var bufferVertices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufferVertices);
    gl.bufferData(gl.ARRAY_BUFFER, geometria.vertices, gl.STATIC_DRAW);

    var bufferIndices = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufferIndices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometria.indices, gl.STATIC_DRAW);

    var aGrelha = gl.getAttribLocation(prog, "grelha");
    var u = {};
    modo.uniformes.forEach(function (nome) {
      u[nome] = gl.getUniformLocation(prog, nome);
    });

    var cores = {
      A: corParaVetor(opcoes.corA, "#2f3a3f"),
      B: corParaVetor(opcoes.corB, "#8d9691"),
      luz: corParaVetor(opcoes.corLuz, "#f4f1ea"),
      funda: corParaVetor(opcoes.corFunda, "#12313c"),
      rasa: corParaVetor(opcoes.corRasa, "#4d8188"),
      ceu: corParaVetor(opcoes.corCeu, "#cfd8d5"),
      espuma: corParaVetor(opcoes.corEspuma, "#eef2ef"),
    };

    var amplitude = opcoes.amplitude || 1;
    var olho = eMar ? [0, 0.62, 2.35] : [0, 0.15, 2.55];
    var alvo = eMar ? [0, 0.02, -3.4] : [0, 0, 0];

    var rato = { x: 0, y: 0 };
    var suave = { x: 0, y: 0 };
    var inicio = 0;
    var progresso = menosMovimento ? 1 : 0;
    var visivel = true;
    var pedido = null;
    var largura = 0;
    var altura = 0;

    function dimensionar() {
      var razao = Math.min(window.devicePixelRatio || 1, 2);
      var l = Math.max(1, Math.round(canvas.clientWidth * razao));
      var a = Math.max(1, Math.round(canvas.clientHeight * razao));
      if (l === largura && a === altura) return;
      largura = canvas.width = l;
      altura = canvas.height = a;
      gl.viewport(0, 0, l, a);
    }

    function aoMover(evento) {
      var caixa = canvas.getBoundingClientRect();
      if (!caixa.width || !caixa.height) return;
      rato.x = ((evento.clientX - caixa.left) / caixa.width) * 2 - 1;
      rato.y = ((evento.clientY - caixa.top) / caixa.height) * 2 - 1;
    }

    function desenhar(agora) {
      pedido = null;
      if (!inicio) inicio = agora;
      var decorrido = (agora - inicio) / 1000;

      if (!menosMovimento) {
        /* O mar demora mais a levantar-se do que o pano a desenrolar-se. */
        progresso = Math.min(1, suavizar(Math.min(decorrido / (eMar ? 2.6 : 1.9), 1)));
        suave.x += (rato.x - suave.x) * 0.045;
        suave.y += (rato.y - suave.y) * 0.045;
      }

      dimensionar();

      var tempo = menosMovimento ? 1.4 : decorrido;
      var camara;
      var vista;

      if (eMar) {
        camara = [olho[0] + suave.x * 0.42, olho[1] - suave.y * 0.12, olho[2]];
        vista = olhar(camara, [alvo[0] + suave.x * 0.2, alvo[1], alvo[2]], [0, 1, 0]);
      } else {
        camara = olho;
        vista = olhar(camara, alvo, [0, 1, 0]);
      }

      var proj = perspetiva(eMar ? 1.05 : 0.9, largura / altura, 0.1, 40);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, bufferVertices);
      gl.enableVertexAttribArray(aGrelha);
      gl.vertexAttribPointer(aGrelha, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufferIndices);

      gl.uniformMatrix4fv(u.vistaProjecao, false,
        new Float32Array(multiplicar(proj, vista)));
      gl.uniform1f(u.tempo, tempo);
      gl.uniform1f(u.progresso, progresso);
      gl.uniform1f(u.amplitude, amplitude);
      gl.uniform3fv(u.camara, camara);
      gl.uniform3fv(u.corLuz, cores.luz);

      if (eMar) {
        gl.uniform3fv(u.corFunda, cores.funda);
        gl.uniform3fv(u.corRasa, cores.rasa);
        gl.uniform3fv(u.corCeu, cores.ceu);
        gl.uniform3fv(u.corEspuma, cores.espuma);
      } else {
        var balanco = menosMovimento ? 0 : Math.sin(decorrido * 0.28) * 0.12;
        var modelo = rodarYX(
          balanco + suave.x * 0.34 + (1 - progresso) * 0.85,
          -0.22 + suave.y * -0.20 + (1 - progresso) * 0.55
        );
        gl.uniformMatrix4fv(u.modelo, false, new Float32Array(modelo));
        gl.uniform3fv(u.corA, cores.A);
        gl.uniform3fv(u.corB, cores.B);
      }

      gl.drawElements(gl.TRIANGLES, geometria.total, gl.UNSIGNED_SHORT, 0);

      if (!menosMovimento && visivel) agendar();
    }

    function agendar() {
      if (pedido === null) pedido = requestAnimationFrame(desenhar);
    }

    function retomar() {
      if (menosMovimento) return;
      visivel = true;
      agendar();
    }

    function suspender() {
      visivel = false;
      if (pedido !== null) {
        cancelAnimationFrame(pedido);
        pedido = null;
      }
    }

    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entradas) {
        entradas[0].isIntersecting ? retomar() : suspender();
      }, { threshold: 0.01 }).observe(canvas);
    }

    document.addEventListener("visibilitychange", function () {
      document.hidden ? suspender() : retomar();
    });

    window.addEventListener("resize", function () {
      dimensionar();
      if (menosMovimento) agendar();
    });

    if (!menosMovimento && window.matchMedia("(pointer: fine)").matches) {
      window.addEventListener("mousemove", aoMover, { passive: true });
    }

    canvas.classList.add("esta-ativo");
    agendar();

    return { suspender: suspender, retomar: retomar };
  }

  return { montar: montar };
})();
