// Os ecrãs. PERSONALIZAR: categorias e campos estão aqui em cima.
const CATEGORIAS = ['Roupa', 'Acessórios', 'Amigurumi', 'Casa', 'Outros'];
const CAMPOS_NOVELO = [
  ['nome', 'Nome', 'text'], ['marca', 'Marca', 'text'], ['cor', 'Cor do desenho', 'color'],
  ['material', 'Material', 'text'], ['espessura', 'Espessura', 'text'],
  ['metros', 'Metros por novelo', 'number'], ['gramas', 'Gramas por novelo', 'number'],
  ['quantidade', 'Quantidade', 'number'], ['agulha', 'Agulha (mm)', 'text'], ['notas', 'Notas', 'textarea']];
const CAMPOS_PROJETO = [['nome', 'Nome', 'text'], ['descricao', 'Descrição', 'textarea'], ['link', 'Link', 'text']];

const ecra = document.getElementById('ecra');

// cria elementos; o texto escrito por ti nunca é lido como código
function el(tag, props = {}, ...filhos) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...filhos.filter(f => f !== null && f !== false));
  return e;
}
const botao = (texto, acao, classe = 'botao') => el('button', { type: 'button', className: classe, textContent: texto, onclick: acao });

function desenho(html) {
  const t = document.createElement('template');
  t.innerHTML = html;            // só desenhos nossos, nunca texto teu
  return t.content.firstElementChild;
}
const corDe = n => n.cor || CORES_NOVELO[n.id % CORES_NOVELO.length];
function foto(item, classe = '') {
  if (item.foto) return el('img', { className: 'foto ' + classe, src: item.foto, alt: item.nome });
  if (item.desenho) return el('img', { className: 'foto inteiro ' + classe, src: item.desenho, alt: item.nome });
  return el('div', { className: 'foto ' + classe }, desenho(svgNovelo(item.cor || CORES_NOVELO[(item.id || 0) % 6])));
}
function topo(titulo, voltar) {
  const b = botao('‹', voltar, 'voltar');
  b.setAttribute('aria-label', 'Voltar');
  return el('header', {}, b, el('h1', { textContent: titulo }), el('span'));
}
function mais(nome, acao) {
  const b = botao('+', acao, 'mais');
  b.setAttribute('aria-label', nome);
  return b;
}
const mostrar = (...partes) => ecra.replaceChildren(...partes);

function inicio() {
  const c = desenho(cena());
  const abrir = { novelos: estante, projetos: porFazer, feitos: () => caixas() };
  for (const z of c.querySelectorAll('[data-ecra]')) {
    z.addEventListener('click', () => abrir[z.dataset.ecra]());
    z.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') abrir[z.dataset.ecra](); });
  }
  mostrar(c);
}

async function estante() {
  const lista = await listar('novelos');
  const rolar = el('div', { className: 'rolar' });
  for (let i = 0; i < Math.max(9, lista.length); i += 3) {
    rolar.append(el('div', { className: 'prateleira' }, ...lista.slice(i, i + 3).map(n => {
      const imagem = n.foto ? el('img', { className: 'bola', src: n.foto, alt: '' }) : desenho(svgNovelo(corDe(n), 'bola'));
      return el('button', { className: 'novelo', onclick: () => fichaNovelo(n.id) },
        el('small', { textContent: `${n.nome} ×${n.quantidade ?? 1}` }), imagem);
    })));
  }
  if (!lista.length) rolar.prepend(el('p', { className: 'vazio', textContent: 'A estante está vazia. Toca no + para juntar um novelo.' }));
  rolar.append(botao('Cópia de segurança', copiaSeguranca, 'pequeno'));
  mostrar(topo('Os meus novelos', inicio), rolar,
    mais('Adicionar novelo', () => formulario('novelos', { quantidade: 1, cor: CORES_NOVELO[lista.length % 6] }, estante)));
}

async function fichaNovelo(id) {
  const n = await obter('novelos', id);
  const linhas = CAMPOS_NOVELO.filter(([c, , t]) => c !== 'nome' && t !== 'color' && n[c] !== undefined && n[c] !== '')
    .map(([c, etiqueta]) => `${etiqueta}: ${n[c]}`);
  const f = foto({ ...n, cor: corDe(n) }, 'grande');
  mostrar(topo(n.nome, estante), el('div', { className: 'rolar ficha' }, f,
    el('div', { className: 'papel', textContent: linhas.join('\n') || 'Sem mais detalhes.' }),
    botao('Editar', () => formulario('novelos', n, () => fichaNovelo(id)), 'botao cheio'),
    botao('Apagar', () => eliminar('novelos', n, estante))));
}

