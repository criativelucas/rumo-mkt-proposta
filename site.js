import { iniciarSetas, limitar, macio, mistura, rampa } from './setas.js?v=4';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], raiz = document.documentElement;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, toque = matchMedia('(pointer: coarse)').matches;
const reais = (v, c = 0) => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });

// ---- o que a pessoa contou pelo caminho vira a mensagem do WhatsApp
const ZAP = '5592992840180', lead = { quer: [], nome: '', empresa: '', dor: '', conta: '' };
function mensagem() {
  const quem = [lead.nome && `Sou ${lead.nome}`, lead.empresa && (lead.nome ? `da ${lead.empresa}` : `Falo da ${lead.empresa}`)].filter(Boolean).join(', ');
  const baixo = s => s[0].toLowerCase() + s.slice(1), quer = lead.quer.map(baixo), lista = quer.length > 1 ? quer.slice(0, -1).join(', ') + ' e ' + quer.at(-1) : quer[0];
  const m = ['Oi, Rumo!', quem && quem + '.', lista ? `Meu próximo passo: ${lista}.` : 'Quero vender mais.', lead.dor, lead.conta].filter(Boolean).join(' ');
  $('#previa').textContent = m; $('#zap').href = `https://wa.me/${ZAP}?text=${encodeURIComponent(m)}`;
}
$('#form').addEventListener('submit', e => { e.preventDefault(); $('#zap').click(); });
$('#form').addEventListener('input', e => { if (e.target.name) { lead[e.target.name] = e.target.value.trim().slice(0, 60); mensagem(); } });
$$('.fichas button').forEach(b => b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); lead.quer = $$('.fichas [aria-pressed=true]').map(x => x.textContent); mensagem(); }));

// ---- painel do dono. Retorno = (receita - custo) / custo, como no artigo deles; na tela, em reais por real
let setas = null, dez = false; const TICKETS = [30, 50, 80, 120, 180, 250, 350, 500, 750, 1000, 1500, 2500, 5000], GASTO = [500, 1000, 1500, 2000, 3000, 4000, 6000, 8000, 10000, 15000, 20000, 30000, 50000];
const degrau = (L, p) => { const f = p / 100 * (L.length - 1), i = Math.min(L.length - 2, f | 0), v = mistura(L[i], L[i + 1], f - i), n = v < 200 ? 5 : v < 1000 ? 10 : v < 5000 ? 50 : 500; return Math.round(v / n) * n; };
function conta(mexeu) {
  const cli = +$('#cli').value, tic = degrau(TICKETS, +$('#tic').value), inv = degrau(GASTO, +$('#inv').value), fat = cli * tic, extra = dez ? Math.round(fat * .1) : 0;
  $('#cli-v').textContent = cli; $('#tic-v').textContent = reais(tic); $('#inv-v').textContent = reais(inv); $$('.controles input').forEach(i => i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min) * 100 + '%'));
  $('#fat').textContent = reais(fat + extra); $('#roi').textContent = reais((fat + extra) / inv, 2); $('#dez').textContent = dez ? `+${reais(extra)} no mês, sem gastar mais` : 'E se o ticket subir 10%?';
  const teto = innerWidth < 700 ? 130 : 260, maior = Math.max(inv, fat * 1.1), vale = [10, 20, 50, 75, 100, 150, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000, 7500, 10000, 20000].find(v => maior / v <= teto) ?? 50000, cols = innerWidth < 700 ? 9 : 13;
  const ni = Math.max(1, Math.round(inv / vale)), nv = Math.max(1, Math.round(fat / vale)), nx = Math.round(extra / vale); if (setas) setas.painel = { ni, nv, nx, cols, linhas: Math.ceil(teto / cols) };
  $('#vale').textContent = `Simulação com os seus números. Cada seta vale ${reais(vale)}.`; if (mexeu) { lead.conta = `Hoje são uns ${cli} clientes novos por mês, ticket de ${reais(tic)} e ${reais(inv)} em marketing.`; mensagem(); }
}
$$('.controles input').forEach(i => i.addEventListener('input', () => conta(true))); $('#dez').addEventListener('click', () => { dez = !dez; $('#dez').setAttribute('aria-pressed', dez); conta(true); });

