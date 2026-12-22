// model/viewmodel.mjs
import * as T10 from "three";

// model/shapes.mjs
import * as T2 from "three";

// model/surfaces.mjs
import * as T from "three";
var finishes = {
  void: [593427, 0.8, 0.04],
  seal: [1383201, 0.86, 0],
  rubber: [2238512, 0.78, 0],
  rubber2: [3423556, 0.7, 0.04],
  gun: [3687760, 0.35, 0.76, 0, 0, 0.26],
  oxide: [2107700, 0.48, 0.6, 0, 0, 0.2],
  titan: [8490646, 0.31, 0.85, 0, 0, 0.3],
  chrome: [12568261, 0.26, 0.94, 0, 0, 0.16],
  bronze: [12684114, 0.36, 0.81, 0, 0, 0.2],
  paint: [13027775, 0.44, 0.36, 0, 0, 0.14],
  fog: [8885400, 0.44, 0.48, 0, 0, 0.2],
  shell: [5267564, 0.43, 0.4, 0, 0, 0.2],
  coal: [2568250, 0.57, 0.17, 0, 0, 0.16],
  plate: [3687243, 0.51, 0.27, 0, 0, 0.17],
  leather: [2500908, 0.63, 0.03, 0, 0, 0.1],
  grip: [1119514, 0.79, 0.02, 0, 0, 0.08],
  knit: [2633526, 0.83, 0, 0, 1],
  fabric: [3752266, 0.8, 0.01, 0, 1],
  band: [1777958, 0.88, 0.01, 0, 1],
  thread: [7765111, 0.76, 0.05],
  accent: [16734493, 0.44, 0.32, 1, 0, 0.13],
  light: [8911091, 0.23, 0.1, 2],
  ivory: [15657433, 0.61, 0.06]
};
function micro(weave) {
  const size = 256, data = new Uint8Array(size * size * 4);
  let seed = 53773;
  const noise = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = x + y * size, a = x * Math.PI / 4, b = y * Math.PI / 4;
    H[i] = weave ? Math.sin(a + b) * 0.32 + Math.sin(a - b) * 0.13 + Math.cos(b * 2) * 0.12 + noise() * 0.28 : noise() * 0.45 + Math.sin(a * 0.125 + b * 0.0625) * 0.09 + Math.sin(b * 2) * 0.04;
    data[4 * i + 2] = Math.floor(126 + H[i] * 62);
    data[4 * i + 3] = Math.round(noise() * 255);
  }
  for (let i = 0; i < H.length; i++) {
    data[i * 4] = 128 + 100 * (H[i] - H[i & ~255 | i + 1 & 255]);
    data[i * 4 + 1] = 128 + 100 * (H[i] - H[i + 256 & 65535]);
  }
  const tex = new T.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
function createSurfaces({ accent = "#ff6025", cloth: cloth2 = "#39414a" } = {}) {
  const paint = micro(false), weave = micro(true);
  const tone = new T.Color(3752266), inverse = new T.Color(1 / tone.r, 1 / tone.g, 1 / tone.b);
  const u = {
    trim: { value: new T.Color(accent) },
    clothTone: { value: new T.Color(cloth2).multiply(inverse) },
    grainTex: { value: paint },
    twillTex: { value: weave },
    contacts: { value: [new T.Vector3(5, 5, 5), new T.Vector3(5, 5, 5)] }
  };
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 0.78 });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = "attribute vec4 finish; attribute vec2 wear; varying vec4 vFinish; varying vec2 vWear,vTile; varying vec3 labPos;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvFinish=finish;vWear=wear;vTile=uv*mix(.79,.72,finish.w);labPos=(modelMatrix * vec4(position,1.)).xyz;"
    );
    shader.fragmentShader = "uniform vec3 trim,clothTone,contacts[2];uniform sampler2D grainTex,twillTex;varying vec4 vFinish; varying vec2 vWear,vTile; varying vec3 labPos;\n" + shader.fragmentShader.replace("#include <color_fragment>", `
     #include <color_fragment>
     vec4 ink=mix(texture2D(grainTex,vTile),texture2D(twillTex,vTile),vFinish.w);
     float scuff=vWear.x*smoothstep(.39,.82,ink.a+ink.b*.27);
     if(vFinish.z>.5&&vFinish.z<1.5)diffuseColor.rgb=trim;
     diffuseColor.rgb*=mix(vec3(1.),clothTone,vFinish.w);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.45,.45),scuff*.74);
     diffuseColor.rgb*=vWear.y*(1.+(ink.b-.525)*mix(.48,2.04,vFinish.w));
     float stain=texture2D(grainTex,vTile*.092).a;
     diffuseColor.rgb*=1.+(stain-.5)*mix(.054,.114,vFinish.w);
     float dst=min(distance(labPos,contacts[0]),distance(labPos,contacts[1]));
     float occ=mix(.55,1.,smoothstep(.014,.082,dst));
     diffuseColor.rgb*=occ;`).replace("#include <roughnessmap_fragment>", "float roughnessFactor=clamp(vFinish.x+.32*(ink.b-.53)-scuff*.17,.15,1.);").replace("#include <metalnessmap_fragment>", "float metalnessFactor=mix(vFinish.y,.92,scuff);").replace("#include <normal_fragment_maps>", `
     vec3 dpdx=dFdx(vViewPosition), dpdy=dFdy(vViewPosition);
     vec2 dudx=dFdx(vTile),dudy=dFdy(vTile);
     vec3 tu=dpdx*dudy.y-dpdy*dudx.y;
     vec3 tdir=length(tu)>1e-10?normalize(tu):normalize(abs(normal.y)<.93?cross(vec3(0.,1.,0.),normal):cross(vec3(1.,0.,0.),normal));
     vec2 slope=(ink.rg-.5)*mix(.32,.8,vFinish.w);
     normal=normalize(normal+tdir*slope.x+cross(normal,tdir)*slope.y);
     if(vFinish.z>1.5)totalEmissiveRadiance=diffuseColor.rgb*1.7;`).replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse*=vWear.y*occ; reflectedLight.indirectSpecular*=vWear.y*occ;");
  };
  return {
    mat,
    u,
    setAccent: (hex) => u.trim.value.set(hex),
    setCloth: (hex) => u.clothTone.value.set(hex).multiply(inverse),
    dispose() {
      mat.dispose();
      paint.dispose();
      weave.dispose();
    }
  };
}
function lightTent() {
  const w = 256, h = 128, d = new Uint16Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / w, v = j / h, k = (i + j * w) * 4;
    let f = v < 0.48 ? 0.065 : 0.25 + 0.31 * v;
    if (v > 0.61 && v < 0.88 && (u > 0.12 && u < 0.29 || u > 0.65 && u < 0.73)) f += 3.5;
    if (v > 0.49 && v < 0.55 && u < 0.5) f += 1.7;
    if (v > 0.32 && v < 0.71 && Math.abs(u - 0.45) < 0.026) f += 3.6;
    [v < 0.48 ? 1.2 : 0.86, 1, v < 0.48 ? 0.83 : 1.13].forEach((c, n) => d[k + n] = T.DataUtils.toHalfFloat(f * c));
    d[k + 3] = T.DataUtils.toHalfFloat(1);
  }
  const map = new T.DataTexture(d, w, h, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.needsUpdate = true;
  return map;
}

