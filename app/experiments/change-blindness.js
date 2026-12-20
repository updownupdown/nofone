import { h } from '../kit.js';
import { median, shuffle, seeded } from '../stats.js';
import { C } from '../charts.js';

// Scenes are drawn procedurally at 320 x 400. Each scene can be drawn as version 'a' or 'b';
// version 'b' carries one change. Every change has a box (x, y, w, h) that counts as a correct tap
// (covering both places for a moved object), a kind, and whether it is of central or marginal interest.
const W = 320, H = 400;
const IMG_MS = 240, BLANK_MS = 80, TIMEOUT = 40000; // Rensink, O'Regan & Clark (1997) timings

const pickOther = (list, not, rng) => { const o = list.filter((c) => c !== not); return o[Math.floor(rng() * o.length)]; };
const cloud = (x, y, s = 1, fill = '#FFFFFF') => `<g fill="${fill}"><ellipse cx="${x}" cy="${y}" rx="${18 * s}" ry="${9 * s}"/><ellipse cx="${x - 12 * s}" cy="${y + 2 * s}" rx="${11 * s}" ry="${7 * s}"/><ellipse cx="${x + 13 * s}" cy="${y + 2 * s}" rx="${12 * s}" ry="${7 * s}"/><ellipse cx="${x + 2 * s}" cy="${y - 6 * s}" rx="${10 * s}" ry="${8 * s}"/></g>`;