function cartao(p) {
  return el('button', { className: 'cartao', onclick: () => fichaProjeto(p.id) }, foto(p), el('div', { textContent: p.nome }));
}

function solto(p, n) {
  const imagem = p.desenho ? el('img', { src: p.desenho, alt: '' })
    : p.foto ? el('img', { src: p.foto, alt: '', className: 'semrecorte' })
    : desenho(svgNovelo(CORES_NOVELO[p.id % CORES_NOVELO.length]));
  const b = el('button', { className: 'solto', onclick: () => fichaProjeto(p.id) }, imagem, el('small', { textContent: p.nome }));
  b.style.setProperty('--rodar', [-6, 4, 7, -3, 2, -8][n % 6] + 'deg');
  return b;
}

async function porFazer() {
  const lista = (await listar('projetos')).filter(p => !p.feito);
  mostrar(topo('Por fazer', inicio),
    el('div', { className: 'rolar' },
      lista.length ? el('div', { className: 'grelha' }, ...lista.map(cartao))
        : el('p', { className: 'vazio', textContent: 'Ainda não há projetos. Toca no + para juntar um.' })),
    mais('Adicionar projeto', () => formulario('projetos', { feito: false }, porFazer)));
}

function linkSeguro(texto) {
  try {
    const u = new URL(/^[a-z]+:/i.test(texto) ? texto : 'https://' + texto);
    return ['http:', 'https:'].includes(u.protocol) ? u.href : null;
  } catch { return null; }
}

async function fichaProjeto(id) {
  const p = await obter('projetos', id);
  const voltar = p.feito ? () => caixas(p.categoria) : porFazer;
  const url = p.link && linkSeguro(p.link);
  mostrar(topo('Projeto', voltar), el('div', { className: 'rolar ficha' },
    foto(p, 'grande'),
    el('div', { className: 'papel' }, el('h2', { textContent: p.nome }),
      el('div', { textContent: p.descricao || 'Sem descrição.' })),
    url ? el('a', { className: 'botao', href: url, target: '_blank', rel: 'noopener noreferrer', textContent: 'Abrir o site do projeto' }) : null,
    !p.feito && botao('Já fiz este projeto!', () => formulario('projetos', { ...p, feito: true }, novo => caixas(novo.categoria)), 'botao cheio'),
    botao('Editar', () => formulario('projetos', p, () => fichaProjeto(id))),
    botao('Apagar', () => eliminar('projetos', p, voltar))));
}

async function categorias() {
  const usadas = (await listar('projetos')).filter(p => p.feito && p.categoria).map(p => p.categoria);
  return [...new Set([...CATEGORIAS, ...usadas])];
}

async function caixas(atual, lado = 0) {
  const todas = await categorias();
  const i = Math.max(0, todas.indexOf(atual));
  const lista = (await listar('projetos')).filter(p => p.feito && p.categoria === todas[i]);
  // a caixa atual sai para um lado e a seguinte entra pelo outro
  const mudar = async passo => {
    if (aDeslizar) return;
    aDeslizar = true;
    try {
      await deslizar([0, -passo], 'ease-in');
      await caixas(todas[(i + passo + todas.length) % todas.length], passo);
    } finally { aDeslizar = false; }
  };
  const caixa = el('div', { className: 'caixa' }, el('div', { className: 'rolar' },
    lista.length ? el('div', { className: 'monte' }, ...lista.map(solto))
      : el('p', { className: 'vazio', textContent: 'Caixa vazia' })));
  // deslizar para o lado também muda de caixa
  let x = null, y = null;
  caixa.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  caixa.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) mudar(dx < 0 ? 1 : -1);
  });
  const anterior = botao('‹', () => mudar(-1), ''), seguinte = botao('›', () => mudar(1), '');
  anterior.setAttribute('aria-label', 'Caixa anterior');
  seguinte.setAttribute('aria-label', 'Caixa seguinte');
  mostrar(topo('Feitos', inicio), el('h2', { textContent: todas[i], style: 'text-align:center' }), caixa,
    el('div', { className: 'setas' }, anterior, el('span', { textContent: `${i + 1} de ${todas.length}` }), seguinte),
    mais('Adicionar projeto feito', () => formulario('projetos', { feito: true, categoria: todas[i] }, novo => caixas(novo.categoria))));
  if (lado) await deslizar([lado, 0], 'ease-out');
}

