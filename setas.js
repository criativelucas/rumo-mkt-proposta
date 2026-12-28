// Um só campo de setas atravessa a página inteira. Cada seção diz que forma ele toma (data-forma)
// e onde (data-palco). O fundo é do CSS; aqui só se desenham as setas, atrás do texto.
export const limitar = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), macio = t => (t = limitar(t), t * t * (3 - 2 * t)), rampa = (v, a, b) => macio((v - a) / (b - a)), mistura = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2, SOBE = -Math.PI / 4, volta = a => Math.atan2(Math.sin(a), Math.cos(a));
// cor apagada, cor viva, cor de contraste
const CORES = { vermelho: [[.70, .045, .035], [1, 1, 1], [.07, .07, .08]], tinta: [[.215, .23, .245], [.93, .13, .10], [1, 1, 1]], papel: [[.835, .84, .85], [.89, .09, .07], [.07, .075, .085]] };

const VS = `#version 300 es
in vec2 q; in vec4 a; in vec4 c; uniform vec2 tela; out vec2 p; out vec4 cor; out float px;
void main(){ p=q*1.3; px=a.z; cor=c; float s=sin(a.w),k=cos(a.w); vec2 v=a.xy+mat2(k,s,-s,k)*p*a.z; gl_Position=vec4(v/tela*vec2(2.,-2.)+vec2(-1.,1.),0.,1.); }`;
// a seta da marca: haste de ponta reta, cabeça larga de pontas redondas
const FS = `#version 300 es
precision highp float; in vec2 p; in vec4 cor; in float px; uniform float dpr; out vec4 o;
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
void main(){ float r=.15; vec2 t=vec2(.86,0.); float cabeca=min(seg(p,t,t+vec2(-.72,.72)),seg(p,t,t+vec2(-.72,-.72)))-r; float haste=max(abs(p.y)-r,max(-1.-p.x,p.x-.86)); float d=min(cabeca,haste)*px*dpr; float m=1.-smoothstep(-.6,.6,d); if(m<.01) discard; o=vec4(cor.rgb,1.)*(m*cor.a); }`;

