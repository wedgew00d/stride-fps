// model/foley.mjs
var HZ = 48e3;
var types = ["shot", "raise", "lower", "reload", "magOut", "pouch", "magIn", "rack", "release", "swap", "equip", "plate", "steel", "dust"];
var tau = 2 * Math.PI;
var frames = (t) => Math.round(HZ * t);
var peaks = {
  shot: 0.89,
  raise: 0.209,
  lower: 0.152,
  reload: 0.238,
  magOut: 0.379,
  pouch: 0.241,
  magIn: 0.552,
  rack: 0.454,
  release: 0.506,
  swap: 0.324,
  equip: 0.383,
  plate: 0.43,
  steel: 0.249,
  dust: 0.151
};
var len = {
  shot: 0.866,
  raise: 0.156,
  lower: 0.19,
  reload: 0.271,
  magOut: 0.267,
  pouch: 0.206,
  magIn: 0.238,
  rack: 0.219,
  release: 0.239,
  swap: 0.208,
  equip: 0.25,
  plate: 0.52,
  steel: 0.358,
  dust: 0.323
};
var keyOf = ({ type, slot = 0, variant = 0 }) => type + "/" + slot + "/" + (type === "shot" ? variant % 4 : 0);
function renderVoice({ type, slot = 0, variant = 0 }) {
  if (!types.includes(type)) throw Error(type);
  const shot = type === "shot", p = !!slot;
  let seed = 721 + Math.imul(variant % 4 * +shot, 41137) + 7821 * slot + 19 * types.indexOf(type) >>> 0;
  function rand() {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
    return seed / 4294967296;
  }
  const n = frames(len[type]), left = new Float32Array(n), right = new Float32Array(n);
  const k = (p ? 1.19 : 0.96) * (0.985 + 0.039 * rand());
  function grain(at, attack, tail, lo, hi, gain2, pan = 0, texture = 0) {
    const a = 1 - Math.exp(-tau * hi / HZ), b = 1 - Math.exp(-tau * lo / HZ);
    const offset = frames(at), end = Math.min(n, offset + frames(attack + tail * 7));
    const decay = Math.exp(-1 / (HZ * tail)), rise = Math.exp(-1 / (HZ * attack));
    let l = 0, h = 0, en = 1, inn = 1, ripple = 0.7;
    const norm = gain2 * Math.sqrt(HZ / Math.max(80, hi - lo)) * 0.955;
    const L = norm * Math.sqrt(1 - pan), R = norm * Math.sqrt(1 + pan);
    for (let i = offset; i < end; i++) {
      h += a * (rand() * 2 - 1 - h);
      l += b * (h - l);
      if (!(i % 131)) ripple = rand() * 1.5 + 0.22;
      const x = (h - l) * (1 - inn) * en * (1 + texture * (ripple - 1));
      left[i] += x * L;
      right[i] += x * R;
      inn *= rise;
      en *= decay;
    }
  }
  function mode(at, freq, decay, gain2, pan = 0, bend = 0) {
    const offset = frames(at), end = Math.min(n, offset + frames(decay * 6));
    const L = gain2 * Math.sqrt(1 - pan), R = gain2 * Math.sqrt(1 + pan);
    let amp = 1, phi = 0, detune = bend * tau / HZ;
    const f = freq * tau / HZ, d = Math.exp(-1 / (HZ * decay)), r = Math.exp(-4.8 / (HZ * decay));
    for (let i = offset; i < end; i++) {
      phi += f + detune;
      const x = Math.sin(phi) * amp;
      left[i] += x * L;
      right[i] += x * R;
      amp *= d;
      detune *= r;
    }
  }
  function click(at, mass, gain2, pan = 0, metal = 1) {
    const f = k / mass;
    grain(at, 12e-5, 22e-4, 1270 * f, 12200, gain2 * 0.82, pan);
    grain(at + 1e-3, 4e-4, 7e-3 * mass, 137 * f, 1700 * f, gain2 * 0.69, pan);
    mode(at, 297 * f, 0.013 * mass, gain2 * 0.73, pan, 232 * f);
    mode(at, 679 * f, 8e-3 * mass, gain2 * 0.31, pan, 240 * f);
    for (const [hz, t, g] of [[1728, 0.021, 0.145], [2437, 0.012, 0.11], [4683, 9e-3, 0.087], [6744, 0.015, 0.048]])
      mode(at + 7e-4, hz * f, t * mass * 1.47, gain2 * g * metal * 1.33, pan);
  }
  function fabric(at, t, gain2, pan = 0) {
    grain(at, t * 0.35, t * 0.55, 94, 868, gain2, pan, 0.37);
    grain(at + 7e-3, t * 0.46, t * 0.52, 1100, 6100, gain2 * 0.41, pan, 0.53);
    grain(at + t * 0.23, 4e-3, 0.014, 470, 1560, gain2 * 0.35, pan);
  }
  function spring(at, t, gain2, pan) {
    grain(at, 3e-3, t * 0.39, 511, 4890, gain2, pan, 0.72);
    for (let j = 0; j < 8; j++) click(at + t * (j / 8 + 0.024 * rand()), 0.69 + 0.32 * rand(), gain2 * (0.11 + 0.19 * rand()), pan, 0.6);
  }
  function ring(at, base, gain2, pan) {
    grain(at, 5e-5, 2e-3, 1810, 15100, gain2 * 0.88, pan);
    for (const [f, q, l] of [[1, 0.048, 0.74], [1.72, 0.053, 0.38], [2.47, 0.033, 0.25], [3.13, 0.022, 0.27]]) {
      mode(at, base * f, q, gain2 * l, pan);
    }
  }
  if (shot) {
    const r = 0.97 + rand() * 0.066;
    grain(0, 55e-6, 32e-4, 1550, 14800, p ? 1.21 : 1.08);
    grain(0, 155e-6, p ? 0.014 : 0.018, 350, 7600, p ? 0.765 : 0.595);
    grain(1e-3, 5e-4, p ? 0.025 : 0.034, 170, p ? 3910 : 2650, 0.78);
    grain(2e-3, 8e-4, p ? 0.031 : 0.051, 69, p ? 670 : 432, p ? 0.51 : 0.845);
    mode(1e-4, (p ? 126 : 85) * r, 0.027, 0.928, 0, p ? 256 : 155);
    mode(21e-4, (p ? 74 : 53) * r, p ? 0.036 : 0.054, p ? 0.77 : 1.16, 0, p ? 110 : 71);
    mode(5e-4, (p ? 332 : 243) * r, 0.012, 0.46, 0, p ? 331 : 192);
    grain(4e-3, 18e-5, 65e-4, 2120, 12400, 0.67, 0.11);
    click(1e-3, 0.94, 0.451, 0.13, 1.1);
    click(0.018 + 2e-3 * rand(), p ? 0.78 : 1.05, 0.39, 0.27, 1.38);
    spring(0.025, p ? 0.048 : 0.03, 0.166, 0.21);
    click(p ? 0.075 : 0.062, p ? 0.88 : 1.12, p ? 0.51 : 0.43, 0.18, 1.4);
    click(p ? 0.085 : 0.069, 0.67, 0.138, 0.08);
    for (const [t, pan, level2] of [[0.019, -0.63, 0.202], [0.031, 0.7, 0.225], [0.067, -0.56, 0.119], [0.091, 0.39, 0.081], [0.145, -0.33, 0.061], [0.21, 0.56, 0.047]]) {
      grain(t + 3e-3 * rand(), 1e-3, 0.021, 148, 3900, level2, pan);
      grain(t + 3e-3, 1e-3, 0.034, 65, 710, level2 * 0.92, pan);
    }
    for (const pan of [-0.82, 0.82]) {
      grain(0.028, 0.023, p ? 0.103 : 0.135, 154, 1850, 0.159, pan);
      grain(0.048, 0.023, p ? 0.096 : 0.138, 61, 437, 0.129, pan);
    }
    grain(0.154, 8e-3, 0.098, 177, 1690, 0.083, -0.66, 0.24);
    grain(0.178, 0.012, 0.081, 225, 2121, 0.066, 0.77, 0.24);
    grain(0.321, 0.028, 0.11, 136, 1190, 0.039, 0.17, 0.39);
    const at = 0.39 + rand() * 0.093, base = (p ? 3750 : 2835) * r;
    ring(at, base, 0.032, 0.77);
    ring(at + 0.086, base * 1.026, 0.017, 0.81);
    ring(at + 0.134, base * 0.93, 9e-3, 0.76);
  } else if (type === "magOut") {
    click(0, 0.67, 0.44, -0.17, 1.53);
    click(0.016, 1.19, 0.53, -0.24);
    spring(0.021, p ? 0.056 : 0.081, 0.292, -0.24);
    click(p ? 0.079 : 0.1, 0.95, 0.275, -0.42);
    mode(0.025, 1038 * k, 0.031, 0.122, -0.19, 412);
    fabric(0.051, 0.102, 0.198, -0.56);
  } else if (type === "magIn") {
    click(0, 1.65, 0.91, -0.12, 0.81);
    grain(1e-4, 3e-4, 0.021, 68, 806, 0.63, -0.052);
    mode(0, p ? 131 : 97, 0.029, 0.703, 0, 89);
    click(0.011, 0.86, 0.59, -0.13, 1.65);
    click(0.029, 0.71, 0.46, 0.15, 1.9);
    mode(0.031, 1384 * k, 0.041, 0.073, -0.24);
    mode(1e-3, 782 * k, 0.038, 0.138, -0.22);
    grain(0.034, 3e-3, 0.015, 607, 4822, 0.149, 0.19, 0.5);
    fabric(0.022, 0.046, 0.198, -0.31);
  } else if (type === "release" || type === "rack") {
    const dry = type === "release", t = dry ? 0.044 : p ? 0.059 : 0.069;
    click(0, dry ? 0.58 : 1.11, 0.56, 0.13, 1.5);
    spring(5e-3, t - 6e-3, 0.437, 0.18);
    click(t, 1.21, dry ? 0.92 : 0.761, 0.13, 1.42);
    click(t + 0.012, 0.72, 0.353, 0.07, 1.48);
    mode(t, 156 * k, 0.028, 0.412, 0.13, 191);
    mode(t + 5e-3, 1886 * k, 0.043, 0.154, 0.18);
    mode(t, 698 * k, 0.034, 0.16, 0.07);
    fabric(t, 0.047, 0.21, -0.23);
  } else if (type === "pouch") {
    fabric(0, 0.048, 0.62, -0.62);
    spring(0.018, 0.08, 0.18, -0.43);
    click(0.042, 0.58, 0.2, -0.53, 0.5);
    click(0.067, 1.15, 0.34, -0.38, 0.57);
  } else if (type === "raise" || type === "lower" || type === "reload" || type === "swap" || type === "equip") {
    const up = type === "raise" || type === "equip", big = type === "swap" || type === "equip";
    const pan = up ? 0.23 : -0.29;
    fabric(0, big ? 0.082 : 0.056, 0.56, pan);
    grain(4e-3, 0.019, big ? 0.037 : 0.026, 46, 422, 0.411, pan);
    click(0.011, 1.42, 0.12, pan, 0.26);
    click(up ? big ? 0.135 : 0.073 : 0.052, big ? 1.29 : 0.92, up ? 0.454 : 0.218, pan, 0.51);
    click(up ? big ? 0.151 : 0.086 : 0.074, 0.72, up ? 0.244 : 0.12, -pan, 1.22);
    if (type === "reload") {
      fabric(0.056, 0.111, 0.413, -0.34);
      click(0.157, 1.12, 0.31, -0.46, 0.741);
    }
  } else if (type === "plate" || type === "steel") {
    const plate = type === "plate";
    grain(1e-3, 2e-4, 0.019, 987, 8721, 0.8, -0.1);
    for (const f of [761, 1268, 2310, 3465, 5077]) mode(1e-3, f * (plate ? 1 : 0.74), 0.121 - f * 17e-6, 311 / f, 0.09);
    click(0.012, 1.21, 0.29, 0.19);
    grain(0.03, 4e-3, 0.083, 659, 3290, 0.092, -0.22);
  } else {
    grain(0, 72e-5, 0.041, 158, 3790, 0.52, 0.11, 0.65);
    for (let j = 0; j < 14; j++) grain(rand() * 0.155, 4e-4, 6e-3, 729, 9304, rand() * 0.247, rand() - 0.5);
  }
  let peak = 0;
  for (const channel of [left, right]) {
    let dc = 0, prior = 0;
    for (let i = 0; i < n; i++) {
      dc += 286e-5 * (channel[i] - dc);
      prior += 0.75 * (channel[i] - dc - prior);
      const x = prior * (shot ? 1.06 : 0.89);
      const y = x / Math.sqrt(1 + x * x) * Math.min(1, (n - i) / 588);
      channel[i] = y;
      peak = Math.max(peak, Math.abs(y));
    }
  }
  const gain = peaks[type] / Math.max(1e-3, peak);
  for (let i = 0; i < n; i++) {
    left[i] *= gain;
    right[i] *= gain;
  }
  return [left, right];
}
function ceiling(x) {
  const a = Math.abs(x);
  return a < 0.458 ? x : Math.sign(x) * (0.458 + 0.163 * Math.tanh((a - 0.458) / 0.163));
}
function level(volume) {
  return Math.min(1, Math.max(0, volume)) * 0.679;
}
function playback(cue) {
  return cue.type === "shot" ? 1 : 1 + ((cue.variant || 0) * 17 % 9 - 4) * 5e-3;
}

