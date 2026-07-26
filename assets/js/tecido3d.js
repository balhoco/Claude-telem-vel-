/* ATLANTIC — tecido em 3D.

   WebGL escrito de raiz, sem bibliotecas. Desenha um pano subdividido que
   ondula como tecido real: o vertex shader desloca a malha com sinusoides
   sobrepostas e a normal é calculada por diferenças finitas, o que dá luz
   e sombra a mexer sobre o pano.

   Uso:
     const cena = AtlanticTecido3D.montar(canvas, { corA, corB, corLuz });
     if (!cena) { ...  o browser não tem WebGL, fica a imagem de fundo ... }

   A cena pára sozinha quando sai do ecrã ou o separador fica escondido, e
   desenha um único fotograma estático se o utilizador pediu menos animação. */

window.AtlanticTecido3D = (function () {
  "use strict";

  /* --- Shaders ---------------------------------------------------------- */

  var VERTICE = [
    "precision highp float;",
    "attribute vec2 grelha;",           // posição na malha, de -1 a 1
    "uniform mat4 modelo;",
    "uniform mat4 vistaProjecao;",
    "uniform float tempo;",
    "uniform float progresso;",         // 0 a 1: animação de entrada
    "uniform float amplitude;",
    "varying vec3 vNormal;",
    "varying vec3 vMundo;",
    "varying float vAltura;",

    /* Ondulação do pano: quatro sinusoides de frequências diferentes, para
       que o movimento nunca se repita de forma óbvia. */
    "float onda(vec2 p, float t) {",
    "  float h = 0.115 * sin(p.x * 2.3 + t * 0.85);",
    "  h += 0.080 * sin(p.y * 3.1 - t * 0.70);",
    "  h += 0.052 * sin((p.x + p.y) * 4.3 + t * 1.25);",
    "  h += 0.026 * sin((p.x - p.y) * 6.9 - t * 1.65);",
    "  return h;",
    "}",

    /* O pano curva-se sobre si próprio, como se estivesse pendurado. */
    "float relevo(vec2 p, float t, float amp) {",
    "  float cair = 0.22 * (1.0 - p.x * p.x);",
    "  return onda(p, t) * amp + cair;",
    "}",

    "void main() {",
    "  float amp = amplitude * mix(2.4, 1.0, progresso);",
    "  vec2 p = grelha * mix(0.72, 1.0, progresso);",
    "  float z = relevo(p, tempo, amp);",

    /* Normal por diferenças finitas do mesmo relevo. */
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

  var FRAGMENTO = [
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
    "  if (dot(N, V) < 0.0) N = -N;",           // o pano vê-se dos dois lados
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

  /* Rotação em Y seguida de rotação em X, já multiplicadas. */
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

  function corParaVetor(texto) {
    var t = String(texto).replace("#", "");
    if (t.length === 3) t = t[0] + t[0] + t[1] + t[1] + t[2] + t[2];
    var n = parseInt(t, 16);
    if (isNaN(n)) return [1, 1, 1];
    return [
      ((n >> 16) & 255) / 255,
      ((n >> 8) & 255) / 255,
      (n & 255) / 255,
    ];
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

  function programa(gl) {
    var v = compilar(gl, gl.VERTEX_SHADER, VERTICE);
    var f = compilar(gl, gl.FRAGMENT_SHADER, FRAGMENTO);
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

  /* Malha de (lado+1)^2 vértices ligados por triângulos. */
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
    /* Aceleração e travagem suaves, para a entrada não parecer mecânica. */
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /* --- Montagem --------------------------------------------------------- */

  function montar(canvas, opcoes) {
    if (!canvas) return null;
    opcoes = opcoes || {};

    var gl;
    try {
      var atributos = { alpha: true, antialias: true, premultipliedAlpha: false };
      gl = canvas.getContext("webgl", atributos) ||
           canvas.getContext("experimental-webgl", atributos);
    } catch (erro) {
      return null;
    }
    if (!gl) return null;

    var prog = programa(gl);
    if (!prog) return null;

    var menosMovimento = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var lado = opcoes.densidade || (window.innerWidth < 720 ? 56 : 96);
    var geometria = malha(lado);

    var bufferVertices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufferVertices);
    gl.bufferData(gl.ARRAY_BUFFER, geometria.vertices, gl.STATIC_DRAW);

    var bufferIndices = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufferIndices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometria.indices, gl.STATIC_DRAW);

    var aGrelha = gl.getAttribLocation(prog, "grelha");
    var u = {};
    ["modelo", "vistaProjecao", "tempo", "progresso", "amplitude",
     "corA", "corB", "corLuz", "camara"].forEach(function (nome) {
      u[nome] = gl.getUniformLocation(prog, nome);
    });

    var corA = corParaVetor(opcoes.corA || "#2f3a3f");
    var corB = corParaVetor(opcoes.corB || "#8d9691");
    var corLuz = corParaVetor(opcoes.corLuz || "#f4f1ea");
    var amplitude = opcoes.amplitude || 1;
    var olho = [0, 0.15, 2.55];

    var rato = { x: 0, y: 0 };      // alvo, vindo do ponteiro
    var suave = { x: 0, y: 0 };     // valor interpolado, para não saltar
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
        progresso = Math.min(1, suavizar(Math.min(decorrido / 1.9, 1)));
        suave.x += (rato.x - suave.x) * 0.045;
        suave.y += (rato.y - suave.y) * 0.045;
      }

      dimensionar();

      /* A entrada roda o pano de uma posição inclinada até ao repouso. */
      var entradaY = (1 - progresso) * 0.85;
      var entradaX = (1 - progresso) * 0.55;
      var balanco = menosMovimento ? 0 : Math.sin(decorrido * 0.28) * 0.12;

      var modelo = rodarYX(
        balanco + suave.x * 0.34 + entradaY,
        -0.22 + suave.y * -0.20 + entradaX
      );
      var vista = olhar(olho, [0, 0, 0], [0, 1, 0]);
      var proj = perspetiva(
        0.9,
        largura / altura,
        0.1,
        20
      );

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

      gl.uniformMatrix4fv(u.modelo, false, new Float32Array(modelo));
      gl.uniformMatrix4fv(u.vistaProjecao, false,
        new Float32Array(multiplicar(proj, vista)));
      gl.uniform1f(u.tempo, menosMovimento ? 1.4 : decorrido);
      gl.uniform1f(u.progresso, progresso);
      gl.uniform1f(u.amplitude, amplitude);
      gl.uniform3fv(u.corA, corA);
      gl.uniform3fv(u.corB, corB);
      gl.uniform3fv(u.corLuz, corLuz);
      gl.uniform3fv(u.camara, olho);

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

    /* Só anima enquanto está à vista e o separador está ativo. */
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