// model/shapes.mjs
var V = (...a) => new T2.Vector3(...a);
var D = Math.PI / 180;
function node(parent, name, x = 0, y = 0, z = 0) {
  const g = new T2.Group();
  g.name = name;
  g.position.set(x / 1e3, y / 1e3, z / 1e3);
  parent?.add(g);
  return g;
}
var rounded = (w, h, r) => {
  const x = w / 2, y = h / 2, p = new T2.Shape();
  p.moveTo(-x + r, -y);
  p.lineTo(x - r, -y);
  p.quadraticCurveTo(x, -y, x, -y + r);
  p.lineTo(x, y - r);
  p.quadraticCurveTo(x, y, x - r, y);
  p.lineTo(-x + r, y);
  p.quadraticCurveTo(-x, y, -x, y - r);
  p.lineTo(-x, -y + r);
  p.quadraticCurveTo(-x, -y, -x + r, -y);
  return p;
};
function extrude(poly, depth, b) {
  b = Math.min(b, depth * 0.45);
  const shape = poly instanceof T2.Shape ? poly : new T2.Shape(poly.map(([x, y]) => new T2.Vector2(x, y)));
  return new T2.ExtrudeGeometry(shape, { depth: depth - 2 * b, bevelEnabled: b > 0, bevelSegments: 1, bevelThickness: b, bevelSize: b, curveSegments: 3 }).translate(0, 0, b - depth / 2);
}
function batch(parent, surface, name = "surface") {
  const P = [], N = [], UV = [], C = [], W = [], F = [], I = [];
  const mat = surface.mat || surface;
  function add(geom, x, y, z, m, angles, ao = 1, edge = 0) {
    const color = finishes[m] || m;
    const [rgb, r, metal, id = 0, cloth2 = 0, chips = 0] = color, c = new T2.Color(rgb);
    if (angles) geom.applyQuaternion(angles.isQuaternion ? angles : new T2.Quaternion().setFromEuler(new T2.Euler(...angles)));
    const pos = geom.attributes.position, n = geom.attributes.normal, idx = geom.index?.array, start = P.length / 3;
    const uv = geom.attributes.mapping, shade = geom.attributes.shade;
    for (let i = 0; i < pos.count; i++) {
      const a = pos.getX(i), b = pos.getY(i), d = pos.getZ(i);
      const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
      P.push((x + a) / 1e3, (y + b) / 1e3, (z + d) / 1e3);
      N.push(nx, ny, nz);
      if (uv) UV.push(uv.getX(i), uv.getY(i));
      else if (Math.abs(nx) > 0.57) UV.push((d + z) / 57, (b + y) / 57);
      else if (Math.abs(ny) > 0.57) UV.push((a + x) / 57, (d + z) / 57);
      else UV.push((a + x) / 57, (b + y) / 57);
      C.push(c.r, c.g, c.b);
      F.push(r, metal, id, cloth2);
      const bevel = Math.min(1, (1 - Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz))) * 4);
      W.push(chips * edge * bevel, ao * (shade ? shade.getX(i) : 1));
    }
    if (idx) for (let j = 0; j < idx.length; j++) I.push(start + idx[j]);
    else for (let j = 0; j < pos.count; j++) I.push(start + j);
    geom.dispose();
  }
  function box(x, y, z, w, h, d, m, r = 0, rot2 = null, ao = 1) {
    r = Math.min(w * 0.4, h * 0.4, d * 0.4, r);
    if (r === 0) return add(new T2.BoxGeometry(w, h, d), x, y, z, m, rot2, ao);
    const e = Math.min(r * 0.52, 1.8);
    add(extrude(rounded(w - 2 * e, h - 2 * e, Math.max(0.01, r - e)), d, e), x, y, z, m, rot2, ao, 1);
  }
  function side(x, pts, width, m, b = 0.7, ao = 1) {
    add(extrude(pts, width, b), x, 0, 0, m, [0, -Math.PI / 2, 0], ao, 1);
  }
  function face(z, pts, depth, m, b = 0.7) {
    add(extrude(pts, depth, b), 0, 0, z, m, null, 1, 1);
  }
  function oval(x, y, z, w, h, d, m, rot2 = null, ao = 1, n = 14) {
    add(new T2.SphereGeometry(1, n, Math.ceil(n * 0.66)).scale(w, h, d), x, y, z, m, rot2, ao);
  }
  function rod(a, b, r, m, r2 = r, n = 12, ao = 1) {
    const v = V(...b).sub(V(...a)), c = V(...a).add(V(...b)).multiplyScalar(0.5);
    add(new T2.CylinderGeometry(r2, r, v.length(), n), ...c.toArray(), m, new T2.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize()), ao, 0.22);
  }
  function seam(pts, r, m, closed = false, steps = 0) {
    add(new T2.TubeGeometry(new T2.CatmullRomCurve3(pts.map((p) => V(...p)), closed), steps || pts.length * 2, r, 5, closed), 0, 0, 0, m);
  }
  function loft(rings, m, span = 24, fold = null) {
    const p = [], idx = [], uv = [], ao = [];
    const rad = (a, s) => Math.sign(a) * Math.pow(Math.abs(a), s);
    for (let i = 0; i < rings.length; i++) {
      const [z, w, h, x = 0, y = 0, light = 1, s = 0.87] = rings[i];
      for (let j = 0; j <= span; j++) {
        const a = j * Math.PI * 2 / span;
        let [f, d, k] = fold?.(a, z, i) || [1, 0, 1];
        p.push(x + w * rad(Math.cos(a), s) * f, y + h * rad(Math.sin(a), s) * f, -z + d);
        ao.push(light * k);
        uv.push(j / span * Math.ceil(rings[Math.floor(rings.length / 2)][1] * 0.15), z / 41);
        const v = i * (span + 1) + j;
        if (j < span && i + 1 < rings.length) idx.push(v, v + span + 1, v + 1, v + 1, v + span + 1, v + span + 2);
      }
    }
    const end = (rings.length - 1) * (span + 1);
    for (let j = 1; j < span - 1; j++) idx.push(0, j, j + 1, end, end + j + 1, end + j);
    const g = new T2.BufferGeometry();
    g.setAttribute("position", new T2.Float32BufferAttribute(p, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const normals = g.attributes.normal;
    for (let i = 0; i < rings.length; i++) {
      const k = i * (span + 1), nn = V().fromBufferAttribute(normals, k).add(V().fromBufferAttribute(normals, k + span)).normalize();
      for (let q of [k, k + span]) normals.setXYZ(q, nn.x, nn.y, nn.z);
    }
    g.setAttribute("mapping", new T2.Float32BufferAttribute(uv, 2));
    g.setAttribute("shade", new T2.Float32BufferAttribute(ao, 1));
    add(g, 0, 0, 0, m);
  }
  function finish() {
    if (!I.length) return;
    const g = new T2.BufferGeometry();
    for (const [key, a, size] of [["position", P, 3], ["normal", N, 3], ["color", C, 3], ["uv", UV, 2], ["finish", F, 4], ["wear", W, 2]])
      g.setAttribute(key, new T2.Float32BufferAttribute(a, size));
    g.setIndex(I);
    g.computeBoundingSphere();
    const mesh = new T2.Mesh(g, mat);
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }
  return { add, box, rod, face, side, oval, seam, loft, finish };
}
function print(g, xyz, width, height, angle, draw) {
  if (typeof document === "undefined") return;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = Math.round(512 * height / width);
  const ctx = c.getContext("2d");
  ctx.textBaseline = "middle";
  draw(ctx, c.width, c.height);
  const tex = new T2.CanvasTexture(c);
  tex.colorSpace = T2.SRGBColorSpace;
  tex.anisotropy = 4;
  const obj = new T2.Mesh(new T2.PlaneGeometry(width / 1e3, height / 1e3), new T2.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T2.FrontSide }));
  obj.rotation.set(...angle);
  obj.position.fromArray(xyz).multiplyScalar(1e-3);
  obj.name = "ink";
  g.add(obj);
  return { tex, ctx, obj };
}

// model/arms.mjs
import * as T5 from "three";

// model/ik.mjs
import * as T3 from "three";
var lengths = Object.freeze([0.308, 0.268]);
var mix = T3.MathUtils.lerp;
var clamp = T3.MathUtils.clamp;
function solveArm(shoulder, goal, pole, { upper = lengths[0], lower = lengths[1], reach = 0.076, prior, weight = 1, fk } = {}) {
  const a = shoulder.clone(), axis = goal.clone().sub(a);
  const to = axis.length(), max = upper + lower - 3e-3, min = Math.abs(upper - lower) + 0.039;
  if (to < 1e-6) axis.set(0, 0, -1);
  else axis.divideScalar(to);
  const move = clamp(to - max, 0, reach) * weight;
  a.addScaledVector(axis, move);
  const d = clamp(to - move, min, max);
  const project = (p) => p.clone().addScaledVector(axis, -p.dot(axis));
  let n = project(pole);
  if (n.lengthSq() < 0.018 && prior) n = project(prior);
  if (n.lengthSq() < 1e-7) n = project(Math.abs(axis.y) < 0.98 ? V(0, -1, 0) : V(0, 0, 1));
  n.normalize();
  const x = (upper * upper - lower * lower + d * d) / (2 * d), h = Math.sqrt(Math.max(0, upper * upper - x * x));
  const e = a.clone().addScaledVector(axis, x).addScaledVector(n, h);
  const w = a.clone().addScaledVector(axis, d);
  if (fk && weight < 1) {
    const interpolate = (from, to2) => from.clone().applyQuaternion(new T3.Quaternion().slerp(new T3.Quaternion().setFromUnitVectors(from, to2), weight));
    const up = interpolate(fk[0].clone().normalize(), e.clone().sub(a).normalize());
    const low = interpolate(fk[1].clone().normalize(), w.clone().sub(e).normalize());
    e.copy(a).addScaledVector(up, upper);
    w.copy(e).addScaledVector(low, lower);
  }
  return { shoulder: a, elbow: e, wrist: w, axis, bend: n, shift: move, error: w.distanceTo(goal), goal: goal.clone() };
}
function linkFrame(root, a, b, rollHint) {
  root.position.copy(a);
  const z = a.clone().sub(b).normalize();
  const x = rollHint.clone().addScaledVector(z, -rollHint.dot(z));
  if (x.lengthSq() < 1e-6) x.crossVectors(Math.abs(z.y) < 0.95 ? V(0, 1, 0) : V(0, 0, 1), z);
  x.normalize();
  const y = V().crossVectors(z, x).normalize();
  root.quaternion.setFromRotationMatrix(new T3.Matrix4().makeBasis(x, y, z));
}

// model/hand.mjs
import * as T4 from "three";

// model/fingers.mjs
var DIGITS = ["Thumb", "Index", "Middle", "Ring", "Little"];
var GRIPS = {
  open: [[30, -16, -6, 36], [4, 7, 4, 9], [6, 8, 6, 3], [7, 10, 6, -3], [11, 13, 9, -12]],
  relax: [[45, -22, -10, 28], [14, 25, 12, 6], [20, 29, 15, 1], [26, 33, 16, -2], [31, 38, 22, -6]],
  fist: [[64, -22, -32, 15], [54, 101, 58, 1], [54, 100, 59, 0], [55, 99, 60, 0], [55, 98, 57, -1]],
  stick: [[72, -42, -33, 14], [41, 70, 53, 0], [38, 69, 53, 0], [38, 70, 51, 0], [41, 68, 49, 0]],
  rifle: [[74, -46, -36, 13], [10, 35, 48, 7], [37, 69, 47, 0], [37, 69, 49, 0], [40, 63, 37, 0]],
  pistol: [[73, -48, -39, 11], [10, 36, 48, 6], [37, 69, 48, 0], [38, 70, 47, 0], [40, 63, 37, 0]],
  fore: [[74, -45, -35, 18], [32, 72, 45, 1], [37, 71, 50, 0], [37, 72, 49, 0], [33, 65, 44, -1]],
  brace: [[31, -28, -6, 24], [35, 65, 37, 2], [37, 67, 45, 0], [40, 70, 46, -1], [39, 65, 42, -3]],
  mag: [[74, -42, -29, 15], [29, 66, 49, 0], [30, 65, 49, 0], [29, 66, 48, 0], [26, 64, 48, -1]],
  lip: [[33, -20, -7, 32], [1, 13, 9, 6], [1, 13, 7, 0], [1, 13, 8, -4], [3, 17, 11, -9]]
};
function fingerPose(name) {
  return (GRIPS[name] || GRIPS.open).map((a) => a.slice());
}
function blendPose(a, b, t) {
  a = typeof a === "string" ? GRIPS[a] : a;
  b = typeof b === "string" ? GRIPS[b] : b;
  return a.map((p, i) => p.map((v, j) => v + (b[i][j] - v) * t));
}
function curlFinger(chain, row, sign, index) {
  const [a, b, c, s] = row;
  chain[0].rotation.set(s * D, sign * a * D, 0, "YXZ");
  chain[1].rotation.set(0, sign * b * D, 0);
  chain[2].rotation.set(0, sign * c * D, 0);
}
function setFingerPose(hand, pose, offsets) {
  if (typeof pose === "string") pose = fingerPose(pose);
  hand.digits.forEach((finger, i) => {
    const angles = pose[i].map((a, j) => a + (offsets?.[i]?.[j] || 0));
    curlFinger(finger.joints, angles, hand.side, i);
    finger.angles = angles;
  });
}

