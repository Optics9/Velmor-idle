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

  // Shared lighting for every icon: one hidden <svg> holds the filters, and each icon references them.
  // Large art gets a soft bevel (light from the top left), a rim highlight and a contact shadow;
  // small icons get a lighter version so they stay crisp in dense grids.
  const FX = `<svg width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true" focusable="false"><defs id="vfx-defs">
    <filter id="vfx-lg" x="-12%" y="-12%" width="124%" height="130%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="b"/>
      <feSpecularLighting in="b" surfaceScale="3" specularConstant=".75" specularExponent="16" lighting-color="#fff6e0" result="spec"><feDistantLight azimuth="225" elevation="42"/></feSpecularLighting>
      <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
      <feOffset in="SourceAlpha" dx="1.2" dy="1.6" result="off"/>
      <feComposite in="SourceAlpha" in2="off" operator="out" result="rimTL"/>
      <feFlood flood-color="#fff" flood-opacity=".28"/><feComposite in2="rimTL" operator="in" result="rim"/>
      <feOffset in="SourceAlpha" dx="-1.4" dy="-1.8" result="off2"/>
      <feComposite in="SourceAlpha" in2="off2" operator="out" result="rimBR"/>
      <feFlood flood-color="#000" flood-opacity=".32"/><feComposite in2="rimBR" operator="in" result="shadeIn"/>
      <feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k1="0" k2="1" k3=".42" k4="0" result="lit"/>
      <feMerge result="body"><feMergeNode in="lit"/><feMergeNode in="rim"/><feMergeNode in="shadeIn"/></feMerge>
      <feComposite in="body" in2="SourceAlpha" operator="in" result="bodyIn"/>
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="sb"/><feOffset in="sb" dy="2.2" result="so"/>
      <feFlood flood-color="#000" flood-opacity=".55"/><feComposite in2="so" operator="in" result="drop"/>
      <feMerge><feMergeNode in="drop"/><feMergeNode in="bodyIn"/></feMerge>
    </filter>
    <filter id="vfx-xl" x="-12%" y="-12%" width="124%" height="130%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="b"/>
      <feSpecularLighting in="b" surfaceScale="3" specularConstant=".75" specularExponent="16" lighting-color="#fff6e0" result="spec"><feDistantLight azimuth="225" elevation="42"/></feSpecularLighting>
      <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
      <feOffset in="SourceAlpha" dx="1.2" dy="1.6" result="off"/>
      <feComposite in="SourceAlpha" in2="off" operator="out" result="rimTL"/>
      <feFlood flood-color="#fff" flood-opacity=".28"/><feComposite in2="rimTL" operator="in" result="rim"/>
      <feOffset in="SourceAlpha" dx="-1.4" dy="-1.8" result="off2"/>
      <feComposite in="SourceAlpha" in2="off2" operator="out" result="rimBR"/>
      <feFlood flood-color="#000" flood-opacity=".32"/><feComposite in2="rimBR" operator="in" result="shadeIn"/>
      <feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k1="0" k2="1" k3=".42" k4="0" result="lit"/>
      <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="7" result="noise"/>
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.8 .36" result="grainD"/>
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .7 -.42" result="grainL"/>
      <feMerge result="body"><feMergeNode in="lit"/><feMergeNode in="grainD"/><feMergeNode in="grainL"/><feMergeNode in="rim"/><feMergeNode in="shadeIn"/></feMerge>
      <feComposite in="body" in2="SourceAlpha" operator="in" result="bodyIn"/>
      <feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="sb"/><feOffset in="sb" dy="2.2" result="so"/>
      <feFlood flood-color="#000" flood-opacity=".55"/><feComposite in2="so" operator="in" result="drop"/>
      <feMerge><feMergeNode in="drop"/><feMergeNode in="bodyIn"/></feMerge>
    </filter>
    <filter id="vfx-sm" x="-12%" y="-12%" width="124%" height="130%" color-interpolation-filters="sRGB">
      <feOffset in="SourceAlpha" dx="1" dy="1.3" result="off"/>
      <feComposite in="SourceAlpha" in2="off" operator="out" result="rimTL"/>
      <feFlood flood-color="#fff" flood-opacity=".3"/><feComposite in2="rimTL" operator="in" result="rim"/>
      <feOffset in="SourceAlpha" dx="-1" dy="-1.3" result="off2"/>
      <feComposite in="SourceAlpha" in2="off2" operator="out" result="rimBR"/>
      <feFlood flood-color="#000" flood-opacity=".3"/><feComposite in2="rimBR" operator="in" result="shadeIn"/>
      <feMerge result="body"><feMergeNode in="SourceGraphic"/><feMergeNode in="rim"/><feMergeNode in="shadeIn"/></feMerge>
      <feComposite in="body" in2="SourceAlpha" operator="in" result="bodyIn"/>
      <feOffset in="SourceAlpha" dy="1.2" result="so"/><feGaussianBlur in="so" stdDeviation=".7" result="sb"/>
      <feFlood flood-color="#000" flood-opacity=".5"/><feComposite in2="sb" operator="in" result="drop"/>
      <feMerge><feMergeNode in="drop"/><feMergeNode in="bodyIn"/></feMerge>
    </filter>
  </defs></svg>`;
  (function injectFx() {
    if (typeof document === 'undefined') return;
    const add = () => { if (!document.getElementById('vfx-lg')) document.body.insertAdjacentHTML('afterbegin', FX); };
    if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
  })();

  // Every flat colour becomes a soft gradient (lit from the top left, darker at the bottom right), so
  // each shape reads as a rounded, shaded surface. Gradients are made once per colour and shared.
  const madeGrad = new Set();
  let gradDefs = null;
  function gradFor(hex) {
    let h = hex.slice(1).toLowerCase();
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const id = 'vg' + h;
    if (!madeGrad.has(id)) {
      madeGrad.add(id);
      if (!gradDefs) gradDefs = document.getElementById('vfx-defs');
      const c = '#' + h;
      if (gradDefs) gradDefs.insertAdjacentHTML('beforeend', `<linearGradient xmlns="http://www.w3.org/2000/svg" id="${id}" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${shade(c, 0.3)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -0.28)}"/></linearGradient>`);
    }
    return `url(#${id})`;
  }
  const SKIP_GRAD = new Set(['#0d0e10', '#000', '#000000', 'none']);
  function shadeFills(inner) {
    if (typeof document === 'undefined') return inner;
    return inner.replace(/fill="(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})"/g, (m, c) => (SKIP_GRAD.has(c.toLowerCase()) ? m : `fill="${gradFor(c)}"`));
  }

  function wrap(inner, size, vb, flat) {
    const s = size || 48;
    // a locked silhouette stays a flat shape: no shading or grain
    if (!flat && !/fill="#(?!0d0e10")[0-9a-fA-F]{3,6}"/.test(inner) && inner.includes(SIL)) flat = true;
    if (!flat) inner = shadeFills(inner);
    const fx = flat ? '' : s >= 80 ? 'vfx-xl' : s >= 40 ? 'vfx-lg' : 'vfx-sm';
    return `<svg class="ico" width="${s}" height="${s}" viewBox="${vb || '0 0 64 64'}" xmlns="http://www.w3.org/2000/svg">${fx ? `<g filter="url(#${fx})">${inner}</g>` : inner}</svg>`;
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
    coin2(a, b) {
      return `<circle cx="32" cy="32" r="20" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="3"/>
        <circle cx="32" cy="32" r="12" fill="none" stroke="${b || shade(a, 0.4)}" stroke-width="2.5"/>
        <path d="M32 24 L36 32 L32 40 L28 32 Z" fill="${b || shade(a, 0.4)}"/>`;
    },
    stone(a) {
      return `<path d="M8 46 C8 32 18 22 30 22 C40 18 54 26 56 40 C58 50 48 54 32 54 C16 54 8 52 8 46 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M18 36 C24 30 30 30 34 32" stroke="${shade(a, 0.3)}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <circle cx="42" cy="44" r="2.5" fill="${shade(a, -0.25)}"/><circle cx="24" cy="46" r="1.8" fill="${shade(a, -0.25)}"/>`;
    },
    essence(a) {
      return `<path d="M32 6 L50 22 L46 48 L32 58 L18 48 L14 22 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2" opacity=".95"/>
        <path d="M32 6 L32 58 M14 22 L50 22" stroke="${shade(a, 0.4)}" stroke-width="1.5"/>
        <circle cx="32" cy="30" r="6" fill="#fff" opacity=".5"/>`;
    },
    crystal(a) {
      return `<path d="M20 54 L14 26 L22 12 L28 28 Z" fill="${shade(a, -0.15)}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M28 56 L26 18 L34 4 L42 18 L40 56 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M42 56 L44 28 L52 18 L54 40 Z" fill="${shade(a, 0.2)}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M30 20 L32 50" stroke="#fff" stroke-width="2" opacity=".5"/>`;
    },
    fossil(a) {
      return `<circle cx="32" cy="34" r="22" fill="#a8a196" stroke="#5d584f" stroke-width="2"/>
        <path d="M32 34 m-3 0 a3 3 0 1 1 6 0 a7 7 0 1 1 -14 0 a11 11 0 1 1 22 0 a15 15 0 1 1 -30 0" fill="none" stroke="${a}" stroke-width="3"/>`;
    },
    geode(a, b) {
      return `<circle cx="32" cy="34" r="22" fill="#6a625a" stroke="#3a342e" stroke-width="2"/>
        <circle cx="32" cy="34" r="14" fill="${shade(a, -0.3)}"/>
        <path d="M24 34 L28 24 L32 34 L36 22 L40 34 L36 44 L32 36 L28 44 Z" fill="${a}"/>
        <circle cx="30" cy="30" r="2" fill="#fff" opacity=".7"/>`;
    },
    bark(a) {
      return `<path d="M14 10 C24 14 20 30 26 54 L44 54 C38 30 46 18 50 10 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M24 18 C28 30 26 40 30 50 M38 16 C36 28 40 40 38 50" stroke="${shade(a, -0.35)}" stroke-width="2.5" fill="none"/>`;
    },
    nest(a, b) {
      return `<ellipse cx="32" cy="42" rx="24" ry="12" fill="#7a5a30" stroke="#3e2c14" stroke-width="2"/>
        <path d="M10 40 C20 46 44 46 54 40 M12 44 C24 50 40 50 52 44" stroke="#5a3e1c" stroke-width="2" fill="none"/>
        <ellipse cx="26" cy="34" rx="6" ry="8" fill="${a}"/><ellipse cx="38" cy="34" rx="6" ry="8" fill="${b || shade(a, 0.2)}"/>`;
    },
    kelp(a) {
      return `<path d="M22 58 C14 40 30 30 22 8 M32 58 C40 40 26 28 36 8 M42 58 C36 44 50 34 44 14" stroke="${a}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    },
    shell(a) {
      return `<path d="M32 10 L54 44 C48 54 16 54 10 44 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M32 10 L20 50 M32 10 L32 52 M32 10 L44 50" stroke="${shade(a, -0.3)}" stroke-width="2"/>
        <rect x="26" y="50" width="12" height="6" rx="2" fill="${shade(a, -0.2)}"/>`;
    },
    pearl(a) {
      return `<circle cx="32" cy="34" r="16" fill="${a}" stroke="${shade(a, -0.4)}" stroke-width="2"/>
        <circle cx="26" cy="28" r="5" fill="#fff" opacity=".7"/>`;
    },
    herb(a) {
      return `<path d="M32 58 L32 26" stroke="${shade(a, -0.4)}" stroke-width="3"/>
        <path d="M32 40 C18 40 12 30 12 22 C24 22 32 28 32 40 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="1.5"/>
        <path d="M32 34 C46 34 52 24 52 16 C40 16 32 22 32 34 Z" fill="${shade(a, 0.15)}" stroke="${shade(a, -0.45)}" stroke-width="1.5"/>
        <path d="M32 28 C26 20 28 10 32 6 C36 10 38 20 32 28 Z" fill="${shade(a, -0.1)}" stroke="${shade(a, -0.45)}" stroke-width="1.5"/>`;
    },
    berry(a) {
      return `<path d="M32 16 L32 6 M32 12 C38 6 46 8 48 10" stroke="#3a7a3a" stroke-width="3" fill="none"/>
        <circle cx="24" cy="34" r="10" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/><circle cx="40" cy="34" r="10" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <circle cx="32" cy="48" r="10" fill="${shade(a, -0.1)}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <circle cx="21" cy="31" r="2.5" fill="#fff" opacity=".6"/>`;
    },
    mushroom(a) {
      return `<path d="M10 32 C10 12 54 12 54 32 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <rect x="25" y="32" width="14" height="22" rx="5" fill="#ebe0c8" stroke="#8a7f68" stroke-width="2"/>
        <circle cx="22" cy="24" r="3.5" fill="#fff" opacity=".7"/><circle cx="38" cy="20" r="3" fill="#fff" opacity=".7"/>`;
    },
    flower(a) {
      return `<path d="M32 58 L32 32" stroke="#3a7a3a" stroke-width="3"/><path d="M32 46 C24 46 20 40 20 36 C28 36 32 40 32 46" fill="#4aa04a"/>
        <circle cx="32" cy="14" r="8" fill="${a}"/><circle cx="22" cy="22" r="8" fill="${a}"/><circle cx="42" cy="22" r="8" fill="${a}"/>
        <circle cx="26" cy="32" r="8" fill="${a}"/><circle cx="38" cy="32" r="8" fill="${a}"/><circle cx="32" cy="24" r="6" fill="#ffd76a"/>`;
    },
    root(a) {
      return `<path d="M32 8 C44 10 46 22 40 30 C36 40 38 50 30 58 C30 48 24 44 22 34 C18 22 22 10 32 8 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M24 38 L12 46 M38 34 L50 40 M30 52 L22 60" stroke="${shade(a, -0.3)}" stroke-width="2"/>
        <path d="M28 8 L24 2 M34 8 L40 2" stroke="#3a7a3a" stroke-width="3"/>`;
    },
    misc(a) {
      return `<circle cx="32" cy="34" r="18" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/><circle cx="26" cy="28" r="5" fill="#fff" opacity=".4"/>`;
    },
    claw(a) {
      return `<path d="M14 54 C14 30 30 12 52 8 C40 18 34 32 34 54 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M24 46 C26 34 32 24 42 16" stroke="${shade(a, 0.3)}" stroke-width="2" fill="none"/>`;
    },
    horn(a) {
      return `<path d="M12 54 C18 54 22 50 26 44 C34 30 44 22 56 8 C46 26 40 44 26 56 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M24 48 L30 52 M30 40 L36 44 M36 32 L42 36" stroke="${shade(a, -0.3)}" stroke-width="2"/>`;
    },
    egg(a) {
      return `<path d="M32 8 C46 8 52 30 52 40 C52 52 42 58 32 58 C22 58 12 52 12 40 C12 30 18 8 32 8 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <circle cx="24" cy="30" r="3" fill="${shade(a, -0.25)}"/><circle cx="38" cy="40" r="4" fill="${shade(a, -0.25)}"/><circle cx="28" cy="46" r="2" fill="${shade(a, -0.25)}"/>`;
    },
    shard(a) {
      return `<path d="M18 52 L26 10 L36 26 L48 14 L44 54 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M26 10 L30 50 M36 26 L38 52" stroke="${shade(a, 0.4)}" stroke-width="1.5"/>`;
    },
    arrowhead(a) {
      return `<g fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"><path d="M14 30 L24 10 L34 30 L24 26 Z"/><path d="M30 54 L40 34 L50 54 L40 50 Z"/><path d="M8 54 L16 40 L24 54 L16 51 Z"/></g>`;
    },
    idol(a) {
      return `<rect x="20" y="40" width="24" height="16" rx="2" fill="${shade(a, -0.2)}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M24 40 L24 22 C24 12 40 12 40 22 L40 40 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <circle cx="29" cy="24" r="2" fill="#222"/><circle cx="35" cy="24" r="2" fill="#222"/><path d="M28 32 L36 32" stroke="#222" stroke-width="2"/>`;
    },
    tablet(a) {
      return `<rect x="14" y="8" width="36" height="48" rx="6" fill="${shade(a, -0.15)}" stroke="${shade(a, -0.55)}" stroke-width="2"/>
        <circle cx="32" cy="30" r="10" fill="none" stroke="${shade(a, 0.45)}" stroke-width="3"/><path d="M22 46 L42 46" stroke="${shade(a, 0.45)}" stroke-width="3"/>
        <path d="M32 22 L36 30 L32 38 L28 30 Z" fill="${shade(a, 0.45)}"/>`;
    },
    mask(a) {
      return `<path d="M10 18 C24 10 40 10 54 18 C54 38 46 54 32 56 C18 54 10 38 10 18 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M18 28 L28 30 L26 34 L18 32 Z M46 28 L36 30 L38 34 L46 32 Z" fill="#111"/><path d="M26 44 L38 44" stroke="#111" stroke-width="2"/>`;
    },
    crown(a, b) {
      return `<path d="M10 48 L14 18 L24 32 L32 12 L40 32 L50 18 L54 48 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <rect x="10" y="46" width="44" height="8" rx="2" fill="${shade(a, -0.15)}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <circle cx="32" cy="38" r="4" fill="${b || '#d6304a'}"/><circle cx="20" cy="40" r="3" fill="${b || '#3a6fd6'}"/><circle cx="44" cy="40" r="3" fill="${b || '#3a6fd6'}"/>`;
    },
    relic(a) {
      return `<path d="M32 6 L44 18 L44 46 L32 58 L20 46 L20 18 Z" fill="${shade(a, -0.2)}" stroke="${shade(a, -0.55)}" stroke-width="2"/>
        <path d="M32 14 L38 22 L38 42 L32 50 L26 42 L26 22 Z" fill="${a}"/><circle cx="32" cy="32" r="4" fill="#fff" opacity=".7"/>`;
    },
    stardust(a) {
      return `<path d="M24 8 l4 10 10 2 -8 7 2 10 -8 -5 -8 5 2 -10 -8 -7 10 -2z" fill="${a}" stroke="${shade(a, -0.4)}" stroke-width="1.5"/>
        <path d="M44 30 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill="${shade(a, 0.2)}" stroke="${shade(a, -0.4)}" stroke-width="1.5"/>
        <circle cx="18" cy="48" r="3" fill="${a}"/><circle cx="30" cy="54" r="2" fill="${a}"/>`;
    },
    compass(a, b) {
      return `<circle cx="32" cy="32" r="22" fill="#2c3440" stroke="${a}" stroke-width="3"/>
        <path d="M32 14 L38 32 L32 50 L26 32 Z" fill="${b || '#e2485a'}"/><path d="M26 32 L38 32 L32 50 Z" fill="#e9eef6"/><circle cx="32" cy="32" r="3" fill="${a}"/>`;
    },
    crop(a) {
      return `<path d="M32 18 C46 18 52 30 50 42 C48 52 40 56 32 56 C24 56 16 52 14 42 C12 30 18 18 32 18 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M32 18 L26 6 M32 18 L38 6 M32 18 L32 4" stroke="#3a8a3a" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="25" cy="32" rx="4" ry="6" fill="#fff" opacity=".3"/>`;
    },
    fruit(a) {
      return `<path d="M32 18 C20 10 10 20 12 36 C14 50 24 58 32 54 C40 58 50 50 52 36 C54 20 44 10 32 18 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M32 18 L34 6" stroke="#6a4a2a" stroke-width="3"/><path d="M34 10 C40 4 48 6 50 8 C44 14 38 12 34 10 Z" fill="#4aa04a"/>
        <ellipse cx="22" cy="30" rx="3" ry="6" fill="#fff" opacity=".35"/>`;
    },
    flax(a) {
      return `<path d="M20 58 L26 10 M32 58 L32 6 M44 58 L38 10" stroke="${shade(a, -0.3)}" stroke-width="3"/>
        <circle cx="26" cy="12" r="5" fill="${a}"/><circle cx="32" cy="8" r="5" fill="${a}"/><circle cx="38" cy="12" r="5" fill="${a}"/>
        <path d="M18 40 L46 40" stroke="#c9a24a" stroke-width="4"/>`;
    },
    scimitar(a, b) {
      return `<path d="M20 42 C34 34 46 22 54 6 C58 24 46 40 26 48 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M14 38 L28 52" stroke="${b}" stroke-width="5" stroke-linecap="round"/><path d="M20 46 L8 58" stroke="#5a3d22" stroke-width="5" stroke-linecap="round"/>`;
    },
    mace(a, b) {
      return `<path d="M12 56 L36 28" stroke="#5a3d22" stroke-width="5" stroke-linecap="round"/>
        <circle cx="42" cy="22" r="12" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M42 6 L42 12 M58 22 L52 22 M42 38 L42 32 M26 22 L32 22 M53 11 L49 15 M53 33 L49 29" stroke="${shade(a, -0.3)}" stroke-width="4" stroke-linecap="round"/>
        <circle cx="42" cy="22" r="4" fill="${b}"/>`;
    },
    longsword(a, b) {
      return `<path d="M52 4 L60 6 L58 14 L22 50 L14 42 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M8 38 L26 56" stroke="${b}" stroke-width="5" stroke-linecap="round"/><path d="M16 48 L6 58" stroke="#5a3d22" stroke-width="5" stroke-linecap="round"/>
        <path d="M24 44 L54 10" stroke="${shade(a, 0.35)}" stroke-width="1.5"/>`;
    },
    spear(a, b) {
      return `<path d="M8 58 L44 20" stroke="#6a4a2a" stroke-width="4" stroke-linecap="round"/>
        <path d="M40 16 L58 6 L48 24 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/><path d="M38 22 L44 28" stroke="${b}" stroke-width="4"/>`;
    },
    warhammer(a, b) {
      return `<path d="M12 58 L40 26" stroke="#5a3d22" stroke-width="5" stroke-linecap="round"/>
        <path d="M30 14 L46 6 L58 30 L42 38 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M36 16 L48 36" stroke="${b}" stroke-width="3"/>`;
    },
    sickle(a) {
      return `<path d="M14 58 L28 38" stroke="#6a4a2a" stroke-width="5" stroke-linecap="round"/>
        <path d="M28 38 C18 26 26 8 44 8 C56 8 60 20 56 26 C54 16 46 14 40 16 C30 20 30 30 34 38 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>`;
    },
    trowel(a) {
      return `<path d="M12 56 L26 42" stroke="#6a4a2a" stroke-width="6" stroke-linecap="round"/>
        <path d="M26 42 L22 30 L44 8 L56 20 L34 46 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>`;
    },
    trap(a) {
      return `<rect x="10" y="40" width="44" height="8" rx="2" fill="#6a4a2a"/>
        <path d="M14 40 L14 24 L20 30 L26 22 L32 30 L38 22 L44 30 L50 24 L50 40" fill="none" stroke="${a}" stroke-width="3"/>
        <circle cx="32" cy="44" r="4" fill="${shade(a, -0.3)}"/>`;
    },
    limbs(a) {
      return `<path d="M8 44 C22 28 42 28 56 44" stroke="${a}" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M8 44 L56 44" stroke="#ddd" stroke-width="1.5"/><rect x="28" y="28" width="8" height="12" fill="${shade(a, -0.3)}"/>`;
    },
    nail(a) {
      return `<g stroke="${shade(a, -0.5)}" stroke-width="1.5" fill="${a}"><rect x="14" y="8" width="14" height="5"/><rect x="19" y="13" width="4" height="36"/><path d="M19 49 L21 56 L23 49 Z"/>
        <rect x="36" y="14" width="14" height="5"/><rect x="41" y="19" width="4" height="32"/><path d="M41 51 L43 58 L45 51 Z"/></g>`;
    },
    cloth(a) {
      return `<path d="M10 16 L46 10 L54 46 L18 54 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M16 24 L48 18 M18 34 L50 28 M20 44 L52 38" stroke="${shade(a, -0.15)}" stroke-width="2"/>`;
    },
    string(a) {
      return `<circle cx="32" cy="32" r="18" fill="none" stroke="${a}" stroke-width="4"/><circle cx="32" cy="32" r="12" fill="none" stroke="${shade(a, -0.2)}" stroke-width="3"/>
        <path d="M50 32 C56 40 52 50 44 54" stroke="${a}" stroke-width="3" fill="none"/>`;
    },
    wizardhat(a, b) {
      return `<path d="M8 50 C20 44 44 44 56 50 C44 56 20 56 8 50 Z" fill="${shade(a, -0.15)}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M18 48 L34 6 L46 48 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/><path d="M20 42 L44 42" stroke="${b}" stroke-width="4"/>`;
    },
    robetop(a, b) {
      return `<path d="M22 8 L42 8 L58 22 L50 30 L44 24 L44 56 L20 56 L20 24 L14 30 L6 22 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M32 8 L32 56" stroke="${b}" stroke-width="3"/><path d="M26 8 L32 18 L38 8" fill="${shade(a, -0.3)}"/>`;
    },
    robebottom(a, b) {
      return `<path d="M18 8 L46 8 L54 56 L10 56 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M18 14 L46 14" stroke="${b}" stroke-width="4"/><path d="M12 50 L52 50" stroke="${b}" stroke-width="3"/>`;
    },
    cape(a, b) {
      return `<path d="M20 8 L44 8 L54 56 L32 50 L10 56 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M20 8 C26 16 38 16 44 8" fill="${b}"/><path d="M32 18 L32 48" stroke="${shade(a, -0.25)}" stroke-width="2"/>`;
    },
    staff(a, b) {
      return `<path d="M14 58 L44 18" stroke="${a}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="47" cy="14" r="8" fill="${b}" stroke="${shade(b, -0.5)}" stroke-width="2"/><circle cx="45" cy="12" r="2.5" fill="#fff" opacity=".7"/>`;
    },
    wand(a, b) {
      return `<path d="M14 54 L42 22" stroke="${b}" stroke-width="4" stroke-linecap="round"/>
        <path d="M44 10 L48 18 L56 20 L48 22 L44 30 L40 22 L32 20 L40 18 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="1.5"/>`;
    },
    glass(a) {
      return `<path d="M14 50 C10 34 20 18 32 18 C44 18 54 34 50 50 Z" fill="${a}" stroke="${shade(a, -0.4)}" stroke-width="2" opacity=".85"/>
        <path d="M22 40 C22 32 26 28 30 26" stroke="#fff" stroke-width="3" opacity=".6" fill="none"/>`;
    },
    vial(a) {
      return `<rect x="26" y="6" width="12" height="6" rx="2" fill="#8a6a44"/>
        <path d="M27 12 L37 12 L37 26 C46 32 46 52 32 56 C18 52 18 32 27 26 Z" fill="${a}" stroke="${shade(a, -0.4)}" stroke-width="2" opacity=".8"/>
        <path d="M24 40 C24 34 26 32 28 30" stroke="#fff" stroke-width="2.5" opacity=".6" fill="none"/>`;
    },
    vialc(a) {
      return `<rect x="26" y="6" width="12" height="6" rx="2" fill="#8a6a44"/>
        <path d="M27 12 L37 12 L37 26 C46 32 46 52 32 56 C18 52 18 32 27 26 Z" fill="#cfe6ee" stroke="#5a7480" stroke-width="2" opacity=".7"/>
        <path d="M20 42 C26 38 38 38 44 42 C44 50 38 55 32 55 C26 55 20 50 20 42 Z" fill="${a}"/>`;
    },
    orb(a, b) {
      return `<rect x="20" y="48" width="24" height="8" rx="2" fill="${b || '#6a4a2a'}"/>
        <circle cx="32" cy="30" r="18" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2"/><circle cx="25" cy="23" r="5" fill="#fff" opacity=".5"/>`;
    },
    lantern(a) {
      return `<path d="M26 6 L38 6 M32 6 L32 12" stroke="#555" stroke-width="3"/>
        <path d="M20 14 L44 14 L46 20 L46 48 L44 54 L20 54 L18 48 L18 20 Z" fill="#3a3a40" stroke="#1a1a1e" stroke-width="2"/>
        <rect x="23" y="20" width="18" height="28" fill="${a}" opacity=".9"/><path d="M32 26 C36 32 36 38 32 42 C28 38 28 32 32 26 Z" fill="#fff6c8"/>`;
    },
    pot(a) {
      return `<path d="M18 14 L46 14 L44 22 C54 30 52 50 40 56 L24 56 C12 50 10 30 20 22 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M16 30 L48 30" stroke="${shade(a, -0.25)}" stroke-width="2.5"/><rect x="16" y="10" width="32" height="6" rx="2" fill="${shade(a, -0.15)}"/>`;
    },
    bowl(a) {
      return `<path d="M8 28 L56 28 C54 46 44 54 32 54 C20 54 10 46 8 28 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <ellipse cx="32" cy="28" rx="24" ry="5" fill="${shade(a, -0.25)}"/>`;
    },
    rune(a, b) {
      return `<path d="M32 6 L54 18 L54 46 L32 58 L10 46 L10 18 Z" fill="#8a8578" stroke="#4a463e" stroke-width="2"/>
        <path d="M32 14 L46 22 L46 42 L32 50 L18 42 L18 22 Z" fill="#a8a294"/>
        <path d="M26 22 L38 22 L28 34 L38 44" stroke="${a}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        ${b && b !== '#c9a24a' ? `<circle cx="40" cy="30" r="4" fill="${b}"/>` : ''}`;
    },
    shaft(a) {
      return `<g stroke="${a}" stroke-width="3" stroke-linecap="round"><path d="M10 50 L50 10"/><path d="M14 54 L54 14"/><path d="M18 58 L58 18"/></g>`;
    },
    arrow(a) {
      return `<path d="M10 54 L46 18" stroke="#8a6a44" stroke-width="3"/><path d="M44 12 L56 8 L52 20 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="1.5"/>
        <path d="M10 54 L8 44 L14 48 Z M10 54 L20 56 L16 50 Z" fill="#e9e2d0"/>
        <path d="M20 58 L50 28" stroke="#8a6a44" stroke-width="3" opacity=".7"/><path d="M48 22 L58 20 L56 30 Z" fill="${a}" opacity=".8"/>`;
    },
    bolt(a) {
      return `<path d="M12 52 L44 20" stroke="#6a5a44" stroke-width="4"/><path d="M42 14 L56 8 L50 22 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="1.5"/>
        <path d="M12 52 L10 44 L18 46 Z" fill="#8e98a3"/>`;
    },
    shortbow(a, b) {
      return `<path d="M18 10 C42 16 48 40 22 54" stroke="${a}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M18 10 L22 54" stroke="${b || '#e9e2d0'}" stroke-width="1.5"/>`;
    },
    longbow(a, b) {
      return `<path d="M14 4 C50 12 52 50 14 60" stroke="${a}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M14 4 L14 60" stroke="${b || '#e9e2d0'}" stroke-width="1.5"/><rect x="30" y="28" width="6" height="8" fill="${shade(a, -0.4)}"/>`;
    },
    stock(a) {
      return `<path d="M8 40 L40 24 L48 30 L56 26 L58 32 L46 40 L18 52 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>`;
    },
    crossbow(a, b) {
      return `<path d="M10 44 L44 24" stroke="${a}" stroke-width="7" stroke-linecap="round"/>
        <path d="M30 12 C46 18 50 30 44 46" stroke="${b}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M30 12 L44 46" stroke="#ddd" stroke-width="1.5"/>`;
    },
    cutgem(a) {
      return `<path d="M18 12 L46 12 L56 26 L32 56 L8 26 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <path d="M8 26 L56 26 M18 12 L26 26 L32 56 L38 26 L46 12 M26 26 L32 12 L38 26" fill="none" stroke="${shade(a, 0.4)}" stroke-width="1.5"/>
        <path d="M20 16 L26 24" stroke="#fff" stroke-width="2" opacity=".7"/>`;
    },
    leather(a) {
      return `<path d="M10 18 C20 12 44 12 54 18 L52 48 C42 54 22 54 12 48 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M16 22 C26 18 38 18 48 22 L47 44 C38 48 26 48 17 44 Z" fill="none" stroke="${shade(a, 0.25)}" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    },
    coif(a, b) {
      return `<path d="M14 50 C10 22 22 10 32 10 C42 10 54 22 50 50 L42 50 L42 34 C42 26 22 26 22 34 L22 50 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M18 22 C26 18 38 18 46 22" stroke="${b}" stroke-width="3" fill="none"/>`;
    },
    leatherbody(a, b) {
      return `<path d="M20 10 L44 10 L56 22 L48 30 L44 26 L44 54 L20 54 L20 26 L16 30 L8 22 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M26 20 L26 50 M38 20 L38 50" stroke="${shade(a, 0.2)}" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M20 32 L44 32" stroke="${b}" stroke-width="3"/>`;
    },
    quiver(a, b) {
      return `<path d="M34 14 L42 6 M38 16 L48 10 M30 14 L32 4" stroke="#8a6a44" stroke-width="3"/>
        <path d="M22 16 L46 16 L42 58 L26 58 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2" transform="rotate(12 32 36)"/>
        <path d="M24 26 L46 26" stroke="${b}" stroke-width="3" transform="rotate(12 32 36)"/>`;
    },
    pie(a) {
      return `<path d="M8 36 L56 36 L50 50 L14 50 Z" fill="#b07a3a" stroke="#5a3a1a" stroke-width="2"/>
        <path d="M8 36 C8 22 56 22 56 36 Z" fill="#d8a45a" stroke="#5a3a1a" stroke-width="2"/>
        <path d="M20 30 L26 26 M32 28 L38 24 M42 30 L46 27" stroke="${a}" stroke-width="3" stroke-linecap="round"/>`;
    },
    spoon(a) {
      return `<ellipse cx="42" cy="18" rx="10" ry="12" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2" transform="rotate(40 42 18)"/>
        <path d="M36 26 L12 54" stroke="${a}" stroke-width="5" stroke-linecap="round"/>`;
    },
    plank(a) {
      return `<g stroke="${shade(a, -0.5)}" stroke-width="2"><rect x="8" y="14" width="48" height="10" rx="2" fill="${a}"/><rect x="8" y="28" width="48" height="10" rx="2" fill="${shade(a, -0.1)}"/><rect x="8" y="42" width="48" height="10" rx="2" fill="${shade(a, 0.08)}"/></g>`;
    },
    brick(a) {
      return `<g stroke="${shade(a, -0.5)}" stroke-width="2" fill="${a}"><rect x="8" y="34" width="22" height="12"/><rect x="34" y="34" width="22" height="12"/><rect x="20" y="20" width="24" height="12" fill="${shade(a, 0.1)}"/></g>`;
    },
    chair(a) {
      return `<g fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"><rect x="20" y="8" width="24" height="26"/><rect x="16" y="32" width="32" height="6"/><rect x="18" y="38" width="5" height="18"/><rect x="41" y="38" width="5" height="18"/></g>`;
    },
    table(a) {
      return `<g fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"><rect x="6" y="22" width="52" height="8" rx="1"/><rect x="10" y="30" width="6" height="26"/><rect x="48" y="30" width="6" height="26"/></g>`;
    },
    bookcase(a) {
      return `<rect x="12" y="6" width="40" height="52" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M12 22 L52 22 M12 38 L52 38" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <g><rect x="16" y="10" width="4" height="11" fill="#a02a2a"/><rect x="21" y="10" width="4" height="11" fill="#2a5aa0"/><rect x="26" y="12" width="4" height="9" fill="#3a8a3a"/>
        <rect x="18" y="26" width="4" height="11" fill="#c9a24a"/><rect x="23" y="26" width="4" height="11" fill="#6a3a8a"/><rect x="36" y="42" width="4" height="11" fill="#a02a2a"/><rect x="41" y="42" width="4" height="11" fill="#2a5aa0"/></g>`;
    },
    bed(a) {
      return `<rect x="6" y="26" width="10" height="28" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/><rect x="14" y="34" width="44" height="12" fill="#e9e2d0" stroke="#8a8270" stroke-width="2"/>
        <rect x="16" y="30" width="12" height="6" rx="2" fill="#fff"/><rect x="28" y="32" width="30" height="14" fill="#a02a3a"/><rect x="14" y="46" width="44" height="6" fill="${a}"/>`;
    },
    wardrobe(a) {
      return `<rect x="12" y="6" width="40" height="52" rx="2" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/><path d="M32 8 L32 56" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <circle cx="28" cy="32" r="2" fill="#c9a24a"/><circle cx="36" cy="32" r="2" fill="#c9a24a"/>`;
    },
    key(a) {
      return `<circle cx="20" cy="22" r="10" fill="none" stroke="${a}" stroke-width="5"/><path d="M27 29 L52 54 M42 44 L48 38 M48 50 L54 44" stroke="${a}" stroke-width="5" stroke-linecap="round"/>`;
    },
    spice(a) {
      return `<path d="M8 50 C14 36 24 32 32 32 C42 32 50 36 56 50 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2"/>
        <circle cx="22" cy="44" r="2" fill="${shade(a, -0.3)}"/><circle cx="36" cy="40" r="2" fill="${shade(a, 0.3)}"/><circle cx="44" cy="46" r="2" fill="${shade(a, -0.3)}"/>`;
    },
    map(a, b) {
      return `<path d="M8 14 L24 8 L40 14 L56 8 L56 50 L40 56 L24 50 L8 56 Z" fill="${a}" stroke="#6b5332" stroke-width="2"/>
        <path d="M24 8 L24 50 M40 14 L40 56" stroke="#6b5332" stroke-width="1.5"/><path d="M14 40 C20 30 30 36 36 28" stroke="#6b5332" stroke-width="2" stroke-dasharray="3 3" fill="none"/>
        <path d="M40 22 L48 30 M48 22 L40 30" stroke="${b || '#a02a2a'}" stroke-width="3"/>`;
    },
    lens(a, b) {
      return `<circle cx="26" cy="26" r="16" fill="#cfe6ee" fill-opacity=".5" stroke="${a}" stroke-width="5"/><path d="M38 38 L56 56" stroke="${b || '#5a3d22'}" stroke-width="7" stroke-linecap="round"/>`;
    },
    soul(a) {
      return `<path d="M32 8 C46 8 52 22 50 34 C48 44 40 46 40 52 C36 48 34 56 30 52 C26 56 24 48 20 50 C22 42 14 40 14 30 C14 18 22 8 32 8 Z" fill="${a}" stroke="${shade(a, -0.45)}" stroke-width="2" opacity=".9"/>
        <ellipse cx="26" cy="26" rx="3" ry="5" fill="#1a1a2a"/><ellipse cx="38" cy="26" rx="3" ry="5" fill="#1a1a2a"/>`;
    },
    skull(a, b) {
      return `<path d="M14 30 C14 12 50 12 50 30 L50 40 L44 44 L44 52 L20 52 L20 44 L14 40 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <ellipse cx="25" cy="32" rx="5" ry="6" fill="${b || '#222'}"/><ellipse cx="39" cy="32" rx="5" ry="6" fill="${b || '#222'}"/><path d="M28 46v6M32 46v6M36 46v6" stroke="${shade(a, -0.5)}" stroke-width="2"/>`;
    },
    pet(a, b) {
      return `<ellipse cx="32" cy="42" rx="18" ry="14" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/><circle cx="32" cy="22" r="12" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
        <path d="M22 14 L20 4 L28 12 Z M42 14 L44 4 L36 12 Z" fill="${shade(a, -0.2)}"/><circle cx="27" cy="22" r="2.5" fill="${b || '#222'}"/><circle cx="37" cy="22" r="2.5" fill="${b || '#222'}"/>`;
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
      case 'spider':
        g = `<ellipse cx="50" cy="58" rx="20" ry="16" fill="${a}"/><circle cx="50" cy="38" r="11" fill="${b}"/>
          <path d="M32 54 L10 40 L6 60 M32 62 L10 64 L8 84 M68 54 L90 40 L94 60 M68 62 L90 64 L92 84 M36 68 L22 86 M64 68 L78 86" stroke="${b}" stroke-width="4" fill="none"/>
          <circle cx="45" cy="36" r="2.5" fill="${eye}"/><circle cx="55" cy="36" r="2.5" fill="${eye}"/><circle cx="50" cy="32" r="2" fill="${eye}"/>`;
        break;
      case 'bird':
        g = `<ellipse cx="48" cy="56" rx="24" ry="18" fill="${a}"/><circle cx="72" cy="38" r="12" fill="${a}"/>
          <path d="M82 36 L96 40 L82 44 Z" fill="${sil ? SIL : '#e0a030'}"/><path d="M30 50 C10 30 20 20 46 40 Z" fill="${b}"/>
          <path d="M24 62 L6 70 L24 70 Z" fill="${b}"/><path d="M44 72 L40 90 M54 72 L58 90" stroke="${sil ? SIL : '#e0a030'}" stroke-width="3"/>
          <circle cx="75" cy="36" r="2.5" fill="${eye}"/>`;
        break;
      case 'crab':
        g = `<ellipse cx="50" cy="62" rx="28" ry="16" fill="${a}"/>
          <path d="M26 56 C14 46 12 34 20 28 M74 56 C86 46 88 34 80 28" stroke="${a}" stroke-width="6" fill="none"/>
          <path d="M14 22 L26 26 L18 34 Z M86 22 L74 26 L82 34 Z" fill="${b}"/>
          <path d="M30 72 L18 88 M40 76 L34 90 M70 72 L82 88 M60 76 L66 90" stroke="${b}" stroke-width="4"/>
          <circle cx="44" cy="50" r="3" fill="${eye}"/><circle cx="56" cy="50" r="3" fill="${eye}"/>`;
        break;
      case 'hydra':
        g = `<ellipse cx="50" cy="76" rx="32" ry="16" fill="${a}"/>
          <path d="M34 70 C24 50 20 34 26 22 M50 66 C50 46 50 30 50 14 M66 70 C76 50 80 34 74 22" stroke="${a}" stroke-width="9" fill="none" stroke-linecap="round"/>
          <circle cx="26" cy="20" r="8" fill="${b}"/><circle cx="50" cy="12" r="8" fill="${b}"/><circle cx="74" cy="20" r="8" fill="${b}"/>
          <circle cx="24" cy="18" r="2" fill="${eye}"/><circle cx="48" cy="10" r="2" fill="${eye}"/><circle cx="72" cy="18" r="2" fill="${eye}"/>`;
        break;
      case 'eye':
        g = `<circle cx="50" cy="50" r="32" fill="${a}"/><circle cx="50" cy="50" r="16" fill="${sil ? SIL : '#f6f0e0'}"/><circle cx="50" cy="50" r="8" fill="${eye}"/>
          <path d="M18 50 L4 40 M18 56 L2 62 M82 50 L96 40 M82 56 L98 62 M50 18 L50 4 M50 82 L50 96" stroke="${b}" stroke-width="4"/>`;
        break;
      case 'serpent':
        g = `<path d="M8 84 C24 70 36 92 52 78 C66 66 54 50 66 38 C74 30 88 32 90 42 C92 50 84 54 78 50 C72 60 82 76 66 88 C50 98 28 92 8 84 Z" fill="${a}"/>
          <path d="M20 84 C30 80 40 88 50 80" stroke="${b}" stroke-width="3" fill="none"/><circle cx="84" cy="40" r="2.5" fill="${eye}"/>
          <path d="M90 46 L98 50 M90 46 L98 44" stroke="${sil ? SIL : '#e2485a'}" stroke-width="2"/>`;
        break;
      case 'demon':
        g = `<path d="M22 96 C22 60 34 46 50 46 C66 46 78 60 78 96 Z" fill="${a}"/><circle cx="50" cy="32" r="16" fill="${b}"/>
          <path d="M36 22 L26 4 L42 18 Z M64 22 L74 4 L58 18 Z" fill="${sil ? SIL : '#e9e2d0'}"/>
          <path d="M22 56 C6 44 4 26 12 14 C16 34 26 40 34 48 Z M78 56 C94 44 96 26 88 14 C84 34 74 40 66 48 Z" fill="${b}"/>
          <ellipse cx="44" cy="32" rx="3" ry="2" fill="${eye}"/><ellipse cx="56" cy="32" rx="3" ry="2" fill="${eye}"/>`;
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

  ITEM.charm = (a, b) => `<path d="M24 6 L40 6 L38 14 L26 14 Z" fill="${b || '#c9a24a'}"/><path d="M32 14 C48 18 54 34 46 46 C40 56 24 56 18 46 C10 34 16 18 32 14 Z" fill="${a}" stroke="${shade(a, -0.5)}" stroke-width="2"/>
    <path d="M32 24 L36 34 L46 35 L38 41 L41 51 L32 45 L23 51 L26 41 L18 35 L28 34 Z" fill="${b || '#ffd76a'}" opacity=".85"/>`;

  function seeded(seed) { let s = (seed + 1) * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  function beast(o, sil) { return monster({ shape: o.shape, color: o.color, size: o.size }, sil); }

  function dig(o, sil) {
    const c = sil ? SIL : o.color;
    return wrap(`<path d="M4 70 C20 60 80 60 96 70 L96 96 L4 96 Z" fill="${sil ? SIL : '#7a5a3a'}"/>
      <ellipse cx="50" cy="72" rx="34" ry="10" fill="${sil ? SIL : '#4a3420'}"/>
      <path d="M30 66 L36 52 L46 58 L56 46 L66 60 L72 66 Z" fill="${c}"/>
      <path d="M18 62 L22 30 L26 62 Z M80 62 L76 34 L72 62 Z" fill="${sil ? SIL : '#8a7a62'}"/>
      <path d="M14 30 L30 30 M68 34 L84 34" stroke="${sil ? SIL : '#8a7a62'}" stroke-width="5"/>
      <path d="M60 20 L84 52" stroke="${sil ? SIL : '#6a4a2a'}" stroke-width="4"/><path d="M78 46 L90 52 L86 58 Z" fill="${sil ? SIL : '#b9c3cf'}"/>`, o.size || 110, '0 0 100 100');
  }

  // o.lit: how many of the 8 stars are discovered (undefined = all). Undiscovered stars are faint.
  function constellation(o, sil) {
    const r = seeded(o.seed || 0), pts = [], N = 8, lit = o.lit == null ? N : o.lit;
    for (let i = 0; i < N; i++) pts.push([14 + r() * 72, 14 + r() * 68]);
    const P = p => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
    let lines = '';
    for (let i = 1; i < N; i++) {
      const on = i < lit;
      lines += `<path d="M${P(pts[i - 1])} L${P(pts[i])}" stroke="${sil ? SIL : on ? '#8fb0ff' : '#3a4a8a'}" stroke-width="${on ? 1.6 : 1}" ${on || sil ? '' : 'stroke-dasharray="2 3"'} fill="none"/>`;
    }
    return wrap(`<circle cx="50" cy="50" r="46" fill="${sil ? SIL : '#141a33'}" stroke="${sil ? SIL : '#3a4a8a'}" stroke-width="2"/>
      ${sil ? '' : Array.from({ length: 18 }, () => `<circle cx="${(8 + r() * 84).toFixed(1)}" cy="${(8 + r() * 84).toFixed(1)}" r="${(0.6 + r()).toFixed(1)}" fill="#c8d8ff" opacity=".5"/>`).join('')}
      ${lines}
      ${pts.map((p, i) => sil ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2" fill="${SIL}"/>`
        : i < lit ? `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="5.5" fill="#fff6c8" opacity=".25"/><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2" fill="#fff6c8"/>`
        : `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="none" stroke="#5a6aa8" stroke-width="1"/>`).join('')}`, o.size || 110, '0 0 100 100');
  }

  function course(o, sil) {
    const c = sil ? SIL : o.color, g = sil ? SIL : '#3a6a3a';
    return wrap(`<path d="M0 84 L100 84 L100 100 L0 100 Z" fill="${g}"/>
      <rect x="8" y="50" width="10" height="34" fill="${sil ? SIL : '#6a4a2a'}"/><rect x="60" y="34" width="10" height="50" fill="${sil ? SIL : '#6a4a2a'}"/>
      <path d="M13 50 C30 40 44 40 65 34" stroke="${sil ? SIL : '#c8b48a'}" stroke-width="3" fill="none"/>
      <path d="M70 60 L92 60 L92 84" stroke="${c}" stroke-width="6" fill="none"/>
      <circle cx="36" cy="30" r="6" fill="${sil ? SIL : '#e9c4a0'}"/><path d="M36 36 L36 52 M36 40 L26 34 M36 40 L46 46 M36 52 L28 62 M36 52 L44 60" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`, o.size || 110, '0 0 100 100');
  }

  function ship(o, sil) {
    const c = sil ? SIL : o.color, w = sil ? SIL : '#1d5f8a';
    return wrap(`<path d="M0 78 C20 72 30 84 50 78 C70 72 80 84 100 78 L100 100 L0 100 Z" fill="${w}"/>
      <path d="M14 64 L86 64 L76 82 L24 82 Z" fill="${sil ? SIL : '#6a4a2a'}"/>
      <path d="M50 10 L50 64" stroke="${sil ? SIL : '#4a3420'}" stroke-width="4"/>
      <path d="M52 14 C72 24 74 44 52 56 Z" fill="${sil ? SIL : '#efe6cc'}"/><path d="M48 20 C34 30 34 46 48 56 Z" fill="${sil ? SIL : '#e0d6b8'}"/>
      <path d="M50 10 L64 14 L50 18 Z" fill="${c}"/><path d="M20 70 L80 70" stroke="${c}" stroke-width="3"/>`, o.size || 110, '0 0 100 100');
  }

  function art(a, sil, size) {
    if (!a) return wrap(ITEM.pouch('#888'), size || 110);
    const o = Object.assign({ size }, a);
    switch (a.type) {
      case 'tree': return tree(o, sil);
      case 'rock': return rock(o, sil);
      case 'fishspot': return fishspot(o, sil);
      case 'npc': return npc(o, sil);
      case 'beast': return beast(o, sil);
      case 'monster': return monster(o, sil);
      case 'dig': return dig(o, sil);
      case 'constellation': return constellation(o, sil);
      case 'course': return course(o, sil);
      case 'ship': return ship(o, sil);
      case 'item': {
        const d = window.R && R.items[a.item];
        if (!d) return wrap(ITEM.pouch('#888'), size || 110);
        const fn = ITEM[d.icon] || ITEM.pouch;
        let svg = fn(sil ? SIL : (d.c1 || '#888'), sil ? SIL : (d.c2 || '#c9a24a'));
        if (sil) svg = svg.replace(/#[0-9a-fA-F]{6}\b|#fff\b|#222\b|#111\b|#ddd\b|#eee\b/g, SIL);
        return wrap(svg, size || 96);
      }
      default: return wrap(ITEM.pouch('#888'), size || 110);
    }
  }

  // ---------------------------------------------------------------- skill & ui glyphs
  const GLYPH = {
    attack: () => ITEM.sword('#cfd6e0', '#c9a24a'),
    strength: () => `<path d="M16 40 L16 26 C16 20 24 20 24 26 L24 20 C24 14 32 14 32 20 L32 18 C32 12 40 12 40 18 L40 22 C40 16 48 16 48 22 L48 44 C48 54 40 58 32 58 C22 58 16 52 16 40 Z" fill="#e2b48a" stroke="#7a5236" stroke-width="2"/><path d="M16 40 L28 36" stroke="#7a5236" stroke-width="2"/>`,
    defence: () => ITEM.shield('#6b8fbf', '#e9eef6'),
    hitpoints: () => `<path d="M32 56 C10 40 6 26 12 18 C18 10 28 12 32 20 C36 12 46 10 52 18 C58 26 54 40 32 56 Z" fill="#e2485a" stroke="#7d1c28" stroke-width="2"/><ellipse cx="22" cy="24" rx="4" ry="3" fill="#ff9aa6"/>`,
    ranged: () => `<path d="M16 8 C44 14 50 40 16 56" stroke="#8a5a2c" stroke-width="5" fill="none"/><path d="M16 8 L16 56" stroke="#ddd" stroke-width="1.5"/><path d="M10 32 L56 32" stroke="#bbb" stroke-width="3"/><path d="M56 32 L48 27 L48 37 Z" fill="#ccc"/>`,
    magic: () => ITEM.wizardhat('#3a4ad6', '#ffd76a'),
    prayer: () => `<circle cx="32" cy="32" r="22" fill="#f6f0d8" stroke="#c9a24a" stroke-width="3"/><path d="M32 14 L32 50 M20 26 L44 26" stroke="#c9a24a" stroke-width="5" stroke-linecap="round"/>`,
    slayer: () => ITEM.skull('#e9e2d0', '#a02a2a'),
    woodcutting: () => `<path d="M28 58 L29 38 L35 38 L36 58 Z" fill="#7a4e2a"/><circle cx="32" cy="26" r="16" fill="#3aa35a"/><circle cx="22" cy="34" r="10" fill="#2a7a44"/><circle cx="42" cy="34" r="10" fill="#2a7a44"/><circle cx="28" cy="20" r="6" fill="#5cc27a"/>`,
    mining: () => ITEM.pickaxe('#a9b3c0'),
    fishing: () => ITEM.fish('#4fa3d9', '#2a6f9c'),
    foraging: () => ITEM.mushroom('#c0303a'),
    hunting: () => ITEM.trap('#a9b3c0'),
    archaeology: () => ITEM.trowel('#c8ccd2'),
    astrology: () => ITEM.stardust('#c8d8ff'),
    farming: () => `<path d="M32 58 L32 30" stroke="#3b8a3e" stroke-width="4"/><path d="M32 36 C20 36 14 26 14 18 C24 18 32 24 32 36 Z" fill="#5cc25f"/><path d="M32 30 C44 30 50 20 50 12 C40 12 32 18 32 30 Z" fill="#7ad67c"/><path d="M14 58 L50 58" stroke="#6b4a2a" stroke-width="5"/>`,
    smithing: () => `<path d="M10 22 L54 22 C54 30 46 32 40 32 L40 42 L48 52 L16 52 L24 42 L24 32 C18 32 10 30 10 22 Z" fill="#5d6673" stroke="#2d3239" stroke-width="2"/><path d="M14 22 L50 22" stroke="#9aa5b4" stroke-width="3"/>`,
    crafting: () => ITEM.cloth('#c9a26a'),
    fletching: () => ITEM.feather('#e6e2d8'),
    runecrafting: () => ITEM.rune('#8a5cf0'),
    herblore: () => ITEM.potion('#3fbf7f'),
    cooking: () => `<path d="M12 28 L52 28 L48 52 C46 56 18 56 16 52 Z" fill="#535a63" stroke="#25292e" stroke-width="2"/><path d="M8 28 L56 28" stroke="#7d8692" stroke-width="4" stroke-linecap="round"/><path d="M24 22 C22 16 28 14 26 8 M34 22 C32 16 38 14 36 8" stroke="#ccc" stroke-width="2" fill="none"/>`,
    summoning: () => ITEM.tablet('#3a8ee6'),
    enchanting: () => ITEM.wand('#c56cf0', '#6a4a2a'),
    construction: () => ITEM.brick('#b4583a'),
    firemaking: () => ITEM.ember('#ff6a2a'),
    alchemy: () => ITEM.vialc('#d6a83a'),
    jewelcrafting: () => ITEM.cutgem('#d6304a'),
    leatherworking: () => ITEM.leather('#a5703f'),
    thieving: () => `<path d="M8 26 C16 18 26 22 32 26 C38 22 48 18 56 26 C54 36 46 40 38 36 L32 32 L26 36 C18 40 10 36 8 26 Z" fill="#33363c" stroke="#111" stroke-width="2"/><ellipse cx="20" cy="29" rx="4" ry="2.5" fill="#e9e2d0"/><ellipse cx="44" cy="29" rx="4" ry="2.5" fill="#e9e2d0"/>`,
    agility: () => `<circle cx="38" cy="12" r="6" fill="#e9c4a0"/><path d="M36 18 L30 34 L40 44 L36 58 M30 34 L18 42 L10 38 M34 24 L48 28 L54 22 M30 26 L20 22" stroke="#3fae4b" stroke-width="5" stroke-linecap="round" fill="none"/>`,
    necromancy: () => ITEM.soul('#9fdcf5'),
    sailing: () => `<path d="M8 44 L56 44 L48 56 L16 56 Z" fill="#6a4a2a"/><path d="M32 8 L32 44" stroke="#4a3420" stroke-width="3"/><path d="M34 10 C50 18 52 32 34 40 Z" fill="#efe6cc"/><path d="M30 14 C20 22 20 34 30 40 Z" fill="#e0d6b8"/>`,
    bank: () => ITEM.chest('#8a5a2c'),
    shop: () => ITEM.coin(),
    gold: () => ITEM.coin(),
    combat: () => ITEM.sword('#cfd6e0', '#c9a24a'),
    collection: () => ITEM.bookcase('#7a4e2a'),
    achievements: () => `<path d="M16 8 L48 8 L46 26 C44 34 38 38 32 38 C26 38 20 34 18 26 Z" fill="#f2b632" stroke="#9a6a10" stroke-width="2"/><path d="M16 12 C6 12 6 26 18 26 M48 12 C58 12 58 26 46 26" stroke="#f2b632" stroke-width="3" fill="none"/><rect x="28" y="38" width="8" height="10" fill="#c98f1c"/><rect x="20" y="48" width="24" height="8" rx="2" fill="#7a5b1c"/>`,
    completion: () => `<path d="M32 6 L38 24 L58 24 L42 36 L48 56 L32 44 L16 56 L22 36 L6 24 L26 24 Z" fill="#f2b632" stroke="#9a6a10" stroke-width="2"/>`,
    charm: () => ITEM.charm('#8a7ac0', '#f2d27a'),
    cloud: () => `<path d="M18 46 C8 46 6 34 15 31 C14 21 26 16 32 23 C36 13 52 15 51 28 C60 29 60 46 49 46 Z" fill="#cfe6ff" stroke="#4a7fb8" stroke-width="3"/><path d="M32 42 L32 28 M25 34 L32 27 L39 34" stroke="#2a6fd6" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    mastery: () => `<path d="M32 4 L40 20 L58 22 L44 34 L48 52 L32 42 L16 52 L20 34 L6 22 L24 20 Z" fill="#7ad6ff" stroke="#2a6a9a" stroke-width="2"/><circle cx="32" cy="30" r="7" fill="#e6f6ff"/>`,
    statistics: () => `<circle cx="32" cy="32" r="24" fill="#2a6fd6"/><rect x="20" y="30" width="6" height="16" fill="#fff"/><rect x="29" y="20" width="6" height="26" fill="#fff"/><rect x="38" y="26" width="6" height="20" fill="#fff"/>`,
    guide: () => `<rect x="14" y="8" width="36" height="48" rx="3" fill="#2a5fc6" stroke="#173a80" stroke-width="2"/><rect x="18" y="12" width="28" height="40" fill="#3a74e0"/><circle cx="32" cy="22" r="3" fill="#fff"/><rect x="29" y="28" width="6" height="16" fill="#fff"/>`,
    equipment: () => ITEM.helmet('#9aa5b4', '#c9a24a'),
    xp: () => `<rect x="10" y="34" width="10" height="22" fill="#3fbf7f"/><rect x="27" y="22" width="10" height="34" fill="#2a6fd6"/><rect x="44" y="10" width="10" height="46" fill="#e2485a"/>`,
    clock: () => `<circle cx="32" cy="32" r="22" fill="none" stroke="#d8dde4" stroke-width="5"/><path d="M32 18 L32 32 L42 38" stroke="#d8dde4" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    lock: () => `<rect x="14" y="28" width="36" height="28" rx="4" fill="#666"/><path d="M22 28 L22 18 C22 6 42 6 42 18 L42 28" stroke="#888" stroke-width="5" fill="none"/>`,
    settings: () => `<circle cx="32" cy="32" r="18" fill="none" stroke="#d8dde4" stroke-width="8" stroke-dasharray="9 5"/><circle cx="32" cy="32" r="8" fill="#d8dde4"/>`,
    menu: () => `<path d="M12 18 L52 18 M12 32 L52 32 M12 46 L52 46" stroke="#d8dde4" stroke-width="6" stroke-linecap="round"/>`,
    dungeon: () => `<path d="M10 58 L10 26 C10 10 54 10 54 26 L54 58 Z" fill="#4a4d55" stroke="#22242a" stroke-width="2"/><path d="M22 58 L22 34 C22 24 42 24 42 34 L42 58 Z" fill="#111"/><path d="M16 22 L48 22" stroke="#6a6e78" stroke-width="2"/>`,
    boss: () => ITEM.crown('#d9b44a', '#a02a2a'),
    food: () => ITEM.meat('#c46a4a'),
    upgrades: () => `<path d="M32 6 L54 30 L42 30 L42 58 L22 58 L22 30 L10 30 Z" fill="#3fae4b" stroke="#1f5a24" stroke-width="2"/>`,
    pet: () => ITEM.pet('#c8a46a'),
  };

  function item(def, size) {
    const fn = ITEM[def.icon] || ITEM.pouch;
    return wrap(fn(def.c1 || '#888', def.c2 || '#c9a24a'), size || 40);
  }
  function glyph(id, size) {
    const fn = GLYPH[id];
    return wrap(fn ? fn() : ITEM.scroll('#ccc'), size || 22);
  }

  window.Icons = { item, glyph, art, tree, rock, fishspot, npc, monster, shade, wrap, ITEM, GLYPH };
})();