// ---- dores e respostas, tiradas das páginas de escolas, lojas e restaurantes da Rumo
const DORES = {
  loja: ['uma loja', [['O cliente compra uma vez e some', 'Relacionamento com a carteira que já gosta do que você vende. É dela que sai a próxima venda.'], ['Tem dia que não entra ninguém', 'Campanha para o público certo, na região certa, no dia em que a loja precisa encher.'], ['Ninguém me acha no Google', 'Google Meu Negócio completo e atualizado, e presença nas plataformas que o seu cliente já usa.'], ['Minha equipe não bate meta', 'Campanha de metas para os vendedores, com resultado acompanhado do começo ao fim.'], ['Vendo muito e sobra pouco', 'Análise do que dá mais lucro na sua loja. É isso que a gente coloca na frente do cliente.']]],
  restaurante: ['um restaurante', [['Casa vazia fora do pico', 'Campanha por região, delivery e perfil de cliente, para encher o horário que hoje dá prejuízo.'], ['O cliente vem uma vez só', 'Relacionamento com quem já provou e gostou, para ele voltar e trazer mais gente.'], ['O garçom só tira pedido', 'Metas de venda para a equipe. Quem atendia passa a vender.'], ['O prato que mais sai é o que menos dá lucro', 'Destaque para os pratos mais rentáveis, no cardápio, no salão e no anúncio.'], ['Trabalho sem meta nenhuma', 'Meta clara para o mês e resultado acompanhado de perto com você.']]],
  escola: ['uma escola', [['Poucas matrículas novas', 'Estratégia para atrair famílias interessadas e levar cada uma até a visita.'], ['Família que não renova', 'Comunicação e relacionamento o ano todo, para a família querer ficar.'], ['Só anuncio na época de matrícula', 'Plano para o ano inteiro, com as datas que pesam no calendário escolar.'], ['Vivo do boca a boca', 'Presença, autoridade e marca forte também no digital, onde os pais pesquisam antes de visitar.']]]
};
let seg = 'loja';
function dores(escolha = 0, contou) {
  const [nome, L] = DORES[seg]; $('#dores').replaceChildren(...L.map(([d], i) => { const li = document.createElement('li'), b = document.createElement('button'), i2 = document.createElement('i'); i2.className = 'seta'; b.type = 'button'; b.textContent = d; b.setAttribute('aria-pressed', i === escolha); b.addEventListener('click', () => { escolher(i); }); li.append(i2, b); return li; })); escolher(escolha, contou);
}
function escolher(i, contou = true) { const [nome, L] = DORES[seg]; $$('#dores button').forEach((b, j) => b.setAttribute('aria-pressed', j === i)); $('#saida').textContent = L[i][1]; if (contou) { lead.dor = `Tenho ${nome} e o que me trava hoje é: "${L[i][0].toLowerCase()}".`; mensagem(); } }
$$('.abas button').forEach(b => b.addEventListener('click', () => { seg = b.dataset.seg; $$('.abas button').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('#segmentos .fundo img').forEach(x => x.classList.toggle('on', x.dataset.de === seg)); dores(0); }));

// ---- marcas atendidas (arquivos do site deles)
const MARCAS = ['Sushi Ponta Negra', 'Tropical Multiloja', 'Mindu Burger', 'Fisk Macapá', 'Centro de Ensino Literatus', 'Targo Consultoria', 'Tortas e Tortas', 'Banzeiro', 'Dodô Veículos', 'Água Crim', 'Shop do Pé', 'Bemol', 'Vitello', 'La Bodeguita', 'Gelo Crim', 'Bemol Farma', 'Marcante Folheados', 'Grupo Rede Amazônica'];
$('#marcas').append(...[12, 18, 5, 2, 8, 3, 16, 4, 7, 11, 14, 9, 1, 17, 10, 13, 15, 6].map(n => { const li = document.createElement('li'), im = new Image(); im.loading = 'lazy'; im.decoding = 'async'; im.alt = MARCAS[n - 1]; im.src = `https://rumomkt.com.br/wp-content/uploads/2022/06/clientes-${String(n).padStart(2, '0')}.jpg.webp`; im.onerror = () => { li.textContent = im.alt; }; li.append(im); return li; }));