// model/player.mjs
function createPlayer() {
  const memory = /* @__PURE__ */ new Map(), bank = /* @__PURE__ */ new Map(), voices = /* @__PURE__ */ new Set();
  let audio, master, shaper, lastTick = -999, lastTime = 0, lastSpeed, started = 0, stolen = 0, peak = 0, worker;
  if (typeof Worker !== "undefined") {
    try {
      const url = URL.createObjectURL(new Blob(['(()=>{var E=["shot","raise","lower","reload","magOut","pouch","magIn","rack","release","swap","equip","plate","steel","dust"],z=2*Math.PI,F=s=>Math.round(48e3*s),W={shot:.89,raise:.209,lower:.152,reload:.238,magOut:.379,pouch:.241,magIn:.552,rack:.454,release:.506,swap:.324,equip:.383,plate:.43,steel:.249,dust:.151},X={shot:.866,raise:.156,lower:.19,reload:.271,magOut:.267,pouch:.206,magIn:.238,rack:.219,release:.239,swap:.208,equip:.25,plate:.52,steel:.358,dust:.323},Q=({type:s,slot:x=0,variant:M=0})=>s+"/"+x+"/"+(s==="shot"?M%4:0);function S({type:s,slot:x=0,variant:M=0}){if(!E.includes(s))throw Error(s);let q=s==="shot",n=!!x,w=721+Math.imul(M%4*+q,41137)+7821*x+19*E.indexOf(s)>>>0;function i(){return w=Math.imul(1664525,w)+1013904223>>>0,w/4294967296}let d=F(X[s]),Z=new Float32Array(d),g=new Float32Array(d),m=(n?1.19:.96)*(.985+.039*i());function a(o,t,e,r,f,l,u=0,b=0){let O=1-Math.exp(-z*f/48e3),C=1-Math.exp(-z*r/48e3),I=F(o),R=Math.min(d,I+F(t+e*7)),V=Math.exp(-1/(48e3*e)),D=Math.exp(-1/(48e3*t)),v=0,H=0,p=1,j=1,J=.7,K=l*Math.sqrt(48e3/Math.max(80,f-r))*.955,T=K*Math.sqrt(1-u),U=K*Math.sqrt(1+u);for(let A=I;A<R;A++){H+=O*(i()*2-1-H),v+=C*(H-v),A%131||(J=i()*1.5+.22);let N=(H-v)*(1-j)*p*(1+b*(J-1));Z[A]+=N*T,g[A]+=N*U,j*=D,p*=V}}function h(o,t,e,r,f=0,l=0){let u=F(o),b=Math.min(d,u+F(e*6)),O=r*Math.sqrt(1-f),C=r*Math.sqrt(1+f),I=1,R=0,V=l*z/48e3,D=t*z/48e3,v=Math.exp(-1/(48e3*e)),H=Math.exp(-4.8/(48e3*e));for(let p=u;p<b;p++){R+=D+V;let j=Math.sin(R)*I;Z[p]+=j*O,g[p]+=j*C,I*=v,V*=H}}function c(o,t,e,r=0,f=1){let l=m/t;a(o,12e-5,.0022,1270*l,12200,e*.82,r),a(o+.001,4e-4,.007*t,137*l,1700*l,e*.69,r),h(o,297*l,.013*t,e*.73,r,232*l),h(o,679*l,.008*t,e*.31,r,240*l);for(let[u,b,O]of[[1728,.021,.145],[2437,.012,.11],[4683,.009,.087],[6744,.015,.048]])h(o+7e-4,u*l,b*t*1.47,e*O*f*1.33,r)}function k(o,t,e,r=0){a(o,t*.35,t*.55,94,868,e,r,.37),a(o+.007,t*.46,t*.52,1100,6100,e*.41,r,.53),a(o+t*.23,.004,.014,470,1560,e*.35,r)}function L(o,t,e,r){a(o,.003,t*.39,511,4890,e,r,.72);for(let f=0;f<8;f++)c(o+t*(f/8+.024*i()),.69+.32*i(),e*(.11+.19*i()),r,.6)}function P(o,t,e,r){a(o,5e-5,.002,1810,15100,e*.88,r);for(let[f,l,u]of[[1,.048,.74],[1.72,.053,.38],[2.47,.033,.25],[3.13,.022,.27]])h(o,t*f,l,e*u,r)}if(q){let o=.97+i()*.066;a(0,55e-6,.0032,1550,14800,n?1.21:1.08),a(0,155e-6,n?.014:.018,350,7600,n?.765:.595),a(.001,5e-4,n?.025:.034,170,n?3910:2650,.78),a(.002,8e-4,n?.031:.051,69,n?670:432,n?.51:.845),h(1e-4,(n?126:85)*o,.027,.928,0,n?256:155),h(.0021,(n?74:53)*o,n?.036:.054,n?.77:1.16,0,n?110:71),h(5e-4,(n?332:243)*o,.012,.46,0,n?331:192),a(.004,18e-5,.0065,2120,12400,.67,.11),c(.001,.94,.451,.13,1.1),c(.018+.002*i(),n?.78:1.05,.39,.27,1.38),L(.025,n?.048:.03,.166,.21),c(n?.075:.062,n?.88:1.12,n?.51:.43,.18,1.4),c(n?.085:.069,.67,.138,.08);for(let[r,f,l]of[[.019,-.63,.202],[.031,.7,.225],[.067,-.56,.119],[.091,.39,.081],[.145,-.33,.061],[.21,.56,.047]])a(r+.003*i(),.001,.021,148,3900,l,f),a(r+.003,.001,.034,65,710,l*.92,f);for(let r of[-.82,.82])a(.028,.023,n?.103:.135,154,1850,.159,r),a(.048,.023,n?.096:.138,61,437,.129,r);a(.154,.008,.098,177,1690,.083,-.66,.24),a(.178,.012,.081,225,2121,.066,.77,.24),a(.321,.028,.11,136,1190,.039,.17,.39);let t=.39+i()*.093,e=(n?3750:2835)*o;P(t,e,.032,.77),P(t+.086,e*1.026,.017,.81),P(t+.134,e*.93,.009,.76)}else if(s==="magOut")c(0,.67,.44,-.17,1.53),c(.016,1.19,.53,-.24),L(.021,n?.056:.081,.292,-.24),c(n?.079:.1,.95,.275,-.42),h(.025,1038*m,.031,.122,-.19,412),k(.051,.102,.198,-.56);else if(s==="magIn")c(0,1.65,.91,-.12,.81),a(1e-4,3e-4,.021,68,806,.63,-.052),h(0,n?131:97,.029,.703,0,89),c(.011,.86,.59,-.13,1.65),c(.029,.71,.46,.15,1.9),h(.031,1384*m,.041,.073,-.24),h(.001,782*m,.038,.138,-.22),a(.034,.003,.015,607,4822,.149,.19,.5),k(.022,.046,.198,-.31);else if(s==="release"||s==="rack"){let o=s==="release",t=o?.044:n?.059:.069;c(0,o?.58:1.11,.56,.13,1.5),L(.005,t-.006,.437,.18),c(t,1.21,o?.92:.761,.13,1.42),c(t+.012,.72,.353,.07,1.48),h(t,156*m,.028,.412,.13,191),h(t+.005,1886*m,.043,.154,.18),h(t,698*m,.034,.16,.07),k(t,.047,.21,-.23)}else if(s==="pouch")k(0,.048,.62,-.62),L(.018,.08,.18,-.43),c(.042,.58,.2,-.53,.5),c(.067,1.15,.34,-.38,.57);else if(s==="raise"||s==="lower"||s==="reload"||s==="swap"||s==="equip"){let o=s==="raise"||s==="equip",t=s==="swap"||s==="equip",e=o?.23:-.29;k(0,t?.082:.056,.56,e),a(.004,.019,t?.037:.026,46,422,.411,e),c(.011,1.42,.12,e,.26),c(o?t?.135:.073:.052,t?1.29:.92,o?.454:.218,e,.51),c(o?t?.151:.086:.074,.72,o?.244:.12,-e,1.22),s==="reload"&&(k(.056,.111,.413,-.34),c(.157,1.12,.31,-.46,.741))}else if(s==="plate"||s==="steel"){let o=s==="plate";a(.001,2e-4,.019,987,8721,.8,-.1);for(let t of[761,1268,2310,3465,5077])h(.001,t*(o?1:.74),.121-t*17e-6,311/t,.09);c(.012,1.21,.29,.19),a(.03,.004,.083,659,3290,.092,-.22)}else{a(0,72e-5,.041,158,3790,.52,.11,.65);for(let o=0;o<14;o++)a(i()*.155,4e-4,.006,729,9304,i()*.247,i()-.5)}let B=0;for(let o of[Z,g]){let t=0,e=0;for(let r=0;r<d;r++){t+=.00286*(o[r]-t),e+=.75*(o[r]-t-e);let f=e*(q?1.06:.89),l=f/Math.sqrt(1+f*f)*Math.min(1,(d-r)/588);o[r]=l,B=Math.max(B,Math.abs(l))}}let G=W[s]/Math.max(.001,B);for(let o=0;o<d;o++)Z[o]*=G,g[o]*=G;return[Z,g]}for(let s of E)for(let x of[0,1])for(let M=0;M<(s==="shot"?4:1);M++){let q={type:s,slot:x,variant:M},n=Q(q),w=S(q);postMessage({key:n,pcm:w},w.map(i=>i.buffer))}close();})();\n'], { type: "text/javascript" }));
      worker = new Worker(url);
      URL.revokeObjectURL(url);
      worker.onmessage = ({ data: { key, pcm } }) => {
        if (!bank.has(key)) memory.set(key, pcm);
      };
      worker.onerror = () => worker.terminate();
    } catch {
    }
  }
  function setup(ac) {
    audio = ac;
    bank.clear();
    master = ac.createGain();
    shaper = ac.createWaveShaper();
    shaper.curve = Float32Array.from({ length: 16385 }, (_, i) => ceiling((i - 8192) / 4096));
    master.gain.value = 0;
    master.connect(shaper).connect(ac.destination);
  }
  function update(vol) {
    if (!audio) return;
    const now = audio.currentTime;
    master.gain.setTargetAtTime(level(vol) * 0.5, now, 6e-3);
  }
  function buffer(e) {
    const k = keyOf(e);
    if (!bank.has(k)) {
      const channels = memory.get(k) || renderVoice(e);
      const b = audio.createBuffer(2, channels[0].length, HZ);
      channels.forEach((x, i) => b.copyToChannel(x, i));
      memory.delete(k);
      bank.set(k, b);
    }
    return bank.get(k);
  }
  function stop() {
    for (const v of voices) v.stop();
    voices.clear();
    lastTick = -999;
  }
  function cue(e, speed = 1) {
    if (!audio) return;
    const b = buffer(e), source = audio.createBufferSource();
    const now = audio.currentTime;
    let when = now + 6e-3;
    if (Number.isFinite(e.tick)) {
      if (e.tick >= lastTick && e.tick - lastTick < 32 && speed === lastSpeed)
        when = Math.max(now, Math.min(now + 0.024, lastTime + (e.tick - lastTick) / (120 * speed)));
      lastTime = when;
      lastTick = e.tick;
      lastSpeed = speed;
    }
    if (voices.size >= 24) {
      const first = voices.values().next().value;
      first.stop();
      voices.delete(first);
      stolen++;
    }
    source.buffer = b;
    source.playbackRate.value = playback(e) * speed;
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
    };
    source.connect(master);
    source.start(when);
    voices.add(source);
    started++;
    peak = Math.max(peak, voices.size);
  }
  return {
    setup,
    update,
    cue,
    stop,
    get bus() {
      return master;
    },
    get stats() {
      return { started, peak, stolen, active: voices.size, cached: memory.size + bank.size, state: audio?.state };
    }
  };
}