// model/hand.mjs
function createHand(parent, surface, side = 1) {
  const g = node(parent, side > 0 ? "R.wrist" : "L.wrist"), s = side;
  const { loft, box, side: panel, oval, seam, rod, finish } = batch(g, surface, "Glove / palm");
  loft([
    [-18, 22, 26, 0, 0, 0.63],
    [-3, 25, 30, 0, 0, 0.81],
    [8, 24, 32, 0, -0.7],
    [22, 22, 36, -1 * s, 0],
    [39, 21, 41, 0, 1],
    [58, 19, 43, 0, 2],
    [72, 17, 43, 0, 1],
    [80, 15, 42, 0, 1, 0.88],
    [88, 12, 38, 0, 2, 0.69],
    [93, 8, 27, 0, 4, 0.55]
  ], "knit", 32);
  oval(-s * 12, 17, -34, 15, 25, 32, "leather", [-0.27, 0, 0], 0.92, 20);
  oval(-s * 13, -16, -41, 10, 20, 32, "rubber", [0.16, 0, 0], 0.84);
  oval(-s * 15, 0, -66, 6, 33, 12, "grip");
  for (let j = 0; j < 4; j++) oval(-s * 18, 22 - j * 14, -62, 4.6, 6.5, 16, "rubber");
  panel(19 * s, [[-14, 28], [-34, 35], [-56, 32], [-70, 17], [-67, -24], [-40, -36], [-16, -24]], 6, "leather", 2);
  panel(22 * s, [[-18, 21], [-36, 28], [-57, 23], [-62, 8], [-58, -18], [-40, -29], [-21, -18]], 4, "plate", 1.3);
  panel(24 * s, [[-21, 18], [-38, 24], [-46, 22], [-50, 10], [-44, -21], [-38, -23], [-24, -15]], 2, "coal", 1);
  for (let j = 0; j < 3; j++) panel(25.4 * s, [[-28 - 6 * j, 15], [-31 - 6 * j, 15], [-35 - 5 * j, -13], [-32 - 5 * j, -13]], 1, j ? "rubber" : "accent", 0.18);
  for (let edge of [-1, 1]) {
    seam([[s * 14, edge * 25, -7], [s * 19, edge * 30, -23], [s * 19, edge * 36, -43], [s * 15, edge * 37, -62], [s * 11, edge * 40, -73]], 1.1, "rubber");
    for (let k = 0; k < 8; k++) rod([s * 22.45, edge * (24 + k * 0.7), -19 - k * 3.3], [s * 22.45, edge * (24.5 + k * 0.7), -21 - k * 3.3], 0.45, "thread", 0.45, 5);
  }
  loft([[-28, 30, 35, 0, 0, 0.71], [-24, 32, 36], [-13, 30, 34], [-6, 29, 33], [1, 28, 32], [6, 25, 31], [8, 24, 31, 0, 0, 0.66]], "band", 32);
  for (const [z, r, m, l] of [[-22, 32, "rubber", 3], [-17, 32, "knit", 11], [-6, 30, "seal", 2], [-3, 30, "accent", 2], [1, 29, "rubber", 2]]) {
    loft([[z, r - 1, r + 3], [z + 0.6, r, r + 4], [z + l - 0.5, r, r + 4], [z + l, r - 1, r + 3]], m, 32);
  }
  box(30 * s, 1, 12, 7, 43, 24, "leather", 2);
  box(34 * s, 3, 11, 3, 36, 17, "seal", 1);
  box(36 * s, 8, 11, 1.4, 12, 12, "accent", 0.5);
  for (let j = 0; j < 3; j++) box(36 * s, -3 - j * 4, 11, 1.6, 1.5, 10, "plate", 0.3);
  const sizes = [[34, 30, 24], [37, 24, 20], [41, 26, 21], [38, 25, 20], [34, 21, 18]];
  const origin = [[-9 * s, 21, -29], [-2 * s, 33, -85], [-1 * s, 11, -89], [-2 * s, -11, -86], [-3 * s, -31, -81]];
  const digits = sizes.map((lens, i) => {
    const joints = [], name = DIGITS[i], r = [13.3, 10.5, 10.95, 10.38, 9.25][i];
    const [x, y, z] = origin[i];
    if (i) {
      oval(s * 12, y, z + 9, 10.3, r * 1.04, 18, "leather", [0, -s * 0.19, 0]);
      oval(s * 17, y, z + 11, 7.5, r * 0.91, 14, "coal", [0, -s * 0.22, 0]);
      oval(s * 20, y, z + 11, 5.2, r * 0.76, 11, "plate", [0, -s * 0.22, 0]);
      box(s * 24.6, y, z + 11, 2.4, r * 0.98, 6, "rubber", 0.9, [0, -s * 0.22, 0]);
      box(s * 24.1, y, z + 16, 1.2, r * 0.82, 1.65, i === 1 ? "accent" : "shell", 0.35);
      for (let n = 0; n < 2; n++) box(s * 21, y, z + 28 + n * 4, 3, r * 1.22, 2.3, "rubber2", 0.9);
    }
    let p = g;
    for (let j = 0; j < 3; j++) {
      const L = lens[j], w = r * (1 - j * 0.068), h = w * (i === 0 ? 0.95 : 0.945);
      const bone = node(p, name + "." + j, ...j ? [0, 0, -lens[j - 1]] : origin[i]);
      joints.push(bone);
      const q = batch(bone, surface, name + " / " + j), tip = j === 2;
      q.loft([
        [-0.74 * w, 0.44 * w, 0.53 * h, 0, 0, 0.58],
        [-0.44 * w, 0.85 * w, 0.87 * h, 0, 0, 0.82],
        [0, w, h],
        [L * 0.24, w * 0.98, h * 0.97],
        [L * 0.63, w * 0.955, h * 0.96],
        [L * 0.83, w * 0.99, h * 0.99],
        [L, w * (tip ? 0.9 : 1), h * (tip ? 0.91 : 1)],
        [L + w * 0.46, w * 0.77, h * 0.78, 0, 0, tip ? 1 : 0.81],
        [L + w * (tip ? 0.85 : 0.7), w * 0.38, h * 0.44, 0, 0, tip ? 1 : 0.65],
        [L + w * (tip ? 0.94 : 0.78), w * 0.15, h * 0.18, 0, 0, 0.74]
      ], tip ? "leather" : "knit", 16);
      if (!tip) {
        q.oval(s * w * 0.73, 0, -L * 0.48, 0.36 * w, h * 0.83, L * 0.44, "leather");
        q.box(s * w, 0, -L * 0.45, 2.3, h * 1.19, L * 0.53, i ? "rubber2" : "coal", 1.08);
        for (let k = 0; k < 3; k++) q.box(s * w * 1.11, 0, -L * (0.31 + k * 0.125), 1, h * 0.89, 1, "rubber", 0.34);
        q.oval(-s * w * 0.8, 0, -L * 0.42, w * 0.22, h * 0.76, L * 0.37, "grip");
      } else {
        q.oval(-s * w * 0.65, 0, -L * 0.68, 0.39 * w, h * 0.86, L * 0.64, "grip");
        q.oval(s * w * 0.67, 0, -L * 0.61, 0.39 * w, h * 0.77, L * 0.58, "rubber2");
        q.box(s * w * 0.989, 0, -L * 0.57, 1.5, w * 0.88, L * 0.6, "leather", 0.72);
      }
      q.seam([[s * w * 0.5, h * 0.82, -L * 0.13], [s * w * 0.46, h * 0.9, -L * 0.43], [s * w * 0.5, h * 0.79, -L * 0.86]], 0.52, "rubber2");
      q.finish();
      p = bone;
    }
    return { name, joints, tip: node(p, name + ".pad", -s * r * 0.62, 0, -lens[2] * 0.77), lengths: lens };
  });
  finish();
  const hand = { root: g, digits, side, contact: node(g, "Palm contact", -s * 20, 0, -65) };
  hand.pose = (p, offsets) => setFingerPose(hand, p, offsets);
  hand.pose("relax");
  return hand;
}