export const SCENES = {
  study: {
    name: 'A study',
    changes: {
      lamp: { kind: 'colour', interest: 'central', box: [58, 160, 70, 52], text: 'The lamp shade changed colour.' },
      plant: { kind: 'presence', interest: 'central', box: [250, 178, 54, 94], text: 'The plant on the desk disappeared.' },
      cloud: { kind: 'presence', interest: 'marginal', box: [88, 98, 42, 26], text: 'A small cloud in the window disappeared.' },
      clock: { kind: 'location', interest: 'marginal', box: [146, 50, 42, 104], text: 'The clock moved down the wall.' },
      book: { kind: 'colour', interest: 'marginal', box: [244, 146, 18, 52], text: 'One of the books on the shelf changed colour.' },
    },
    build(v, ch, rng) {
      const is = (k) => v === 'b' && ch === k;
      const bookCols = shuffle(['#3E5C76', '#B5523B', '#D9A441', '#5E7F5A', '#7A5C8E', '#2F4B4B'], rng);
      const books = [[202, 14, 44], [217, 12, 50], [230, 13, 40], [245, 15, 48], [261, 12, 44], [274, 16, 52]];
      const bookAlt = pickOther(['#C98A2E', '#2C7A73', '#9C4A3A', '#3E5C76', '#6E7F2E'], bookCols[3], rng);
      const clockY = is('clock') ? 132 : 70;
      let s = `<rect width="${W}" height="${H}" fill="#EFE8DC"/><rect y="352" width="${W}" height="48" fill="#D8CBB6"/>`;
      // Window with sky and clouds.
      s += `<rect x="26" y="36" width="112" height="128" fill="#CFE2E8" stroke="#FFFFFF" stroke-width="7"/>${cloud(58, 74, 1.05)}${is('cloud') ? '' : cloud(110, 110, 0.7)}<path d="M82 36V164M26 100H138" stroke="#FFFFFF" stroke-width="5"/><rect x="18" y="164" width="128" height="8" rx="2" fill="#E2D6C3"/>`;
      // Framed picture.
      s += `<rect x="198" y="44" width="90" height="68" fill="#E3EFED" stroke="#6B4F3A" stroke-width="5"/><circle cx="262" cy="64" r="8" fill="#D9A441"/><path d="M201 109L226 78L242 96L256 82L285 109Z" fill="#2C7A73"/><path d="M201 109L226 78L236 90L222 109Z" fill="#245F5A"/>`;
      // Clock.
      s += `<g transform="translate(167 ${clockY})"><circle r="17" fill="#FFFFFF" stroke="#3B4643" stroke-width="3"/><path d="M0 0V-10M0 0L7 4" stroke="#3B4643" stroke-width="2" stroke-linecap="round"/><circle r="1.6" fill="#3B4643"/></g>`;
      // Shelf and books.
      s += books.map(([x, w, hgt], i) => `<rect x="${x}" y="${198 - hgt}" width="${w}" height="${hgt}" rx="1.5" fill="${i === 3 && is('book') ? bookAlt : bookCols[i]}"/><rect x="${x + 2}" y="${198 - hgt + 6}" width="${w - 4}" height="2" fill="#FFFFFF" opacity=".5"/>`).join('');
      s += `<rect x="194" y="198" width="104" height="7" rx="1.5" fill="#8B6A4E"/>`;
      // Desk.
      s += `<rect x="24" y="284" width="12" height="74" fill="#94693F"/><rect x="284" y="284" width="12" height="74" fill="#94693F"/><rect x="10" y="270" width="300" height="16" rx="3" fill="#B4875B"/>`;
      // Lamp.
      s += `<ellipse cx="70" cy="268" rx="24" ry="5" fill="#2B2F2E"/><path d="M70 266L60 216L92 190" fill="none" stroke="#2B2F2E" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M82 168L124 186L112 208L66 190Z" fill="${is('lamp') ? '#C0533A' : '#2C7A73'}"/>`;
      // Laptop.
      s += `<rect x="132" y="200" width="82" height="62" rx="4" fill="#2E3634"/><rect x="138" y="206" width="70" height="50" rx="2" fill="#4E7C8A"/><path d="M146 218H190M146 228H180M146 238H196" stroke="#CFE2E8" stroke-width="3" stroke-linecap="round" opacity=".8"/><path d="M120 262H226L222 270H124Z" fill="#9AA3A0"/>`;
      // Mug.
      s += `<rect x="226" y="240" width="22" height="30" rx="4" fill="#F6F1E7" stroke="#6B6255" stroke-width="2"/><path d="M248 248q9 0 9 8t-9 8" fill="none" stroke="#6B6255" stroke-width="2"/><path d="M233 232q-4 -6 0 -12M241 232q-4 -6 0 -12" fill="none" stroke="#B7AE9F" stroke-width="2" stroke-linecap="round"/>`;
      // Plant.
      if (!is('plant')) s += `<g><ellipse cx="270" cy="214" rx="9" ry="22" fill="#4F7D45" transform="rotate(-28 270 214)"/><ellipse cx="286" cy="210" rx="9" ry="24" fill="#5E8C4F" transform="rotate(22 286 210)"/><ellipse cx="278" cy="204" rx="8" ry="24" fill="#6E9C5E"/><path d="M262 234H294L289 270H267Z" fill="#C2703D"/><rect x="260" y="232" width="36" height="7" rx="2" fill="#A85E30"/></g>`;
      return s;
    },
  },

  garden: {
    name: 'A cottage garden',
    changes: {
      door: { kind: 'colour', interest: 'central', box: [84, 208, 32, 62], text: 'The front door changed colour.' },
      bench: { kind: 'location', interest: 'central', box: [172, 296, 136, 44], text: 'The bench moved along the lawn.' },
      bird: { kind: 'presence', interest: 'marginal', box: [200, 80, 30, 22], text: 'A bird in the sky disappeared.' },
      chimney: { kind: 'presence', interest: 'marginal', box: [122, 120, 26, 42], text: 'The chimney disappeared.' },
      flower: { kind: 'colour', interest: 'marginal', box: [116, 288, 26, 36], text: 'One of the flowers changed colour.' },
    },
    build(v, ch, rng) {
      const is = (k) => v === 'b' && ch === k;
      const fcols = shuffle(['#C0533A', '#D9A441', '#B05B8C', '#F2EDE4', '#C0533A', '#6B5FA8', '#D9A441'], rng);
      const fAlt = pickOther(['#2F5FB3', '#C0533A', '#D9A441', '#B05B8C', '#F2EDE4'], fcols[4], rng);
      const benchX = is('bench') ? 176 : 238;
      let s = `<rect width="${W}" height="260" fill="#D7E7EC"/><circle cx="266" cy="58" r="22" fill="#E9B949"/>${cloud(84, 58, 1.2)}${cloud(176, 36, 0.8)}`;
      if (!is('bird')) s += `<path d="M206 92q5 -6 9 0q4 -6 9 0" fill="none" stroke="#3B4643" stroke-width="2" stroke-linecap="round"/>`;
      s += `<path d="M0 214Q90 160 190 206T320 190V270H0Z" fill="#A9C89B"/><rect y="250" width="${W}" height="150" fill="#8DB87E"/>`;
      // Path from the door.
      s += `<path d="M88 266H112L160 400H44Z" fill="#DCCDAE"/>`;
      // House.
      if (!is('chimney')) s += `<rect x="126" y="124" width="16" height="36" fill="#8A3F31"/>`;
      s += `<rect x="40" y="168" width="120" height="98" fill="#F2E6D0"/><path d="M28 172L100 116L172 172Z" fill="#9C4A3A"/>`;
      s += `<rect x="88" y="212" width="24" height="54" rx="2" fill="${is('door') ? '#D9A441' : '#3E5C76'}"/><circle cx="106" cy="240" r="2" fill="#F2E6D0"/>`;
      s += `<rect x="52" y="188" width="26" height="24" fill="#CFE2E8" stroke="#FFFFFF" stroke-width="3"/><rect x="122" y="188" width="26" height="24" fill="#CFE2E8" stroke="#FFFFFF" stroke-width="3"/>`;
      // Tree.
      s += `<rect x="228" y="170" width="16" height="96" fill="#7A5536"/><circle cx="236" cy="146" r="44" fill="#5E8C4F"/><circle cx="208" cy="168" r="26" fill="#557F47"/><circle cx="264" cy="168" r="28" fill="#6A9858"/>`;
      // Fence.
      for (let x = 4; x < 180; x += 16) s += `<path d="M${x} 296V266l5 -6l5 6V296Z" fill="#F4F1EA"/>`;
      s += `<rect y="272" width="186" height="4" fill="#F4F1EA"/><rect y="286" width="186" height="4" fill="#F4F1EA"/>`;
      // Flowers in front of the fence.
      [20, 48, 76, 104, 132, 160, 186].forEach((x, i) => {
        const c = i === 4 && is('flower') ? fAlt : fcols[i];
        const xx = x - 4;
        s += `<path d="M${xx + 1} 322V302" stroke="#4F7D45" stroke-width="2"/><g fill="${c}"><circle cx="${xx + 1}" cy="296" r="5"/><circle cx="${xx - 4}" cy="300" r="4"/><circle cx="${xx + 6}" cy="300" r="4"/></g><circle cx="${xx + 1}" cy="299" r="2" fill="#E9B949"/>`;
      });
      // Bench.
      s += `<g transform="translate(${benchX} 0)"><rect x="0" y="308" width="66" height="7" rx="2" fill="#8B6A4E"/><rect x="0" y="296" width="66" height="6" rx="2" fill="#8B6A4E"/><rect x="5" y="315" width="5" height="16" fill="#6B5040"/><rect x="56" y="315" width="5" height="16" fill="#6B5040"/></g>`;
      return s;
    },
  },

  harbour: {
    name: 'A harbour',
    changes: {
      stripes: { kind: 'colour', interest: 'central', box: [244, 100, 36, 136], text: 'The lighthouse stripes changed colour.' },
      boat: { kind: 'location', interest: 'central', box: [84, 196, 168, 116], text: 'The sailing boat moved across the water.' },
      gull: { kind: 'presence', interest: 'marginal', box: [140, 50, 30, 22], text: 'One of the gulls disappeared.' },
      buoy: { kind: 'location', interest: 'marginal', box: [42, 316, 74, 44], text: 'The buoy moved.' },
      roof: { kind: 'colour', interest: 'marginal', box: [46, 166, 32, 20], text: 'The roof of the middle house changed colour.' },
    },
    build(v, ch, rng, uid) {
      const is = (k) => v === 'b' && ch === k;
      const roofs = shuffle(['#9C4A3A', '#3E5C76', '#7A5C3A'], rng);
      const boatX = is('boat') ? 150 : 92;
      const buoy = is('buoy') ? [100, 344] : [58, 336];
      const stripe = is('stripes') ? '#2F5FB3' : '#B5423A';
      let s = `<defs><linearGradient id="sky${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCE8EE"/><stop offset="1" stop-color="#F4EDE2"/></linearGradient></defs>`;
      s += `<rect width="${W}" height="226" fill="url(#sky${uid})"/>${cloud(70, 44, 0.9)}${cloud(232, 32, 0.7)}`;
      s += `<path d="M94 80q6 -6 10 0q4 -6 10 0" fill="none" stroke="#3B4643" stroke-width="2" stroke-linecap="round"/>`;
      if (!is('gull')) s += `<path d="M146 62q5 -5 9 0q4 -5 9 0" fill="none" stroke="#3B4643" stroke-width="2" stroke-linecap="round"/>`;
      // Hill and houses.
      s += `<path d="M0 150Q70 140 160 226H0Z" fill="#B7C4A5"/>`;
      s += `<rect x="16" y="172" width="26" height="20" fill="#F4EEE3"/><path d="M13 173L29 160L45 173Z" fill="${roofs[0]}"/>`;
      s += `<rect x="50" y="182" width="24" height="18" fill="#F4EEE3"/><path d="M47 183L62 170L77 183Z" fill="${is('roof') ? '#D9A441' : roofs[1]}"/>`;
      s += `<rect x="84" y="196" width="22" height="16" fill="#F4EEE3"/><path d="M81 197L95 186L109 197Z" fill="${roofs[2]}"/>`;
      // Sea.
      s += `<rect y="224" width="${W}" height="176" fill="#7FA8B5"/>`;
      for (let i = 0; i < 9; i++) { const y = 244 + i * 17, x = (i * 53) % 260; s += `<path d="M${x} ${y}h${30 + (i % 3) * 10}" stroke="#A7C5CE" stroke-width="2" stroke-linecap="round"/>`; }
      // Lighthouse on rocks.
      s += `<ellipse cx="262" cy="236" rx="46" ry="12" fill="#6E7471"/><ellipse cx="290" cy="232" rx="22" ry="9" fill="#5E6461"/>`;
      s += `<path d="M248 232L254 118H270L276 232Z" fill="#F7F3EC"/><path d="M251 176L253 150H271L273 176Z" fill="${stripe}"/><path d="M249 222L250 200H274L275 222Z" fill="${stripe}"/><path d="M253 132L254 118H270L271 132Z" fill="${stripe}"/>`;
      s += `<rect x="252" y="104" width="20" height="14" fill="#F2C96B" stroke="#2B2F2E" stroke-width="2"/><path d="M248 104L262 92L276 104Z" fill="#2B2F2E"/>`;
      // Sailing boat.
      s += `<g transform="translate(${boatX} 0)"><path d="M0 286H86L74 304H12Z" fill="#3B4643"/><path d="M42 284V204" stroke="#3B4643" stroke-width="3"/><path d="M45 208L80 280H45Z" fill="#F4EFE6"/><path d="M39 216L8 280H39Z" fill="#E6DCCB"/><path d="M45 254H68" stroke="#C0533A" stroke-width="4"/></g>`;
      // Buoy.
      s += `<g transform="translate(${buoy[0]} ${buoy[1]})"><ellipse cx="0" cy="10" rx="13" ry="4" fill="#5F8E9B"/><path d="M-8 8L-4 -8H4L8 8Z" fill="#D2603A"/><rect x="-1.5" y="-16" width="3" height="9" fill="#3B4643"/></g>`;
      return s;
    },
  },

  kitchen: {
    name: 'A kitchen',
    changes: {
      kettle: { kind: 'colour', interest: 'central', box: [58, 222, 82, 74], text: 'The kettle changed colour.' },
      pear: { kind: 'presence', interest: 'central', box: [234, 236, 32, 46], text: 'The pear in the bowl disappeared.' },
      lid: { kind: 'colour', interest: 'marginal', box: [96, 46, 32, 18], text: 'The lid of one jar changed colour.' },
      jar: { kind: 'location', interest: 'marginal', box: [156, 112, 112, 54], text: 'A jar on the lower shelf moved along.' },
      whisk: { kind: 'presence', interest: 'marginal', box: [254, 188, 26, 56], text: 'The whisk on the rail disappeared.' },
    },
    build(v, ch, rng) {
      const is = (k) => v === 'b' && ch === k;
      const fills = shuffle(['#C9873E', '#F1EBDC', '#6E3B2E', '#E6C46A', '#5E7F5A'], rng);
      const jarX = is('jar') ? 220 : 162;
      let s = `<rect width="${W}" height="${H}" fill="#EEF0EC"/>`;
      // Tiled splashback.
      s += `<rect y="186" width="${W}" height="110" fill="#E1E8E5"/>`;
      for (let x = 0; x <= W; x += 32) s += `<path d="M${x} 186V296" stroke="#FFFFFF" stroke-width="2"/>`;
      for (let y = 186; y <= 296; y += 22) s += `<path d="M0 ${y}H${W}" stroke="#FFFFFF" stroke-width="2"/>`;
      // Upper shelf with five jars.
      s += `<rect x="24" y="96" width="272" height="8" rx="2" fill="#9B7653"/>`;
      [[34, 30, 40], [68, 26, 34], [100, 26, 44], [134, 30, 38], [172, 26, 30]].forEach(([x, w, hgt], i) => {
        s += `<rect x="${x}" y="${96 - hgt}" width="${w}" height="${hgt}" rx="5" fill="#FFFFFF" opacity=".7"/><rect x="${x + 3}" y="${96 - hgt * 0.7}" width="${w - 6}" height="${hgt * 0.7 - 3}" rx="3" fill="${fills[i]}"/>`;
        s += `<rect x="${x - 1}" y="${96 - hgt - 6}" width="${w + 2}" height="7" rx="2" fill="${i === 2 && is('lid') ? '#C0533A' : '#3B4643'}"/>`;
      });
      s += `<g fill="#F7F4EE" stroke="#D5CFC4" stroke-width="1.5"><ellipse cx="248" cy="92" rx="30" ry="4"/><ellipse cx="248" cy="86" rx="30" ry="4"/><ellipse cx="248" cy="80" rx="30" ry="4"/></g>`;
      // Lower shelf: a teapot and a jar.
      s += `<rect x="24" y="166" width="272" height="8" rx="2" fill="#9B7653"/>`;
      s += `<path d="M50 166q-6 -30 26 -30t26 30Z" fill="#5E7F5A"/><path d="M100 150q14 -2 16 -14" fill="none" stroke="#5E7F5A" stroke-width="5" stroke-linecap="round"/><path d="M52 146q-12 2 -10 14" fill="none" stroke="#5E7F5A" stroke-width="4"/><circle cx="76" cy="133" r="4" fill="#4A6747"/>`;
      s += `<rect x="${jarX}" y="124" width="40" height="42" rx="6" fill="#FFFFFF" opacity=".7"/><rect x="${jarX + 4}" y="136" width="32" height="27" rx="4" fill="#B5523B"/><rect x="${jarX - 1}" y="118" width="42" height="7" rx="2" fill="#3B4643"/>`;
      // Utensil rail.
      s += `<rect x="196" y="186" width="98" height="4" rx="2" fill="#8A9592"/>`;
      s += `<path d="M212 190V228" stroke="#6B5040" stroke-width="4" stroke-linecap="round"/><ellipse cx="212" cy="234" rx="7" ry="9" fill="#6B5040"/>`;
      s += `<path d="M238 190V230" stroke="#8A9592" stroke-width="3"/><path d="M230 230h16v10q-8 6 -16 0Z" fill="#8A9592"/>`;
      if (!is('whisk')) s += `<path d="M266 190V212" stroke="#3B4643" stroke-width="3"/><path d="M266 212q-10 14 0 28q10 -14 0 -28M266 212q-4 14 0 28q4 -14 0 -28" fill="none" stroke="#8A9592" stroke-width="1.8"/>`;
      // Counter and cupboards.
      s += `<rect y="296" width="${W}" height="104" fill="#E0D8CB"/><rect y="290" width="${W}" height="10" fill="#C9BFAF"/><path d="M106 310V400M214 310V400" stroke="#CFC5B5" stroke-width="2"/><g fill="#A89C8A"><rect x="92" y="330" width="4" height="22" rx="2"/><rect x="118" y="330" width="4" height="22" rx="2"/><rect x="226" y="330" width="4" height="22" rx="2"/></g>`;
      // Kettle.
      const kc = is('kettle') ? '#2C7A73' : '#B5423A';
      s += `<path d="M66 290q-4 -50 30 -56q34 6 30 56Z" fill="${kc}"/><path d="M76 238q20 -22 40 0" fill="none" stroke="#2B2F2E" stroke-width="5" stroke-linecap="round"/><path d="M124 262l14 -10" stroke="${kc}" stroke-width="7" stroke-linecap="round"/><rect x="88" y="228" width="16" height="6" rx="2" fill="#2B2F2E"/>`;
      // Fruit bowl.
      s += `<circle cx="204" cy="272" r="13" fill="#E08A2E"/><circle cx="226" cy="268" r="12" fill="#B5423A"/>`;
      if (!is('pear')) s += `<path d="M250 284q-14 -4 -10 -20q4 -10 6 -18q2 -6 6 0q2 8 6 18q4 16 -8 20Z" fill="#B9B649"/><path d="M252 246l3 -8" stroke="#6B5040" stroke-width="2" stroke-linecap="round"/>`;
      s += `<path d="M184 276H272q-4 18 -44 18t-44 -18Z" fill="#3E5C76"/>`;
      return s;
    },
  },

  street: {
    name: 'A street at dusk',
    changes: {
      car: { kind: 'colour', interest: 'central', box: [142, 290, 124, 58], text: 'The car changed colour.' },
      lamp: { kind: 'presence', interest: 'central', box: [52, 158, 52, 142], text: 'The street lamp disappeared.' },
      moon: { kind: 'location', interest: 'marginal', box: [180, 28, 88, 50], text: 'The moon moved across the sky.' },
      window: { kind: 'colour', interest: 'marginal', box: [204, 164, 14, 16], text: 'A window in the tall building lit up.' },
    },
    build(v, ch, rng, uid) {
      const is = (k) => v === 'b' && ch === k;
      const moon = is('moon') ? [196, 46] : [250, 58];
      let s = `<defs><linearGradient id="dusk${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34466B"/><stop offset=".75" stop-color="#8E7C9A"/><stop offset="1" stop-color="#D89C82"/></linearGradient></defs>`;
      s += `<rect width="${W}" height="${H}" fill="url(#dusk${uid})"/>`;
      s += [[30, 30], [92, 52], [140, 22], [300, 30], [170, 70], [60, 88]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#F3E9C8" opacity=".85"/>`).join('');
      s += `<circle cx="${moon[0]}" cy="${moon[1]}" r="14" fill="#F3E9C8"/><circle cx="${moon[0] + 5}" cy="${moon[1] - 3}" r="3" fill="#E4D8B4"/>`;
      // Buildings with windows; some lit at random.
      const blds = [[0, 140, 70, 166], [66, 112, 56, 194], [118, 160, 60, 146], [176, 126, 62, 180], [234, 150, 86, 156]];
      const cols = ['#2A3147', '#323B55', '#2D3650', '#283046', '#343E58'];
      blds.forEach(([x, y, w, hgt], b) => {
        s += `<rect x="${x}" y="${y}" width="${w}" height="${hgt}" fill="${cols[b]}"/>`;
        for (let yy = y + 14; yy < 280; yy += 26) for (let xx = x + 10; xx < x + w - 10; xx += 20) {
          const target = b === 3 && xx === x + 30 && yy === y + 40;
          let lit = rng() < 0.4;
          if (target) lit = is('window');
          s += `<rect x="${xx}" y="${yy}" width="10" height="12" fill="${lit ? '#F2C96B' : '#46506B'}"/>`;
        }
      });
      // Pavement and road.
      s += `<rect y="296" width="${W}" height="18" fill="#8C8F96"/><rect y="314" width="${W}" height="86" fill="#3A3F4A"/><path d="M10 360h40M90 360h40M170 360h40M250 360h40" stroke="#C9C3B0" stroke-width="3"/>`;
      // Street lamp.
      if (!is('lamp')) s += `<circle cx="80" cy="182" r="22" fill="#F2C96B" opacity=".25"/><rect x="66" y="180" width="4" height="118" fill="#20242E"/><path d="M68 182h14" stroke="#20242E" stroke-width="4"/><path d="M76 176h14l-3 10h-8Z" fill="#20242E"/><ellipse cx="83" cy="188" rx="5" ry="3" fill="#F7DC94"/>`;
      // Tree.
      s += `<rect x="290" y="250" width="8" height="50" fill="#20242E"/><circle cx="294" cy="238" r="22" fill="#25352E"/>`;
      // Car.
      const cc = is('car') ? '#E0B84A' : '#B5423A';
      s += `<path d="M150 330v-14q2 -8 12 -10l18 -16h44l20 16q12 2 14 10v14Z" fill="${cc}"/><path d="M184 294h18v14h-34ZM208 294h14l14 14h-28Z" fill="#B9C9D3"/><circle cx="174" cy="332" r="10" fill="#20242E"/><circle cx="174" cy="332" r="4" fill="#8C8F96"/><circle cx="238" cy="332" r="10" fill="#20242E"/><circle cx="238" cy="332" r="4" fill="#8C8F96"/><rect x="254" y="314" width="6" height="5" rx="1" fill="#F7DC94"/>`;
      return s;
    },
  },

  table: {
    name: 'A table set for tea',
    changes: {
      vase: { kind: 'colour', interest: 'central', box: [46, 186, 54, 94], text: 'The vase changed colour.' },
      cup: { kind: 'presence', interest: 'central', box: [214, 246, 80, 44], text: 'The teacup disappeared.' },
      picture: { kind: 'location', interest: 'marginal', box: [146, 34, 154, 82], text: 'The picture on the wall moved.' },
      napkin: { kind: 'colour', interest: 'marginal', box: [120, 318, 52, 34], text: 'The napkin changed colour.' },
      spoon: { kind: 'presence', interest: 'marginal', box: [190, 300, 44, 16], text: 'The spoon disappeared.' },
    },
    build(v, ch, rng) {
      const is = (k) => v === 'b' && ch === k;
      const bloom = shuffle(['#C0533A', '#D9A441', '#B05B8C', '#F2EDE4'], rng);
      const px = is('picture') ? 152 : 206;
      let s = `<rect width="${W}" height="${H}" fill="#EFE9E1"/><rect y="226" width="${W}" height="4" fill="#E1D8CC"/>`;
      // Pendant lamp and a small window.
      s += `<path d="M118 0V64" stroke="#3B4643" stroke-width="2"/><path d="M98 86q0 -22 20 -22t20 22Z" fill="#3B4643"/><ellipse cx="118" cy="88" rx="8" ry="3" fill="#F2C96B"/>`;
      s += `<rect x="24" y="52" width="56" height="84" rx="28" fill="#CFE2E8" stroke="#FFFFFF" stroke-width="5"/><path d="M52 54V136M26 100H78" stroke="#FFFFFF" stroke-width="3"/>`;
      // Picture.
      s += `<g transform="translate(${px} 40)"><rect width="88" height="70" fill="#F7F4EE" stroke="#3B4643" stroke-width="4"/><rect x="10" y="10" width="68" height="50" fill="#B9D6D2"/><circle cx="58" cy="26" r="7" fill="#F2EDE4"/><path d="M10 60L34 34L50 50L60 42L78 60Z" fill="#1F6F6B"/></g>`;
      // Table and cloth.
      s += `<rect y="250" width="${W}" height="150" fill="#E7DCCB"/>`;
      for (let x = 0; x < W; x += 28) s += `<rect x="${x}" y="250" width="14" height="150" fill="#DCCDB6" opacity=".55"/>`;
      for (let y = 262; y < H; y += 28) s += `<rect x="0" y="${y}" width="${W}" height="14" fill="#DCCDB6" opacity=".45"/>`;
      // Vase with flowers.
      s += `<path d="M73 248l-6 -40M73 248l4 -46M73 248l12 -38" stroke="#4F7D45" stroke-width="2.5"/>`;
      [[66, 204], [78, 196], [88, 208]].forEach(([x, y], i) => { s += `<g fill="${bloom[i]}"><circle cx="${x}" cy="${y - 5}" r="5.5"/><circle cx="${x - 5}" cy="${y + 1}" r="5.5"/><circle cx="${x + 5}" cy="${y + 1}" r="5.5"/><circle cx="${x}" cy="${y + 5}" r="5.5"/></g><circle cx="${x}" cy="${y}" r="3" fill="#E9B949"/>`; });
      s += `<path d="M60 234q-16 18 -8 38q4 6 21 6q17 0 21 -6q8 -20 -8 -38Z" fill="${is('vase') ? '#C98A2E' : '#2C5D7C'}"/><rect x="58" y="226" width="30" height="8" rx="3" fill="${is('vase') ? '#B07A1E' : '#244E68'}"/>`;
      // Teapot in the middle.
      s += `<path d="M120 286q-6 -44 36 -44t36 44Z" fill="#F4EFE6" stroke="#C9BFAF" stroke-width="2"/><path d="M190 262q16 -4 18 -18" fill="none" stroke="#C9BFAF" stroke-width="6" stroke-linecap="round"/><path d="M124 254q-14 0 -12 18" fill="none" stroke="#C9BFAF" stroke-width="5"/><circle cx="156" cy="238" r="5" fill="#C9BFAF"/><path d="M128 266h56" stroke="#2C7A73" stroke-width="4"/>`;
      // Teacup on saucer.
      if (!is('cup')) s += `<ellipse cx="252" cy="284" rx="38" ry="6" fill="#F7F4EE" stroke="#C9BFAF" stroke-width="2"/><path d="M230 252h44q-2 30 -22 30t-22 -30Z" fill="#F7F4EE" stroke="#C9BFAF" stroke-width="2"/><path d="M274 258q12 2 6 14q-4 4 -8 4" fill="none" stroke="#C9BFAF" stroke-width="3"/><path d="M234 258h36" stroke="#2C7A73" stroke-width="3"/>`;
      // Spoon.
      if (!is('spoon')) s += `<path d="M196 308h26" stroke="#9AA3A0" stroke-width="3" stroke-linecap="round"/><ellipse cx="226" cy="308" rx="6" ry="3.5" fill="#9AA3A0"/>`;
      // Napkin.
      s += `<path d="M124 348L146 320L168 348Z" fill="${is('napkin') ? '#5E7F5A' : '#C0533A'}"/><path d="M146 320V348" stroke="#FFFFFF" stroke-width="1.5" opacity=".5"/>`;
      // Bowl of lemons.
      s += `<ellipse cx="62" cy="330" rx="13" ry="10" fill="#E8C547"/><ellipse cx="84" cy="326" rx="13" ry="10" fill="#EBCB55"/><path d="M36 334H110q-4 22 -37 22t-37 -22Z" fill="#F7F4EE" stroke="#C9BFAF" stroke-width="2"/>`;
      return s;
    },
  },
};

function sceneSVG(scene, v, ch, seed, uid) {
  return scene.build(v, ch, seeded(seed), uid);
}

const ring = (box, pad = 6) => `<rect x="${box[0] - pad}" y="${box[1] - pad}" width="${box[2] + pad * 2}" height="${box[3] + pad * 2}" rx="10" fill="none" stroke="${C.teal}" stroke-width="3.5" stroke-dasharray="7 5"/>`;

function inBox([x, y], box) {
  // Pad the target so a near miss on a small object still counts, with a minimum target of about 44 units.
  let [bx, by, bw, bh] = box;
  const padX = Math.max(12, (44 - bw) / 2), padY = Math.max(12, (44 - bh) / 2);
  return x >= bx - padX && x <= bx + bw + padX && y >= by - padY && y <= by + bh + padY;
}

/** One search. Returns { found, t (seconds), misses }. */
async function search(api, scene, key, { blank, idx, total }) {
  const seed = Math.floor(Math.random() * 1e9);
  const A = sceneSVG(scene, 'a', key, seed, `a${idx}`), B = sceneSVG(scene, 'b', key, seed, `b${idx}`);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wrap = h('div', { class: 'card', style: 'overflow:hidden;display:flex;justify-content:center;padding:0;flex:1;min-height:300px' });
  wrap.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="display:block;width:100%;height:100%;max-height:62vh;touch-action:none" role="img" aria-label="${scene.name}. One thing keeps changing."><g data-f="a">${A}</g><g data-f="b" style="display:none">${B}</g><rect data-f="blank" width="${W}" height="${H}" fill="${reduce ? '#DADFDC' : '#BCC3C0'}" style="display:none"/></svg>`;
  const svg = wrap.firstElementChild;
  const layers = { a: svg.querySelector('[data-f="a"]'), b: svg.querySelector('[data-f="b"]'), blank: svg.querySelector('[data-f="blank"]') };
  const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
  const give = h('button', { class: 'btn ghost sm', type: 'button', style: 'align-self:center' }, 'I give up');
  api.show(h('div', { class: 'screen', style: 'gap:10px;animation:none' },
    h('div', { class: 'eyebrow teal', style: 'text-align:center' }, `${blank ? 'Scene' : 'Last scene'} ${idx + 1} of ${total}${blank ? '' : ' · no grey flashes'}`),
    h('div', { style: 'font-size:15px;color:var(--ink2);text-align:center' }, 'Tap the change as soon as you see it.'),
    wrap, fb, give));

  let found = 0, gaveUp = false, misses = 0, fbTimer;
  const toSvg = (e) => {
    const m = svg.getScreenCTM();
    if (!m) return [-1, -1];
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [p.x, p.y];
  };
  const onDown = (e) => {
    if (found || gaveUp) return;
    e.preventDefault();
    if (inBox(toSvg(e), scene.changes[key].box)) found = performance.now();
    else {
      misses++;
      fb.className = 'feedback bad'; fb.textContent = 'Not there. Keep looking.';
      clearTimeout(fbTimer); fbTimer = setTimeout(() => { fb.textContent = ''; }, 1100);
    }
  };
  const show = (f) => { for (const [k, el] of Object.entries(layers)) el.style.display = k === f ? '' : 'none'; };
  svg.addEventListener('pointerdown', onDown);
  give.onclick = () => { gaveUp = true; };
  let t0 = 0;
  try {
    t0 = await api.frame();
    const seq = blank ? [['a', IMG_MS], ['blank', BLANK_MS], ['b', IMG_MS], ['blank', BLANK_MS]] : [['a', IMG_MS], ['b', IMG_MS]];
    outer: while (performance.now() - t0 < TIMEOUT) {
      for (const [f, ms] of seq) {
        show(f);
        await api.wait(ms);
        if (found || gaveUp || performance.now() - t0 >= TIMEOUT) break outer;
      }
    }
  } finally {
    svg.removeEventListener('pointerdown', onDown);
    clearTimeout(fbTimer);
  }
  const ok = !!found;
  const t = ok ? (found - t0) / 1000 : TIMEOUT / 1000;

  // Reveal: the two versions side by side with the change ringed. No animation needed.
  const info = scene.changes[key];
  const thumb = (svgStr, cap) => `<div style="flex:1;min-width:0;text-align:center"><svg viewBox="0 0 ${W} ${H}" width="100%" style="border-radius:10px;border:1px solid var(--line)" aria-hidden="true">${svgStr}${ring(info.box)}</svg><div style="font-size:12px;color:var(--mute);margin-top:4px">${cap}</div></div>`;
  await api.screen({
    eyebrow: ok ? 'Found it' : gaveUp ? 'Here it was' : 'Time is up',
    title: ok ? `${t < 10 ? t.toFixed(1) : Math.round(t)} seconds` : info.text,
    body: ok ? `<p>${info.text}</p>` : '<p>Most people miss some of these. It is not a test of eyesight.</p>',
    figure: `<div style="display:flex;gap:10px">${thumb(sceneSVG(scene, 'a', key, seed, `ra${idx}`), 'Before')}${thumb(sceneSVG(scene, 'b', key, seed, `rb${idx}`), 'After')}</div>`,
    button: idx + 1 < total ? 'Next scene' : 'See my results',
  });
  return { found: ok, t: Math.round(t * 100) / 100, misses };
}

const fmtS = (v) => (v == null || !isFinite(v) ? '–' : `${v < 10 ? (Math.round(v * 10) / 10).toFixed(1) : Math.round(v)} s`);

export default {
  id: 'change-blindness',
  title: 'Change blindness',
  category: 'perception',
  minutes: 3,
  blind: false,
  oneShot: false,
  hook: 'One thing in the picture keeps changing. Can you see what?',
  intro: `<p>You will see six pictures. Each one flickers between two versions with a brief grey flash in between, and <b>one thing differs</b> between the versions: something changes colour, moves, or disappears.</p>
    <p>Tap the change as soon as you spot it. If you tap the wrong place, just keep looking. Each picture stops after 40 seconds.</p>
    <p style="font-size:14px;color:var(--mute)">The picture flickers about three times a second. If flicker bothers you, this one is best skipped.</p>`,
  finding: {
    summary: `<p>In 1997 Ronald Rensink, Kevin O'Regan and James Clark showed people photographs that alternated with a near copy, each shown for 240 ms with an 80 ms grey blank between them. The changes were large, such as a building vanishing or a colour switching, yet people often needed many cycles to find them.</p>
      <p>Changes to things people had named as the centre of interest took <b>4.7 seconds</b> on average. Changes to marginal things took <b>10.9 seconds</b>. With the grey blanks removed, the same changes were found in under a second, because the change itself catches the eye as a flicker of motion.</p>
      <p>The conclusion was striking: we do not hold a detailed picture of the scene in mind. We see a change only when attention happens to be on the right object at the right moment. The same year Daniel Simons and Daniel Levin showed this in real life, when people giving directions often failed to notice that the stranger they were talking to had been swapped for someone else.</p>`,
  },
  replication: {
    status: 'replicated',
    text: `<p>Change blindness is one of the most reliable findings in visual attention. It appears with flicker, with eye movements and blinks, with "mud splashes" that leave the change itself in view, during film cuts and in face-to-face encounters, and the central versus marginal difference is robust too.</p>
      <p>What it means has been refined: Simons and Rensink argued in 2005 that change blindness shows we do not compare scenes in detail, not that we store nothing at all. People sometimes keep information about a changed item that they cannot report, and experts notice more changes in their own field.</p>`,
  },
  sources: [
    { text: "Rensink, R. A., O'Regan, J. K., & Clark, J. J. (1997). To see or not to see: The need for attention to perceive changes in scenes. Psychological Science, 8(5), 368–373.", url: 'https://doi.org/10.1111/j.1467-9280.1997.tb00427.x' },
    { text: 'Simons, D. J., & Levin, D. T. (1997). Change blindness. Trends in Cognitive Sciences, 1(7), 261–267.', url: 'https://doi.org/10.1016/S1364-6613(97)01080-2' },
    { text: 'Simons, D. J., & Rensink, R. A. (2005). Change blindness: Past, present, and future. Trends in Cognitive Sciences, 9(1), 16–20.', url: 'https://doi.org/10.1016/j.tics.2004.11.006' },
  ],
  metric: {
    key: 'median', label: 'Time to spot a change', short: 'Change blindness', unit: 'seconds with flicker, lower is faster', better: 'down',
    fmt: fmtS, axisFmt: (v) => `${Math.round(v)} s`,
    note: 'Your median search time across the flickering scenes. It depends heavily on which changes you happen to get, so expect it to jump around. Knowing the trick helps a little: people learn to scan systematically.',
  },
  art: `<svg viewBox="0 0 320 150" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6"><rect x="40" y="28" width="104" height="94" rx="8"/><rect x="176" y="28" width="104" height="94" rx="8"/></g><g fill="currentColor"><circle cx="72" cy="62" r="11"/><rect x="92" y="78" width="34" height="30" rx="3" opacity=".35"/><path d="M52 112l18 -22l14 14l10 -8l14 16z" opacity=".6"/><circle cx="208" cy="62" r="11" opacity=".35"/><rect x="228" y="78" width="34" height="30" rx="3" opacity=".35"/><path d="M188 112l18 -22l14 14l10 -8l14 16z" opacity=".6"/></g><circle cx="208" cy="62" r="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 4"/></svg>`,

  async run(api) {
    const used = new Set(api.used());
    const order = shuffle(Object.keys(SCENES));
    // Five flickering scenes, mixing central and marginal changes, then one without blanks.
    const nCentral = Math.random() < 0.5 ? 3 : 2;
    const wants = shuffle([...Array(nCentral).fill('central'), ...Array(5 - nCentral).fill('marginal')]);
    const plan = order.map((sid, i) => {
      const changes = Object.entries(SCENES[sid].changes);
      const want = i < 5 ? wants[i] : null;
      let pool = changes.filter(([k, c]) => (!want || c.interest === want) && !used.has(`${sid}:${k}`));
      if (!pool.length) pool = changes.filter(([, c]) => !want || c.interest === want);
      const [key] = pool[Math.floor(Math.random() * pool.length)];
      return { sid, key, blank: i < 5 };
    });
    await api.screen({ eyebrow: 'How it works', title: 'Keep your eyes moving', body: '<p>Watch the whole picture. When you see what is changing, tap right on it. The first five pictures flicker with grey flashes. The last one is a little different.</p>', button: 'Show the first picture' });
    const out = [];
    for (let i = 0; i < plan.length; i++) {
      api.progress(i / plan.length);
      const p = plan[i];
      if (!p.blank) await api.screen({ eyebrow: 'One more', title: 'Now without the grey flashes', body: '<p>Same task, but this picture switches straight from one version to the other.</p>', button: 'Show it' });
      const r = await search(api, SCENES[p.sid], p.key, { blank: p.blank, idx: i, total: plan.length });
      const c = SCENES[p.sid].changes[p.key];
      out.push({ s: p.sid, c: p.key, i: c.interest, k: c.kind, b: p.blank ? 1 : 0, f: r.found ? 1 : 0, t: r.t, m: r.misses });
    }
    api.markUsed(plan.map((p) => `${p.sid}:${p.key}`));
    api.progress(1);
    const fl = out.filter((t) => t.b);
    const medOf = (a) => (a.length ? median(a.map((t) => t.t)) : null);
    const ctrl = out.find((t) => !t.b);
    return {
      metrics: { median: medOf(fl) },
      data: { trials: out, central: medOf(fl.filter((t) => t.i === 'central')), marginal: medOf(fl.filter((t) => t.i === 'marginal')), control: ctrl ? ctrl.t : null, controlFound: ctrl ? ctrl.f : 0, found: fl.filter((t) => t.f).length, n: fl.length },
    };
  },

  report(run, runs) {
    const d = run.data, med = run.metrics.median;
    // Rows: you versus Rensink et al. (1997) for central, marginal and no-blank changes.
    const rows = [
      { label: 'Central', you: d.central, them: 4.7 },
      { label: 'Marginal', you: d.marginal, them: 10.9 },
      { label: 'No flicker', you: d.control, them: 0.9 },
    ];
    const maxV = Math.max(12, ...rows.map((r) => r.you ?? 0));
    const top = maxV > 30 ? 40 : maxV > 20 ? 30 : maxV > 12 ? 20 : 12;
    const L = 86, R = 316, X = (v) => L + (Math.min(v, top) / top) * (R - L);
    const tx = (x, y, s, o = '') => `<text x="${x.toFixed(1)}" y="${y}" font-size="${o.includes('b') ? 12 : 11}" fill="${o.includes('i') ? C.ink2 : C.mute}" font-family="Outfit, sans-serif"${o.includes('e') ? ' text-anchor="end"' : o.includes('m') ? ' text-anchor="middle"' : ''}>${s}</text>`;
    let fig = `<svg viewBox="0 0 330 150" width="330" height="150" role="img" aria-label="Seconds to find changes: yours compared with Rensink and colleagues' volunteers">`;
    for (let v = 0; v <= top; v += top / 4) fig += `<line x1="${X(v).toFixed(1)}" x2="${X(v).toFixed(1)}" y1="14" y2="118" stroke="${C.grid}"/>${tx(X(v), 134, `${v} s`, 'm')}`;
    rows.forEach((r, i) => {
      const y = 30 + i * 36;
      fig += tx(L - 12, y + 4, r.label, 'eib');
      fig += `<line x1="${L}" x2="${R}" y1="${y}" y2="${y}" stroke="${C.line}"/>`;
      fig += `<circle cx="${X(r.them).toFixed(1)}" cy="${y}" r="6" fill="#fff" stroke="${C.faint}" stroke-width="2"/>`;
      if (r.you != null) fig += `<circle cx="${X(r.you).toFixed(1)}" cy="${y}" r="6.5" fill="${C.teal}"/>`;
    });
    fig += '</svg>';
    const ctrlOk = d.control != null && d.controlFound;
    const ratio = ctrlOk && d.control > 0 ? med / d.control : null;
    const showed = med != null && (ctrlOk ? med >= 2 && med >= 2 * d.control : med >= 3);
    const prev = runs.filter((r) => r !== run && !r.practice && r.metrics?.median != null);
    let verdict;
    if (med == null) verdict = 'Not enough scenes were completed to give a result.';
    else if (showed) verdict = `With the grey flashes, your median search took ${fmtS(med)}${ctrlOk ? `, but without them you found the change in ${fmtS(d.control)}` : ''}. The change was in plain view the whole time: the flashes simply hid the flicker of motion that normally pulls your attention to it, exactly as Rensink and colleagues found.`;
    else verdict = `You were quick: a median of ${fmtS(med)} with the flashes${ctrlOk ? ` against ${fmtS(d.control)} without` : ''}. Some people scan very efficiently, and it varies a lot with which changes come up. Most people take several seconds, and far longer for marginal details.`;
    if (med != null && d.central != null && d.marginal != null) verdict += d.marginal > d.central ? ` As in the original, changes to background details took you longer (${fmtS(d.marginal)}) than changes to the main objects (${fmtS(d.central)}).` : ` Unusually, background details did not take you longer than the main objects this time (${fmtS(d.marginal)} against ${fmtS(d.central)}).`;
    return {
      headline: `<div class="headline-num">${fmtS(med).replace(' s', '')}<small>seconds, median, with flicker</small></div>`,
      figure: `${fig}<div class="legend"><span><i style="background:${C.teal}"></i>You</span><span><i style="background:#fff;border:1.5px solid ${C.faint}"></i>Rensink et al. (1997), average</span></div>`,
      verdict,
      kv: [
        ['Found with flicker', `${d.found} of ${d.n}`],
        ...(ratio != null && isFinite(ratio) ? [['Slower with the flashes', `${ratio < 10 ? ratio.toFixed(1) : Math.round(ratio)} times`]] : []),
        ['Wrong taps', `${d.trials.reduce((s, t) => s + t.m, 0)}`],
        ...(prev.length ? [['Your median before', fmtS(median(prev.map((r) => r.metrics.median)))]] : []),
      ],
      note: 'Scenes you did not solve count as 40 seconds. With five scenes, one hard change can move your median a lot, so treat it as a rough reading.',
      showed,
      summary: med == null ? 'Not enough scenes' : `${fmtS(med)} with flicker${ctrlOk ? `, ${fmtS(d.control)} without` : ''}`,
    };
  },
};