// src/sound.mjs
function synth() {
  const player = createPlayer(), oneShots = /* @__PURE__ */ new Set();
  function track(n) {
    oneShots.add(n);
    n.onended = () => oneShots.delete(n);
  }
  function stop() {
    player.stop();
    thrust(0);
    for (const n of oneShots) n.stop();
    oneShots.clear();
  }
  let ac, out, data, skid, vol = 0.4, serial = 0;
  function start() {
    if (ac) {
      if (ac.state === "suspended") ac.resume().catch(() => {
      });
      return;
    }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      player.setup(ac);
      player.update(vol);
      out = ac.createGain();
      out.gain.value = 0.6;
      out.connect(player.bus);
      data = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const p = data.getChannelData(0);
      for (let i = 0; i < p.length; i++) p[i] = Math.random() * 2 - 1;
      skid = noise(1500, 0, 0, 0, true);
      noise(340, 0.032, 0, 0, true);
    } catch {
      ac = null;
    }
  }
  function env(node, amp, len2, delay = 0) {
    const g = ac.createGain(), t = ac.currentTime + delay;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amp, t + 4e-3);
    if (len2) g.gain.exponentialRampToValueAtTime(1e-4, t + len2);
    node.connect(g).connect(out);
    return g;
  }
  function tone(a, b, amp, len2, delay = 0, type = "sine") {
    if (!ac) return;
    const o = ac.createOscillator(), t = ac.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(a, t);
    o.frequency.exponentialRampToValueAtTime(b, t + len2);
    env(o, amp, len2, delay);
    track(o);
    o.start(t);
    o.stop(t + len2 + 0.01);
  }
  function noise(freq, amp, len2, delay = 0, loop = false) {
    if (!ac) return;
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), t = ac.currentTime + delay;
    f.type = "lowpass";
    f.frequency.value = freq;
    f.Q.value = 0.75;
    n.buffer = data;
    n.loop = loop;
    n.connect(f);
    const g = env(f, amp, len2, delay);
    if (!loop) track(n);
    n.start(t, Math.random());
    if (len2) n.stop(t + len2 + 0.01);
    return g;
  }
  function event(type, power = 1, mat = "stone") {
    if (type === "pistol" || types.includes(type)) {
      player.cue({ type: type === "pistol" ? "shot" : type, slot: +(type === "pistol"), variant: ++serial });
      return;
    }
    original(type, power, mat);
  }
  function original(type, power = 1, mat = "stone") {
    if (!ac) return;
    if (type === "hiss") {
      noise(3200, 0.25, 0.32);
      tone(86, 167, 0.15, 0.6, 0.01, "triangle");
      noise(780, 0.32, 0.62, 0.13);
    } else if (type === "online") {
      tone(164, 346, 0.106, 0.32);
      tone(692, 692, 0.066, 0.24, 0.135);
      tone(1038, 1038, 0.062, 0.26, 0.227);
    } else if (type === "sling" || type === "undock") {
      noise(890, 0.15, 0.19);
      noise(2620, 0.058, 0.083, 0.046);
      if (type === "undock") tone(121, 69, 0.14, 0.085, 0.012, "triangle");
    } else if (type === "pawl") {
      tone(441, 287, 0.11, 0.064, 0, "triangle");
      noise(6600, 0.14, 0.056);
    } else if (type === "contact-cell") {
      noise(3700, 0.22, 0.107);
      tone(185, 73, 0.34, 0.168);
      noise(5100, 0.16, 0.067, 0.049);
      tone(610, 800, 0.087, 0.115, 0.095);
    } else if (type === "contact-push") {
      noise(5600, 0.13, 0.053);
      tone(710, 710, 0.085, 0.11);
      tone(1065, 1065, 0.078, 0.162, 0.093);
    } else if (type === "contact-lever") {
      noise(2490, 0.33, 0.108);
      tone(187, 60, 0.28, 0.2);
      noise(680, 0.22, 1.48, 0.075);
      tone(58, 115, 0.167, 1.26, 0.085, "triangle");
      tone(196, 420, 0.042, 0.99, 0.165);
    } else if (type === "stop-gate") {
      noise(630, 0.38, 0.23);
      tone(122, 43, 0.36, 0.28);
      noise(2740, 0.08, 0.12, 0.045);
    } else if (type === "contact-pilot" || type === "align") {
      tone(837, 840, 0.103, 0.22);
      tone(1255, 1255, 0.09, 0.25, 0.08);
      noise(2600, 0.081, 0.044);
    } else if (type === "foot" || type === "land") {
      const land = type === "land", steel = mat === "steel", k = land ? Math.min(1.6, power * 0.18) : 0.35 + power * 0.055;
      const r = 0.91 + Math.random() * 0.17;
      tone(126 * r, 38, k * 0.38, land ? 0.22 : 0.134);
      noise(steel ? 3100 : 1500, k * 0.38, 0.095);
      noise(6200, k * 0.075, land ? 0.24 : 0.15, 0.026);
      if (steel) tone(565 * r, 442 * r, 0.07 * k, 0.12, 0.011);
      if (land) noise(620, 0.6 * k, 0.35, 0.016);
    } else if (type === "jump") {
      noise(1950, 0.24, 0.18);
      tone(102, 53, 0.15, 0.104);
    } else if (type === "airSlide") {
      noise(1120, 0.52, 0.36);
      noise(4300, 0.13, 0.23, 0.038);
      tone(213, 77, 0.16, 0.19);
    } else if (type === "reload") {
      noise(1300, 0.19, 0.18);
      tone(250, 84, 0.09, 0.093);
    } else if (type === "magOut") {
      noise(5200, 0.29, 0.082);
      tone(790, 210, 0.155, 0.056, 0, "triangle");
      noise(1600, 0.176, 0.18, 0.048);
    } else if (type === "magIn") {
      noise(6800, 0.39, 0.052);
      tone(260, 103, 0.32, 0.094);
      tone(1100, 390, 0.16, 0.069, 0.02, "triangle");
    } else if (type === "rack") {
      noise(3200, 0.19, 0.065);
      noise(7200, 0.26, 0.059, 0.065);
      tone(703, 233, 0.112, 0.06, 0.06, "triangle");
    } else if (type === "swap") {
      noise(1020, 0.21, 0.2);
      tone(147, 78, 0.07, 0.097);
    } else if (type === "equip") {
      tone(315, 122, 0.16, 0.108, 0.058);
      noise(3680, 0.179, 0.08, 0.065);
    } else if (type === "melee") {
      noise(1150, 0.43, 0.18, 0.047);
      tone(178, 49, 0.22, 0.2, 0.047);
    } else if (type === "punch") {
      tone(121, 32, 0.7, 0.2);
      noise(1100, 0.58, 0.139);
      noise(7400, 0.27, 0.054);
    } else if (type === "pistol") {
      tone(337, 54, 0.64, 0.186);
      noise(7400, 0.61, 0.078);
      noise(1400, 0.3, 0.25, 0.023);
      tone(950, 160, 0.125, 0.08, 7e-3, "triangle");
    } else if (type === "slide") {
      noise(3100, 0.26, 0.32);
      tone(120, 44, 0.3, 0.22);
    } else if (type === "grab" || type === "grip") {
      noise(2300, 0.26, 0.124);
      tone(190, 80, 0.18, 0.123);
      tone(590, 405, 0.047, 0.091);
    } else if (type === "pull") {
      noise(1540, 0.19, 0.23);
      tone(105, 60, 0.13, 0.14);
    } else if (type === "climbEnd") {
      noise(1600, 0.3, 0.17);
      tone(106, 46, 0.34, 0.19);
    } else if (type === "shot") {
      tone(212, 43, 0.56, 0.165);
      noise(4600, 0.52, 0.095);
      noise(985, 0.31, 0.32, 0.027);
      tone(810, 119, 0.12, 0.088, 3e-3, "triangle");
    } else if (type === "hit") {
      tone(1310, 930, 0.22, 0.13, 0.024);
      tone(1920, 2100, 0.11, 0.22, 0.055);
    } else if (type === "gate") tone(660, 920, 0.117, 0.125);
    else if (type === "finish") [440, 659, 880, 1318].forEach((n, i) => tone(n, n, 0.155, 0.36, i * 0.083));
    else if (type === "mode") tone(570, 820, 0.1, 0.135);
  }
  function update(volume, slide, active) {
    vol = volume;
    if (!ac) return;
    player.update(active ? vol : 0);
    skid.gain.setTargetAtTime(slide ? 0.106 : 0, ac.currentTime, 0.04);
  }
  let engine, wash, rotor;
  function thrust(power) {
    if (!ac || !engine && !power) return;
    if (!engine) {
      rotor = ac.createOscillator();
      rotor.type = "triangle";
      engine = env(rotor, 0, 0);
      rotor.start();
      wash = noise(595, 0, 0, 0, true);
    }
    const t = ac.currentTime;
    engine.gain.setTargetAtTime(power * 0.134, t, 0.074);
    wash.gain.setTargetAtTime(power * 0.16, t, 0.098);
    rotor.frequency.setTargetAtTime(48 + power * 69, t, 0.093);
  }
  return { thrust, start, event, update, cue: player.cue, stop, get stats() {
    return player.stats;
  }, original };
}
export {
  synth
};