// model/arms.mjs
var { sin, cos, pow } = Math;
function cloth(b, upper, s) {
  const rings = [], N = upper ? 66 : 58;
  for (let j = 0; j <= N; j++) {
    const u = j / N, z = upper ? -31 + u * 347 : -17 + u * 268;
    const bulk = upper ? 57 + 11 * sin(u * 4.18 + 0.24) - 24 * pow(1 - u, 19) - 8 * pow(u, 7) : 51 + 9.7 * sin(u * 4.04 + 0.15) - 11 * u - 11 * pow(1 - u, 16);
    const rr = bulk * (1 + 0.036 * sin(8 * u));
    rings.push([z, rr * 0.92, rr, 2 * s * sin(u * 4), upper ? -4 * sin(u * 3) : 3 * sin(u * 6), 0.96 - 0.26 * pow(u, 8), 0.95]);
  }
  b.loft(rings, "fabric", 40, (a, z) => {
    const v = z + 13 * sin(a * 2 + z * 0.047) + 9 * cos(a - z * 0.048);
    const t = 0.37 + 0.63 * (upper ? z / 320 : 1 - z / 310);
    const crease = 0.05 * sin(a * 3 - z * 0.028) - t * (0.084 * pow(0.5 + 0.5 * cos(v * 0.19), 5) + 0.09 * pow(0.5 + 0.5 * cos(v * 0.092 + 2.7), 10)) + 0.025 * sin(0.178 * z - a * 3);
    return [1 + crease, 3 * sin(3 * a + z * 0.083), Math.min(1, 0.96 + 1.65 * crease)];
  });
}
function cuff(b, n, r, w, m, shrink = 0) {
  b.loft([[n, r - 2, r + 1, 0, 0, 0.58], [n + 1.6, r, r + 3], [n + 3, r + 0.35, r + 3.35], [n + w - 2, r - shrink, r + 3 - shrink], [n + w, r - 2 - shrink, r + 1 - shrink, 0, 0, 0.69]], m, 32);
}
function shell(b, s, profile, r, width, m, center = 0) {
  b.side(r * s, profile.map(([z, y]) => [-z, y + center]), width, m, 1.35);
}
function sleeve(upper, fore, wrist, surface, s) {
  let b = batch(upper, surface, "Flight sleeve / upper");
  cloth(b, true, s);
  cuff(b, 69, 65, 34, "band");
  cuff(b, 73, 65.7, 5, "rubber");
  cuff(b, 93, 65, 5, "knit");
  b.box(s * 63, 0, -87, 10, 42, 48, "rubber", 4);
  b.box(s * 69, 0, -87, 5, 33, 34, "plate", 2);
  for (let k = -1; k < 2; k++) b.box(s * 72, 0, -87 + k * 8, 1.5, 23, 3, k ? "thread" : "accent", 0.6, [0.24, 0, 0]);
  shell(b, s, [[119, -33], [125, 34], [177, 42], [218, 18], [216, -26], [185, -41]], 53, 15, "leather");
  shell(b, s, [[127, -30], [131, 31], [170, 35], [194, 19], [200, -24], [167, -35]], 61, 6, "knit");
  for (const edge of [-1, 1]) {
    b.seam([[s * 60, edge * 33, -120], [s * 63, edge * 37, -157], [s * 60, edge * 34, -187], [s * 57, edge * 21, -209]], 1.25, "rubber");
    for (let j = 0; j < 12; j++) b.rod([s * 64, edge * 27, -136 - j * 4], [s * 64, edge * 27, -138 - j * 4], 0.5, "thread", 0.5, 5);
  }
  b.box(65 * s, 0, -161, 6, 53, 35, "seal", 2.5);
  print(upper, [68.5 * s, 0, -161], 30, 42, [0, s * Math.PI / 2, 0], (g, w, h) => {
    g.fillStyle = "#d8d3bf";
    g.font = "bold 502px Barlow, sans-serif";
    g.fillText(s > 0 ? "17" : "04", 22, h * 0.44, 460);
    g.fillStyle = "#e96a32";
    g.fillRect(18, h * 0.84, 470, 45);
  });
  cuff(b, 248, 48.5, 17, "band", 1);
  b.oval(0, 0, -302, 47, 50, 52, "knit");
  b.oval(23 * s, -8, -302, 32, 50, 59, "rubber");
  b.oval(35 * s, -8, -303, 25, 46, 53, "coal");
  b.oval(43 * s, -10, -301, 19, 38, 45, "plate");
  for (let i = -1; i <= 1; i++) b.box(s * 62, -10, -301 + i * 12, 3, 45, 5, "seal", 1, [0.24, 0, 0]);
  b.finish();
  b = batch(fore, surface, "Flight sleeve / lower");
  cloth(b, false, s);
  cuff(b, 43, 56, 24, "band");
  cuff(b, 46, 57, 3.8, "rubber");
  cuff(b, 60, 56, 4, "knit");
  cuff(b, 154, 48.5, 23, "band", 4);
  cuff(b, 156, 49, 5, "rubber", 1);
  cuff(b, 170, 46, 3, "knit");
  const p = [[52, -30], [59, 33], [93, 42], [148, 31], [180, 17], [181, -20], [143, -34], [82, -38]];
  shell(b, s, p, 44, 14, "seal");
  shell(b, s, [[54, -26], [62, 30], [90, 38], [147, 27], [175, 15], [174, -17], [145, -31], [85, -35]], 51, 9, "coal");
  shell(b, s, [[61, -22], [65, 24], [90, 32], [128, 24], [141, 10], [133, -21], [86, -29]], 55, 7, "plate");
  shell(b, s, [[69, -14], [75, 17], [92, 21], [119, 15], [129, 6], [122, -14], [88, -18]], 58, 2, "rubber");
  for (let i = 0; i < 4; i++) b.box(60 * s, 0, -85 - 9 * i, 2, 27 - 2 * i, 4, "seal", 0.9, [0.28, 0, 0]);
  shell(b, s, [[144, -21], [154, 16], [164, 10], [153, -20]], 56, 2.5, "accent");
  for (const [z, y] of [[69, -22], [80, 25], [158, -13]]) {
    b.rod([s * 54, y, -z], [s * 60, y, -z], 3.4, "titan", 3, 8);
    b.rod([s * 60, y, -z], [s * 60.3, y, -z], 1.6, "void", 1.6, 6);
  }
  b.seam([[-12 * s, 52, -9], [-8 * s, 57, -52], [-5 * s, 58, -95], [-6 * s, 46, -157], [-5 * s, 38, -210]], 1.65, "knit");
  for (const r of [-1, 1]) {
    const line = [[-s * 33, 41 * r, -68], [-s * 36, 43 * r, -83], [-s * 34, 42 * r, -105], [-s * 31, 38 * r, -126], [-s * 29, 35 * r, -154]];
    b.seam(line, 1.35, "rubber");
    for (let i = 0; i < 14; i++) {
      const x = -s * (35 - i * 0.45), y = r * (43 - i * 0.49), z = -82 - 5 * i;
      b.rod([x, y, z], [x, y, z - 2.8], 0.56, "thread", 0.56, 5);
    }
  }
  for (let j = 0; j < 5; j++) b.box(-s * 14, 49, -157 - j * 3, 11, 2.1, 1.8, j === 0 ? "accent" : "plate", 0.55, [-0.18, -0.24, 0.35 * s]);
  cuff(b, 183, 43, 15, "knit", 2);
  cuff(b, 195, 41, 17, "rubber", 2);
  cuff(b, 208, 39, 28, "band", 4);
  cuff(b, 210, 40, 6, "accent", 1);
  cuff(b, 221, 38, 8, "rubber", 1);
  cuff(b, 231, 36, 10, "knit", 2);
  b.oval(0, 0, -245, 33, 35, 35, "band");
  b.finish();
  b = batch(wrist, surface, "Pressure seal / twist");
  cuff(b, -49, 38, 24, "rubber", 3);
  cuff(b, -45, 39, 8, "knit", 1);
  cuff(b, -35, 38, 4, "plate", 1);
  b.box(s * 37, 0, 37, 8, 41, 27, "coal", 2);
  b.box(s * 42, 0, 37, 4, 30, 18, "seal", 1.7);
  b.box(s * 44, 4, 37, 2, 16, 4, "accent", 0.7);
  b.finish();
}
function createArm(parent, surface, side, handFactory = createHand) {
  const s = side, root = node(parent, s > 0 ? "Right" : "Left");
  const upper = node(root, "Shoulder"), fore = node(root, "Elbow"), twist = node(root, "Pronation");
  const hand = handFactory(root, surface, s);
  sleeve(upper, fore, twist, surface, s);
  const shoulder = V(s * 0.182, -0.175, s < 0 ? 0.085 : 0.122), pole = V(0.47 * s, -1, 0.22);
  const fk = [V(0.28 * s, -0.95, -0.22), V(-0.16 * s, 0.23, -0.96)];
  const api = {
    root,
    upper,
    fore,
    twist,
    hand,
    shoulder,
    pole,
    fk,
    side,
    weight: 1,
    roll: 0,
    solve(target2, options = {}) {
      const origin = (options.shoulder || shoulder).clone();
      const facing = V(0, 0, -1).applyQuaternion(target2.rot);
      const axis = target2.pos.clone().sub(origin).normalize();
      const elbow = (options.pole || pole).clone();
      const across = facing.clone().addScaledVector(axis, -facing.dot(axis));
      elbow.addScaledVector(across, -1.32);
      const lateral = V(s, 0, 0).addScaledVector(axis, -s * axis.x).normalize();
      const down = V().crossVectors(axis, lateral).multiplyScalar(s);
      const elevation = Math.max(0, axis.y);
      const fan = Math.max(0.42 + 0.67 * elevation, elbow.dot(lateral));
      const inclination = elbow.dot(down) * (1 - 0.81 * elevation * elevation);
      elbow.copy(lateral).multiplyScalar(fan).addScaledVector(down, inclination);
      const k = solveArm(origin, target2.pos, elbow, { fk: options.fk || fk, weight: options.weight ?? api.weight, prior: api.state?.bend, reach: options.reach ?? 0.098 });
      const hint = V(1, 0, 0).applyQuaternion(target2.rot);
      linkFrame(upper, k.shoulder, k.elbow, V(1, 0, 0));
      linkFrame(fore, k.elbow, k.wrist, V(1, 0, 0).lerp(hint, 0.4));
      fore.rotateZ(api.roll);
      linkFrame(twist, k.wrist, k.wrist.clone().add(k.wrist.clone().sub(k.elbow)), hint);
      twist.rotateZ(api.roll * 0.47);
      hand.root.position.copy(k.wrist);
      hand.root.quaternion.copy(target2.rot);
      hand.pose(target2.pose, options.offsets);
      api.state = k;
      return k;
    }
  };
  return api;
}
function createArms(parent, surface, handFactory) {
  const root = node(parent, "Flight suit / AX-04");
  return { root, left: createArm(root, surface, -1, handFactory), right: createArm(root, surface, 1, handFactory) };
}