let aDeslizar = false;
// move o nome e a caixa: -1 = fora à esquerda, 0 = no sítio, 1 = fora à direita
function deslizar([de, para], easing) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const passos = [de, para].map(v => ({ transform: `translateX(${v * 110}%)` }));
  return Promise.all([...ecra.querySelectorAll(':scope > h2, :scope > .caixa')]
    .map(e => e.animate(passos, { duration: 240, easing, fill: 'forwards' }).finished));
}

// reduz a fotografia para não encher o telemóvel
function reduzirFoto(ficheiro) {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(ficheiro), img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1000 / Math.max(img.width, img.height));
      const c = el('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) });
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', .82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error('Não consegui ler essa imagem.')); };
    img.src = url;
  });
}

function janela(...filhos) {
  const d = el('dialog', {}, ...filhos);
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
  return d;
}

// mostra o recorte e deixa afiná-lo antes de usar
async function criarDesenho(ficheiro, usar) {
  const imagem = await lerImagem(ficheiro);
  const toques = [];
  let mascara, resultado, pendente;
  const tela = el('canvas', { width: imagem.width, height: imagem.height, className: 'recorte' });
  const previa = el('img', { className: 'previa', alt: 'Como fica na caixa' });
  const aviso = el('p', { className: 'aviso' });
  const forca = el('input', { type: 'range', min: 8, max: 120, value: 42 });
  const atualizar = () => {
    mascara = recortar(imagem, Number(forca.value), toques);
    const copia = new ImageData(new Uint8ClampedArray(imagem.data), imagem.width, imagem.height);
    mascara.forEach((v, p) => { copia.data[p*4+3] = v ? 255 : 0; });
    tela.getContext('2d').putImageData(copia, 0, 0);
    resultado = desenhar(imagem, mascara);
    previa.hidden = !resultado;
    if (resultado) previa.src = resultado;
    aviso.textContent = resultado ? '' : 'Quase tudo foi apagado. Baixa a força do recorte.';
  };
  forca.oninput = () => { clearTimeout(pendente); pendente = setTimeout(atualizar, 150); };
  tela.onclick = e => {
    const r = tela.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / r.width * imagem.width);
    const y = Math.floor((e.clientY - r.top) / r.height * imagem.height);
    toques.push(Math.min(imagem.height - 1, Math.max(0, y)) * imagem.width + Math.min(imagem.width - 1, Math.max(0, x)));
    atualizar();
  };
  atualizar();
  const d = janela(el('h2', { textContent: 'O teu desenho' }),
    el('p', { textContent: 'Toca no que sobrar do fundo para o apagar.' }), tela,
    el('label', {}, 'Força do recorte', forca),
    botao('Desfazer último toque', () => { toques.pop(); atualizar(); }),
    el('label', {}, 'Na caixa fica assim'), previa, aviso,
    botao('Usar este desenho', () => { if (resultado) { usar(resultado); d.close(); } }, 'botao cheio'),
    botao('Cancelar', () => d.close()));
}

