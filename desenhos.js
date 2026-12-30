// Os desenhos: o novelo (volume suave) e a cena do ecrã inicial.
const CORES_NOVELO = ['#b6594a', '#c4923a', '#4f7a80', '#8a5568', '#8a9a74', '#e6d3b0'];
let contador = 0;

function misturar(hex, alvo, t) {
  const n = i => parseInt(hex.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map(i => Math.round(n(i) + (alvo - n(i)) * t).toString(16).padStart(2, '0')).join('');
}

// desenho do novelo numa área de 100 x 100
function formasNovelo(cor) {
  if (!/^#[0-9a-f]{6}$/i.test(cor)) cor = CORES_NOVELO[0];
  const id = 'n' + (++contador), escura = misturar(cor, 0, .25), clara = misturar(cor, 255, .25);
  let s = `<radialGradient id="${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${clara}"/><stop offset=".55" stop-color="${cor}"/><stop offset="1" stop-color="${escura}"/></radialGradient>
  <ellipse cx="52" cy="92" rx="36" ry="6" fill="#000" opacity=".25"/><circle cx="50" cy="50" r="42" fill="url(#${id})"/>`;
  const fio = (d, c, w, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}" stroke-linecap="round"/>`;
  for (let i = 0; i < 5; i++) {
    s += fio(`M${14 + i * 4} ${28 - i * 3}Q${58 + i * 3} 36 ${66 + i * 4} ${86 - i * 5}`, escura, 1.4, .7);
    s += fio(`M${11 + i * 3} ${62 + i * 5}Q${34 + i * 7} ${42 + i * 4} 86 ${30 + i * 7}`, clara, 1.2, .6);
  }
  return s + fio('M78 80C98 96 70 100 58 95S34 92 22 98', cor, 3);
}

const svgNovelo = (cor, classe = '') => `<svg class="${classe}" viewBox="0 0 100 100" aria-hidden="true">${formasNovelo(cor)}</svg>`;

function cena() {
  const bola = (x, y, t, cor) => `<svg x="${x}" y="${y}" width="${t}" height="${t}" viewBox="0 0 100 100">${formasNovelo(cor)}</svg>`;
  const zona = (ecra, nome, conteudo) => `<g role="button" tabindex="0" aria-label="${nome}" data-ecra="${ecra}">${conteudo}</g>`;
  const area = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`;
  return `<svg class="cena" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid meet">
  <rect x="-800" y="590" width="1990" height="900" fill="#6b4632"/>
  <path d="${[-3,-2,-1,0,1,2,3,4,5,6,7,8].map(i => `M${i * 64} 590v900`).join('')}" stroke="#000" stroke-opacity=".22" stroke-width="2"/>
  <text x="24" y="76" font-size="12" letter-spacing="3" style="fill:#e6a184">O MEU</text>
  <text x="24" y="114" font-size="38">cantinho</text>
  ${zona('novelos', 'Os meus novelos', `${area(28, 160, 334, 100)}
    ${bola(44, 170, 74, '#b6594a')}${bola(122, 180, 64, '#e6d3b0')}${bola(192, 170, 74, '#c4923a')}${bola(272, 176, 68, '#4f7a80')}
    <rect x="28" y="243" width="334" height="14" fill="#d3b98f"/>`)}
  <ellipse cx="208" cy="668" rx="140" ry="18" fill="#000" opacity=".35"/>
  ${zona('projetos', 'Projetos por fazer', `
  <path d="M112 640V430Q112 352 205 352T298 430V640Z" fill="#8f3f34"/>
  <path d="M128 560V434Q130 370 205 370T282 434V560" fill="none" stroke="#b4614f" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
  <path d="M86 530Q86 505 112 505T138 530V632H86ZM272 530Q272 505 298 505T324 530V632H272Z" fill="#a84d3e"/>
  <rect x="104" y="560" width="202" height="76" rx="18" fill="#b6594a"/>
  <path d="M112 636l-8 34h14l10-34zM298 636l8 34h-14l-10-34z" fill="#3b2418"/>
  <g class="gato">
  <path d="M174 566C160 520 170 482 190 466C178 454 176 436 180 418L178 388L198 402Q208 398 218 402L238 388L236 418C240 436 238 454 226 466C248 484 254 522 242 566Z" fill="#17120f"/>
  <path d="M242 560C280 566 288 540 274 524" fill="none" stroke="#17120f" stroke-width="13" stroke-linecap="round"/>
  <path d="M192 428q6 5 12 0M214 428q6 5 12 0" fill="none" stroke="#e3b866" stroke-width="2.5" stroke-linecap="round"/>
  <rect x="180" y="506" width="60" height="42" rx="4" fill="#c4923a"/>
  <path d="M186 516h48M186 527h48M186 538h48" stroke="#8d6522" stroke-width="2" stroke-dasharray="6 3"/>
  <path class="agulha agulha1" d="M164 488L236 520" stroke="#e6d3b0" stroke-width="4" stroke-linecap="round"/>
  <path class="agulha agulha2" d="M254 484L190 522" stroke="#e6d3b0" stroke-width="4" stroke-linecap="round"/>
  </g>`)}
  <path d="M238 540C300 556 262 640 330 690" fill="none" stroke="#c4923a" stroke-width="3"/>
  ${bola(308, 668, 52, '#c4923a')}
  ${zona('feitos', 'Projetos feitos', `${area(12, 670, 144, 140)}
    ${bola(36, 676, 54, '#8a5568')}${bola(78, 682, 50, '#8a9a74')}
    <path d="M30 722L14 704L60 712L56 722ZM138 722L154 706L108 712L112 722Z" fill="#c39765"/>
    <rect x="30" y="722" width="108" height="82" rx="3" fill="#a8784b"/>
    <rect x="30" y="722" width="108" height="12" fill="#8c603a"/>
    <rect x="74" y="722" width="20" height="34" fill="#d9bd92" opacity=".75"/>`)}
  </svg>`;
}