export function iniciarSetas(canvas, { quieto, toque }) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) throw new Error('sem WebGL2');
  const prog = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(prog, h); }
  gl.linkProgram(prog); gl.useProgram(prog); const uTela = gl.getUniformLocation(prog, 'tela'), uDpr = gl.getUniformLocation(prog, 'dpr');
  const MAX = 2400, dados = new Float32Array(MAX * 8), loc = n => gl.getAttribLocation(prog, n), quad = gl.createBuffer(), inst = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(loc('q')); gl.vertexAttribPointer(loc('q'), 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, dados.byteLength, gl.DYNAMIC_DRAW); ['a', 'c'].forEach((n, i) => { gl.enableVertexAttribArray(loc(n)); gl.vertexAttribPointer(loc(n), 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(loc(n), 1); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const vet = () => new Float32Array(MAX), X = vet(), Y = vet(), S = vet(), A = vet(), C = vet(), HX = vet(), HY = vet(), R = vet(), R2 = vet(), TX = vet(), TY = vet(), TS = vet(), TA = vet(), TC = vet(), OX = vet(), OY = vet(), VX = vet(), VY = vet();
  let semente = 7; const sorte = () => (semente = semente * 16807 % 2147483647) / 2147483647; for (let i = 0; i < MAX; i++) { R[i] = sorte(); R2[i] = sorte(); A[i] = R[i] * TAU; }
  let W = 1, H = 1, N = 0, passo = 27, dpr = 1, t = 0, nasc = 0, ordem = [], secoes = [], atual = null, topoAntes = 0, ondas = [], painel = { investe: 0, volta: 0, extra: 0 };
  let forca = 0; // quanto a mão se mexeu agora há pouco: parada, o número se recompõe
  const mao = { x: 0, y: 0, viva: false, em: -9 }, guia = { x: 0, y: 0 };

  function medir() {
    W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(uTela, W, H); gl.uniform1f(uDpr, dpr);
    const alvo = limitar(W * H / 700, 620, 1900), nx = Math.ceil(Math.sqrt(alvo * W / H)), ny = Math.ceil(alvo / nx), novo = Math.min(MAX, nx * ny); passo = Math.min(W / nx, H / ny);
    for (let i = 0; i < novo; i++) { HX[i] = (i % nx + .5) * W / nx; HY[i] = ((i / nx | 0) + .5) * H / ny; if (i >= N) { X[i] = HX[i]; Y[i] = HY[i]; S[i] = 0; } }
    N = novo; semente = 99; ordem = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = sorte() * (i + 1) | 0; [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
    secoes = [...document.querySelectorAll('[data-forma]')].map(el => ({ el, forma: el.dataset.forma, tema: el.dataset.tema, palco: el.querySelector('[data-palco]'), limpos: [...el.querySelectorAll('[data-limpo]')], setas: [...el.querySelectorAll('[data-seta]')], mira: el.querySelector('[data-mira]') })); letras.clear();
  }
  // manda as primeiras M setas da ordem sorteada para uma forma; as outras somem
  const usar = (M, f) => { M = Math.min(M, N); for (let k = 0; k < M; k++) f(k, ordem[k]); for (let k = M; k < N; k++) TS[ordem[k]] = 0; };
  const para = (i, x, y, s, a, c) => { TX[i] = x; TY[i] = y; TS[i] = s; TA[i] = a; TC[i] = c; };

  // números feitos de setas: escreve o texto num canvas e guarda onde há tinta
  const letras = new Map(), pena = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  function pontos(texto, M) {
    if (letras.has(texto)) return letras.get(texto); const f = '800 240px "Funnel Display", sans-serif', c = pena.canvas; pena.font = f; const m = pena.measureText(texto), w = Math.ceil(m.width) + 8, alto = Math.ceil(m.actualBoundingBoxAscent), h = alto + Math.ceil(m.actualBoundingBoxDescent) + 8; c.width = w; c.height = h; pena.font = f; pena.fillText(texto, 4, alto + 4);
    const px = pena.getImageData(0, 0, w, h).data; let area = 0; for (let i = 3; i < px.length; i += 4) area += px[i] > 127; const g = Math.sqrt(area / M), pts = []; let l = 0; for (let y = g / 2; y < h; y += g, l++) for (let x = g * (l % 2 ? 1 : .5); x < w; x += g) if (px[((y | 0) * w + (x | 0)) * 4 + 3] > 127) pts.push([x / w, y / h]);
    const r = { pts, g: g / w, prop: h / w }; letras.set(texto, r); return r;
  }

  const FORMAS = {
    nada() { usar(0); },
    // cada uma para um lado, até a mão chegar
    campo(s) {
      const raio = Math.min(W, H) * (toque ? .36 : .30);
      for (let i = 0; i < N; i++) {
        const dx = guia.x - HX[i], dy = guia.y - HY[i], perto = rampa(raio - Math.hypot(dx, dy), 0, raio * .55); let a = R[i] * TAU + Math.sin(t * (.25 + R2[i] * .5) + R[i] * 9) * .7, c = 0, k = 1;
        if (perto > 0) { a += volta(Math.atan2(dy, dx) - a) * Math.min(1, perto * 1.8); c = perto; k += perto * .28; }
        for (const o of ondas) { const d = Math.hypot(HX[i] - o.x, HY[i] - o.y), f = 1 - Math.abs(d - (t - o.t) * 900) / 110; if (f > 0) { a += volta(Math.atan2(HY[i] - o.y, HX[i] - o.x) - a) * Math.min(1, f * 2); c = Math.max(c, f); k += f * .5; } }
        para(i, HX[i], HY[i], passo * .30 * k, a, c);
      }
    },
    // setas grandes presas a elementos da página
    setas(s) { usar(s.setas.length, (k, i) => { const r = s.setas[k].getBoundingClientRect(), g = s.setas[k].dataset; para(i, r.left + r.width / 2, r.top + r.height / 2, g.some === '1' ? 0 : r.width * .44, (g.ang ? +g.ang : -45) / 360 * TAU, 1); }); },
    // cada ação do marketing apontando para um lado; depois, todas para o mesmo
    juntar(s) { const p = progresso(s.el), J = [140, 205, 80, 170, 20, 250]; usar(s.setas.length, (k, i) => { const r = s.setas[k].getBoundingClientRect(), u = rampa(p, .30 + k * .035, .52 + k * .035), a = J[k % 6] / 360 * TAU + (1 - u) * Math.sin(t * 1.3 + k * 2) * .22; para(i, r.left + r.width / 2, r.top + r.height / 2, r.width * .44, a + volta(SOBE - a) * u, 2 - u); }); },
    // estratégico: anéis que apontam para a meta
    alvo(s) {
      const r = s.palco.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, raio = Math.min(r.width, r.height) / 2, g = Math.max(20, raio / 11), L = []; for (let j = 0; ; j++) { const q = g * 3 + j * g * 1.12; if (q > raio) break; const n = Math.round(TAU * q / g); for (let k = 0; k < n; k++) L.push([q, k / n * TAU, j]); }
      const aneis = L.length ? L.at(-1)[2] + 1 : 1; usar(L.length, (k, i) => { const [q, a0, j] = L[k], a = a0 + t * .05 * (j % 2 ? 1 : -1), f = 1 - Math.abs(((j / aneis + t * .28) % 1) - .5) * 5, x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q; para(i, x, y, g * .34 * (1 + Math.max(0, f) * .3), a + Math.PI, 2 - macio(f * 1.4)); });
    },
    // tático: um caminho desenhado sobre o mapa
    rota(s) {
      const r = s.palco.getBoundingClientRect(), y = u => r.top + r.height * (.88 - .76 * u ** 1.2 + .13 * Math.sin(u * 7.4) * (1 - u * .4)), g = Math.max(17, r.width / 34), n = Math.floor(r.width / g), F = W < 700 ? 3 : 5, M = n * F;
      usar(N, (k, i) => {
        if (k < M) { const u = ((k / F | 0) + .5) / n, f = k % F - (F - 1) / 2, d = .01, a = Math.atan2(y(u + d) - y(u - d), r.width * 2 * d), on = 1 - Math.min(1, Math.abs(((u - t * .2 + 5) % 1) - .5) * 4.2); para(i, r.left + u * r.width - Math.sin(a) * f * g * .95, y(u) + Math.cos(a) * f * g * .95, g * .33 * (1 + Math.max(0, on) * .25), a, 2 - macio(on * 1.4)); }
        else { const x = HX[i], yy = HY[i] - H / 2 + r.top + r.height / 2, u = (x - r.left) / r.width, dentro = u > 0 && u < 1 && yy > r.top && yy < r.bottom && Math.abs(yy - y(u)) > g * (F * .5 + 1.6); para(i, x, yy, dentro ? passo * .15 : 0, dentro ? Math.atan2(y(u + .01) - y(u - .01), r.width * .02) : 0, 0); }
      });
    },
    // operacional: tudo em movimento, sem parar
    fluxo(s) {
      const r = s.palco.getBoundingClientRect(), g = Math.max(20, Math.min(30, r.height / 9)), F = Math.max(1, Math.floor(r.height / g)), porFila = Math.round(r.width / g * .8), M = Math.min(N, porFila * F);
      usar(M, (k, i) => { const f = k % F, v = .035 + ((f * 7) % 5) * .013, u = ((k / F | 0) / porFila + f * .37 + t * v) % 1, x = r.left + u * r.width; if (Math.abs(x - X[i]) > r.width * .5 && S[i] > 0) { X[i] = x; S[i] = 0; } para(i, x, r.top + (f + .5) * r.height / F, g * .33 * rampa(u, 0, .07) * (1 - rampa(u, .93, 1)), 0, f % 3 === 1 ? 1 : 2); });
    },
    // os números deles, escritos com setas
    numeros(s) {
      const r = s.palco.getBoundingClientRect(), q = pontos(s.palco.dataset.texto, Math.min(N, W < 700 ? 620 : 1500)), w = Math.min(r.width, r.height / q.prop), x0 = r.left + (W < 700 ? 0 : 0), y0 = r.top + (r.height - w * q.prop) / 2, raio = 120;
      usar(q.pts.length, (k, i) => { const x = x0 + q.pts[k][0] * w, y = y0 + q.pts[k][1] * w * q.prop; let a = SOBE; if (mao.viva) { const dx = x - mao.x, dy = y - mao.y, d = Math.hypot(dx, dy); if (d < raio) { const f = (1 - d / raio) * forca; VX[i] += dx / (d + 1) * f * 70; VY[i] += dy / (d + 1) * f * 70; if (forca > .15) a = Math.atan2(dy, dx); } } para(i, x, y, q.g * w * .50, a, 1); });
    },
    // painel do dono: cada seta vale um tanto; duas pilhas da mesma largura
    pilhas(s) {
      const r = s.palco.getBoundingClientRect(), { ni, nv, nx, linhas, cols } = painel, g = Math.min(r.height / linhas, r.width * .46 / cols), larg = cols * g, x1 = r.left + r.width * .04, x2 = r.right - larg - r.width * .02;
      usar(ni + nv + nx, (k, i) => { const v = k >= ni, j = v ? k - ni : k, novo = v && j >= nv; para(i, (v ? x2 : x1) + (j % cols + .5) * g, r.bottom - ((j / cols | 0) + .5) * g, g * .36 * (novo ? 1.22 + Math.sin(t * 5) * .1 : 1), v ? -Math.PI / 2 : Math.PI / 2, novo ? 1 : v ? (nx ? .45 : 1) : 2); });
    },
    // o vão entre as marcas aponta para onde a mão está
    marcas(s) { const r = s.palco.getBoundingClientRect(); for (let i = 0; i < N; i++) { const y = HY[i], dentro = y > r.top - 30 && y < r.bottom + 30, dx = guia.x - HX[i], dy = guia.y - y, d = Math.hypot(dx, dy); para(i, HX[i], y, dentro ? passo * .24 : 0, Math.atan2(dy, dx), rampa(320 - d, 0, 260)); } },
    // tudo aponta para o botão
    mira(s) { const r = s.mira.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; for (let i = 0; i < N; i++) { const dx = cx - HX[i], dy = cy - HY[i], d = Math.hypot(dx, dy), f = Math.max(0, 1 - Math.abs(((d / 620 + t * .32) % 1) - .5) * 5); para(i, HX[i], HY[i], passo * .28 * (1 + f * .3), Math.atan2(dy, dx), f * .9); } }
  };
  const LIMPA = new Set(['campo', 'marcas', 'mira', 'rota', 'alvo', 'fluxo']), PRESA = new Set(['alvo', 'fluxo', 'numeros', 'pilhas', 'setas', 'juntar']);
  const progresso = el => { const r = el.getBoundingClientRect(); return limitar(-r.top / Math.max(1, r.height - H)); };

  function quadro(dt) {
    t += quieto ? 0 : dt; nasc += dt; forca *= Math.exp(-dt * 3.2); const meio = H * .5; let s = secoes[0]; for (const q of secoes) { q.r = q.el.getBoundingClientRect(); if (q.r.top <= meio) s = q; }
    if (!s) return; const ancora = (s.setas[0] && !s.palco ? s.setas[0] : s.palco || s.el).getBoundingClientRect().top, mudou = s !== atual, desce = mudou || !PRESA.has(s.forma) ? 0 : ancora - topoAntes; topoAntes = ancora; atual = s;
    const sozinha = !mao.viva || t - mao.em > 2.6 && toque, gx = sozinha ? W * (.62 + .30 * Math.sin(t * .47)) : mao.x, gy = sozinha ? H * (.42 + .30 * Math.sin(t * .71 + 1)) : mao.y, kg = quieto ? 1 : 1 - Math.exp(-dt * (sozinha ? 2.5 : 14)); guia.x += (gx - guia.x) * kg; guia.y += (gy - guia.y) * kg; ondas = ondas.filter(o => t - o.t < 2.2);
    FORMAS[s.forma](s);
    if (LIMPA.has(s.forma)) for (let i = 0; i < N; i++) if (TY[i] < s.r.top + 8 || TY[i] > s.r.bottom - 8) TS[i] = 0; // nunca invade o texto da seção vizinha
    if (LIMPA.has(s.forma)) { const L = []; for (const q of secoes) if (q.r.top < H && q.r.bottom > 0) for (const e of q.limpos) { const b = e.getBoundingClientRect(); if (b.bottom > 0 && b.top < H) L.push([b.left - 16, b.top - 12, b.right + 16, b.bottom + 12]); } for (const e of cabeca) { const b = e.getBoundingClientRect(); if (b.bottom > 0) L.push([b.left - 14, b.top - 10, b.right + 14, b.bottom + 10]); } for (let i = 0; i < N; i++) if (TS[i] > 0) for (const b of L) if (TX[i] > b[0] && TX[i] < b[2] && TY[i] > b[1] && TY[i] < b[3]) { TS[i] = 0; break; } }
    const faixas = secoes.filter(q => q.r.top < H + 40 && q.r.bottom > -40); let n = 0;
    for (let i = 0; i < N; i++) {
      const v = quieto ? 1e3 : 5 + R2[i] * 4.5, k = 1 - Math.exp(-dt * v), ka = quieto ? 1 : 1 - Math.exp(-dt * 9), entra = quieto ? 1 : rampa(nasc, .15 + R[i] * .55, .6 + R[i] * .55); Y[i] += desce;
      if (S[i] < .4 && TS[i] > 0 && s.forma !== 'numeros') { X[i] = mistura(X[i], TX[i], .5); Y[i] = mistura(Y[i], TY[i], .5); }
      X[i] += (TX[i] - X[i]) * k; Y[i] += (TY[i] - Y[i]) * k; S[i] += (TS[i] * entra - S[i]) * (TS[i] ? k : 1 - Math.exp(-dt * 10)); A[i] += volta(TA[i] - A[i]) * ka; C[i] += (TC[i] - C[i]) * ka;
      if (VX[i] || VY[i] || OX[i] || OY[i]) { VX[i] += (-OX[i] * 60 - VX[i] * 9) * dt; VY[i] += (-OY[i] * 60 - VY[i] * 9) * dt; OX[i] += VX[i] * dt; OY[i] += VY[i] * dt; if (Math.abs(OX[i]) + Math.abs(OY[i]) + Math.abs(VX[i]) + Math.abs(VY[i]) < .05) OX[i] = OY[i] = VX[i] = VY[i] = 0; }
      const x = X[i] + OX[i], y = Y[i] + OY[i]; if (S[i] < .35 || y < -60 || y > H + 60) continue; let tema = s.tema; for (const q of faixas) if (y >= q.r.top && y < q.r.bottom) { tema = q.tema; break; }
      const [f, m, o] = CORES[tema], c = C[i], u = c > 1 ? c - 1 : c, de = c > 1 ? m : f, ate = c > 1 ? o : m, j = n * 8; dados[j] = x; dados[j + 1] = y; dados[j + 2] = S[i]; dados[j + 3] = A[i]; for (let z = 0; z < 3; z++) dados[j + 4 + z] = mistura(de[z], ate[z], u); dados[j + 7] = Math.min(1, S[i] / 2.5); n++;
    }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dados.subarray(0, n * 8)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }
  const cabeca = [...document.querySelectorAll('header [data-limpo]')]; guia.x = innerWidth * .7; guia.y = innerHeight * .4; medir();
  return { quadro, medir, mao(x, y) { forca = Math.min(1, forca + Math.hypot(x - mao.x, y - mao.y) / 90); mao.x = x; mao.y = y; mao.viva = true; mao.em = t; }, soltar() { mao.viva = false; }, onda(x, y) { ondas.push({ x, y, t }); }, set painel(v) { painel = v; }, get forma() { return atual?.forma; }, get n() { return N; } };
}