async function formulario(tabela, item, depois) {
  const campos = tabela === 'novelos' ? CAMPOS_NOVELO : CAMPOS_PROJETO;
  const entradas = {};
  let imagem = item.foto || '', desenhoNovo = item.desenho || '', aLer = Promise.resolve();
  const escolher = el('input', { type: 'file', accept: 'image/*' });
  escolher.onchange = () => {
    if (escolher.files[0]) aLer = reduzirFoto(escolher.files[0]).then(r => { imagem = r; }, e => alert(e.message));
  };
  const form = el('form', {}, el('h2', { textContent: item.id ? 'Editar' : tabela === 'novelos' ? 'Novo novelo' : 'Novo projeto' }),
    el('label', {}, 'Fotografia', escolher));
  for (const [chave, etiqueta, tipo] of campos) {
    const c = tipo === 'textarea' ? el('textarea', { rows: 3 }) : el('input', { type: tipo });
    if (tipo === 'number') { c.min = 0; c.inputMode = 'numeric'; }
    c.value = item[chave] ?? (tipo === 'color' ? CORES_NOVELO[0] : '');
    if (chave === 'nome') c.required = true;
    entradas[chave] = c;
    form.append(el('label', {}, etiqueta, c));
  }
  if (tabela === 'projetos' && item.feito) {
    const sel = el('select', {}, ...(await categorias()).map(n => el('option', { textContent: n, value: n })),
      el('option', { textContent: 'Nova categoria…', value: '' }));
    sel.value = item.categoria || CATEGORIAS[0];
    const nova = el('input', { type: 'text', placeholder: 'Nome da nova categoria', hidden: true });
    sel.onchange = () => { nova.hidden = sel.value !== ''; nova.required = sel.value === ''; };
    entradas.categoria = { get value() { return sel.value || nova.value; } };
    form.append(el('label', {}, 'Categoria', sel, nova));

    const amostra = el('img', { className: 'previa', alt: 'Desenho para a caixa' });
    const retirar = botao('Retirar desenho', () => definir(''));
    function definir(v) {
      desenhoNovo = v;
      amostra.hidden = retirar.hidden = !v;
      if (v) amostra.src = v;
    }
    const abrir = f => criarDesenho(f, definir).catch(e => alert(e.message));
    const origem = el('input', { type: 'file', accept: 'image/*' });
    origem.onchange = () => { if (origem.files[0]) abrir(origem.files[0]); origem.value = ''; };
    const colar = botao('Colar recorte copiado no iPhone', async () => {
      try {
        for (const item of await navigator.clipboard.read()) {
          const tipo = item.types.find(t => t.startsWith('image/'));
          if (tipo) return abrir(await item.getType(tipo));
        }
        alert('Não há nenhuma imagem copiada.');
      } catch { alert('Não consegui colar. Experimenta guardar o recorte e escolhê-lo como fotografia.'); }
    });
    form.append(el('label', {}, 'Desenho para a caixa (escolhe uma fotografia)', origem), colar, amostra, retirar);
    definir(desenhoNovo);
  }
  let janelaAtual, aGuardar = false;
  form.append(el('button', { type: 'submit', className: 'botao cheio', textContent: 'Guardar' }),
    botao('Cancelar', () => janelaAtual.close()));
  form.onsubmit = async e => {
    e.preventDefault();
    if (aGuardar) return;
    if (!entradas.nome.value.trim()) return alert('Escreve um nome.');
    aGuardar = true;
    try {
      await aLer;
      const novo = { ...item, foto: imagem, desenho: desenhoNovo };
      for (const [chave, c] of Object.entries(entradas)) novo[chave] = c.value.trim();
      novo.id = await guardar(tabela, novo);
      janelaAtual.close();
      depois(novo);
    } catch (erro) {
      aGuardar = false;
      alert('Não foi possível guardar: ' + erro.message);
    }
  };
  janelaAtual = janela(form);
}

async function eliminar(tabela, item, depois) {
  if (!confirm(`Apagar «${item.nome}»?`)) return;
  await apagar(tabela, item.id);
  depois();
}

async function copiaSeguranca() {
  const dados = { novelos: await listar('novelos'), projetos: await listar('projetos') };
  const ficheiro = new File([JSON.stringify(dados)], 'cantinho-copia.json', { type: 'application/json' });
  const entrada = el('input', { type: 'file', accept: '.json,application/json' });
  entrada.onchange = async () => {
    try {
      const copia = JSON.parse(await entrada.files[0].text());
      const valida = ['novelos', 'projetos'].every(t => Array.isArray(copia[t]) &&
        copia[t].every(i => i && typeof i.nome === 'string' && ['foto', 'desenho'].every(c => !i[c] || String(i[c]).startsWith('data:image/'))));
      if (!valida) throw new Error('não é uma cópia do cantinho');
      if (!confirm('Substituir o que tens agora pelo conteúdo desta cópia?')) return;
      await repor(copia);
      d.close();
      estante();
    } catch (e) { alert('Não consegui repor: ' + e.message); }
  };
  const d = janela(el('h2', { textContent: 'Cópia de segurança' }),
    botao('Guardar uma cópia', async () => {
      if (navigator.canShare?.({ files: [ficheiro] })) {
        await navigator.share({ files: [ficheiro] }).catch(() => {});
      } else {
        const a = el('a', { href: URL.createObjectURL(ficheiro), download: ficheiro.name });
        a.click();
      }
    }, 'botao cheio'),
    el('label', {}, 'Repor a partir de uma cópia', entrada),
    botao('Fechar', () => d.close()));
}

abrirBD().then(inicio).catch(() => mostrar(el('p', { className: 'vazio', textContent: 'Não consegui abrir os dados. Abre a app fora da navegação privada.' })));
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