// ---- vídeo do EMMD 2026 (arquivo do site do evento): só carrega e toca perto da tela.
// Com o Mac ou o iPhone em pouca energia, o Safari recusa vídeo que começa sozinho, mas aceita o mesmo arquivo dentro de uma imagem.
// No computador essa é a reserva; no celular (17 MB de uma vez) aparece o botão. Em qualquer caso, um clique troca pela versão normal
const filme = $('#emmd video'), pausa = $('#pausa'), convite = $('#convite'); let parou = quieto || !!navigator.connection?.saveData, perto = false, pedindo = false, reserva = null;
const rotulo = () => { pausa.textContent = filme.paused && !reserva ? 'Tocar vídeo' : 'Pausar vídeo'; convite.hidden = !filme.paused || !!reserva; };
const recusou = e => { if (e.name !== 'NotAllowedError' || reserva || toque || parou) return; reserva = new Image(); reserva.alt = ''; reserva.onerror = () => { reserva?.remove(); reserva = null; rotulo(); }; reserva.src = filme.src.split('#')[0]; filme.after(reserva); };
const tocar = gesto => { if (!perto || parou) { if (!filme.paused) filme.pause(); } else if (filme.paused && !pedindo && (gesto || !reserva)) { pedindo = true; filme.play().catch(recusou).finally(() => { pedindo = false; if (perto) rotulo(); }); } };
const alterna = () => { parou = !!reserva || !filme.paused; perto = true; pedindo = false; if (parou) { reserva?.remove(); reserva = null; } tocar(true); rotulo(); }; filme.addEventListener('playing', () => { if (!filme.paused && filme.currentTime > 0) { reserva?.remove(); reserva = null; } rotulo(); }); filme.addEventListener('pause', () => { if (perto) rotulo(); }); convite.addEventListener('click', alterna);
new IntersectionObserver(([e]) => { perto = e.isIntersecting; tocar(); if (perto && parou) rotulo(); }, { rootMargin: '120% 0px' }).observe(filme.closest('section'));
['pointerup', 'touchend', 'keydown'].forEach(n => addEventListener(n, e => { if (!e.target.closest?.('#emmd .janela, #convite')) tocar(true); }, { passive: true })); addEventListener('scrollend', () => tocar()); document.addEventListener('visibilitychange', () => { if (!document.hidden) tocar(); });
$('#emmd .janela').addEventListener('click', e => { if (!e.target.closest('a')) alterna(); });
$$('.janela a, .janela button').forEach(a => a.addEventListener('focus', () => { const r = a.closest('section').getBoundingClientRect(), fim = r.height - innerHeight; if (-r.top < fim * .7) { const y = scrollY + r.top + fim * .9; requestAnimationFrame(() => scrollTo(0, y)); } })); // pelo teclado, a cena abre antes

