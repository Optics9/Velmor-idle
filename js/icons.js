/* Velmor Idle - original procedural SVG art.
 * Every icon in the game is drawn here from simple shapes so the game ships
 * with no external image assets. */
(function () {
  'use strict';

  const SIL = '#0d0e10';

  function shade(hex, amt) {
    // amt in [-1, 1]; negative darkens, positive lightens
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((t - r) * p + r);
    g = Math.round((t - g) * p + g);
    b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function wrap(inner, size, vb) {
    const s = size || 48;
    return `<svg class="ico" width="${s}" height="${s}" viewBox="${vb || '0 0 64 64'}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }

  // ---------------------------------------------------------------- items
  const ITEM = {
    log(a, b) {
      return `<rect x="8" y="22" width="44" height="22" rx="6" fill="${a}" stroke="${shade(a, -0.4)}" stroke-width="2"/>
        <path d="M14 27h22M18 38h26" stroke="${shade(a, -0.3)}" stroke-width="2" stroke-linecap="round"/>
        <ellipse cx="52" cy="33" rx="7" ry="11" fill="${b}" stroke="${shade(a, -0.4)}" stroke-width="2"/>
        <ellipse cx="52" cy="33" rx="3.5" ry="6" fill="none" stroke="${shade(b, -0.25)}" stroke-width="1.5"/>`;
    },
    ore(a) {
      return `<path d="M10 44 L16 24 L30 14 L46 18 L56 34 L50 50 L24 54 Z" fill="#4a4d55" stroke="#2a2c31" stroke-width="2"/>
        <path d="M16 24 L30 14 L32 30 Z" fill="#5d616b"/>
        <path d="M22 32 L30 28 L33 38 L25 40 Z" fill="${a}"/>
        <path d="M38 24 L46 22 L48 32 L40 32 Z" fill="${shade(a, 0.2)}"/>
        <path d="M34 42 L42 40 L44 48 L35 49 Z" fill="${shade(a, -0.15)}"/>`;
    },
    bar(a) {
      return `<path d="M8 40 L18 24 L56 24 L46 40 Z" fill="${shade(a, 0.25)}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M8 40 L46 40 L46 48 L8 48 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M46 40 L56 24 L56 32 L46 48 Z" fill="${shade(a, -0.2)}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M20 28 L40 28" stroke="${shade(a, 0.55)}" stroke-width="2" stroke-linecap="round"/>`;
    },
    gem(a) {
      return `<path d="M32 8 L52 26 L32 56 L12 26 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M12 26 L52 26 M32 8 L24 26 L32 56 L40 26 Z" fill="none" stroke="${shade(a, 0.35)}" stroke-width="1.5"/>
        <path d="M24 26 L32 8 L40 26 Z" fill="${shade(a, 0.3)}"/>`;
    },
    fish(a, b) {
      return `<path d="M10 32 C18 18 40 16 48 32 C40 48 18 46 10 32 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M48 32 L58 22 L58 42 Z" fill="${b || shade(a, -0.2)}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M18 34 C26 38 36 38 44 33" stroke="${shade(a, 0.35)}" stroke-width="2" fill="none"/>
        <path d="M26 22 L32 16 L36 22" fill="${b || shade(a, -0.2)}"/>
        <circle cx="18" cy="29" r="2.4" fill="#111"/>`;
    },
    fishcooked(a) {
      return `<path d="M10 32 C18 18 40 16 48 32 C40 48 18 46 10 32 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M48 32 L58 22 L58 42 Z" fill="${shade(a, -0.25)}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M22 24 L18 40 M30 22 L26 42 M38 23 L34 41" stroke="${shade(a, -0.5)}" stroke-width="2.5" stroke-linecap="round"/>`;
    },
    burnt() {
      return `<path d="M10 32 C18 18 40 16 48 32 C40 48 18 46 10 32 Z" fill="#26211d" stroke="#0e0c0a" stroke-width="2"/>
        <path d="M48 32 L58 22 L58 42 Z" fill="#1a1614"/>
        <circle cx="26" cy="12" r="4" fill="#555" opacity=".6"/><circle cx="34" cy="8" r="3" fill="#555" opacity=".4"/>`;
    },
    coin() {
      return `<circle cx="32" cy="32" r="20" fill="#f2b632" stroke="#9a6a10" stroke-width="3"/>
        <circle cx="32" cy="32" r="13" fill="none" stroke="#ffd76a" stroke-width="2"/>
        <path d="M27 26 L32 38 L37 26" fill="none" stroke="#9a6a10" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    },
    ash() {
      return `<path d="M8 50 C14 34 24 30 32 30 C42 30 50 36 56 50 Z" fill="#8c8a86" stroke="#55534f" stroke-width="2"/>
        <circle cx="24" cy="42" r="2" fill="#6a6864"/><circle cx="38" cy="40" r="2.5" fill="#6a6864"/><circle cx="31" cy="46" r="1.6" fill="#c8c4bc"/>`;
    },
    ember(a) {
      return `<path d="M32 6 C40 18 50 26 46 42 C43 52 36 58 32 58 C28 58 21 52 18 42 C14 26 24 18 32 6 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M32 24 C36 32 40 36 38 44 C36 50 28 50 26 44 C24 36 28 32 32 24 Z" fill="#ffe27a"/>`;
    },
    resin(a) {
      return `<path d="M32 8 C38 20 48 30 48 40 C48 50 40 56 32 56 C24 56 16 50 16 40 C16 30 26 20 32 8 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2" opacity=".95"/>
        <ellipse cx="26" cy="38" rx="4" ry="7" fill="#fff" opacity=".35"/>`;
    },
    bones() {
      return `<g fill="#e9e2d0" stroke="#8c8574" stroke-width="2">
        <path d="M14 46 L46 18" stroke-width="7" stroke="#e9e2d0"/>
        <circle cx="12" cy="44" r="5"/><circle cx="16" cy="50" r="5"/><circle cx="46" cy="14" r="5"/><circle cx="52" cy="20" r="5"/></g>`;
    },
    chest(a) {
      return `<rect x="10" y="26" width="44" height="26" rx="3" fill="${a}" stroke="#3a2614" stroke-width="2"/>
        <path d="M10 26 C10 12 54 12 54 26 Z" fill="${shade(a, 0.15)}" stroke="#3a2614" stroke-width="2"/>
        <rect x="10" y="30" width="44" height="4" fill="#c9a24a"/><rect x="28" y="28" width="8" height="10" rx="1" fill="#e7c25e" stroke="#7a5b1c"/>`;
    },
    sigil(a) {
      return `<circle cx="32" cy="32" r="22" fill="${shade(a, -0.4)}" stroke="${a}" stroke-width="3"/>
        <path d="M32 14 L36 28 L50 32 L36 36 L32 50 L28 36 L14 32 L28 28 Z" fill="${a}"/>
        <circle cx="32" cy="32" r="4" fill="#fff" opacity=".8"/>`;
    },
    scroll(a) {
      return `<rect x="14" y="14" width="36" height="36" fill="${a}" stroke="#6b5332" stroke-width="2"/>
        <rect x="10" y="10" width="44" height="8" rx="4" fill="${shade(a, -0.2)}" stroke="#6b5332" stroke-width="2"/>
        <rect x="10" y="46" width="44" height="8" rx="4" fill="${shade(a, -0.2)}" stroke="#6b5332" stroke-width="2"/>
        <path d="M20 26h24M20 32h20M20 38h22" stroke="#6b5332" stroke-width="2"/>`;
    },
    pouch(a) {
      return `<path d="M20 20 C10 30 10 54 32 54 C54 54 54 30 44 20 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M22 20 L42 20 L38 12 L26 12 Z" fill="${shade(a, -0.15)}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M20 22 L44 22" stroke="#c9a24a" stroke-width="3"/>`;
    },
    seed(a) {
      return `<ellipse cx="24" cy="36" rx="8" ry="11" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2" transform="rotate(-20 24 36)"/>
        <ellipse cx="42" cy="32" rx="7" ry="10" fill="${shade(a, 0.15)}" stroke="${shade(a, -0.45)}" stroke-width="2" transform="rotate(25 42 32)"/>`;
    },
    ring(a, b) {
      return `<circle cx="32" cy="36" r="15" fill="none" stroke="${a}" stroke-width="6"/>
        <path d="M32 12 L40 20 L32 28 L24 20 Z" fill="${b || '#6ad'}" stroke="${shade(b || '#66aadd', -0.4)}" stroke-width="2"/>`;
    },
    amulet(a, b) {
      return `<path d="M16 8 C16 30 48 30 48 8" fill="none" stroke="${a}" stroke-width="3"/>
        <circle cx="32" cy="40" r="12" fill="${b}" stroke="${a}" stroke-width="4"/>`;
    },
    // weapons / armour
    dagger(a, b) {
      return `<path d="M44 8 L52 12 L30 40 L24 34 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M20 30 L34 44" stroke="${b}" stroke-width="5" stroke-linecap="round"/>
        <path d="M24 40 L12 52" stroke="#5a3d22" stroke-width="5" stroke-linecap="round"/>`;
    },
    sword(a, b) {
      return `<path d="M50 6 L58 8 L56 16 L26 44 L20 38 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M14 34 L30 50" stroke="${b}" stroke-width="5" stroke-linecap="round"/>
        <path d="M20 44 L8 56" stroke="#5a3d22" stroke-width="5" stroke-linecap="round"/>`;
    },
    greataxe(a, b) {
      return `<path d="M14 56 L46 14" stroke="#5a3d22" stroke-width="5" stroke-linecap="round"/>
        <path d="M40 8 C54 8 60 22 56 32 L42 20 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M42 20 L30 10 C34 6 38 6 40 8 Z" fill="${shade(a, -0.15)}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <circle cx="44" cy="16" r="3" fill="${b}"/>`;
    },
    helmet(a, b) {
      return `<path d="M12 40 C12 16 52 16 52 40 L52 50 L40 50 L40 40 L24 40 L24 50 L12 50 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M32 14 L32 40" stroke="${b}" stroke-width="4"/>
        <path d="M18 30 C22 24 42 24 46 30" stroke="${shade(a, 0.35)}" stroke-width="2" fill="none"/>`;
    },
    body(a, b) {
      return `<path d="M20 10 L44 10 L56 20 L50 30 L46 26 L46 54 L18 54 L18 26 L14 30 L8 20 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M26 10 C28 18 36 18 38 10" fill="${shade(a, -0.3)}"/>
        <path d="M18 40 L46 40" stroke="${b}" stroke-width="3"/><path d="M32 20 L32 54" stroke="${shade(a, -0.25)}" stroke-width="2"/>`;
    },
    legs(a, b) {
      return `<path d="M16 10 L48 10 L50 56 L36 56 L32 26 L28 56 L14 56 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M16 16 L48 16" stroke="${b}" stroke-width="4"/>`;
    },
    boots(a, b) {
      return `<path d="M10 18 L22 18 L22 42 L32 46 L32 54 L10 54 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M34 14 L46 14 L46 38 L56 42 L56 52 L34 52 Z" fill="${shade(a, -0.1)}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M10 24h12M34 20h12" stroke="${b}" stroke-width="3"/>`;
    },
    gloves(a, b) {
      return `<path d="M18 56 L18 36 L12 26 L16 22 L22 28 L22 12 L28 12 L28 26 L30 10 L36 10 L36 26 L38 12 L44 12 L44 28 L48 16 L54 18 L50 40 L44 56 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M18 46 L46 46" stroke="${b}" stroke-width="4"/>`;
    },
    shield(a, b) {
      return `<path d="M32 6 L54 14 C54 36 46 50 32 58 C18 50 10 36 10 14 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M32 14 L46 19 C46 34 40 44 32 50 C24 44 18 34 18 19 Z" fill="${shade(a, -0.2)}"/>
        <circle cx="32" cy="30" r="6" fill="${b}"/>`;
    },
    axe(a) {
      return `<path d="M16 56 L42 18" stroke="#6a4a2a" stroke-width="5" stroke-linecap="round"/>
        <path d="M36 10 C48 8 56 18 52 30 L40 22 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>`;
    },
    pickaxe(a) {
      return `<path d="M18 56 L40 20" stroke="#6a4a2a" stroke-width="5" stroke-linecap="round"/>
        <path d="M12 16 C24 6 44 6 56 18 C44 12 28 12 16 20 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>`;
    },
    rod(a) {
      return `<path d="M10 56 L50 10" stroke="${a}" stroke-width="4" stroke-linecap="round"/>
        <path d="M50 10 L54 40" stroke="#ddd" stroke-width="1"/><circle cx="54" cy="44" r="3" fill="#d33"/>
        <circle cx="20" cy="45" r="4" fill="none" stroke="#999" stroke-width="2"/>`;
    },
    potion(a) {
      return `<path d="M26 8 L38 8 L38 22 C50 28 52 42 46 50 C40 58 24 58 18 50 C12 42 14 28 26 22 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <rect x="25" y="5" width="14" height="6" rx="2" fill="#8a6a44"/>`;
    },
    meat(a) {
      return `<path d="M14 26 C14 12 44 8 50 24 C56 40 40 54 26 50 C14 46 14 36 14 26 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M46 44 L56 54" stroke="#eee" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="30" cy="28" rx="6" ry="4" fill="${shade(a, 0.35)}"/>`;
    },
    hide(a) {
      return `<path d="M14 14 L24 18 L32 10 L40 18 L50 14 L48 30 L56 44 L42 46 L32 56 L22 46 L8 44 L16 30 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>`;
    },
    feather(a) {
      return `<path d="M14 54 C18 30 34 12 52 8 C50 28 36 46 14 54 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M14 54 L44 18" stroke="${shade(a, -0.45)}" stroke-width="2"/>`;
    },
  };

  // ---------------------------------------------------------------- big art
  function tree(o, sil) {
    const crown = sil ? SIL : o.crown, trunk = sil ? SIL : o.trunk;
    const dk = sil ? SIL : shade(o.crown, -0.3), lt = sil ? SIL : shade(o.crown, 0.2);
    let c;
    switch (o.style) {
      case 'pine':
        c = `<path d="M50 8 L80 50 L66 50 L86 78 L14 78 L34 50 L20 50 Z" fill="${crown}"/>
             <path d="M50 8 L64 30 L50 28 Z" fill="${lt}"/>
             <path d="M30 70 L70 70" stroke="${dk}" stroke-width="3"/>`;
        break;
      case 'willow':
        c = `<ellipse cx="50" cy="38" rx="36" ry="26" fill="${crown}"/>
             <path d="M18 40 C16 60 20 72 22 80 M30 46 C28 64 30 74 32 82 M70 46 C72 64 70 74 68 82 M82 40 C84 60 80 72 78 80" stroke="${dk}" stroke-width="7" stroke-linecap="round" fill="none"/>
             <ellipse cx="42" cy="28" rx="16" ry="9" fill="${lt}"/>`;
        break;
      case 'star':
        c = `<circle cx="50" cy="40" r="30" fill="${crown}"/>
             <circle cx="34" cy="34" r="14" fill="${dk}"/><circle cx="64" cy="30" r="12" fill="${lt}"/>
             ${sil ? '' : `<path d="M50 20 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill="#fff6c8"/>
             <circle cx="30" cy="50" r="2" fill="#fff6c8"/><circle cx="70" cy="48" r="2.5" fill="#fff6c8"/>`}`;
        break;
      case 'dead':
        c = `<path d="M50 90 L50 40 M50 52 L28 30 M50 46 L74 22 M38 40 L30 16 M62 34 L76 40" stroke="${trunk}" stroke-width="7" stroke-linecap="round"/>
             <circle cx="28" cy="28" r="10" fill="${crown}"/><circle cx="74" cy="22" r="12" fill="${crown}"/><circle cx="50" cy="26" r="14" fill="${crown}"/><circle cx="32" cy="14" r="7" fill="${lt}"/>`;
        break;
      default: // round
        c = `<circle cx="50" cy="38" r="26" fill="${crown}"/>
             <circle cx="30" cy="48" r="18" fill="${dk}"/><circle cx="70" cy="48" r="18" fill="${dk}"/>
             <circle cx="44" cy="28" r="12" fill="${lt}"/>`;
    }
    return wrap(`<path d="M44 92 L46 56 L54 56 L56 92 Z" fill="${trunk}"/>
      <path d="M38 94 L62 94" stroke="${sil ? SIL : shade(o.trunk, -0.3)}" stroke-width="4" stroke-linecap="round"/>${c}`, o.size || 110, '0 0 100 100');
  }

  function rock(o, sil) {
    const base = sil ? SIL : '#4b4f58', base2 = sil ? SIL : '#646975', c = sil ? SIL : o.color;
    return wrap(`<path d="M10 84 L18 48 L40 24 L66 22 L86 46 L92 84 Z" fill="${base}"/>
      <path d="M18 48 L40 24 L52 50 L30 62 Z" fill="${base2}"/>
      <path d="M66 22 L86 46 L64 56 Z" fill="${base2}"/>
      <path d="M30 40 L40 30 L46 46 L34 52 Z" fill="${c}"/>
      <path d="M56 50 L68 40 L74 56 L60 62 Z" fill="${sil ? SIL : shade(o.color, 0.25)}"/>
      <path d="M36 66 L48 60 L52 74 L38 76 Z" fill="${sil ? SIL : shade(o.color, -0.15)}"/>
      <path d="M66 70 L74 64 L78 76 L68 78 Z" fill="${c}"/>`, o.size || 110, '0 0 100 100');
  }

  function fishspot(o, sil) {
    const w = sil ? SIL : '#1d5f8a', f = sil ? SIL : o.color;
    return wrap(`<ellipse cx="50" cy="66" rx="44" ry="20" fill="${w}"/>
      <ellipse cx="50" cy="66" rx="30" ry="12" fill="none" stroke="${sil ? SIL : '#6fc2e6'}" stroke-width="2"/>
      <ellipse cx="50" cy="66" rx="16" ry="6" fill="none" stroke="${sil ? SIL : '#9fdcf5'}" stroke-width="2"/>
      <g transform="translate(22 14) scale(0.9)">${ITEM.fish(f, sil ? SIL : shade(o.color, -0.25)).replace(/#111/g, sil ? SIL : '#111')}</g>`, o.size || 110, '0 0 100 100');
  }

  function npc(o, sil) {
    const cl = sil ? SIL : o.color, sk = sil ? SIL : (o.skin || '#d9a77c');
    return wrap(`<path d="M20 96 C20 64 30 52 50 52 C70 52 80 64 80 96 Z" fill="${cl}"/>
      <circle cx="50" cy="34" r="16" fill="${sk}"/>
      <path d="M32 36 C30 14 70 14 68 36 C64 22 36 22 32 36 Z" fill="${sil ? SIL : shade(o.color, -0.25)}"/>
      ${sil ? '' : `<circle cx="44" cy="36" r="2" fill="#222"/><circle cx="56" cy="36" r="2" fill="#222"/>`}
      <path d="M44 60 L50 72 L56 60" stroke="${sil ? SIL : o.accent || '#c9a24a'}" stroke-width="4" fill="none"/>`, o.size || 110, '0 0 100 100');
  }

  function monster(o, sil) {
    const a = sil ? SIL : o.color, b = sil ? SIL : (o.color2 || shade(o.color, -0.3));
    const eye = sil ? SIL : (o.eye || '#ffdf5a');
    let g;
    switch (o.shape) {
      case 'rat':
        g = `<ellipse cx="50" cy="64" rx="30" ry="18" fill="${a}"/><circle cx="76" cy="54" r="12" fill="${a}"/>
          <circle cx="72" cy="42" r="6" fill="${b}"/><path d="M20 66 C6 70 6 86 22 84" stroke="${b}" stroke-width="4" fill="none"/>
          <circle cx="80" cy="52" r="2.5" fill="${eye}"/><path d="M86 58 l6 2" stroke="${b}" stroke-width="2"/>`;
        break;
      case 'boar':
        g = `<ellipse cx="46" cy="58" rx="34" ry="22" fill="${a}"/><ellipse cx="78" cy="60" rx="14" ry="12" fill="${a}"/>
          <path d="M24 38 L30 30 L36 38 L42 30 L48 38 L54 30 L60 38" fill="${b}"/>
          <path d="M84 68 C92 66 92 56 88 54" stroke="#eee" stroke-width="3" fill="none"/>
          <rect x="22" y="74" width="8" height="14" fill="${b}"/><rect x="58" y="74" width="8" height="14" fill="${b}"/>
          <circle cx="80" cy="54" r="2.5" fill="${eye}"/>`;
        break;
      case 'wolf':
        g = `<path d="M14 66 C18 50 40 46 60 50 L72 36 L76 46 L86 44 L92 56 L80 64 L74 64 C70 76 60 80 50 78 L48 90 L40 90 L40 78 L28 78 L26 90 L18 90 L20 74 Z" fill="${a}"/>
          <path d="M14 66 C4 60 6 50 10 48" stroke="${a}" stroke-width="6" fill="none"/>
          <circle cx="80" cy="52" r="2.5" fill="${eye}"/>`;
        break;
      case 'shroom':
        g = `<path d="M14 50 C14 20 86 20 86 50 Z" fill="${a}"/><rect x="36" y="50" width="28" height="36" rx="8" fill="${sil ? SIL : '#e8dcc0'}"/>
          <circle cx="32" cy="38" r="5" fill="${b}"/><circle cx="58" cy="32" r="6" fill="${b}"/><circle cx="72" cy="44" r="4" fill="${b}"/>
          <circle cx="44" cy="62" r="3" fill="${sil ? SIL : '#222'}"/><circle cx="56" cy="62" r="3" fill="${sil ? SIL : '#222'}"/>`;
        break;
      case 'golem':
        g = `<rect x="26" y="34" width="48" height="40" rx="6" fill="${a}"/><rect x="36" y="14" width="28" height="22" rx="4" fill="${a}"/>
          <rect x="10" y="38" width="16" height="34" rx="5" fill="${b}"/><rect x="74" y="38" width="16" height="34" rx="5" fill="${b}"/>
          <rect x="30" y="74" width="14" height="18" fill="${b}"/><rect x="56" y="74" width="14" height="18" fill="${b}"/>
          <rect x="42" y="22" width="6" height="4" fill="${eye}"/><rect x="52" y="22" width="6" height="4" fill="${eye}"/>
          <path d="M40 46 L50 56 L60 44" stroke="${eye}" stroke-width="2" fill="none" opacity=".7"/>`;
        break;
      case 'wyrm':
        g = `<path d="M10 80 C20 60 40 70 50 56 C58 44 54 30 66 22 C76 16 90 22 88 32 C86 40 78 38 74 34 L70 40 C78 54 70 74 52 82 C38 88 22 88 10 80 Z" fill="${a}"/>
          <path d="M44 56 L30 30 L56 46 Z" fill="${b}"/><path d="M60 50 L68 26 L74 48 Z" fill="${b}"/>
          <circle cx="80" cy="26" r="2.5" fill="${eye}"/><path d="M88 32 L96 30" stroke="#ff8a3a" stroke-width="3"/>`;
        break;
      case 'spirit':
        g = `<path d="M24 50 C24 20 76 20 76 50 L76 86 L68 78 L60 88 L50 78 L40 88 L32 78 L24 86 Z" fill="${a}" opacity="${sil ? 1 : 0.9}"/>
          <ellipse cx="40" cy="46" rx="5" ry="7" fill="${eye}"/><ellipse cx="60" cy="46" rx="5" ry="7" fill="${eye}"/>`;
        break;
      case 'king':
        g = `<path d="M22 96 C22 60 34 48 50 48 C66 48 78 60 78 96 Z" fill="${a}"/>
          <circle cx="50" cy="34" r="16" fill="${b}"/>
          <path d="M32 22 L36 6 L44 16 L50 2 L56 16 L64 6 L68 22 Z" fill="${sil ? SIL : '#d9b44a'}"/>
          <ellipse cx="44" cy="34" rx="3" ry="4" fill="${eye}"/><ellipse cx="56" cy="34" rx="3" ry="4" fill="${eye}"/>
          <path d="M14 60 L30 52 L30 96 L14 96 Z" fill="${b}"/><path d="M86 60 L70 52 L70 96 L86 96 Z" fill="${b}"/>
          <path d="M84 30 L84 96" stroke="${sil ? SIL : '#888'}" stroke-width="4"/><path d="M76 30 L92 30 L84 14 Z" fill="${sil ? SIL : '#bbb'}"/>`;
        break;
      default: // humanoid / bandit
        g = `<path d="M22 96 C22 62 34 50 50 50 C66 50 78 62 78 96 Z" fill="${a}"/>
          <circle cx="50" cy="32" r="16" fill="${b}"/>
          <path d="M34 30 L66 30 L66 36 L34 36 Z" fill="${sil ? SIL : '#222'}"/>
          <circle cx="44" cy="33" r="2" fill="${eye}"/><circle cx="56" cy="33" r="2" fill="${eye}"/>
          <path d="M80 50 L92 26" stroke="${sil ? SIL : '#bbb'}" stroke-width="4"/>`;
    }
    return wrap(g, o.size || 120, '0 0 100 100');
  }

  // ---------------------------------------------------------------- skill & ui glyphs
  const GLYPH = {
    attack: () => ITEM.sword('#cfd6e0', '#c9a24a'),
    strength: () => `<path d="M16 40 L16 26 C16 20 24 20 24 26 L24 20 C24 14 32 14 32 20 L32 18 C32 12 40 12 40 18 L40 22 C40 16 48 16 48 22 L48 44 C48 54 40 58 32 58 C22 58 16 52 16 40 Z" fill="#e2b48a" stroke="#7a5236" stroke-width="2"/><path d="M16 40 L28 36" stroke="#7a5236" stroke-width="2"/>`,
    defence: () => ITEM.shield('#6b8fbf', '#e9eef6'),
    hitpoints: () => `<path d="M32 56 C10 40 6 26 12 18 C18 10 28 12 32 20 C36 12 46 10 52 18 C58 26 54 40 32 56 Z" fill="#e2485a" stroke="#7d1c28" stroke-width="2"/><ellipse cx="22" cy="24" rx="4" ry="3" fill="#ff9aa6"/>`,
    ranged: () => `<path d="M16 8 C44 14 50 40 16 56" stroke="#8a5a2c" stroke-width="5" fill="none"/><path d="M16 8 L16 56" stroke="#ddd" stroke-width="1.5"/><path d="M10 32 L56 32" stroke="#bbb" stroke-width="3"/><path d="M56 32 L48 27 L48 37 Z" fill="#ccc"/>`,
    arcana: () => `<path d="M14 56 L40 22" stroke="#6a4a2a" stroke-width="5" stroke-linecap="round"/><circle cx="44" cy="18" r="10" fill="#8a5cf0"/><circle cx="41" cy="15" r="3" fill="#e0d2ff"/>`,
    slayer: () => `<path d="M14 30 C14 12 50 12 50 30 L50 40 L44 44 L44 52 L20 52 L20 44 L14 40 Z" fill="#e9e2d0" stroke="#5b5548" stroke-width="2"/><ellipse cx="25" cy="32" rx="5" ry="6" fill="#222"/><ellipse cx="39" cy="32" rx="5" ry="6" fill="#222"/><path d="M28 46v6M32 46v6M36 46v6" stroke="#5b5548" stroke-width="2"/>`,
    woodcutting: () => `<path d="M28 58 L29 38 L35 38 L36 58 Z" fill="#7a4e2a"/><circle cx="32" cy="26" r="16" fill="#3aa35a"/><circle cx="22" cy="34" r="10" fill="#2a7a44"/><circle cx="42" cy="34" r="10" fill="#2a7a44"/><circle cx="28" cy="20" r="6" fill="#5cc27a"/>`,
    mining: () => ITEM.pickaxe('#a9b3c0'),
    fishing: () => ITEM.fish('#4fa3d9', '#2a6f9c'),
    smithing: () => `<path d="M10 22 L54 22 C54 30 46 32 40 32 L40 42 L48 52 L16 52 L24 42 L24 32 C18 32 10 30 10 22 Z" fill="#5d6673" stroke="#2d3239" stroke-width="2"/><path d="M14 22 L50 22" stroke="#9aa5b4" stroke-width="3"/>`,
    cooking: () => `<path d="M12 28 L52 28 L48 52 C46 56 18 56 16 52 Z" fill="#535a63" stroke="#25292e" stroke-width="2"/><path d="M8 28 L56 28" stroke="#7d8692" stroke-width="4" stroke-linecap="round"/><path d="M24 22 C22 16 28 14 26 8 M34 22 C32 16 38 14 36 8" stroke="#ccc" stroke-width="2" fill="none"/>`,
    firemaking: () => ITEM.ember('#ff6a2a'),
    thieving: () => `<path d="M8 26 C16 18 26 22 32 26 C38 22 48 18 56 26 C54 36 46 40 38 36 L32 32 L26 36 C18 40 10 36 8 26 Z" fill="#33363c" stroke="#111" stroke-width="2"/><ellipse cx="20" cy="29" rx="4" ry="2.5" fill="#e9e2d0"/><ellipse cx="44" cy="29" rx="4" ry="2.5" fill="#e9e2d0"/>`,
    farming: () => `<path d="M32 58 L32 30" stroke="#3b8a3e" stroke-width="4"/><path d="M32 36 C20 36 14 26 14 18 C24 18 32 24 32 36 Z" fill="#5cc25f"/><path d="M32 30 C44 30 50 20 50 12 C40 12 32 18 32 30 Z" fill="#7ad67c"/><path d="M14 58 L50 58" stroke="#6b4a2a" stroke-width="5"/>`,
    fletching: () => ITEM.feather('#e6e2d8'),
    crafting: () => ITEM.hide('#a5703f'),
    alchemy: () => ITEM.potion('#3fbf7f'),
    exploration: () => `<circle cx="32" cy="32" r="22" fill="#2c3440" stroke="#c9a24a" stroke-width="3"/><path d="M32 14 L38 32 L32 50 L26 32 Z" fill="#e2485a"/><path d="M32 32 L38 32 L32 50 Z" fill="#e9eef6"/><path d="M26 32 L32 32 L32 50 Z" fill="#e9eef6"/><circle cx="32" cy="32" r="3" fill="#c9a24a"/>`,
    runeweaving: () => `<rect x="12" y="12" width="40" height="40" rx="8" fill="#3c3f66" stroke="#9fa4ff" stroke-width="2"/><path d="M24 22 L40 22 L28 34 L40 44" stroke="#c9ccff" stroke-width="3" fill="none"/>`,
    bank: () => ITEM.chest('#8a5a2c'),
    shop: () => ITEM.coin(),
    quests: () => ITEM.scroll('#e9d9b0'),
    completion: () => `<path d="M32 6 L38 24 L58 24 L42 36 L48 56 L32 44 L16 56 L22 36 L6 24 L26 24 Z" fill="#f2b632" stroke="#9a6a10" stroke-width="2"/>`,
    unlocks: () => `<rect x="14" y="28" width="36" height="28" rx="4" fill="#d9a632" stroke="#7a5b1c" stroke-width="2"/><path d="M22 28 L22 18 C22 6 42 6 42 18" stroke="#c4cbd4" stroke-width="5" fill="none"/><circle cx="32" cy="42" r="4" fill="#5a3d10"/>`,
    mastery: () => `<path d="M16 8 L48 8 L46 26 C44 34 38 38 32 38 C26 38 20 34 18 26 Z" fill="#f2b632" stroke="#9a6a10" stroke-width="2"/><path d="M16 12 C6 12 6 26 18 26 M48 12 C58 12 58 26 46 26" stroke="#f2b632" stroke-width="3" fill="none"/><rect x="28" y="38" width="8" height="10" fill="#c98f1c"/><rect x="20" y="48" width="24" height="8" rx="2" fill="#7a5b1c"/>`,
    statistics: () => `<circle cx="32" cy="32" r="24" fill="#2a6fd6"/><rect x="20" y="30" width="6" height="16" fill="#fff"/><rect x="29" y="20" width="6" height="26" fill="#fff"/><rect x="38" y="26" width="6" height="20" fill="#fff"/>`,
    guide: () => `<rect x="14" y="8" width="36" height="48" rx="3" fill="#2a5fc6" stroke="#173a80" stroke-width="2"/><rect x="18" y="12" width="28" height="40" fill="#3a74e0"/><circle cx="32" cy="22" r="3" fill="#fff"/><rect x="29" y="28" width="6" height="16" fill="#fff"/>`,
    equipment: () => ITEM.helmet('#9aa5b4', '#c9a24a'),
    combat: () => ITEM.sword('#cfd6e0', '#c9a24a'),
    xp: () => `<rect x="10" y="34" width="10" height="22" fill="#3fbf7f"/><rect x="27" y="22" width="10" height="34" fill="#2a6fd6"/><rect x="44" y="10" width="10" height="46" fill="#e2485a"/>`,
    clock: () => `<circle cx="32" cy="32" r="22" fill="none" stroke="#d8dde4" stroke-width="5"/><path d="M32 18 L32 32 L42 38" stroke="#d8dde4" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    lock: () => `<rect x="14" y="28" width="36" height="28" rx="4" fill="#666"/><path d="M22 28 L22 18 C22 6 42 6 42 18 L42 28" stroke="#888" stroke-width="5" fill="none"/>`,
    eye: () => `<path d="M6 32 C16 16 48 16 58 32 C48 48 16 48 6 32 Z" fill="none" stroke="#d8dde4" stroke-width="4"/><circle cx="32" cy="32" r="8" fill="#d8dde4"/>`,
    settings: () => `<circle cx="32" cy="32" r="18" fill="none" stroke="#d8dde4" stroke-width="8" stroke-dasharray="9 5"/><circle cx="32" cy="32" r="8" fill="#d8dde4"/>`,
    heart: () => GLYPH.hitpoints(),
    skull: () => GLYPH.slayer(),
  };

  function item(def, size) {
    const fn = ITEM[def.icon] || ITEM.pouch;
    return wrap(fn(def.c1 || '#888', def.c2 || '#c9a24a'), size || 40);
  }
  function glyph(id, size) {
    const fn = GLYPH[id];
    return wrap(fn ? fn() : ITEM.scroll('#ccc'), size || 22);
  }

  window.Icons = { item, glyph, tree, rock, fishspot, npc, monster, shade, wrap, ITEM };
})();
