// Transforma uma fotografia num desenho sem fundo. Tudo é feito no telemóvel.
const CORES_DO_DESENHO = 6;   // PERSONALIZAR: menos cores = mais "desenho"

function lerImagem(ficheiro) {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(ficheiro), img = new Image();
    img.onload = () => {
      const k = Math.min(1, 520 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * k));
      c.height = Math.max(1, Math.round(img.height * k));
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(x.getImageData(0, 0, c.width, c.height));
    };
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error('Não consegui ler essa imagem.')); };
    img.src = url;
  });
}

const distancia = (d, i, c) => Math.hypot(d[i] - c[0], d[i + 1] - c[1], d[i + 2] - c[2]);

// agrupa cores parecidas (k-médias)
function paleta(d, indices, k) {
  const passo = Math.max(1, Math.floor(indices.length / 3000));
  const amostra = indices.filter((_, i) => i % passo === 0)
    .sort((a, b) => (d[a*4] + d[a*4+1] + d[a*4+2]) - (d[b*4] + d[b*4+1] + d[b*4+2]));
  let centros = Array.from({ length: k }, (_, i) => {
    const p = amostra[Math.floor((i + .5) * amostra.length / k)] * 4;
    return [d[p], d[p+1], d[p+2]];
  });
  for (let volta = 0; volta < 8; volta++) {
    const soma = centros.map(() => [0, 0, 0, 0]);
    for (const p of amostra) {
      const s = soma[maisProxima(d, p * 4, centros)];
      s[0] += d[p*4]; s[1] += d[p*4+1]; s[2] += d[p*4+2]; s[3]++;
    }
    centros = soma.map((s, i) => s[3] ? [s[0]/s[3], s[1]/s[3], s[2]/s[3]] : centros[i]);
  }
  return centros;
}
function maisProxima(d, i, centros) {
  let melhor = 0, min = Infinity;
  centros.forEach((c, n) => { const x = distancia(d, i, c); if (x < min) { min = x; melhor = n; } });
  return melhor;
}

function vizinhos(p, w, h) {
  const v = [];
  if (p % w > 0) v.push(p - 1);
  if (p % w < w - 1) v.push(p + 1);
  if (p >= w) v.push(p - w);
  if (p < w * (h - 1)) v.push(p + w);
  return v;
}

// devolve a máscara: 1 = faz parte do projeto
function recortar(imagem, tolerancia, toques) {
  const { data: d, width: w, height: h } = imagem, n = w * h;
  const dentro = new Uint8Array(n).fill(1);
  const jaTransparente = d.some((v, i) => i % 4 === 3 && v < 128);
  const espalhar = (sementes, parece) => {
    const fila = [];
    for (const p of sementes) if (dentro[p] && parece(p)) { dentro[p] = 0; fila.push(p); }
    while (fila.length) for (const q of vizinhos(fila.pop(), w, h))
      if (dentro[q] && parece(q)) { dentro[q] = 0; fila.push(q); }
  };
  if (jaTransparente) {
    for (let p = 0; p < n; p++) if (d[p*4+3] < 128) dentro[p] = 0;
  } else {
    // o fundo é o que se parece com as cores da margem e lhe está ligado
    const margem = [];
    for (let x = 0; x < w; x++) margem.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) margem.push(y * w, y * w + w - 1);
    const fundo = paleta(d, margem, 4);
    espalhar(margem, p => fundo.some(c => distancia(d, p * 4, c) < tolerancia));
  }
  for (const p of toques) {
    const cor = [d[p*4], d[p*4+1], d[p*4+2]];
    espalhar([p], q => distancia(d, q * 4, cor) < tolerancia);
  }
  return maiorPeca(dentro, w, h);
}

// fica só com a peça maior (e outras grandes), sem salpicos
function maiorPeca(m, w, h) {
  const visto = new Uint8Array(m.length), pecas = [];
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || visto[i]) continue;
    const peca = [i];
    visto[i] = 1;
    for (let k = 0; k < peca.length; k++)
      for (const q of vizinhos(peca[k], w, h)) if (m[q] && !visto[q]) { visto[q] = 1; peca.push(q); }
    pecas.push(peca);
  }
  const maior = Math.max(0, ...pecas.map(p => p.length));
  const r = new Uint8Array(m.length);
  for (const peca of pecas) if (peca.length > maior * .15) for (const p of peca) r[p] = 1;
  return r;
}

// cores lisas, linhas interiores suaves, contorno e um pouco de luz
function desenhar(imagem, mascara) {
  const { data: d, width: w, height: h } = imagem;
  const indices = [];
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  mascara.forEach((v, p) => {
    if (!v) return;
    indices.push(p);
    const x = p % w, y = (p / w) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  });
  if (indices.length < 200) return null;
  const cores = paleta(d, indices, CORES_DO_DESENHO);
  let grupo = new Int8Array(w * h).fill(-1);
  for (const p of indices) grupo[p] = maisProxima(d, p * 4, cores);
  for (let volta = 0; volta < 3; volta++) {        // alisa: cada ponto fica com a cor mais comum à volta
    const novo = grupo.slice(), conta = new Int16Array(CORES_DO_DESENHO);
    for (const p of indices) {
      conta.fill(0);
      const x = p % w, y = (p / w) | 0;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const a = x + i, b = y + j;
        if (a >= 0 && b >= 0 && a < w && b < h && grupo[b*w+a] >= 0) conta[grupo[b*w+a]]++;
      }
      let melhor = grupo[p];
      conta.forEach((v, c) => { if (v > conta[melhor]) melhor = c; });
      novo[p] = melhor;
    }
    grupo = novo;
  }
  const cor = document.createElement('canvas');
  cor.width = w; cor.height = h;
  const saida = new ImageData(w, h);
  for (const p of indices) {
    const x = p % w, y = (p / w) | 0, c = cores[grupo[p]];
    const media = (c[0] + c[1] + c[2]) / 3;
    const linha = vizinhos(p, w, h).some(q => grupo[q] >= 0 && grupo[q] !== grupo[p]);
    const luz = 1.14 - .28 * ((x - x0) / (x1 - x0 + 1) + (y - y0) / (y1 - y0 + 1)) / 2;
    for (let k = 0; k < 3; k++) saida.data[p*4+k] = (media + (c[k] - media) * 1.15) * luz * (linha ? .8 : 1);
    saida.data[p*4+3] = 255;
  }
  cor.getContext('2d').putImageData(saida, 0, 0);

  // silhueta escura, desenhada à volta para fazer o contorno
  const sombra = document.createElement('canvas');
  sombra.width = w; sombra.height = h;
  const s = sombra.getContext('2d');
  s.drawImage(cor, 0, 0);
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = '#2b1d18';
  s.fillRect(0, 0, w, h);

  const borda = 5, final = document.createElement('canvas');
  final.width = x1 - x0 + 1 + borda * 2;
  final.height = y1 - y0 + 1 + borda * 2;
  const f = final.getContext('2d');
  for (let a = 0; a < 16; a++)
    f.drawImage(sombra, borda - x0 + 4 * Math.cos(a * Math.PI / 8), borda - y0 + 4 * Math.sin(a * Math.PI / 8));
  f.drawImage(cor, borda - x0, borda - y0);
  return final.toDataURL('image/png');
}