// ---- rolagem: textos que trocam, número da vez e cabeçalho
const juntar = $('#juntar'), numeros = $('#numeros'), palcoN = $('.numero'), legendas = $$('.legendas li'), topo = $('#topo'), cenas = $$('[data-tema]:not(header)'), metodo = $('#metodo'), passos = $$('.passos .fala'), FASES = ['alvo', 'rota', 'fluxo']; let antes = scrollY, vez = -1; const nativa = CSS.supports('animation-timeline: view()');
$$('.bico').forEach(s => s.insertAdjacentHTML('beforeend', '<span class="puxa" aria-hidden="true"><i></i></span>'));
function rolou() {
  const p = el => { const r = el.getBoundingClientRect(); return limitar(-r.top / (r.height - innerHeight)); };
  juntar.classList.toggle('junto', p(juntar) > .44); const n = Math.min(3, p(numeros) * 4 | 0); if (n !== vez) { vez = n; palcoN.dataset.texto = legendas[n].dataset.n; legendas.forEach((l, i) => l.classList.toggle('on', i === n)); }
  if (!quieto && !raiz.classList.contains('sem-gl')) {
    const q = p(metodo), f = q < .24 ? 0 : q < .5 ? 1 : 2; if (metodo.dataset.forma !== FASES[f]) { metodo.dataset.forma = FASES[f]; passos.forEach((x, i) => { x.classList.toggle('on', i === f); x.classList.toggle('foi', i < f); }); }
    const H = innerHeight; for (const c of cenas) { const r = c.getBoundingClientRect(), perto = r.top < H * 1.4 && r.bottom > -H * .4, s = perto ? macio((H - r.bottom) / H) : 0, e = perto ? rampa(H - r.top, H * .1, H * .74) : 1; c.classList.toggle('sai', s > 0 && s < 1); c.classList.toggle('foca', e < 1 && c.classList.contains('bico')); if (perto) { c.style.setProperty('--s', s.toFixed(3)); c.style.setProperty('--e', e.toFixed(3)); if (!nativa) { const x = limitar((H - r.top) / H); c.style.setProperty('--y', (100 * (x + 1.1 * x * x)).toFixed(1)); } } }
  }
  const y = scrollY; if (Math.abs(y - antes) > 6) { topo.classList.toggle('some', y > antes && y > innerHeight * .5); antes = y; } let tema = 'vermelho'; for (const c of cenas) if (c.getBoundingClientRect().top <= 44) tema = c.dataset.tema; topo.dataset.tema = tema; topo.classList.toggle('solido', cenas[0].getBoundingClientRect().bottom < innerHeight); // preso na abertura, nada passa por baixo dele
}
addEventListener('scroll', rolou, { passive: true });

$$('.marcas li, .artigos li').forEach(li => li.style.setProperty('--i', [...li.parentNode.children].indexOf(li)));
dores(0, false); conta(); mensagem(); rolou();
try {
  await Promise.race([document.fonts.load('800 100px "Funnel Display"').catch(() => {}), new Promise(r => setTimeout(r, 1500))]); setas = iniciarSetas($('#setas'), { quieto, toque, abertura: raiz.classList.contains('abrindo') && scrollY < 8 }); conta(); document.fonts.ready.then(() => setas.medir());
  addEventListener('pointermove', e => setas.mao(e.clientX, e.clientY), { passive: true }); addEventListener('touchmove', e => setas.mao(e.touches[0].clientX, e.touches[0].clientY), { passive: true }); raiz.addEventListener('pointerleave', () => setas.soltar());
  addEventListener('pointerdown', e => { setas.mao(e.clientX, e.clientY); if (!e.target.closest('a,button,input,label')) setas.onda(e.clientX, e.clientY); });
  let w = innerWidth, h = innerHeight; addEventListener('resize', () => { if (innerWidth !== w || Math.abs(innerHeight - h) > 120) { w = innerWidth; h = innerHeight; setas.medir(); conta(); } rolou(); });
  let t0 = performance.now(); const ms = []; const laco = agora => { const dt = Math.min(.05, (agora - t0) / 1000); ms.push(agora - t0); if (ms.length > 240) ms.shift(); t0 = agora; setas.quadro(dt); raiz.classList.remove('abrindo'); requestAnimationFrame(laco); }; requestAnimationFrame(laco);
  $('#setas').addEventListener('webglcontextlost', () => raiz.classList.add('sem-gl')); window.__rumo = { setas, ms };
} catch (e) { console.warn('Página sem as setas animadas:', e.message); raiz.classList.add('sem-gl'); raiz.classList.remove('abrindo'); }