// model/weapons.mjs
import * as T6 from "three";
function screw(b, s, x, y, z, r = 3.4) {
  const X = (v) => [s * (x + v), y, z];
  b.rod(X(-2), X(0.4), r * 1.3, "void", r * 1.28, 16);
  b.rod(X(0.31), X(1.18), r, "titan", r * 0.89, 12);
  b.rod(X(1.19), X(1.28), r * 0.54, "void", r * 0.54, 6);
}
function stamp(g, at, w, h, s, txt, sub, ink = "#1b252d") {
  print(g, at, w, h, [0, s * Math.PI / 2, 0], (ctx, width, height) => {
    ctx.fillStyle = ink;
    ctx.font = "bold " + height * 0.81 + "px Barlow, Impact, sans-serif";
    ctx.fillText(txt, 1, height * 0.42, 499);
    if (sub) {
      ctx.font = "bold " + height * 0.21 + "px monospace";
      ctx.fillText(sub, 4, height * 0.91, 500);
    }
  });
}
function mark(g, xyz, s) {
  print(g, xyz, 15, 12, [0, s * Math.PI / 2, 0], (ctx) => {
    ctx.scale(10, 10);
    ctx.fillStyle = "#222c32";
    ctx.fill(new Path2D("M14 2H51L45 11H20L17 16H42L28 40H0L5 31H22L25 26H0L14 10ZM32 40L46 19H52L38 40Z"));
  });
}
function rearBolt(b, x, y, z, r) {
  b.rod([x, y, z - 2], [x, y, z + 0.7], r * 1.32, "seal", r * 1.25, 12);
  b.rod([x, y, z + 0.6], [x, y, z + 1.3], r, "titan", r * 0.81, 12);
  b.rod([x, y, z + 1.31], [x, y, z + 1.36], r * 0.56, "void", r * 0.56, 6);
}
function common(parent, surface, pistol) {
  const root = node(parent, pistol ? "VX-9" : "SR-17");
  const mag = node(root, "Magazine"), action = node(root, pistol ? "Slide" : "Charging handle");
  const main = node(root, "Primary seat", 0, pistol ? -69 : -87, 0);
  main.rotation.x = pistol ? -0.21 : -0.16;
  const front = node(root, "Support seat", 0, pistol ? -69 : -81, pistol ? 0 : -246);
  front.rotation.x = pistol ? -0.21 : -0.105;
  const well = node(root, "Magazine well", 0, pistol ? -68 : -71, pistol ? 0 : -101);
  well.rotation.x = pistol ? -0.21 : 0.093;
  const magSeat = node(mag, "Load socket", 0, pistol ? -91 : -32, 0);
  const sight = node(root, "Sight line", 0, pistol ? 26 : 76, pistol ? -5 : -45);
  const muzzle = node(root, "Muzzle", 0, 0, pistol ? -183 : -508);
  const trigger = node(root, "Trigger", 0, pistol ? -21 : -38, -32);
  const grip = (socket, long) => {
    const b2 = batch(socket, surface, "Overmould");
    b2.side(0, [[21, 56], [-20, 55], [-22, 36], [-19, 16], [-20, -33], [-23, -47], [-18, -54], [21, -54], [23, -45], [20, -9], [18, 27]], 30, "coal", 1.9);
    b2.side(0, [[18, 38], [22, 21], [24, -36], [22, -50], [-17, -50], [-21, -37], [-18, -25], [-19, 20], [-16, 34]], 32, "rubber", 1.3);
    for (const s of [-1, 1]) {
      b2.side(s * 16, [[14, 30], [17, -35], [11, -43], [-14, -40], [-14, 19], [-7, 30]], 2, "grip", 0.65);
      for (let i = 0; i < 11; i++) b2.box(s * 17.2, 19 - i * 5, 0, 1.4, 1.35, 24, "rubber", 0.34, [0.22, 0, 0]);
      screw(b2, s, 17, -38, 4, 2.3);
    }
    b2.box(0, -50, 0, 38, 8, 51, "oxide", 2);
    if (long) b2.box(0, -56, 0, 37, 4, 48, "seal", 1.5);
    b2.finish();
  };
  grip(main, !pistol);
  if (!pistol) grip(front, true);
  const b = batch(trigger, surface);
  b.side(0, [[-6, 2], [3, 2], [0, -7], [-1, -14], [-7, -22], [-9, -20], [-5, -12]], 6, "titan", 0.7);
  b.rod([0, -5, -5], [0, -16, -7], 1.5, "accent");
  b.finish();
  const mb = batch(mag, surface, "Detachable box");
  if (!pistol) {
    mb.side(0, [[-27, 41], [27, 41], [28, -30], [20, -84], [14, -101], [-49, -94], [-35, -32]], 34, "oxide", 2);
    for (let s of [-1, 1]) {
      mb.side(s * 17, [[-22, 28], [22, 28], [22, -28], [11, -81], [-39, -76], [-29, -24]], 2, "rubber", 1);
      for (let j = 0; j < 4; j++) {
        const x = 17 - j * 12;
        mb.side(s * 18.4, [[x, 16], [x - 3, 16], [x - 6, -24], [x - 16, -72], [x - 11, -72], [x - 2, -26]], 2, "plate", 0.4);
      }
      for (let j = 0; j < 4; j++) mb.rod([s * 18, 3 - j * 15, 4 - j * 2], [s * 20, 3 - j * 15, 4 - j * 2], 2.8, "void", 2.8, 10);
    }
    mb.box(0, -90, -16, 38, 9, 65, "accent", 2, [0.119, 0, 0]);
    mb.box(0, -99, -17, 43, 13, 72, "coal", 3, [0.119, 0, 0]);
    mb.box(0, -105, -17, 45, 5, 74, "grip", 1, [0.119, 0, 0]);
    for (let j = 0; j < 6; j++) mb.box(0, -108, -42 + j * 10, 30, 4, 3, "rubber2", 0.8, [0.119, 0, 0]);
  } else {
    mb.box(0, -10, 0, 25, 102, 34, "titan", 3);
    for (let j = 0; j < 6; j++) mb.rod([-13, 18 - j * 12, 0], [13, 18 - j * 12, 0], 2.8, "seal", 2.8, 12);
    mb.box(0, -57, 0, 34, 7, 45, "accent", 2);
    mb.box(0, -64, 0, 39, 10, 53, "grip", 2);
    mb.box(0, -69, 0, 36, 3, 51, "rubber2", 1);
  }
  mb.box(0, 38, 0, 27, 8, 32, "void", 1);
  mb.rod([0, 41, 13], [0, 41, -11], 4.8, "bronze", 4.8, 12);
  mb.rod([0, 41, -11], [0, 41, -19], 4.8, "titan", 1.1, 12);
  mb.finish();
  return { root, mag, well, magSeat, action, main, front, trigger, muzzle, sight, pistol };
}
function sightHood(root, b) {
  const oct = (w, h, c) => [[-w, 76 - h + c], [-w + c, 76 - h], [w - c, 76 - h], [w, 76 - h + c], [w, 76 + h - c], [w - c, 76 + h], [-w + c, 76 + h], [-w, 76 + h - c]];
  function frame(z, w, h, c, inside, d, m) {
    const path = (v) => v.map((pt) => new T6.Vector2(...pt));
    const shape = new T6.Shape(path(oct(w, h, c)));
    shape.holes.push(new T6.Path(path(oct(w - inside, h - inside, c * 0.74)).reverse()));
    const g = new T6.ExtrudeGeometry(shape, { depth: d, bevelSize: 0.44, bevelThickness: 0.54, bevelSegments: 1 });
    b.add(g, 0, 0, z, m, null, 1, 1);
  }
  b.box(0, 48, -43, 64, 15, 88, "oxide", 3);
  b.box(0, 53, -44, 59, 8, 86, "seal", 2);
  b.box(0, 40, -43, 61, 5, 91, "titan", 1);
  frame(-76, 31, 25, 10, 6, 51, "coal");
  frame(-75, 29, 23, 9, 4.52, 6, "gun");
  frame(-69, 31.4, 25.3, 10, 4, 4, "accent");
  frame(-26, 31.45, 25.45, 10, 5.75, 4, "shell");
  frame(-22, 28, 23, 9, 3.8, 2, "seal");
  frame(-20, 26, 21, 8, 1.3, 1, "titan");
  b.box(0, 102, -52, 40, 3, 42, "rubber", 1);
  for (let i = 0; i < 6; i++) b.box(0, 104, -63 + i * 6, 32, 2, 2, "plate", 0.48);
  for (const s of [-1, 1]) {
    b.box(31 * s, 65, -50, 5, 23, 42, "oxide", 2.4);
    b.box(29 * s, 83, -52, 6, 8, 32, "shell", 2);
    b.box(32.2 * s, 83, -52, 1, 2.7, 22, "accent", 0.42);
    b.rod([30 * s, 66, -49], [38 * s, 66, -49], 12, "gun", 11, 20);
    b.rod([38 * s, 66, -49], [40 * s, 66, -49], 10, "seal", 10, 20);
    for (let j = 0; j < 16; j++) {
      const a = j * Math.PI / 8;
      b.box(36 * s, 66 + 11 * Math.cos(a), -49 + 11 * Math.sin(a), 6, 2.2, 2, "titan", 0.45, [a, 0, 0]);
    }
    screw(b, s, 41, 66, -49, 6);
    rearBolt(b, 24 * s, 57, -20, 2.5);
    b.box(18 * s, 55, -19, 6, 2, 2, "light", 0.68);
  }
  b.box(0, 49, -12, 52, 14, 25, "coal", 2);
  b.box(0, 49, 1, 46, 12, 2, "seal", 0.7);
  const glass = new T6.Mesh(new T6.PlaneGeometry(0.049, 0.041), new T6.MeshBasicMaterial({ color: 2604767, opacity: 0.092, transparent: true, depthWrite: false, side: T6.DoubleSide }));
  glass.position.set(0, 0.076, -0.051);
  root.add(glass);
  const led = print(root, [0, 49, 2.1], 44, 10, [0, 0, 0], () => {
  });
  let last;
  return (n) => {
    if (!led || last === n) return;
    const g = led.ctx;
    last = n;
    g.fillStyle = "#081317";
    g.fillRect(0, 0, 512, 120);
    g.fillStyle = n < 7 ? "#ff6930" : "#91ffeb";
    g.font = "bold 110px Barlow, sans-serif";
    g.fillText(("0" + n).slice(-2), 12, 56, 115);
    for (let i = 0; i < 15; i++) {
      g.fillStyle = i < n / 2 ? n < 7 ? "#ff6c2c" : "#88edde" : "#20343b";
      g.fillRect(145 + i * 23, 20, 17, 76);
    }
    led.tex.needsUpdate = true;
  };
}
function createRifle(parent, surface) {
  const w = common(parent, surface, false), { root, action } = w, b = batch(root, surface, "SR-17 / receiver");
  b.side(0, [[51, 2], [54, -20], [34, -38], [12, -50], [-21, -46], [-27, -35], [-57, -35], [-72, -54], [-139, -54], [-150, -9], [-145, 6]], 47, "oxide", 2);
  b.side(0, [[-14, -60], [-54, -60], [-64, -32], [-58, -31], [-49, -54], [-20, -54]], 14, "gun", 1.1);
  b.box(0, -53, -99, 52, 10, 83, "coal", 2.5, [0.085, 0, 0]);
  b.box(0, -58, -99, 50, 3, 81, "rubber", 0.8, [0.085, 0, 0]);
  b.side(0, [[52, 20], [30, 32], [-182, 32], [-207, 19], [-208, -17], [-147, -26], [48, -23], [57, -12]], 53, "gun", 2);
  b.side(0, [[18, 29], [-183, 29], [-201, 15], [-188, -18], [-146, -21], [-112, -12], [-38, -12], [-13, -20], [23, -20]], 57, "paint", 1.5);
  b.side(0, [[50, 23], [27, 29], [10, 28], [2, -22], [50, -22], [60, -13], [60, 11]], 59, "oxide", 2);
  b.side(0, [[24, 27], [14, 27], [7, -20], [16, -20]], 61, "accent", 0.68);
  b.box(0, 30, -140, 37, 7, 363, "seal", 2);
  for (let i = 0; i < 33; i++) b.box(0, 35, 34 - i * 11, 34, 5, 7, "gun", 1.3);
  b.box(0, 34, -148, 13, 4, 376, "oxide", 1);
  for (const s of [-1, 1]) {
    b.side(s * 29, [[-184, -11], [-153, -14], [-117, -4], [-52, -4], [-45, 4], [-51, 11], [-169, 11]], 3, "oxide", 0.8);
    b.side(s * 31, [[-163, -5], [-129, -1], [-120, 6], [-162, 6]], 1, "void", 0.45);
    for (let i = 0; i < 7; i++) b.box(s * 32, 3, -155 + i * 4, 2, 8, 1.5, "gun", 0.55, [0.31, 0, 0]);
    b.box(31 * s, 3, -88, 3, 9, 59, "void", 1.4);
    b.box(32.6 * s, 3, -90, 1.6, 3, 52, "titan", 0.55);
    b.box(29.6 * s, 18, -118, 2, 3, 133, "fog", 0.55);
    b.box(30.8 * s, 18, -140, 1, 3, 21, "accent", 0.36);
    b.box(s * 31, -28, -90, 6, 10, 19, "gun", 2);
    for (let j = 0; j < 3; j++) b.box(34 * s, -28, -96 + j * 5, 2, 7, 2, "titan", 0.5);
    for (const [y, z] of [[22, -188], [-10, -174], [20, -44], [-11, -33], [19, 34], [-10, 43], [-32, -123], [-27, -13]]) screw(b, s, z > 0 ? 31 : y < -22 ? 24 : 29, y, z);
    b.rod([s * 23, -27, 9], [s * 30, -27, 9], 7, "seal", 7, 16);
    b.box(s * 32, -29, 3, 5, 7, 23, "titan", 1.7, [-0.28, 0, 0]);
    b.box(s * 35, -31, -4, 1.6, 4, 5, "accent", 0.6);
    mark(root, [s * 29.2, 14, -15], s);
    stamp(root, [s * 24.8, -39, -105], 49, 13, s, "SR-17", "A17    0418  /  FIELD", "#c6cabc");
    stamp(root, [s * 29.3, 24, -87], 48, 7, s, "STRIDE    /    WORKS", "");
    b.box(32 * s, 1, 36, 5, 28, 17, "coal", 2);
    for (let j = 0; j < 5; j++) b.box(s * 35, -8 + 5 * j, 36, 2, 2.1, 14, "gun", 0.56);
  }
  const a = batch(action, surface, "Action");
  for (let s of [-1, 1]) {
    a.box(35 * s, 4, -57, 12, 11, 12, "oxide", 2);
    a.box(43 * s, 5, -57, 7, 18, 25, "gun", 2);
    for (let j = 0; j < 4; j++) a.box(47 * s, 5, -64 + j * 5, 1.8, 15, 2, "seal", 0.6, [0.15, 0, 0]);
    a.box(43 * s, 14, -57, 4, 1, 18, "accent", 0.45);
  }
  a.finish();
  b.rod([0, 0, 39], [0, 0, 203], 17, "oxide", 16, 20);
  b.rod([0, 0, 67], [0, 0, 153], 13.8, "titan", 14, 20);
  b.box(0, -13, 121, 19, 11, 123, "gun", 2);
  for (let i = 0; i < 5; i++) b.rod([-10, -14, 76 + i * 9], [10, -14, 76 + i * 9], 2.4, "void");
  for (let [z, m] of [[59, "seal"], [65, "titan"], [70, "gun"], [111, "accent"], [118, "seal"]]) b.rod([0, 0, z], [0, 0, z + 5], 21, m, 21, 16);
  b.side(0, [[96, 11], [109, 20], [198, 20], [212, 6], [211, -71], [192, -69], [174, -24], [122, -18], [100, -10]], 40, "coal", 2);
  b.side(0, [[111, 23], [196, 23], [208, 13], [207, -1], [118, 6], [105, 11]], 48, "rubber2", 2);
  b.side(0, [[112, -15], [180, -63], [201, -65], [202, -74], [176, -73], [99, -20]], 16, "oxide", 1.5);
  b.side(0, [[199, 11], [218, 11], [228, -75], [200, -74], [186, -16]], 46, "gun", 1.5);
  b.side(0, [[211, 18], [224, 18], [236, -77], [218, -80]], 50, "seal", 2);
  for (let i = 0; i < 10; i++) b.box(0, 11 - i * 9.3, 224 + i * 1.2, 47, 5, 6, "rubber2", 1.8, [-0.1, 0, 0]);
  for (let s of [-1, 1]) {
    b.side(21 * s, [[124, 1], [177, -3], [191, -25], [163, -16], [137, -12]], 4, "seal", 0.6);
    b.side(24 * s, [[139, -3], [173, -6], [179, -12], [145, -9]], 1.2, "shell", 0.38);
    b.box(25 * s, -27, 206, 3, 65, 5, "accent", 0.8, [-0.1, 0, 0]);
    b.box(13 * s, 24.72, 159, 4, 2, 78, "seal", 0.77);
    screw(b, s, 25, -10, 202, 4);
  }
  b.box(0, 24, 94, 12, 3, 24, "accent", 0.7);
  const tube = (z, d, r, m, n = 18, y = 0, r2 = r) => b.rod([0, y, z], [0, y, z - d], r, m, r2, n);
  tube(-165, 335, 12, "oxide", 24);
  tube(-179, 210, 18, "seal", 12);
  b.box(0, 18, -289, 45, 19, 215, "gun", 3);
  b.box(0, -17, -286, 45, 17, 218, "coal", 3);
  b.box(0, -27, -288, 32, 7, 210, "oxide", 2);
  b.box(0, 28, -304, 32, 5, 187, "gun", 1);
  for (let i = 0; i < 6; i++) b.box(0, 34, -330 - i * 11, 33, 6, 7, "gun", 1.4);
  for (let s of [-1, 1]) {
    b.side(s * 23, [[-187, 21], [-201, 27], [-382, 27], [-391, 18], [-385, 8], [-197, 8]], 6, "paint", 1);
    b.side(s * 23, [[-194, -9], [-381, -9], [-392, -16], [-378, -26], [-195, -23]], 6, "gun", 1);
    for (let j = 0; j <= 8; j++) {
      let z = -196 - j * 23;
      b.side(s * 23, [[z + 3, 14], [z - 6, 14], [z - 15, -13], [z - 5, -13]], 6.9, "oxide", 0.75);
      if (j < 8) b.box(s * 26.4, 19, z - 12, 1.7, 6, 14, "seal", 0.8, [0.09, 0, 0]);
    }
    b.box(s * 27, -15, -289, 2, 3, 176, "accent", 0.54);
    for (let i = 0; i < 6; i++) b.box(s * 27, -20, -311 - i * 12, 2, 4, 7, "void", 0.6);
    for (let i of [-205, -268, -371]) screw(b, s, 27, -16, i, 2.65);
  }
  for (let [z, d, r, m, n] of [[-381, 13, 31, "oxide", 8], [-394, 6, 30, "accent", 8], [-400, 8, 29, "gun", 8], [-408, 16, 18, "oxide"], [-424, 16, 14, "titan"], [-440, 8, 18, "seal"], [-448, 5, 19, "bronze"], [-453, 46, 21, "gun", 12], [-499, 8, 22, "oxide", 12], [-507, 1, 15, "titan", 24], [-508, 1, 11, "void", 24]]) tube(z, d, r, m, n);
  for (let i = 0; i < 6; i++) {
    let a2 = i * Math.PI / 3;
    for (let j = 0; j < 3; j++) b.box(Math.sin(a2) * 20, Math.cos(a2) * 20, -462 - j * 14, 13, 2, 8, "void", 0.8, [0, 0, -a2]);
  }
  b.box(0, 36, -381, 15, 32, 15, "oxide", 3);
  b.box(0, 51, -372, 5, 4, 2, "light", 0.6);
  w.readout = sightHood(root, b);
  w.readout(30);
  b.finish();
  return w;
}
function createPistol(parent, surface) {
  const w = common(parent, surface, true), { root, action } = w, b = batch(root, surface, "VX-9 / frame");
  b.side(0, [[27, -5], [-172, -5], [-166, -19], [-65, -19], [-56, -23], [-22, -19], [-9, -30], [19, -27], [36, -21]], 33, "coal", 1.7);
  b.side(0, [[-70, -16], [-61, -43], [-19, -44], [-18, -38], [-56, -37], [-60, -17]], 13, "oxide", 1.25);
  b.box(0, -19, -121, 27, 6, 88, "gun", 2);
  for (let i = 0; i < 8; i++) b.box(0, -23, -91 - i * 10, 29, 4, 6, "oxide", 1);
  for (let s of [-1, 1]) {
    b.box(18 * s, -13, -125, 3, 5, 76, "seal", 1);
    b.box(20 * s, -13, -131, 1, 2, 55, "accent", 0.4);
    b.box(s * 19, -15, -30, 5, 10, 33, "gun", 1);
    for (let j = 0; j < 6; j++) b.box(22 * s, -15, -40 + j * 4, 1.6, 6, 2, "titan", 0.45, [0.31, 0, 0]);
    screw(b, s, 19, -17, 9, 3.5);
    screw(b, s, 18, -13, -59, 3);
  }
  b.rod([0, 1, -88], [0, 1, -184], 10.4, "gun", 10.4, 24);
  b.rod([0, 1, -176], [0, 1, -182], 12.6, "titan", 12, 24);
  b.rod([0, 1, -184], [0, 1, -184.6], 7.5, "void", 7.5, 24);
  b.rod([0, -14, -169], [0, -14, -174], 5, "titan", 5, 18);
  b.finish();
  const a = batch(action, surface, "VX-9 / slide");
  a.side(0, [[28, 8], [20, 17], [-167, 17], [-176, 10], [-176, -6], [26, -6]], 36, "oxide", 1.65);
  a.side(0, [[11, 10], [3, 14], [-166, 14], [-173, 7], [-170, -3], [8, -3]], 39, "paint", 1);
  a.box(0, 15, -77, 29, 6, 186, "gun", 2);
  a.box(0, 18, -122, 8, 2, 79, "seal", 0.6);
  a.box(0, 18, -57, 22, 2, 46, "void", 0.7);
  a.box(1, 18.5, -57, 18, 2.5, 38, "titan", 0.7);
  a.box(0, 19, 3, 37, 4, 26, "seal", 1);
  a.box(0, 7, 26, 35, 19, 9, "gun", 2);
  a.box(0, 7, 31, 26, 17, 3, "seal", 0.86);
  a.box(0, 6, 33, 18, 11, 1.6, "plate", 0.66);
  for (let j = 0; j < 3; j++) a.box(0, 3 + j * 3, 34, 14, 1.5, 1, "rubber", 0.3);
  a.box(0, 14, 33, 10, 2, 1.3, "accent", 0.55);
  for (let s of [-1, 1]) {
    a.side(s * 20, [[20, 12], [-23, 12], [-30, -5], [20, -5]], 2, "oxide", 0.45);
    for (let j = 0; j < 7; j++) a.box(s * 22, 4, 14 - j * 5.7, 2, 16, 3, "shell", 0.65, [0.34, 0, 0]);
    for (let j = 0; j < 5; j++) {
      a.box(s * 20, 5, -137 - j * 7, 1.3, 13, 4, "gun", 0.6, [0.35, 0, 0]);
      a.box(s * 13, 18, -137 - j * 7, 5, 1, 4, "seal", 0.24);
    }
    a.box(s * 12, 24, 3, 12, 12, 16, "oxide", 1.4);
    a.box(s * 12, 25, 11, 6, 3, 1.5, "light", 0.6);
    rearBolt(a, s * 13, 5, 31, 2.7);
    a.box(s * 20, 4, -29, 1.6, 16, 3, "accent", 0.44, [0.34, 0, 0]);
    stamp(action, [s * 20.2, 5, -85], 53, 14, s, "VX-9", "09 \u2022 2411    /    STRIDE");
    mark(action, [s * 20.2, 6, -46], s);
  }
  a.box(0, 22, -160, 7, 13, 12, "oxide", 1);
  a.box(0, 24, -153, 4, 5, 2, "light", 0.5);
  a.finish();
  return w;
}
function createSticks(parent, surface) {
  return [-1, 1].map((s) => {
    const root = node(parent, "Flight control", s * 162, -119, -465), b = batch(root, surface);
    b.rod([0, -103, 0], [0, 48, 0], 17, "rubber", 16, 24);
    for (let i = 0; i < 5; i++) b.rod([0, -95 + i * 7, 0], [0, -90 + i * 7, 0], 37 - i * 4, "coal", 34 - i * 4, 18);
    b.box(0, 48, 0, 50, 38, 53, "oxide", 6, [-0.18, 0, 0]);
    b.box(0, 63, 0, 43, 9, 45, "shell", 3, [-0.18, 0, 0]);
    b.rod([0, 65, 2], [0, 72, 2], 10, "accent", 9, 16);
    b.box(0, 56, 27, 22, 3, 3, "light", 0.75);
    b.finish();
    root.rotation.x = -0.13;
    return root;
  });
}

// model/animation.mjs
import * as T8 from "three";

// kit/arsenal.mjs
var WEAPONS = Object.freeze([
  Object.freeze({ id: "SR-17", automatic: true, capacity: 30, interval: 0.117, reload: 1.46, insert: 0.69 }),
  Object.freeze({ id: "VX-9", automatic: false, capacity: 12, interval: 0.179, reload: 1.08, insert: 0.65 })
]);

// model/interaction.mjs
import * as T7 from "three";
var sat = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
var ease = (a, b, t) => {
  const x = sat((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
var band = (a, b, c, d, t) => ease(a, b, t) * (1 - ease(c, d, t));
var rot = (x = 0, y = 0, z = 0) => new T7.Quaternion().setFromEuler(new T7.Euler(x, y, z, "YXZ"));
function target(pos, q, pose) {
  return { pos, rot: q, pose: typeof pose === "string" ? fingerPose(pose) : pose };
}
function blendTarget(a, b, t) {
  return target(a.pos.clone().lerp(b.pos, t), a.rot.clone().slerp(b.rot, t), blendPose(a.pose, b.pose, t));
}
function gripTarget(socket, s, pose, delta = V(), twist = rot()) {
  socket.updateWorldMatrix(true, false);
  const q = socket.getWorldQuaternion(new T7.Quaternion()).multiply(twist);
  const center = socket.getWorldPosition(V()).add(delta.clone().applyQuaternion(q));
  const offset = V(0.034 * s, -4e-3, 0.079).applyQuaternion(q);
  return target(center.add(offset), q, pose);
}
function worldTarget(matrix, camera, pose) {
  camera.updateWorldMatrix(true, false);
  const m = new T7.Matrix4().multiplyMatrices(camera.matrixWorldInverse, matrix);
  const p = V(), q = new T7.Quaternion();
  m.decompose(p, q, V());
  return target(p, q, pose);
}
function freeHand(s, pose = "relax", lift = 0) {
  return target(V(0.188 * s, -0.218 + lift, -0.337), rot(0.29, 0.28 * s, -s * 0.61), pose);
}
function recoveredHand(s) {
  return target(V(0.228 * s, -0.428, -0.192), rot(-0.54, 0.21 * s, -s * 0.82), "relax");
}
function climbTarget(s, plan, camera, radius = 0.305) {
  const t = plan.fraction, dx = Math.sign(plan.tx - plan.ax), dz = Math.sign(plan.tz - plan.az);
  const offset = s < 0 ? 0 : 0.053;
  const hold = band(2e-3 + offset, 0.291 + offset, plan.ladder ? 0.68 : 0.45, plan.ladder ? 0.879 : 0.746, t);
  const up = plan.ladder ? ease(0.46, 0.62, t) : 1;
  let y = plan.ty + 0.027, z = 0.056;
  let reach = 0;
  if (plan.ladder) {
    const high = plan.y + plan.rise * ease(0.07, 0.79, t) + 1.56 - 0.43 * Math.sin(t * Math.PI);
    const travel = (high - 0.22) / 0.331;
    const pair = (travel - (s > 0 ? 1 : 0)) / 2;
    const i = Math.floor(pair), stroke = ease(0.15, 0.945, pair - i);
    const rung = Math.min(11, Math.max(0, 2 * (i + stroke) + (s > 0 ? 1 : 0)));
    reach = Math.sin(stroke * Math.PI);
    y = T7.MathUtils.lerp(0.22 + rung * 0.331 - 0.045 + reach * 0.025, y, up);
    z = T7.MathUtils.lerp(0.169 + reach * 0.02, z, up);
  }
  const base = rot(0, Math.atan2(-dx, -dz), 0);
  const p = V(s * 0.151, y, z).applyQuaternion(base).add(V(plan.ax + dx * (radius + 0.018), 0, plan.az + dz * (radius + 0.018)));
  const q = base.multiply(rot((1 - up) * 0.83 + 0.17, -s * 0.11, s * Math.PI / 2));
  const pose = blendPose("lip", "open", reach);
  const goal = worldTarget(new T7.Matrix4().compose(p, q, V(1, 1, 1)), camera, pose);
  const far = goal.pos.distanceTo(V(s * 0.182, -0.175, s < 0 ? 0.085 : 0.122));
  const k = hold * (1 - ease(0.604, 1.44, far));
  if (far > 0.625) {
    const center = V(s * 0.182, -0.175, s < 0 ? 0.085 : 0.122);
    goal.pos.sub(center).setLength(0.625).add(center);
  }
  const release = plan.ladder ? ease(0.54, 0.735, t) : ease(0.37, 0.588, t);
  const rest = blendTarget(freeHand(s, "open", -0.13), recoveredHand(s), release);
  return blendTarget(rest, goal, k);
}
function wallClearance(camera, boxes = []) {
  const f = camera.getWorldDirection(V()), start = camera.position;
  const right = V(1, 0, 0).applyQuaternion(camera.quaternion);
  const ray = new T7.Ray(), box = new T7.Box3(), v = V();
  let nearest = Infinity;
  for (const offset of [0, 0.111, -0.048]) {
    ray.origin.copy(start).addScaledVector(right, offset);
    ray.origin.y -= 0.083;
    ray.direction.copy(f);
    for (const b of boxes) {
      box.min.set(b.l, b.lo, b.n);
      box.max.set(b.r, b.hi, b.f);
      if (ray.intersectBox(box, v)) nearest = Math.min(nearest, v.distanceTo(ray.origin));
    }
  }
  return nearest;
}
function exposureAt(eye, boxes = []) {
  let shade = 0;
  for (const b of boxes) {
    if (b.lo < eye.y + 0.01 || b.lo > eye.y + 5) continue;
    const x = Math.max(0, eye.x - b.r, b.l - eye.x), z = Math.max(0, eye.z - b.f, b.n - eye.z);
    shade = Math.max(shade, 1 - ease(0, 0.75, Math.hypot(x, z)));
  }
  return 1 - 0.56 * shade;
}

// model/animation.mjs
var mix2 = T8.MathUtils.lerp;
function mechanism(w, state, kick = 0, manual = {}) {
  const { pistol, mag, well, trigger } = w;
  const u = state.action === "reload" ? state.progress : 0, insert = WEAPONS[state.slot].insert;
  const drop = manual.mag ?? band(0.235, 0.403, 0.47, insert, u);
  const rack = manual.slide ?? Math.max(band(0.77, 0.835, 0.835, 0.917, u), kick, pistol && state.ammo[1] === 0 && u < insert ? 1 : 0);
  const seat = band(insert - 0.042, insert, insert, insert + 0.083, u);
  const grip = band(0.056, 0.212, insert + 9e-3, 0.88, u);
  mag.position.copy(well.position);
  mag.quaternion.copy(well.quaternion);
  mag.translateY(-(pistol ? 0.117 : 0.132) * drop);
  mag.position.x -= 0.029 * drop * drop;
  mag.position.z += 0.028 * drop * drop;
  mag.rotateZ(-0.18 * drop * drop);
  w.action.position.z = (pistol ? 0.034 : 0.043) * rack;
  trigger.rotation.x = -kick * 0.3;
  w.readout?.(state.ammo[0]);
  return { drop, rack, grip, seat };
}
function weaponPose(w, state, v, eye, o) {
  const ads = v.ads, loose = 1 - ads, p = eye.phase, m = eye.weight * loose, pistol = w.pistol;
  const speed = v.fast * loose, lean = v.lean * loose;
  const { root: g } = w, { kick, time, aspect, settings: a } = o;
  const narrow = sat((1.43 - aspect) / 0.85);
  const progress = state.progress, action = state.action;
  const jab = action === "melee" ? band(0.01, 0.31, 0.355, 0.91, progress) : 0;
  const clear = action === "melee" ? band(0, 0.18, 0.64, 1, progress) : 0;
  const swap = action === "swap" ? Math.sin(progress * Math.PI) ** 1.65 : 0;
  const load = action === "reload" ? band(0, 0.215, 0.76, 1, progress) : 0;
  const { drop, grip, seat } = mechanism(w, state, kick, o.manual);
  const near = ease(0.81, 0.27, o.distance) * loose;
  const pulse = Math.sin(time * 1.95) * 16e-4 * o.motion * loose;
  const yaw = (pistol ? 0.163 : 0.238) * loose + 0.29 * speed + lean * 0.029 + a.yaw * D * loose;
  const pitch = (pistol ? 0.086 : 0.065) * loose + 0.017 * m * Math.sin(2 * p) - 0.055 * speed + a.pitch * D * loose;
  let roll = -0.124 * loose + 0.053 * Math.sin(p) * m + 0.28 * speed - 0.172 * v.slide * loose + a.roll * D * loose;
  const x = ((pistol ? 0.084 : 0.106) - 0.063 * narrow + a.x / 1e3) * loose + Math.sin(p) * 0.011 * m - (o.swayX + 8e-3 * lean) * loose - 0.023 * speed;
  const y = mix2((pistol ? -0.111 : -0.125) - 0.023 * narrow + a.y / 1e3, -w.sight.position.y, ads) + Math.sin(2 * p - 0.62) * 8e-3 * m + pulse - o.swayY * loose + eye.drop * 0.34 * loose - 0.016 * speed;
  const z = (pistol ? -0.442 : -0.343) + loose * (a.z / 1e3 - 0.042 * narrow) + (pistol ? 0.017 : 0.041) * ads + Math.cos(2 * p) * 5e-3 * m;
  const pos = V(x, y, z), r = rot(pitch, yaw, roll);
  const recoil = rot(kick * (pistol ? 0.132 : 0.065) * (1 - 0.84 * ads), 0, -0.032 * kick * loose);
  r.multiply(recoil);
  pos.z += kick * (pistol ? 0.029 : 0.024);
  if (ads > 0) pos.addScaledVector(w.sight.position.clone().sub(w.sight.position.clone().applyQuaternion(recoil)), ads);
  pos.lerp(V((pistol ? 0.116 : 0.127) - narrow * 0.066, (pistol ? 2e-3 : -0.023) - drop * 6e-3 + seat * 0.017, pistol ? -0.463 : -0.399), load);
  r.slerp(rot(-0.061 + 0.04 * seat, 0.7, -0.826 + 0.05 * drop), load);
  const wall = near * (1 - load) * (1 - clear);
  pos.z += 0.068 * wall + 0.064 * Math.max(swap, v.climbing);
  pos.x += 0.014 * wall;
  pos.y -= 0.026 * wall + 0.31 * swap + 0.185 * clear + 0.26 * v.climbing;
  pos.x += 0.096 * clear;
  const angle = rot(-0.84 * wall - 0.63 * swap - 0.38 * clear - 0.44 * v.climbing, 0.34 * wall, 0.18 * wall + 0.55 * clear - 0.38 * swap);
  r.multiply(angle);
  g.position.copy(pos);
  g.quaternion.copy(r);
  g.updateMatrixWorld();
  const right = gripTarget(w.main, 1, pistol ? "pistol" : "rifle", V(), rot(0.26, 0.12, 0));
  right.pose[1][0] += kick * 5;
  right.pose[1][1] += kick * 6;
  let left = pistol ? gripTarget(w.front, -1, "brace", V(-0.018, -0.011, -0.032), rot(0.235, -0.31, 0.018)) : gripTarget(w.front, -1, "fore", V(0, 0, a.support / 1e3), rot(0.14, -0.235, 0));
  if (grip) {
    const grab = pistol ? gripTarget(w.magSeat, -1, "brace", V(-4e-3, 8e-3, -7e-3), rot(1.04, -0.91, 0.73)) : gripTarget(w.magSeat, -1, "mag", V(-2e-3, -2e-3, -0.013), rot(0.56, -0.51, 0));
    left = blendTarget(left, grab, grip);
    left.pos.y -= 0.063 * Math.sin(grip * Math.PI);
    left.pos.x -= 0.061 * Math.sin(grip * Math.PI);
    left.pose = blendPose(left.pose, "relax", 0.59 * Math.sin(grip * Math.PI));
  }
  if (clear) {
    const punch = target(V(-0.245 + 0.225 * jab - 0.017 * Math.sin(progress * Math.PI * 2), -0.238 + 0.229 * jab, -0.238 - 0.279 * jab), rot(-0.17 * jab, -0.16, -1.02 * jab), "fist");
    left = blendTarget(left, punch, clear);
  }
  const handoff = ease(0.65, 1, swap);
  return handoff ? {
    left: blendTarget(left, freeHand(-1, "relax", -0.195), handoff),
    right: blendTarget(right, freeHand(1, "relax", -0.195), handoff),
    wall,
    grip
  } : { left, right, wall, grip };
}
function interactionPose(kind, s, time, sticks, plan, camera, radius) {
  if (plan) return climbTarget(s, plan, camera, radius);
  if (kind === "sticks") {
    const a = band(0, 0.32, 0.74, 1, time);
    const obj = sticks[s > 0 ? 1 : 0];
    obj.rotation.x = -0.13 + 0.18 * Math.sin(13 * time) * band(0.34, 0.43, 0.63, 0.71, time);
    const dst = gripTarget(obj, s, "stick", V(), rot(0.25, 0.12 * s, 0));
    const reach = blendTarget(freeHand(s, "open", -0.07), dst, a);
    reach.pose = blendPose("open", "stick", band(0.19, 0.37, 0.696, 0.83, time));
    reach.pos.x += s * (1 - a) * 0.062;
    return reach;
  }
  const pose = kind === "grab" ? blendPose("open", "fist", band(0.07, 0.38, 0.57, 0.89, time)) : kind === "stow" ? "relax" : kind;
  const item = freeHand(s, pose, kind === "stow" ? -0.168 : 0.056);
  item.rot.multiply(rot(-0.04, 0.09 * s, -0.09 * s));
  return item;
}

// model/vfx.mjs
import * as T9 from "three";
function createFlash(scene) {
  const light = new T9.PointLight(16747327, 0, 0.68, 1.4);
  const mat = new T9.ShaderMaterial({
    transparent: true,
    blending: T9.AdditiveBlending,
    depthWrite: false,
    uniforms: { power: { value: 0 }, phase: { value: 0 } },
    vertexShader: "varying vec2 xy;void main(){xy=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 xy;uniform float power,phase;
 void main(){
  float d=length(xy),a=atan(xy.x,xy.y)+phase;
  float l=.15+.24*pow(abs(cos(3.*a)),15.)+.068*sin(15.*a);
  float glow=.32*exp(-8.*d)+1.25*pow(1.-smoothstep(.0,l,d),2.);
  gl_FragColor=vec4(vec3(1.,.44,.11)+vec3(.36,.48,.62)*(1.-smoothstep(.0,.08,d)),power*glow);
 }`
  });
  const sprite = new T9.Mesh(new T9.PlaneGeometry(0.245, 0.245), mat);
  sprite.name = "Muzzle / impulse";
  light.name = "Muzzle / spill";
  scene.add(sprite, light);
  return { sprite, light, update(w, power, camera) {
    sprite.visible = light.visible = power > 5e-3;
    if (!sprite.visible) return;
    w.muzzle.getWorldPosition(sprite.position);
    sprite.quaternion.copy(camera.quaternion);
    light.position.copy(sprite.position);
    light.intensity = 0.62 * power;
    mat.uniforms.power.value = power;
    mat.uniforms.phase.value = (w.pistol ? 12 : 30) - w.root.userData.ammo;
  } };
}

// model/viewmodel.mjs
var defaults = () => ({ fov: 50, x: 0, y: 0, z: 0, pitch: 0, yaw: 0, roll: 0, support: 0 });
function viewFov(base, aspect, ads = 0) {
  return base - 5 * ads + Math.min(24, Math.max(0, 1.36 - aspect) * 26);
}
function createViewmodel({ settings = defaults(), surfaces = createSurfaces(), weapons = [createRifle, createPistol], handFactory, arms: withArms = true, lights = true } = {}) {
  const scene = new T10.Scene(), camera = new T10.PerspectiveCamera(46, 1, 9e-3, 8);
  const arms = withArms ? createArms(scene, surfaces, handFactory) : null;
  const guns = weapons.map((f) => f(scene, surfaces)), sticks = createSticks(scene, surfaces);
  const key = new T10.DirectionalLight(16773081, 2.9), rim = new T10.DirectionalLight(13100287, 2.62);
  const sky = new T10.HemisphereLight(13426431, 9930365, 1.61);
  if (lights) {
    scene.add(key, rim, sky);
    scene.environment = lightTent();
  }
  const flash = createFlash(scene);
  function illuminate(profile = "studio", sun, exposure = 1) {
    const dark = profile === "night", warm = profile === "sun", range = profile === "range";
    key.position.copy(sun || V(-2, 3.6, 2));
    rim.position.set(2, 1, -2.4);
    key.color.set(dark ? 9553919 : warm ? 16760970 : 16772568);
    rim.color.set(dark ? 16737068 : warm ? 16765088 : 11853823);
    sky.color.set(dark ? 9489151 : 15003903);
    sky.groundColor.set(warm ? 11503993 : 9537930);
    sky.intensity = (dark ? 0.91 : 1.54) * exposure;
    key.intensity = (dark ? 1.68 : range ? 2.52 : 3.12) * exposure;
    rim.intensity = (dark ? 3.9 : range ? 1.69 : 2.75) * exposure;
    scene.environmentIntensity = (dark ? 0.42 : range ? 0.95 : 0.89) * exposure;
  }
  let kick = 0, glow = 0, yaw, pitch, swayX = 0, swayY = 0, dist = 1, bright = 1;
  const api = {
    scene,
    camera,
    arms,
    guns,
    sticks,
    surfaces,
    flash,
    settings,
    illuminate,
    reset() {
      yaw = pitch = void 0;
      swayX = swayY = kick = glow = 0;
      dist = bright = 1;
    },
    fire() {
      kick = glow = 1;
    },
    pose(o) {
      const { state, eye, aspect, kind, plan } = o;
      const v = o.v.ads > 0.9999 && o.v.ads < 1 ? { ...o.v, ads: 1 } : o.v;
      const duration = plan?.duration || 1;
      const grasp = plan ? ease(0, 0.072 / duration, plan.fraction) : 0;
      const recovery = ease(0.11, 0.855, v.climbing);
      const equipped = (!kind || kind === "armed" || kind === "stow") && guns.length;
      const armed = equipped && !plan && kind !== "stow";
      const gun = guns[state.slot];
      api.gun = gun;
      const lens = viewFov(settings.fov, aspect, v.ads);
      const fov = plan && o.worldCamera ? T10.MathUtils.lerp(lens, o.worldCamera.fov, grasp) : lens;
      camera.aspect = aspect;
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      for (const w of guns) w.root.visible = !!armed && w === gun;
      for (const stick of sticks) stick.visible = kind === "sticks";
      const poses = equipped && (!plan || grasp < 1) ? weaponPose(gun, state, v, eye, { kick: 0, motion: 1, time: 0, swayX: 0, swayY: 0, distance: 1, ...o, settings }) : {};
      if (gun) gun.root.userData.ammo = state.ammo[state.slot];
      if (arms) {
        arms.root.visible = true;
        for (const [i, side] of ["left", "right"].entries()) {
          const arm = arms[side], edit = o.edit?.[side] || {};
          let pose = poses[side];
          if (plan || !pose) {
            const contact = interactionPose(kind || "relax", arm.side, o.phase || 0, sticks, plan, o.worldCamera, o.radius);
            pose = pose ? blendTarget(pose, contact, grasp) : contact;
          }
          if (!plan && recovery) pose = blendTarget(pose, recoveredHand(arm.side), recovery);
          if (edit.grip) pose.pose = edit.grip;
          arm.solve(pose, { offsets: edit.offsets, weight: edit.weight, pole: edit.pole });
          surfaces.u.contacts.value[i].copy(arm.hand.contact.getWorldPosition(V()));
        }
      }
      api.targets = poses;
      flash.update(gun, armed ? o.glow || 0 : 0, o.cam || camera);
      return api;
    },
    draw(renderer, s, v, eye, dt, aspect, time, motion, state, worldCamera, world, radius, kind) {
      const dx = s.yaw - (yaw ?? s.yaw), dy = s.pitch - (pitch ?? s.pitch);
      yaw = s.yaw;
      pitch = s.pitch;
      swayX = swayX * Math.exp(-14 * dt) + sat(dx * 0.067, -0.016, 0.016);
      swayY = swayY * Math.exp(-14 * dt) + sat(dy * 0.049, -0.012, 0.012);
      const close = wallClearance(worldCamera, world.boxes);
      const a = dt ? 1 - Math.exp(-18 * dt) : 1;
      dist += (Math.min(1, close) - dist) * a;
      bright += (exposureAt(eye, world.boxes) - bright) * a;
      const sun = V(0.78, 0.66, -0.54).applyQuaternion(worldCamera.quaternion.clone().invert());
      illuminate("range", sun, bright);
      if (scene.environment) scene.environmentRotation.setFromQuaternion(worldCamera.quaternion.clone().invert());
      api.pose({ state, v, eye, time, motion, aspect, kind, plan: s.climb, worldCamera, radius, kick, glow, swayX, swayY, distance: dist });
      if (s.climb) {
        camera.near = worldCamera.near;
        camera.far = worldCamera.far;
        camera.updateProjectionMatrix();
      } else {
        if (camera.near !== 9e-3) {
          camera.near = 9e-3;
          camera.far = 8;
          camera.updateProjectionMatrix();
        }
        renderer.clearDepth();
      }
      renderer.render(scene, camera);
      glow = Math.max(0, glow - dt * 18);
      kick *= Math.exp(-21 * dt);
    },
    dispose() {
      const all = /* @__PURE__ */ new Set();
      scene.traverse((o) => {
        for (const r of [o.geometry, o.material, o.material?.map]) if (r) all.add(r);
      });
      for (const r of all) r.dispose?.();
      scene.environment?.dispose();
      surfaces.dispose();
    }
  };
  illuminate();
  return api;
}
export {
  DIGITS,
  GRIPS,
  blendPose,
  blendTarget,
  climbTarget,
  createArm,
  createArms,
  createFlash,
  createHand,
  createPistol,
  createRifle,
  createSticks,
  createSurfaces,
  createViewmodel,
  defaults,
  exposureAt,
  fingerPose,
  finishes,
  freeHand,
  gripTarget,
  interactionPose,
  lengths,
  lightTent,
  mechanism,
  setFingerPose,
  solveArm,
  target,
  viewFov,
  wallClearance,
  weaponPose,
  worldTarget
};
