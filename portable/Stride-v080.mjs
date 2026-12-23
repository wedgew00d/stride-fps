// STRIDE v0.8.0 | Y up, -Z forward | See README.md for the integration example.

// kit/traversal.mjs
var limit = (x) => Math.min(1, Math.max(0, x));
var smooth = (x) => limit(x) ** 2 * (3 - 2 * limit(x));
var mix = (a, b, t) => a + (b - a) * t;
function climbPoint(plan, fraction) {
  const { x, y, z, ax, az, tx, ty, tz, ladder } = plan;
  const approach = smooth(fraction / (ladder ? 0.13 : 0.21));
  const lift = smooth((fraction - 0.07) / (ladder ? 0.72 : 0.58));
  const over = smooth((fraction - (ladder ? 0.79 : 0.65)) / (ladder ? 0.21 : 0.35));
  return { x: mix(mix(x, ax, approach), tx, over), y: mix(y, ty, lift), z: mix(mix(z, az, approach), tz, over) };
}
function safe(plan, world, t) {
  const count = Math.ceil((plan.rise + 2 * plan.gap + 1.1) * 28);
  for (let i = 0; i <= count; i++) {
    const p = climbPoint(plan, i / count);
    if (!world.clear(p.x, p.y, p.z, t.radius, t.height)) return false;
  }
  return true;
}
function findClimb(s, world, t) {
  if (s.climb || s.slide || !t.climbReach) return null;
  if (world.findClimb) return world.findClimb(s, t);
  if (!world.boxes) return null;
  let result = null, best = Infinity;
  const fx = Math.sin(s.yaw), fz = -Math.cos(s.yaw), r = t.radius;
  for (const b of world.boxes) {
    if (!b.climbable) continue;
    const rise = b.hi - s.y;
    if (rise < t.stepUp + 0.04 || rise > t.ladderHeight || b.lo > s.y + 0.16) continue;
    const outsideX = s.x < b.l ? -1 : s.x > b.r ? 1 : 0;
    const outsideZ = s.z < b.n ? -1 : s.z > b.f ? 1 : 0;
    if (!!outsideX === !!outsideZ) continue;
    const nx = outsideX, nz = outsideZ;
    const facing = -(fx * nx + fz * nz);
    if (facing < 0.49) continue;
    const gap = (nx ? Math.abs(s.x - (nx < 0 ? b.l : b.r)) : Math.abs(s.z - (nz < 0 ? b.n : b.f))) - r;
    if (gap < -2e-3 || gap > t.climbReach) continue;
    const ladder = b.climbable === "ladder" && rise > t.mantleHeight;
    if (ladder && b.ladderAxis && b.ladderAxis !== (nx ? "x" : "z")) continue;
    if (ladder && Math.abs(nx ? s.z - (b.n + b.f) / 2 : s.x - (b.l + b.r) / 2) > (b.ladderHalfWidth ?? Infinity)) continue;
    if (!ladder && rise > t.mantleHeight) continue;
    if (!s.grounded && s.vy < -10) continue;
    const score = gap + 0.8 * (1 - facing);
    if (score >= best) continue;
    const move = gap - 0.018;
    const ax = s.x - nx * move, az = s.z - nz * move;
    const tx = s.x - nx * (gap + r + r + 0.145), tz = s.z - nz * (gap + r + r + 0.145);
    if (tx < b.l + r || tx > b.r - r || tz < b.n + r || tz > b.f - r) continue;
    const duration = ladder ? 0.42 + rise * 0.32 : 0.31 + 0.17 * rise + 0.086 * gap;
    const plan = {
      x: s.x,
      y: s.y,
      z: s.z,
      ax,
      az,
      tx,
      ty: b.hi,
      tz,
      rise,
      ladder,
      duration,
      material: b.material,
      gap,
      elapsed: 0,
      fraction: 0
    };
    if (!safe(plan, world, t)) continue;
    best = score;
    result = plan;
  }
  return result;
}
function climbTick(s, world, t, dt, emit2) {
  const plan = s.climb;
  const before = plan.fraction;
  plan.elapsed += dt;
  const f = plan.fraction = limit(plan.elapsed / plan.duration);
  const p = climbPoint(plan, f);
  if (!world.clear(p.x, p.y, p.z, t.radius, t.height)) {
    s.climb = null;
    s.vy = 0;
    s.grounded = false;
    emit2(s, "climbAbort");
    return;
  }
  s.x = p.x;
  s.y = p.y;
  s.z = p.z;
  if (plan.ladder) {
    for (const at of [0.26, 0.44, 0.61]) if (before < at && f >= at) emit2(s, "grip");
  }
  if (before < 0.7 && f >= 0.7) emit2(s, "pull");
  if (f >= 1) {
    s.climb = null;
    s.grounded = true;
    s.material = plan.material;
    s.grace = t.grace;
    emit2(s, "climbEnd", plan.rise);
  }
}

// kit/controller.mjs
var STEP = 1 / 120;
var clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
var damp = (x, to, k, dt) => x + (to - x) * (1 - Math.exp(-k * dt));
var core = {
  walk: 5.28,
  run: 8.95,
  duck: 2.72,
  aim: 2.46,
  back: 0.85,
  accel: 58,
  runAccel: 52,
  brake: 63,
  reverse: 80,
  jump: 7.25,
  gravity: 23.2,
  air: 16.8,
  airCap: 10.6,
  airKick: 1.65,
  grace: 0.092,
  buffer: 0.126,
  slideThreshold: 6.4,
  slideKick: 1.3,
  slideCap: 10.45,
  slideBuffer: 0.115,
  slideTime: 0.67,
  slideDrag: 0.61,
  slideTurn: 1.21,
  slideCooldown: 0.94,
  slideWait: 0.31,
  climbReach: 1.08,
  mantleHeight: 2.45,
  ladderHeight: 4.6,
  radius: 0.305,
  height: 1.81,
  lowHeight: 1.16,
  stepUp: 0.39,
  stepDown: 0.34,
  eye: 1.666,
  lowEye: 1.033,
  slideEye: 0.866
};
var PROFILES = Object.freeze({
  CORE: Object.freeze(core),
  SNAP: Object.freeze({
    ...core,
    walk: 5.08,
    run: 8.55,
    accel: 77,
    runAccel: 70,
    brake: 94,
    reverse: 115,
    jump: 6.95,
    gravity: 24.6,
    air: 10,
    airCap: 9.7,
    airKick: 1.05,
    slideTime: 0.54,
    slideDrag: 0.95,
    slideKick: 0.9,
    slideCap: 9.55
  }),
  FLOW: Object.freeze({
    ...core,
    walk: 5.48,
    run: 9.35,
    accel: 54,
    runAccel: 50,
    brake: 52,
    reverse: 74,
    jump: 7.45,
    gravity: 22.6,
    air: 22,
    airCap: 12.2,
    airKick: 2.4,
    slideKick: 2.05,
    slideCap: 11.8,
    slideTime: 0.83,
    slideDrag: 0.32,
    slideTurn: 1.47,
    slideCooldown: 0.9
  })
});
function spawn({ x = 0, y = 0, z = 0, yaw = 0, pitch = 0, grounded = true } = {}, t = core) {
  return {
    x,
    y,
    z,
    yaw,
    pitch,
    grounded,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 0,
    material: "stone",
    height: t.height,
    low: false,
    prevLow: false,
    duckToggle: false,
    holdSlide: false,
    slide: 0,
    cooldown: 0,
    queued: 0,
    airSlide: false,
    airUsed: false,
    pendingSlide: null,
    fixedSlide: false,
    slideX: 0,
    slideF: 1,
    runGrace: 0,
    climb: null,
    climbQueue: 0,
    pending: {},
    stride: 0,
    grace: grounded ? t.grace : 0,
    running: false,
    aiming: false,
    tick: 0,
    clock: 0,
    events: []
  };
}
function turn(s, dx, dy) {
  s.yaw += dx;
  s.pitch = clamp(s.pitch + dy, -1.51, 1.51);
}
function emit(s, type, intensity = 1) {
  s.events.push({ type, intensity, tick: s.tick, material: s.material, x: s.x, y: s.y, z: s.z });
}
function groundDrive(s, t, dx, dz, speed, sprint) {
  const idle = dx === 0 && dz === 0, reverse = s.vx * dx + s.vz * dz < -0.05;
  const a = idle ? t.brake : reverse ? t.reverse : sprint ? t.runAccel : t.accel;
  const ax = dx * speed - s.vx, az = dz * speed - s.vz;
  const f = Math.min(1, a * STEP / (Math.hypot(ax, az) || 1));
  s.vx += ax * f;
  s.vz += az * f;
}
function airDrive(s, t, dx, dz, speed) {
  const mag = Math.hypot(dx, dz);
  if (mag < 0.01) return;
  const dot = (s.vx * dx + s.vz * dz) / mag;
  const gain = clamp(speed * mag - dot, 0, t.air * STEP * mag);
  s.vx += dx * gain / mag;
  s.vz += dz * gain / mag;
  const limit2 = Math.max(t.airCap, s.speed);
  const scale = limit2 / Math.max(limit2, Math.hypot(s.vx, s.vz));
  s.vx *= scale;
  s.vz *= scale;
}
function beginClimb(s, plan, t) {
  s.climb = plan;
  s.vx = s.vy = s.vz = s.speed = s.grace = s.queued = s.climbQueue = s.slide = s.runGrace = 0;
  s.height = t.height;
  s.airSlide = s.airUsed = s.grounded = s.duckToggle = s.low = s.aiming = s.running = false;
  s.pendingSlide = null;
  s.ceiling = Infinity;
  emit(s, "grab", plan.rise);
}
function launchSlide(s, t, right, forward, forced) {
  const v = Math.min(t.slideCap, s.speed + t.slideKick);
  if (forced) {
    const sin2 = Math.sin(s.yaw), cos2 = Math.cos(s.yaw);
    s.vx = (cos2 * right + sin2 * forward) * v;
    s.vz = (sin2 * right - cos2 * forward) * v;
  } else {
    const gain = Math.max(1, v / Math.max(1e-3, s.speed));
    s.vx *= gain;
    s.vz *= gain;
  }
  const length = Math.hypot(right, forward);
  s.fixedSlide = forced;
  s.slideX = length ? right / length : 0;
  s.slideF = length ? forward / length : 1;
  s.slide = t.slideTime;
  s.cooldown = t.slideCooldown;
  s.duckToggle = false;
  s.pendingSlide = null;
  emit(s, "slide");
}
function launchAirSlide(s, t, dir, holdOnly) {
  const x = dir?.right || 0, f = dir?.forward || 0, norm = Math.hypot(x, f);
  const side = norm ? x / norm : 0, front = norm ? f / norm : 1;
  const cs = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  const dx = cs * side + sn * front, dz = sn * side - cs * front;
  const speed = Math.max(s.speed, Math.min(t.airCap, Math.max(t.run, s.speed) + t.airKick));
  const lateral = norm ? 0 : clamp((s.vz * dx - s.vx * dz) * 0.42, -speed * 0.4, speed * 0.4);
  const along = Math.sqrt(Math.max(0, speed * speed - lateral * lateral));
  s.vx = dx * along - dz * lateral;
  s.vz = dz * along + dx * lateral;
  s.airSlide = s.airUsed = true;
  s.duckToggle = false;
  s.pendingSlide = null;
  s.holdSlide = holdOnly;
  s.slideX = side;
  s.slideF = front;
  s.fixedSlide = !!norm;
  emit(s, "airSlide", speed);
}
function step(s, input, world, t = core) {
  const dt = STEP;
  s.tick++;
  if (s.climb) {
    climbTick(s, world, t, dt, emit);
    return s;
  }
  if (input.interact) s.climbQueue = 0.21;
  if (s.climbQueue > 0) {
    const plan = findClimb(s, world, t);
    if (plan) {
      beginClimb(s, plan, t);
      return s;
    }
    s.climbQueue = Math.max(0, s.climbQueue - dt);
  }
  if (input.jump) s.queued = t.buffer;
  const rx = input.right || 0, ry = input.forward || 0;
  const norm = Math.max(1, Math.hypot(rx, ry));
  let right = rx / norm, forward = ry / norm;
  const cs = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  s.grace = s.grounded ? t.grace : Math.max(0, s.grace - dt);
  s.cooldown = Math.max(0, s.cooldown - dt);
  s.runGrace = s.running && s.speed > t.slideThreshold ? 0.1 : Math.max(0, s.runGrace - dt);
  const held = !!input.low;
  const canStand = () => world.clear(s.x, s.y, s.z, t.radius, t.height);
  if (input.stand) s.duckToggle = false;
  const sprintIntent = (input.omni || input.run && forward > 0.38) && !input.aim;
  const press = input.lowTap || input.lowPress || held && !s.prevLow;
  const forced = input.slideDir;
  const canJumpNow = s.queued > 0 && (s.grounded || s.grace > 0) && canStand();
  const airRequest = t.airKick > 0 && (!s.grounded || canJumpNow) && (press || forced);
  if (s.airSlide && s.holdSlide && !held) s.airSlide = false;
  if (airRequest) {
    if (!s.airUsed) launchAirSlide(s, t, forced, !!(!input.lowTap && !forced));
  } else if (input.lowTap && (s.duckToggle || s.slide || s.pendingSlide)) {
    s.duckToggle = false;
    s.slide = 0;
    s.pendingSlide = null;
  } else if ((press || forced) && !s.slide) {
    const blocked = s.grounded && s.speed < 1 && !world.clear(s.x + (cs * right + sn * forward) * 0.09, s.y, s.z + (sn * right - cs * forward) * 0.09, t.radius, t.height);
    const wantsSlide = !blocked && (forced || s.speed > t.slideThreshold || sprintIntent || s.runGrace > 0);
    const grace = !s.grounded ? t.slideBuffer : t.slideWait;
    if (wantsSlide && t.slideTime > 0 && s.cooldown <= grace) {
      const len = forced ? Math.hypot(forced.right, forced.forward) : 0;
      s.duckToggle = false;
      s.pendingSlide = {
        seconds: grace,
        forced: !!len,
        x: len ? forced.right / len : right,
        f: len ? forced.forward / len : forward,
        latch: !!input.lowTap,
        holdOnly: !input.lowTap && !forced
      };
    } else if (input.lowTap) s.duckToggle = true;
  }
  if (!held && s.pendingSlide?.holdOnly) s.pendingSlide = null;
  if (s.pendingSlide) {
    const q = s.pendingSlide;
    if (s.grounded && !s.cooldown && s.speed > t.slideThreshold) {
      s.holdSlide = q.holdOnly;
      launchSlide(s, t, q.x, q.f, q.forced);
    } else if ((q.seconds -= dt) <= 0 || input.aim) {
      s.duckToggle = q.latch;
      s.pendingSlide = null;
    } else if (q.forced || !right && !forward) {
      right = q.x;
      forward = q.f;
    }
  }
  s.prevLow = held;
  if (!s.grounded || s.speed < 3.35 || s.slide && s.holdSlide && !held) s.slide = 0;
  if (canJumpNow) {
    s.vy = t.jump;
    s.grounded = false;
    s.grace = s.queued = s.slide = 0;
    s.duckToggle = false;
    s.pendingSlide = null;
    emit(s, "jump");
  }
  s.queued = Math.max(0, s.queued - dt);
  s.low = !!(s.airSlide || s.slide || s.duckToggle || held && !s.pendingSlide || s.low && !canStand());
  s.height = s.low ? t.lowHeight : t.height;
  s.aiming = !!input.aim;
  const omni = !!input.omni || !!s.pendingSlide?.forced;
  const sprint = (omni || input.run && forward > 0.38 || !!s.pendingSlide) && !s.aiming && !s.low && !!(forward || right);
  const speed = (s.airSlide ? t.run : s.aiming ? t.aim : s.low ? t.duck : sprint ? t.run : t.walk) * (forward < 0 && !omni ? t.back : 1);
  const dx = cs * right + sn * forward, dz = sn * right - cs * forward;
  if (s.slide > 0) {
    s.slide = Math.max(0, s.slide - dt);
    const friction = Math.exp(-dt * (t.slideDrag + 0.52 * (1 - s.slide / t.slideTime)));
    const bend = s.fixedSlide ? 0 : (right * s.slideF - forward * s.slideX) * t.slideTurn * dt, x = s.vx;
    s.vx = (x - s.vz * bend) * friction;
    s.vz = (s.vz + x * bend) * friction;
  } else if (s.grounded) groundDrive(s, t, dx, dz, speed, sprint);
  else airDrive(s, t, dx, dz, speed);
  const wasGrounded = s.grounded, oldY = s.y;
  const impact = Math.max(0, -s.vy + dt * t.gravity);
  world.move(s, t, dt);
  s.speed = Math.hypot(s.vx, s.vz);
  s.running = sprint && s.grounded;
  if (!s.grounded) s.slide = 0;
  else {
    if (s.airSlide && s.speed > 3.35 && t.slideTime > 0) {
      s.slide = t.slideTime;
      s.cooldown = t.slideCooldown;
      emit(s, "slide");
    }
    s.airSlide = s.airUsed = false;
  }
  if (s.pendingSlide && s.grounded && s.speed < 0.02 && !world.clear(s.x + dx * 0.09, s.y, s.z + dz * 0.09, t.radius, t.height)) {
    s.duckToggle = s.pendingSlide.latch;
    s.pendingSlide = null;
  }
  if (!wasGrounded && s.grounded && impact > 2.7) emit(s, "land", impact);
  if (wasGrounded && s.grounded && Math.abs(oldY - s.y) > 2e-3) emit(s, "stepHeight", s.y - oldY);
  if (s.grounded && !s.slide) {
    const last = s.stride;
    s.stride += s.speed * (s.low ? 0.88 : s.running ? 0.47 : 0.6) * dt;
    if (Math.floor(last) !== Math.floor(s.stride) && s.speed > 1.1) emit(s, "foot", s.speed);
  }
  return s;
}
function advance(s, input, dt, world, t = core, afterTick) {
  s.events.length = 0;
  const cmd = { ...input };
  const edges = ["jump", "interact", "lowTap", "lowPress", "slideDir", "stand"];
  for (const key of edges) if (input[key]) s.pending[key] = input[key];
  s.clock += clamp(dt, 0, 0.125);
  while (s.clock + 1e-10 >= STEP) {
    const offset = s.events.length;
    for (const key of edges) {
      cmd[key] = s.pending[key];
      s.pending[key] = false;
    }
    step(s, cmd, world, t);
    s.clock -= STEP;
    afterTick?.(s, offset);
  }
  return s.events;
}
function locomotion(s) {
  return s.climb ? s.climb.ladder ? "CLIMB" : "MANTLE" : s.airSlide ? "AIR SLIDE" : s.slide ? "SLIDE" : !s.grounded ? s.vy > 0 ? "JUMP" : "AIR" : s.low ? "CROUCH" : s.aiming ? "ADS" : s.speed < 0.04 ? "IDLE" : s.running ? "SPRINT" : "MOVE";
}

// kit/gestures.mjs
var axes = { KeyW: [0, 1], KeyA: [-1, 0], KeyS: [0, -1], KeyD: [1, 0] };
var controls = Object.freeze({
  toggleAim: true,
  toggleLow: true,
  doubleTap: true,
  tapMs: 245,
  assist: true,
  assistAngle: 5,
  assistStrength: 42,
  assistRange: 45
});
function movementKeys(options = {}) {
  const held = /* @__PURE__ */ new Set(), last = /* @__PURE__ */ new Map();
  let latched = false, until = -Infinity, pulse = null, slide = null, stand = false;
  const windowMs = () => options.tapMs ?? controls.tapMs;
  function clear() {
    held.clear();
    last.clear();
    latched = stand = false;
    until = -Infinity;
    pulse = slide = null;
  }
  function press(code, now, sprinting = false) {
    if (!axes[code] || held.has(code)) return;
    if (!held.size && now > until) latched = false;
    held.add(code);
    if (options.doubleTap === false) return;
    const prev = last.get(code);
    last.clear();
    if (prev === void 0 || now - prev > windowMs() || now < prev) {
      last.set(code, now);
      return;
    }
    const [right, forward] = axes[code];
    if (latched || sprinting) slide = { right, forward };
    else stand = true;
    latched = true;
    pulse = { right, forward, until: now + 145 };
  }
  function release(code, now) {
    if (!held.delete(code)) return;
    if (!held.size && latched) until = now + windowMs();
  }
  function read(now) {
    if (!held.size && now > until) latched = false;
    if (pulse && now > pulse.until) pulse = null;
    let right = +held.has("KeyD") - held.has("KeyA");
    let forward = +held.has("KeyW") - held.has("KeyS");
    if (!held.size && pulse) {
      right = pulse.right;
      forward = pulse.forward;
    }
    const out = { right, forward, omni: latched && !!(right || forward), slideDir: slide, stand };
    slide = null;
    stand = false;
    return out;
  }
  return { press, release, read, clear };
}
function buttonState(options = {}) {
  const aimers = /* @__PURE__ */ new Set(), crouchers = /* @__PURE__ */ new Set();
  let aimed = false, lowTap = false, lowPress = false;
  function press(type, source) {
    const set = type === "aim" ? aimers : crouchers;
    if (set.has(source)) return;
    set.add(source);
    if (type === "aim") {
      if (options.toggleAim !== false) aimed = !aimed;
    } else if (options.toggleLow !== false) lowTap = !lowTap;
    else lowPress = true;
  }
  function release(type, source) {
    ;
    (type === "aim" ? aimers : crouchers).delete(source);
  }
  function read() {
    const aim = options.toggleAim === false ? aimers.size > 0 : aimed;
    const out = { aim, low: options.toggleLow === false && crouchers.size > 0, lowTap, lowPress };
    lowTap = lowPress = false;
    return out;
  }
  function clear() {
    aimers.clear();
    crouchers.clear();
    aimed = lowTap = lowPress = false;
  }
  return { press, release, read, clear };
}

// kit/assist.mjs
var rad = Math.PI / 180;
var delta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
var clamp2 = (x) => Math.max(0, Math.min(x, 1));
function assistTarget(eye, targets, options = controls, visible = () => true, previous = null) {
  const angle = (options.assistAngle ?? controls.assistAngle) * rad;
  const maxDist = options.assistRange ?? controls.assistRange;
  const strength = (options.assistStrength ?? controls.assistStrength) * 0.01;
  if (options.assist === false || !strength || angle <= 0 || maxDist <= 0) return null;
  let best = null, score = Infinity;
  const sin2 = Math.sin(eye.pitch), cos2 = Math.cos(eye.pitch);
  for (const q of targets) {
    if (q.hit || q.enabled === false) continue;
    const x = q.x - eye.x, y = q.y - eye.y, z = q.z - eye.z;
    const d = Math.hypot(x, y, z);
    if (d < 0.25 || d > maxDist) continue;
    const dot = (cos2 * (x * Math.sin(eye.yaw) - z * Math.cos(eye.yaw)) + y * sin2) / d;
    if (dot < Math.cos(angle)) continue;
    const err = Math.acos(Math.min(1, dot)), rank = err * (previous === q ? 0.84 : 1);
    if (rank >= score || !visible(eye, q)) continue;
    const unit = clamp2(1 - err / angle);
    const weight = strength * (0.23 + 0.77 * unit * unit * (3 - 2 * unit));
    best = {
      target: q,
      weight,
      angle: err / rad,
      distance: d,
      yaw: delta(Math.atan2(x, -z), eye.yaw),
      pitch: Math.atan2(y, Math.hypot(x, z)) - eye.pitch
    };
    score = rank;
  }
  return best;
}
function aimCorrection(hit, dt, ads = 1, manual = 0) {
  if (!hit || dt <= 0) return { yaw: 0, pitch: 0 };
  const escape = clamp2(1 - Math.abs(manual) / (dt * 2.25));
  const power = hit.weight * clamp2(ads) * escape;
  const amount = Math.min(1 - Math.exp(-17 * power * dt), dt * power * 1.58 / Math.max(1e-5, hit.angle * rad));
  return { yaw: hit.yaw * amount, pitch: hit.pitch * amount };
}
function visibleThroughBoxes(boxes, eye, target) {
  for (const b of boxes) {
    let enter = 1e-4, leave = 0.9999;
    for (const [axis, min2, max2] of [["x", b.l, b.r], ["y", b.lo, b.hi], ["z", b.n, b.f]]) {
      const origin = eye[axis], dir = target[axis] - origin;
      if (Math.abs(dir) < 1e-9) {
        if (origin < min2 || origin > max2) {
          enter = 1;
          break;
        }
      } else {
        const a = (min2 - origin) / dir, c = (max2 - origin) / dir;
        enter = Math.max(enter, Math.min(a, c));
        leave = Math.min(leave, Math.max(a, c));
        if (enter > leave) break;
      }
    }
    if (enter <= leave) return false;
  }
  return true;
}

// kit/view.mjs
function newView(s, t) {
  return {
    eye: t.eye,
    lift: 0,
    drop: 0,
    dropV: 0,
    bob: 0,
    lean: 0,
    fast: 0,
    ads: 0,
    slide: 0,
    climbing: 0,
    prev: [s.x, s.y, s.z],
    prevEye: t.eye,
    prevLift: 0,
    prevDrop: 0,
    prevStride: 0
  };
}
function viewStep(v, s, t, offset = 0) {
  const dt = STEP;
  v.prevEye = v.eye;
  v.prevLift = v.lift;
  v.prevDrop = v.drop;
  for (let i = offset; i < s.events.length; i++) {
    const e = s.events[i];
    if (e.type === "stepHeight") v.lift = clamp(v.lift - e.intensity, -0.4, 0.32);
    if (e.type === "land") v.dropV = -Math.min(5.3, e.intensity * 0.47);
    if (e.type === "climbEnd") v.dropV = -1.7;
    if (e.type === "jump") v.dropV = -0.85;
  }
  v.dropV += (-410 * v.drop - 32 * v.dropV) * dt;
  v.drop += v.dropV * dt;
  v.lift = damp(v.lift, 0, 21, dt);
  v.eye = damp(v.eye, s.airSlide ? t.eye - 0.046 : s.slide ? t.slideEye : s.low ? t.lowEye : t.eye, s.airSlide ? 10 : s.slide ? 24 : 18, dt);
  v.ads = damp(v.ads, s.aiming ? 1 : 0, 24, dt);
  v.bob = damp(v.bob, s.grounded && !s.slide ? clamp(s.speed / 6.5) : 0, 14, dt);
  v.fast = damp(v.fast, s.running || s.slide || !s.grounded ? clamp((s.speed - 4.9) / (t.run - 4.9)) : 0, 13, dt);
  v.climbing = damp(v.climbing, s.climb ? 1 : 0, s.climb ? 32 : 17, dt);
  v.slide = damp(v.slide, s.airSlide ? 0.74 : s.slide ? 1 : 0, 19, dt);
  v.lean = damp(v.lean, clamp((Math.cos(s.yaw) * s.vx + Math.sin(s.yaw) * s.vz) / 6.8, -1, 1), 16, dt);
  v.prev[0] = v.px ?? v.prev[0];
  v.prev[1] = v.py ?? v.prev[1];
  v.prev[2] = v.pz ?? v.prev[2];
  v.px = s.x;
  v.py = s.y;
  v.pz = s.z;
  v.prevStride = v.stride || 0;
  v.stride = s.stride;
}
function sampleView(v, s, { motion = 0.7, fov = 103, fovGain = 6.4, aspect = 16 / 9 } = {}) {
  const u = clamp(s.clock / STEP), mix4 = (a, b) => a + (b - a) * u;
  const p = mix4(v.prevStride, v.stride || 0) * Math.PI;
  const weight = v.bob * motion * (1 - v.ads * 0.9);
  const dx = Math.sin(p) * 0.022 * weight, drop = mix4(v.prevDrop, v.drop) * motion;
  const hf = fov + (v.fast * fovGain + (s.airSlide ? 2.1 * v.slide : 0) * motion) * (1 - v.ads) - v.ads * 23;
  const vf = 360 / Math.PI * Math.atan(Math.tan(hf * Math.PI / 360) / (16 / 9));
  const f = s.climb?.fraction || 0;
  const pull = Math.sin(Math.PI * f);
  const shift = s.climb?.ladder ? Math.sin(f * 7 * Math.PI) * pull : 0;
  const catchUp = clamp((f - 0.17) / 0.21);
  const compress = s.climb?.ladder ? 0.51 : (0.51 + 0.17 * (1 - f)) * catchUp * catchUp * (3 - 2 * catchUp);
  const reach = s.climb && !s.climb.ladder ? 0.125 * Math.sin(Math.PI * clamp(f / 0.34)) ** 2 : 0;
  const eye = mix4(v.prevEye, v.eye) + mix4(v.prevLift, v.lift) + drop + Math.sin(p * 2 - 0.56) * 0.019 * weight - pull * compress + shift * 0.041 * motion;
  return {
    x: mix4(v.prev[0], s.x) + Math.cos(s.yaw) * dx,
    y: Math.min(mix4(v.prev[1], s.y) + eye, (s.ceiling ?? Infinity) - 0.08),
    z: mix4(v.prev[2], s.z) + Math.sin(s.yaw) * dx,
    yaw: s.yaw,
    pitch: s.pitch + drop * 0.09 + (reach - 0.22 * pull + 0.105 * Math.sin(f * 2 * Math.PI)) * motion + Math.sin(2 * p) * 12e-4 * weight,
    roll: motion * (shift * 0.027 - 0.021 * pull - v.lean * 0.022 - v.slide * 0.038 + Math.sin(p) * v.bob * 4e-3) * (1 - v.ads * 0.82),
    fov: Math.min(96, vf + Math.max(0, 1.23 - aspect) * 22),
    phase: p,
    weight,
    drop
  };
}

// kit/world.mjs
var EPS = 1e-6;
var cell = 5;
var dist = (v, min2, max2) => v < min2 ? v - min2 : v > max2 ? v - max2 : 0;
var top = (b, x, z) => b.heightAt ? b.heightAt(x, z) : b.hi;
function overlap(b, x, z, r) {
  const dx = dist(x, b.l, b.r), dz = dist(z, b.n, b.f);
  return dx * dx + dz * dz < r * r - EPS;
}
function boxWorld(maxRadius = 0.6) {
  const cells = /* @__PURE__ */ new Map(), boxes = [], empty = [];
  const key = (i, j) => i * 1048576 + j;
  function add(x, y, z, w, h, d, material = "stone") {
    const b = { l: x - w / 2, r: x + w / 2, n: z - d / 2, f: z + d / 2, lo: y - h / 2, hi: y + h / 2, material };
    boxes.push(b);
    for (let i = Math.floor((b.l - maxRadius) / cell); i <= Math.floor((b.r + maxRadius) / cell); i++)
      for (let j = Math.floor((b.n - maxRadius) / cell); j <= Math.floor((b.f + maxRadius) / cell); j++) {
        const id = key(i, j);
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id).push(b);
      }
    return b;
  }
  function near(x, z) {
    return cells.get(key(Math.floor(x / cell), Math.floor(z / cell))) || empty;
  }
  function clear(x, y, z, r, h) {
    for (const b of near(x, z)) {
      if (top(b, x, z) > y + EPS && b.lo < y + h - EPS && overlap(b, x, z, r)) return false;
    }
    return true;
  }
  function move(s, t, dt) {
    const r = t.radius, y = s.y, h = s.height;
    if (r > maxRadius) throw new RangeError("Increase boxWorld(maxRadius) to cover the body radius");
    let x = s.x + s.vx * dt, z = s.z + s.vz * dt;
    const maxStep = y + (s.grounded ? t.stepUp : 0) + EPS;
    for (let pass = 0; pass < 4; pass++) {
      let changed = false;
      for (const b of near(x, z)) {
        if (top(b, x, z) <= y + EPS || b.lo >= y + h - EPS) continue;
        let dx = dist(x, b.l, b.r), dz = dist(z, b.n, b.f);
        const len2 = dx * dx + dz * dz;
        if (len2 >= r * r - EPS) continue;
        let support = top(b, x, z);
        if (b.heightAt && support <= maxStep) {
          for (const o of near(x, z)) {
            const level = top(o, x, z);
            if (level > support && level <= maxStep && overlap(o, x, z, r)) support = level;
          }
        }
        if (support <= maxStep && clear(x, support, z, r, h)) continue;
        const len = Math.sqrt(len2);
        if (len < EPS) {
          x = s.x;
          z = s.z;
          s.vx = s.vz = 0;
          break;
        }
        dx /= len;
        dz /= len;
        x += (r - len + EPS) * dx;
        z += (r - len + EPS) * dz;
        const into = Math.min(0, s.vx * dx + s.vz * dz);
        s.vx -= dx * into;
        s.vz -= dz * into;
        changed = true;
      }
      if (!changed) break;
    }
    let ground = -Infinity, ceil = Infinity, mat = "none";
    for (const b of near(x, z)) {
      if (!overlap(b, x, z, r)) continue;
      if (top(b, x, z) <= maxStep && top(b, x, z) > ground) {
        ground = top(b, x, z);
        mat = b.material;
      }
      if (b.lo >= y + h - EPS) ceil = Math.min(ceil, b.lo - h);
    }
    s.ceiling = ceil + h;
    s.x = x;
    s.z = z;
    const vy = s.vy - t.gravity * dt;
    let foot = y + (s.vy + vy) * dt * 0.5;
    s.vy = vy;
    if (foot > ceil) {
      foot = ceil;
      s.vy = 0;
    }
    if (s.vy <= 0 && foot <= ground + (s.grounded ? t.stepDown : 0) + EPS) {
      s.y = ground;
      s.vy = 0;
      s.grounded = true;
      s.material = mat;
    } else {
      s.y = foot;
      s.grounded = false;
      s.material = "air";
    }
  }
  return { add, boxes, clear, move };
}
function flatWorld() {
  const w = boxWorld();
  w.add(0, -0.5, 0, 128, 1, 128);
  return w;
}

// kit/bench.mjs
function measure(t) {
  const w = flatWorld(), go = { forward: 1, run: true };
  const init = () => spawn({}, t);
  const tick = (s, input) => {
    s.events.length = 0;
    step(s, input, w, t);
  };
  const sprint = () => {
    const s = init();
    for (let i = 0; i < 60; i++) tick(s, go);
    return s;
  };
  const until = (s, input, ok) => {
    for (let i = 1; i <= 360; i++) {
      tick(s, input);
      if (ok(s)) return i;
    }
    return NaN;
  };
  const ms = (n) => Math.round(n * STEP * 1e3);
  const start = ms(until(init(), go, (s) => s.speed >= t.run - 1e-6));
  const brake = sprint(), z = brake.z;
  const stop = ms(until(brake, {}, (s) => s.speed < 1e-3));
  const distance = +(z - brake.z).toFixed(2);
  const flip = sprint();
  const reverse = ms(until(flip, { forward: -1 }, (s) => s.vz > 0));
  const slide = sprint();
  for (let i = 0; i < 20; i++) tick(slide, { ...go, low: true });
  const from = slide.z;
  tick(slide, { ...go, jump: true });
  let height = slide.y;
  const flight = ms(1 + until(slide, go, (s) => {
    height = Math.max(height, s.y);
    return s.grounded;
  }));
  const carry = +(from - slide.z).toFixed(2);
  const turn2 = sprint();
  tick(turn2, { jump: true, right: 1 });
  for (let i = 1; i < 36; i++) tick(turn2, { right: 1 });
  return { start, stop, distance, reverse, carry, height: +height.toFixed(2), flight, lateral: +turn2.x.toFixed(2) };
}

// kit/arsenal.mjs
var WEAPONS = Object.freeze([
  Object.freeze({ id: "SR-17", automatic: true, capacity: 30, interval: 0.117, reload: 1.46, insert: 0.69 }),
  Object.freeze({ id: "VX-9", automatic: false, capacity: 12, interval: 0.179, reload: 1.08, insert: 0.65 })
]);
var timing = { swap: 0.4, melee: 0.445 };
var eps = 1e-9;
function createArsenal() {
  const s = {}, events = [];
  let pending, held, requested, life, trigger;
  function emit2(kind) {
    events.push({ type: kind, slot: s.slot, ammo: s.ammo[s.slot] });
  }
  function ready() {
    s.action = "ready";
    s.elapsed = s.duration = s.progress = 0;
  }
  function clearInput() {
    pending = {};
    requested = null;
    life = trigger = 0;
    held = false;
  }
  function reset() {
    clearInput();
    s.slot = 0;
    s.ammo = WEAPONS.map((w) => w.capacity);
    s.lock = 0;
    events.length = 0;
    ready();
  }
  function queue(cmd = {}) {
    for (const k of ["reload", "swap", "melee"]) if (cmd[k]) pending[k] = true;
    if (cmd.shot || cmd.fire && !held) pending.shot = true;
    held = !!cmd.fire;
  }
  function begin(kind) {
    s.action = kind;
    s.progress = s.elapsed = 0;
    s.duration = kind === "reload" ? WEAPONS[s.slot].reload : timing[kind];
    trigger = 0;
    life = 0;
    requested = null;
    emit2(kind);
  }
  function animate(dt) {
    if (s.action === "ready") return;
    const prev = s.progress;
    s.elapsed += dt;
    const u = s.progress = Math.min(1, s.elapsed / s.duration);
    const cross = (t) => prev < t - eps && u >= t - eps;
    if (s.action === "reload") {
      const w = WEAPONS[s.slot];
      if (cross(0.235)) emit2("magOut");
      if (cross(w.insert)) {
        s.ammo[s.slot] = w.capacity;
        emit2("magIn");
      }
      if (cross(0.835)) emit2("rack");
    } else if (s.action === "swap" && cross(0.5)) {
      s.slot = 1 - s.slot;
      emit2("equip");
    } else if (s.action === "melee" && cross(0.32)) emit2("strike");
    if (u >= 1 - eps) {
      ready();
      emit2("ready");
    }
  }
  function update(dt, enabled = true) {
    events.length = 0;
    s.lock = Math.max(0, s.lock - dt);
    if (!enabled) {
      clearInput();
      ready();
      return events;
    }
    animate(dt);
    const req = pending.melee ? "melee" : pending.swap ? "swap" : pending.reload ? "reload" : null;
    if (req) {
      requested = req;
      life = 0.17;
    }
    if (pending.shot) trigger = 0.145;
    const w = WEAPONS[s.slot];
    if (s.action === "reload" && (req === "melee" || req === "swap" || pending.shot && s.ammo[s.slot] > 0)) {
      ready();
      emit2("cancel");
    }
    if (s.action === "ready" && requested) {
      if (requested !== "reload" || s.ammo[s.slot] < w.capacity) begin(requested);
      requested = null;
    }
    if (s.action === "ready" && s.lock <= eps) {
      if (!s.ammo[s.slot]) begin("reload");
      else if (trigger > 0 || w.automatic && held) {
        s.ammo[s.slot]--;
        s.lock = w.interval;
        trigger = 0;
        emit2("shot");
      }
    }
    if ((life -= dt) <= 0) requested = null;
    trigger = Math.max(0, trigger - dt);
    pending = {};
    return events;
  }
  reset();
  return { state: s, queue, update, reset, clearInput, get current() {
    return WEAPONS[s.slot];
  } };
}
function meleeTarget(eye, targets, visible = () => true, reach = 2.2, halfAngle = 34) {
  const c = Math.cos(eye.pitch), fx = c * Math.sin(eye.yaw), fz = -c * Math.cos(eye.yaw), fy = Math.sin(eye.pitch);
  const threshold = Math.cos(halfAngle * Math.PI / 180);
  let best = null, score = Infinity;
  for (const q of targets) {
    if (q.hit || q.enabled === false) continue;
    const dx = q.x - eye.x, dy = q.y - eye.y, dz = q.z - eye.z, d = Math.hypot(dx, dy, dz);
    if (d > reach || d < 1e-3) continue;
    const dot = (fx * dx + fy * dy + fz * dz) / d;
    const rank = d + 3 * (1 - dot);
    if (dot >= threshold && rank < score && visible(eye, q)) {
      best = q;
      score = rank;
    }
  }
  return best;
}

// kit/input.mjs
function browserInput({ canvas, touchPanel, stick, active, menu, start, pause, turn: turn2, action, settings, getBody = () => null }) {
  const bind = new AbortController();
  const on = (el, event, fn) => el.addEventListener(event, fn, { signal: bind.signal });
  const keys = /* @__PURE__ */ new Set(), contacts = /* @__PURE__ */ new Map(), held = /* @__PURE__ */ new Set();
  const isTouch = matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 0 && innerWidth < 1120;
  const locked = () => document.pointerLockElement === canvas;
  let cursorX = 0, cursorY = 0, lockX = 0, lockY = 0, checkOrigin = false;
  on(document, "pointerdown", (e) => {
    if (!locked() && e.pointerType === "mouse") {
      cursorX = e.clientX;
      cursorY = e.clientY;
    }
  });
  let prevLock = false, drag = null, left = null, right = null, stickX = 0, stickY = 0;
  const buttons = buttonState(settings), movement = movementKeys(settings);
  let shot = false, fire = false, interact = false, jump = false, padRun = false, prevPad = [], pad = null;
  let reload = false, swap = false, melee = false, wheelAt = -Infinity;
  let device = isTouch ? "touch" : "mouse";
  const down = (key) => +keys.has(key);
  const sign = () => settings.invert ? -1 : 1;
  function clear() {
    keys.clear();
    contacts.clear();
    held.clear();
    buttons.clear();
    movement.clear();
    drag = left = right = null;
    shot = fire = interact = jump = padRun = reload = swap = melee = false;
    stickX = stickY = 0;
    wheelAt = -Infinity;
    if (stick) {
      stick.removeAttribute("style");
      stick.firstElementChild.removeAttribute("style");
      for (const b of touchPanel.querySelectorAll("button")) b.classList.remove("held");
    }
  }
  async function lock() {
    if (isTouch || locked()) return;
    lockX = cursorX;
    lockY = cursorY;
    checkOrigin = true;
    if (canvas.requestPointerLock) {
      try {
        await canvas.requestPointerLock({ unadjustedMovement: true });
        return;
      } catch {
        if (active()) try {
          await canvas.requestPointerLock();
          return;
        } catch {
        }
      }
    }
    if (active()) action("fallback");
  }
  function unlock() {
    if (locked()) document.exitPointerLock();
  }
  on(document, "pointerlockchange", () => {
    if (locked() && !active()) {
      unlock();
      return;
    }
    if (locked()) {
      drag = null;
      action("locked");
    } else if (prevLock && active()) pause();
    prevLock = locked();
  });
  on(document, "pointerlockerror", () => {
    setTimeout(() => {
      if (active() && !locked()) action("fallback");
    }, 300);
  });
  on(window, "blur", () => {
    clear();
    if (active()) pause();
  });
  on(document, "visibilitychange", () => {
    if (document.hidden) {
      clear();
      if (active()) pause();
    }
  });
  on(window, "contextmenu", (e) => {
    if (!menu()) e.preventDefault();
  });
  const motion = ["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight", "Space", "KeyC", "KeyE", "KeyR", "KeyQ", "KeyF", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
  const hot = { Backspace: "reset", Digit8: "flight", Digit5: "closeRange", KeyH: "hud", KeyV: "weapon", KeyT: "demo", Digit4: "wall", Digit6: "relay" };
  on(window, "keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.code;
    if (key === "KeyG" || key === "Escape") {
      e.preventDefault();
      if (!e.repeat) {
        if (menu()) start(true);
        else pause();
      }
      return;
    }
    if (menu() || e.target.tagName === "BUTTON" && ["Space", "Enter"].includes(key) && !active()) return;
    if (!(key in hot) && !motion.includes(key) && key !== "Enter") return;
    device = "mouse";
    if (key in hot) {
      e.preventDefault();
      if (!e.repeat) action(hot[key]);
    } else if (motion.includes(key) || key === "Enter") {
      e.preventDefault();
      if (e.repeat) return;
      if (!active()) start(true);
      if (key === "Space") jump = true;
      if (key === "KeyE") interact = true;
      if (key === "KeyQ") swap = true;
      if (key === "KeyR") reload = true;
      if (key === "KeyF") melee = true;
      if (key === "KeyC") buttons.press("low", "key");
      movement.press(key, e.timeStamp, !!getBody()?.running);
      keys.add(key);
    }
  });
  on(window, "keyup", (e) => {
    keys.delete(e.code);
    movement.release(e.code, e.timeStamp);
    if (e.code === "KeyC") buttons.release("low", "key");
  });
  on(canvas, "mousedown", (e) => {
    if (e.sourceCapabilities?.firesTouchEvents || menu()) return;
    if (locked()) checkOrigin = true;
    if (!active()) {
      start(true);
      return;
    }
    device = "mouse";
    if (e.button === 1) {
      e.preventDefault();
      melee = true;
    }
    if (e.button === 2) buttons.press("aim", "mouse");
    if (e.button === 0) {
      if (locked()) shot = fire = true;
      else drag = { x: e.clientX, y: e.clientY, d: 0 };
    }
  });
  on(canvas, "auxclick", (e) => {
    if (e.button === 1) e.preventDefault();
  });
  on(canvas, "wheel", (e) => {
    if (!active() || e.ctrlKey || !e.deltaY) return;
    e.preventDefault();
    device = "mouse";
    if (e.timeStamp - wheelAt > 220) swap = true;
    wheelAt = e.timeStamp;
  });
  on(window, "mouseup", (e) => {
    if (locked()) checkOrigin = true;
    if (e.button === 2) buttons.release("aim", "mouse");
    if (e.button === 0) {
      if (active() && drag && drag.d < 4) shot = true;
      drag = null;
      fire = false;
    }
  });
  on(window, "mousemove", (e) => {
    if (!locked()) {
      cursorX = e.clientX;
      cursorY = e.clientY;
    }
    if (!active()) return;
    if (locked()) {
      const dx = e.movementX, dy = e.movementY;
      if (!dx && !dy) return;
      const reset = checkOrigin && e.clientX === 0 && e.clientY === 0 && dx === -lockX && dy === -lockY;
      checkOrigin = false;
      if ((reset || dx === -e.clientX && dy === -e.clientY) && Math.abs(dx) + Math.abs(dy) > 100) return;
      turn2(e.movementX * 17e-4 * settings.sense / 100, -e.movementY * 17e-4 * settings.sense / 100 * sign());
    } else if (drag) {
      const x = e.clientX - drag.x, y = e.clientY - drag.y;
      drag.d += Math.hypot(x, y);
      drag.x = e.clientX;
      drag.y = e.clientY;
      turn2(x * 3e-3 * settings.sense / 100, -y * 3e-3 * settings.sense / 100 * sign());
    }
  });
  function touchStick(e) {
    const r = Math.min(48, innerWidth * 0.102);
    const x = (e.clientX - left.x) / r, y = (e.clientY - left.y) / r, k = Math.max(1, Math.hypot(x, y));
    stickX = x / k;
    stickY = -y / k;
    stick.firstElementChild.style.transform = "translate(" + stickX * r + "px," + -stickY * r + "px)";
  }
  on(canvas, "pointerdown", (e) => {
    if (e.pointerType === "mouse" || !isTouch) return;
    e.preventDefault();
    if (!active()) {
      start(false);
      return;
    }
    device = "touch";
    canvas.setPointerCapture(e.pointerId);
    const p = { x: e.clientX, y: e.clientY, id: e.pointerId };
    if (e.clientX < innerWidth * 0.455 && !left) {
      left = p;
      stick.style.left = p.x + "px";
      stick.style.top = p.y + "px";
      touchStick(e);
    } else if (!right) right = p;
  });
  on(canvas, "pointermove", (e) => {
    if (!active()) return;
    if (left && e.pointerId === left.id) touchStick(e);
    else if (right && e.pointerId === right.id) {
      const k = 2.34 / Math.max(320, Math.min(innerWidth, innerHeight)) * settings.touch / 100;
      turn2((e.clientX - right.x) * k, -(e.clientY - right.y) * k * sign());
      right.x = e.clientX;
      right.y = e.clientY;
    }
  });
  if (touchPanel) for (const el of touchPanel.querySelectorAll("[data-act]")) {
    on(el, "pointerdown", (e) => {
      e.preventDefault();
      if (!active()) return;
      el.setPointerCapture(e.pointerId);
      const a = el.dataset.act;
      device = "touch";
      if (a === "aim" || a === "low") buttons.press(a, "touch" + e.pointerId);
      contacts.set(e.pointerId, el);
      held.add(a);
      el.classList.add("held");
      if (a === "jump") jump = true;
      if (a === "interact") interact = true;
      if (a === "fire") shot = true;
      if (a === "reload") reload = true;
      if (a === "swap") swap = true;
      if (a === "melee") melee = true;
    });
  }
  function release(e) {
    const el = contacts.get(e.pointerId);
    if (el) {
      const a = el.dataset.act;
      if (a === "aim" || a === "low") buttons.release(a, "touch" + e.pointerId);
      held.delete(a);
      contacts.delete(e.pointerId);
      el.classList.remove("held");
    }
    if (left?.id === e.pointerId) {
      left = null;
      stickX = stickY = 0;
      stick.removeAttribute("style");
      stick.firstElementChild.removeAttribute("style");
    }
    if (right?.id === e.pointerId) right = null;
  }
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) on(window, event, release);
  const axis = (x, y, d = 0.155) => {
    const len = Math.hypot(x, y);
    if (len <= d) return [0, 0];
    const f = Math.min(1, (len - d) / (1 - d)) / len;
    return [x * f, y * f];
  };
  function poll() {
    try {
      pad = Array.from(navigator.getGamepads?.() || []).find((g) => g && g.mapping === "standard");
    } catch {
      pad = null;
    }
    if (!pad) {
      if (prevPad.length) {
        buttons.release("aim", "pad");
        buttons.release("low", "pad");
        device = isTouch ? "touch" : "mouse";
      }
      prevPad = [];
      padRun = false;
      return;
    }
    const p = pad.buttons.map((b) => b.pressed), edge = (i) => p[i] && !prevPad[i];
    if (p.some((on2, i) => on2 && !prevPad[i]) || pad.axes.some((x) => Math.abs(x) > 0.21)) device = "pad";
    if (edge(9)) {
      if (menu()) start(false);
      else pause();
    } else if (!menu() && edge(14)) action("flight");
    else if (!active() && !menu() && edge(12)) action("relay");
    else if (!active() && edge(0)) start(false);
    else if (active()) {
      if (edge(0)) jump = true;
      for (const [num, type] of [[1, "low"], [6, "aim"]]) {
        if (edge(num)) buttons.press(type, "pad");
        if (!p[num] && prevPad[num]) buttons.release(type, "pad");
      }
      if (edge(4)) interact = true;
      if (edge(10)) padRun = !padRun;
      if (edge(2)) reload = true;
      if (edge(3)) swap = true;
      if (edge(11)) melee = true;
      if (edge(12)) action("relay");
      else if (edge(13)) action("reset");
      if (edge(15)) action("cycle");
      if (edge(7)) shot = true;
    }
    prevPad = p;
  }
  function read(dt) {
    const [px, py] = pad ? axis(pad.axes[0], pad.axes[1]) : [0, 0];
    const [lx, ly] = pad ? axis(pad.axes[2], pad.axes[3], 0.13) : [0, 0];
    const shape = (x) => x * (0.24 + 0.76 * Math.abs(x));
    const yaw = (down("ArrowRight") - down("ArrowLeft")) * 2.25 + shape(lx) * 4 * settings.pad / 100;
    const pitch = (down("ArrowUp") - down("ArrowDown")) * 1.8 - shape(ly) * 2.95 * settings.pad / 100;
    if (yaw || pitch) turn2(yaw * dt, pitch * dt * sign());
    const kb = movement.read(performance.now());
    const out = {
      ...buttons.read(),
      ...kb,
      forward: kb.forward + stickY - py,
      right: kb.right + stickX + px,
      run: !!(down("ShiftLeft") || down("ShiftRight") || stickY > 0.77 || settings.auto || padRun || kb.omni),
      interact,
      jump,
      reload,
      swap,
      melee,
      fire: fire || held.has("fire") || !!prevPad[7],
      shot
    };
    jump = shot = interact = reload = swap = melee = false;
    return out;
  }
  return { read, clear, poll, get device() {
    return device;
  }, isTouch, lock, unlock, locked, dispose() {
    clear();
    unlock();
    bind.abort();
  } };
}

// kit/contact.mjs
function focusContact(eye, sockets, { boxes = [], visible, previous } = {}) {
  let pick = null, rank = Infinity;
  const cp = Math.cos(eye.pitch), fx = Math.sin(eye.yaw) * cp, fy = Math.sin(eye.pitch), fz = -Math.cos(eye.yaw) * cp;
  for (const q of sockets) {
    if (q.enabled === false) continue;
    const x = q.x - eye.x, y = q.y - eye.y, z = q.z - eye.z, dist2 = Math.hypot(x, y, z);
    if (dist2 < 0.04 || dist2 > (q.range ?? 1.25) || Math.abs(y) > (q.height ?? 0.65)) continue;
    const dot = (fx * x + fy * y + fz * z) / dist2;
    if (dot < (q.facing ?? 0.78)) continue;
    if (q.normal && x * q.normal.x + y * q.normal.y + z * q.normal.z >= 0) continue;
    if (!(visible ? visible(eye, q) : visibleThroughBoxes(boxes, eye, q))) continue;
    const score = 1 - dot + 0.08 * dist2 - (previous?.id === q.id ? 0.035 : 0);
    if (score < rank - 1e-8 || Math.abs(score - rank) < 1e-8 && q.id < pick.id) {
      pick = { ...q, dist: dist2 };
      rank = score;
    }
  }
  return pick;
}
var sameContact = (a, b) => !!a && !!b && a.id === b.id && a.action === b.action && a.owner === b.owner;
function smooth2(a, b, time) {
  const k = Math.max(0, Math.min(1, (time - a) / (b - a)));
  return k * k * (3 - 2 * k);
}
function createContactTrack(emit2 = () => {
}) {
  let current = null;
  function begin(shown, now, clip) {
    if (current || !sameContact(shown, now) || !clip) return false;
    const { latch, end, hold = false } = clip;
    if (!Number.isInteger(latch) || !Number.isInteger(end) || latch < 1 || end <= latch) throw RangeError("Expected 0 < latch < end in integer ticks");
    current = { id: now.id, action: now.action, owner: now.owner, clip: { latch, end, hold }, tick: 0, latched: false, holding: false, back: false };
    emit2("begin", current);
    return true;
  }
  function release() {
    const c = current;
    if (!c || c.back) return;
    if (c.holding) {
      c.holding = false;
      emit2("release", c);
    } else if (!c.latched) {
      c.back = true;
      emit2("cancel", c);
    }
  }
  function step2() {
    const c = current;
    if (!c || c.holding) return;
    c.tick += c.back ? -1 : 1;
    if (!c.back && c.tick === c.clip.latch) {
      c.latched = true;
      c.holding = c.clip.hold;
      emit2("commit", c);
    }
    if (c.tick <= 0 || c.tick >= c.clip.end) {
      current = null;
      emit2("end", c);
    }
  }
  return { get current() {
    return current;
  }, begin, step: step2, release, reset() {
    current = null;
  } };
}

// kit/body.mjs
var { sin, cos, PI, hypot, max, min, abs } = Math;
var mix2 = (a, b, t) => a + (b - a) * t;
var pilotBuild = Object.freeze({ thigh: 0.451, shin: 0.444, stance: 0.112, ankle: 0.096, hips: 0.954 });
function seatWeight(track) {
  if (track?.id !== "pilot") return 0;
  if (track.seat != null) return track.seat;
  const { tick, clip } = track;
  return smooth2(6, 64, tick) * (1 - smooth2(clip.latch + 5, clip.end - 3, tick));
}
function deckProbe(world) {
  return (x, y, z) => {
    let top2 = -Infinity;
    for (const b of world.boxes) if (x >= b.l && x <= b.r && z >= b.n && z <= b.f && b.hi <= y + 0.39 && b.hi > top2) top2 = b.hi;
    return top2;
  };
}
function createBodyMotion({ floor, build = pilotBuild } = {}) {
  let run, pace, low, air, glide, boost, side, fore, landing, stepIndex, last, stride, bend;
  const plants = [null, null], previous = [null, null];
  function reset() {
    run = pace = low = air = glide = boost = side = landing = bend = 0;
    fore = 1;
    stepIndex = last = -1;
    stride = 0;
    plants.fill(null);
    previous.fill(null);
  }
  reset();
  function step2(s, v, track = null) {
    if (s.tick < last) reset();
    const angle = s.yaw, cs = cos(angle), sn = sin(angle);
    const dx = s.vx * cs + s.vz * sn, df = s.vx * sn - s.vz * cs, speed = s.speed;
    const walking = s.grounded && !s.slide && !s.climb && !track;
    const climb = s.climb, up = climb?.fraction || 0, hook = sin(up * PI);
    const seat = seatWeight(track);
    const once = s.tick !== last;
    if (once) {
      last = s.tick;
      const to = (a, b, k = 19) => damp(a, b, k, STEP);
      if (s.events?.some((e) => e.tick === s.tick && e.type === "land")) landing = 1;
      landing = to(landing, 0, 14);
      bend = to(bend, landing, 34);
      pace = to(pace, walking ? smooth2(0.09, 2.1, speed) : 0, walking ? 25 : 17);
      run = to(run, s.running ? 1 : 0);
      low = to(low, s.low && !s.airSlide && !s.slide ? 1 : 0);
      glide = to(glide, s.slide ? 1 : 0, 21);
      boost = to(boost, s.airSlide ? 1 : 0, 20);
      air = to(air, !s.grounded && !climb ? 1 : 0, 22);
      if (speed > 0.08) {
        side = to(side, dx / speed, 32);
        fore = to(fore, df / speed, 32);
      }
      if (walking) stride = s.stride;
      if (!walking || speed < 0.14 || Math.abs(Math.floor(stride) - stepIndex) > 1) plants.fill(null);
      stepIndex = Math.floor(stride);
    }
    const phase = stride * PI;
    const carry = (1 - glide) * (1 - seat);
    const press = climb ? climb.ladder ? smooth2(0.535, 0.636, up) * (1 - smooth2(0.651, 0.766, up)) : smooth2(0.357, 0.492, up) * (1 - smooth2(0.531, 0.674, up)) : 0;
    let y = mix2(build.hips, 0.458, low) - press * (climb?.ladder ? 0.105 : 0.197);
    y = mix2(y, 0.211, glide) - bend * 0.125 * (1 - glide) - hook * 0.2 - air * 0.092 * (1 - glide);
    y -= pace * (0.044 + 0.03 * run + 0.021 * cos(phase * 2 - 0.7));
    const pelvis = [-0.022 * sin(phase + 0.6) * pace, mix2(y, 0.849, seat), mix2(0.069 + 0.097 * low + 0.055 * glide + 0.026 * hook, 0.058, seat)];
    const feet = [];
    for (const [i, d] of [-1, 1].entries()) {
      const q = (stride + i) % 2;
      const span = mix2(mix2(1 / 0.6, 1 / 0.47, run), 1 / 0.88, low);
      const duration = mix2(0.37, 0.29, run);
      const reach = span * duration * 0.5;
      const swing = clamp((q - duration) / (2 - duration)), lift = sin(PI * swing);
      let along = reach - span * q;
      if (q > duration) {
        const t = swing;
        along = mix2(reach - span * duration, reach, t * t * (3 - 2 * t)) - (0.16 + 0.083 * run) * sin(2 * PI * t);
      }
      const neutral = -0.045 + d * 0.092;
      let x = d * (0.167 + low * 0.019) + side * along * pace;
      let z = neutral * (1 - 0.74 * pace) - fore * along * pace;
      let h = (0.117 + 0.245 * run) * lift * lift * pace * (1 - 0.38 * low);
      let tip = -0.61 * run * lift * pace * (1 - swing);
      let toe = -d * (0.233 + 0.083 * low);
      const planted = walking && pace > 0.78 && q < duration && speed > 0.35;
      if (planted) {
        const p = plants[i] ?? (plants[i] = { x: s.x + cs * x - sn * z, z: s.z + sn * x + cs * z, yaw: toe - angle });
        const X = p.x - s.x, Z = p.z - s.z;
        if (hypot(X, Z) < 0.62 && abs(p.yaw + angle) < 0.66) {
          x = X * cs + Z * sn;
          z = Z * cs - X * sn;
          toe = p.yaw + angle;
        } else plants[i] = null;
      } else plants[i] = null;
      if (air > 0) {
        const tuck = clamp(0.5 + s.vy * 0.058);
        const lead = d < 0;
        x = mix2(x, d * 0.151, air);
        z = mix2(z, (lead ? -0.13 * tuck : 0.17 * tuck) + 0.081, air);
        h = mix2(h, 0.036 + (lead ? 0.28 : 0.19) * tuck, air);
        tip = mix2(tip, -0.38 * tuck, air);
      }
      if (boost || glide) {
        const w2 = clamp(boost * (1 - glide) + glide), lead = d < 0;
        x = mix2(x, d * (lead ? 0.127 : 0.206), w2);
        z = mix2(z, (lead ? -0.728 : -0.503) + 0.17 * boost, w2);
        h = mix2(h, 0.013 + 0.14 * air, w2);
        tip = mix2(tip, lead ? 1.08 : 0.77, w2);
        toe = mix2(toe, -d * 0.24, w2);
      }
      if (climb) {
        const cycle = up * (climb.ladder ? 8 : 2) * PI + i * PI;
        const k = smooth2(0, 0.14, up) * (1 - smooth2(0.78, 1, up));
        z = mix2(z, -0.082 - 0.052 * cos(cycle), k);
        x = mix2(x, d * 0.135, k);
        h = mix2(h, 0.244 + 0.158 * sin(cycle), k);
        tip = mix2(tip, -0.17, k);
      }
      x = mix2(x, d * 0.155, seat);
      z = mix2(z, -0.435 + d * 0.034, seat);
      h = mix2(h, 0.309, seat);
      tip = mix2(tip, 0.285, seat);
      let roll = 0, sole = 0;
      const cx = s.x + cs * x - sn * z, cz = s.z + sn * x + cs * z;
      const slope = floor?.gradient?.(cx, s.y, cz);
      if (slope && walking && seat === 0) {
        const dy = floor(cx, s.y, cz) - s.y;
        const weight = 1 - smooth2(0.012, 0.116, h);
        const dz = sn * sin(toe) + cs * cos(toe);
        const dx2 = sn * cos(toe) - cs * sin(toe);
        sole = -Math.atan(slope * dz) * weight;
        roll = Math.atan(slope * dx2) * weight;
        h += clamp(dy, -0.165, 0.32) + build.ankle * (Math.hypot(1, slope) - 1) * weight;
      } else if (floor && walking && seat === 0) {
        let top2 = -Infinity;
        for (const local of [-0.168, 0, 0.054]) {
          const fx = x + sin(toe) * local, fz = z + cos(toe) * local;
          top2 = max(top2, floor(s.x + cs * fx - sn * fz, s.y, s.z + sn * fx + cs * fz));
        }
        if (Number.isFinite(top2)) h += clamp(top2 - s.y, -0.065, 0.37);
      }
      const base = build.ankle * cos(tip) + max(0.08 * sin(tip), -0.216 * sin(tip));
      const ankle = [x, h + base, z];
      const prev = previous[i];
      if (prev && once && !planted) {
        const delta2 = hypot(...ankle.map((n, k) => n - prev[k]));
        const w2 = min(1, 0.092 / max(delta2, 1e-6));
        for (let k = 0; k < 3; k++) ankle[k] = mix2(prev[k], ankle[k], w2);
        ankle[1] = max(base, ankle[1]);
      }
      previous[i] = ankle.slice();
      const u = x - (pelvis[0] + build.stance * d), w = z - pelvis[2], len = build.thigh + build.shin - 4e-3;
      if (walking) pelvis[1] = min(pelvis[1], ankle[1] + Math.sqrt(max(0.21, len * len - u * u - w * w)));
      feet.push({ side: d, ankle, toe, tip: tip + sole, roll, planted: !!plants[i], lift: h });
    }
    return {
      x: s.x,
      y: s.y,
      z: s.z,
      yaw: angle,
      pelvis,
      feet,
      build,
      seat,
      glide,
      air,
      low,
      pace,
      roll: -side * 0.064 * pace - 0.047 * sin(phase) * pace - 0.09 * glide,
      lean: mix2(-0.12 - 0.105 * run - 0.24 * low + 0.23 * glide - 0.13 * hook - 0.23 * press, -0.065, seat),
      twist: carry * (0.087 * sin(phase + 0.32) * pace + 0.042 * side * pace) + glide * 0.129,
      pitch: s.pitch,
      drop: v?.drop || 0,
      sway: sin(phase) * pace
    };
  }
  return { reset, step: step2 };
}

// kit/stow.mjs
function createStow(initial = "armed") {
  let goal, shown, p, rate, held;
  function reset(mode = initial) {
    goal = mode;
    shown = mode === "hidden" ? "armed" : mode;
    p = mode === "hidden" ? 1 : 0;
    rate = 0;
    held = null;
  }
  reset();
  function request(mode, state) {
    if (goal === mode) return;
    goal = mode;
    if (p === 1 && mode !== "hidden") shown = mode;
    if (!held && shown === "armed" && p < 1 && state?.action && state.action !== "ready")
      held = { ...state, ammo: [...state.ammo] };
  }
  function step2(slot = 0) {
    const down = goal !== shown || !!held;
    if (down && p === 1 || !down && p === 0) return;
    const direction = down ? 1 : -1;
    const light = slot === 1 || shown === "relax";
    const target = direction / (down ? light ? 32 : 39 : light ? 37 : 45);
    rate += Math.max(-0.011, Math.min(0.011, target - rate));
    p = Math.min(1, Math.max(0, p + rate));
    if (p === 1) {
      rate = 0;
      held = null;
      if (goal !== "hidden") shown = goal;
    } else if (p === 0) rate = 0;
  }
  return {
    step: step2,
    request,
    reset,
    get target() {
      return goal;
    },
    get kind() {
      return shown;
    },
    get visible() {
      return p < 1;
    },
    get ready() {
      return goal === "armed" && shown === "armed" && p === 0 && !held;
    },
    get pose() {
      return held;
    },
    get amount() {
      return p * p * (3 - 2 * p);
    }
  };
}

// kit/carrier.mjs
function rigid(p) {
  const { x = 0, y = 0, z = 0, yaw = 0, bank = 0 } = p;
  const c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(bank), b = Math.sin(bank);
  function direction(v) {
    const r = a * v.x - b * v.y;
    return { x: c * r + s * v.z, y: b * v.x + a * v.y, z: c * v.z - s * r };
  }
  function world(v) {
    const q = direction(v);
    return { x: x + q.x, y: y + q.y, z: z + q.z };
  }
  function local(v) {
    const u = v.x - x, h = v.y - y, w = v.z - z, r = c * u - s * w;
    return { x: r * a + b * h, y: a * h - b * r, z: s * u + c * w };
  }
  return { local, world, direction };
}
function carrierFrame(p = {}, previous = null, dt = 1 / 120) {
  const { local, world, direction } = rigid(p);
  function velocity(at, relative = { x: 0, y: 0, z: 0 }) {
    const v = direction(relative);
    if (previous && dt > 0) {
      const before = previous.world(at), now = world(at);
      for (const k of ["x", "y", "z"]) v[k] += (now[k] - before[k]) / dt;
    }
    return v;
  }
  return { world, local, direction, velocity, snapshot: { world } };
}
function bayDeck(bay, r = 0.305, eye = 1.65) {
  const floor = (x, _, z) => bay.floorAt(x, z);
  return { floor, moveXZ(pos, dx, dz) {
    const { x, z } = bay.move({ x: pos.x, z: pos.z }, dx, dz, r, eye);
    return { x, y: floor(x, 0, z), z };
  } };
}
function driverLink(host, flush = () => {
}) {
  let driver = null, armed = false;
  function set(next) {
    if (next === driver) return false;
    flush();
    armed = false;
    host.setDriver(next);
    driver = next;
    return true;
  }
  return {
    get driver() {
      return driver;
    },
    set,
    release: () => set(null),
    read(input) {
      if (!driver) return null;
      if (!armed) armed = Math.abs(input.right || 0) < 0.06 && Math.abs(input.forward || 0) < 0.06 && !input.fire;
      return armed ? input : {};
    }
  };
}

// kit/boarding.mjs
var mix3 = (x, y, t) => x + (y - x) * t;
var shortest = (r) => Math.atan2(Math.sin(r), Math.cos(r));
var clips = { hatch: { latch: 70, end: 153 }, pilot: { latch: 154, end: 330 } };
function createBoarding({
  host,
  driver,
  flush = () => {
  },
  emit: emit2 = () => {
  },
  floor = 1.2,
  hatchZ = 3.407,
  railZ = 1.36,
  seatZ = 0.48,
  eye = 1.388
}) {
  const link = driverLink(host, flush);
  let track, door, opened, stick, leaving, aboard, neutral, busy;
  function reset() {
    if (link.driver) link.release();
    track = null;
    door = 0;
    opened = false;
    stick = { right: 0, forward: 0 };
    leaving = aboard = neutral = false;
    busy = true;
  }
  reset();
  function focus(s, docked = true) {
    if (track) return track.reverse ? null : link.driver ? "exit" : track.tick < track.clip.latch ? "cancel" : null;
    if (!docked || !s.grounded || s.slide || Math.abs(s.x) > 0.95 || Math.abs(s.y - floor) > 0.08) return null;
    if (!opened && s.z > hatchZ - 0.5 && s.z <= hatchZ + 1.08) return "hatch";
    if (opened && s.z < railZ + 1.13 && s.z > seatZ) return "pilot";
    return null;
  }
  function use(s, docked = true) {
    const id = focus(s, docked);
    if (!id) return false;
    if (id === "exit" || id === "cancel") {
      track.reverse = true;
      if (id === "exit") {
        link.release();
        track.from = { x: 0, z: railZ, yaw: 0, pitch: -0.09 };
        leaving = true;
        emit2("undock");
      } else flush();
      return true;
    }
    const from = { x: s.x, z: s.z, pitch: s.pitch, yaw: shortest(s.yaw) };
    track = { id, tick: 0, clip: clips[id], from, reverse: false, seat: 0 };
    s.running = s.low = s.duckToggle = s.prevLow = s.aiming = s.airSlide = false;
    s.vx = s.vy = s.vz = s.speed = s.queued = s.slide = s.runGrace = s.climbQueue = 0;
    s.pendingSlide = null;
    s.pending = {};
    flush();
    emit2("sling");
    return true;
  }
  function route(cmd) {
    busy = !!(Math.abs(cmd.right || 0) > 0.06 || Math.abs(cmd.forward || 0) > 0.06 || cmd.fire || cmd.jump);
    if (link.driver) {
      const q = link.read(cmd);
      stick.right = clamp(q.right || 0, -1, 1);
      stick.forward = clamp(q.forward || 0, -1, 1);
    } else stick.right = stick.forward = 0;
    if (track) return {};
    if (neutral) {
      neutral = busy;
      if (neutral) return {};
    }
    return cmd;
  }
  function step2(s, docked = true) {
    if (!track) {
      if (opened) door = clamp(door + (docked ? 1 : -1) / 63);
      return;
    }
    const { id, from, clip, reverse } = track, seat = id === "pilot";
    const t = track.tick = clamp(track.tick + (reverse ? -1 : 1), 0, seat ? clip.latch : clip.end);
    const align = smooth2(0, 37, t), sit = track.seat = seat ? smooth2(62, 111, t) : 0;
    s.x = mix3(from.x, 0, align);
    s.z = mix3(mix3(from.z, seat ? railZ : hatchZ, align), seatZ, sit);
    s.y = floor;
    s.yaw = from.yaw * (1 - align);
    s.pitch = mix3(from.pitch, seat ? -0.334 : -0.315, align);
    if (seat) {
      s.pitch = mix3(s.pitch, -0.064, smooth2(101, 149, t));
      if (!reverse && t === 44 || reverse && t === 58) emit2("grip");
      if (!reverse && t === 110) emit2("contact-pilot");
      if (!reverse && t === clip.latch && !link.driver) {
        link.set(driver);
        if (!busy) link.read({});
        aboard = true;
        emit2("online");
      }
      door = clamp(door + (docked && t < 51 ? 1 : -1) / 62);
    } else {
      door = smooth2(71, 132, t);
      if (!reverse && t === 49) emit2("grip");
      if (t === 70) {
        opened = true;
        emit2("hiss");
      }
      if (t === 132) emit2("pawl");
    }
    if (!seat && t === clip.end || reverse && t === 0) {
      if (leaving) {
        s.z = railZ;
        s.x = 0;
        s.yaw = 0;
        s.pitch = -0.09;
      }
      leaving = false;
      track = null;
      flush();
      neutral = busy;
    }
  }
  function view(e, aspect = 16 / 9) {
    if (!track) return;
    const { id, tick: t, clip, seat } = track;
    const w = smooth2(0, 37, t) * (1 - smooth2(clip.end - 35, clip.end, t));
    const lens = Math.max(61, Math.min(107, 360 / Math.PI * Math.atan(0.61 / aspect)));
    e.roll *= 1 - w;
    e.fov = mix3(e.fov, mix3(Math.max(69, lens), lens, smooth2(84, 150, t)), w);
    e.y = mix3(e.y, floor + mix3(1.634, eye, seat) - (id === "pilot" ? 0.058 * Math.sin(Math.PI * seat) : 0), w);
  }
  return {
    reset,
    focus,
    use,
    route,
    step: step2,
    view,
    get track() {
      return track;
    },
    get door() {
      return door;
    },
    get opened() {
      return opened;
    },
    get driver() {
      return link.driver;
    },
    get stick() {
      return stick;
    },
    get aboard() {
      return aboard;
    }
  };
}

// kit/index.mjs
var VERSION = "0.8.0";
function createHumanFPS(world, config = {}, origin = {}) {
  if (!world?.clear || !world?.move) throw new TypeError("A world with clear() and move() is required");
  const name = config.name ?? "CORE";
  if (!Object.hasOwn(PROFILES, name)) throw new RangeError("Unknown profile: " + name);
  const tune = { ...PROFILES[name] };
  for (const k of Object.keys(tune)) {
    const value = config.controller?.[k];
    if (value === void 0) continue;
    if (!Number.isFinite(value) || value < 0) throw new RangeError("Invalid controller." + k);
    tune[k] = value;
  }
  if (tune.run <= 4.9 || !tune.gravity || !tune.radius || !tune.lowHeight || tune.lowHeight > tune.height)
    throw new RangeError("Check sprint, gravity, radius and standing/crouching heights");
  const options = { ...controls, sense: 100, touch: 100, pad: 100, weapon: true, aimScale: 68, invert: false, motion: 70, fov: 103, fovGain: 6.4, auto: false, ...config.options };
  let body = spawn(origin, tune);
  let view = newView(body, tune);
  let previous = null, manual = 0;
  const visible = (eye, target) => !!world.boxes && visibleThroughBoxes(world.boxes, eye, target);
  function reset(at = origin) {
    previous = null;
    manual = 0;
    body = spawn(at, tune);
    view = newView(body, tune);
    return body;
  }
  function look(yaw, pitch) {
    manual += Math.hypot(yaw, pitch);
    turn(body, yaw, pitch);
  }
  function mouse(dx, dy) {
    const gain = 17e-4 * options.sense / 100 * (1 - view.ads * (1 - options.aimScale / 100));
    look(dx * gain, dy * gain * (options.invert ? 1 : -1));
  }
  function update(input, seconds, afterTick) {
    if (!input.aim) {
      manual = 0;
      previous = null;
    }
    const cmd = options.auto ? { ...input, run: true } : input;
    return advance(body, cmd, seconds, world, tune, (s, offset) => {
      viewStep(view, s, tune, offset);
      afterTick?.(s, offset);
    });
  }
  function camera(aspect = 16 / 9) {
    return sampleView(view, body, {
      aspect,
      motion: options.motion / 100,
      fov: options.fov,
      fovGain: options.fovGain
    });
  }
  function assist(targets, seconds, canSee = visible) {
    const hit = options.weapon !== false && body.aiming && view.ads > 0.2 && !body.climb ? assistTarget(camera(), targets, options, canSee, previous) : null;
    const correction = aimCorrection(hit, Math.min(0.125, seconds), view.ads, manual);
    turn(body, correction.yaw, correction.pitch);
    manual = 0;
    previous = hit?.target ?? null;
    return hit;
  }
  const ledge = () => findClimb(body, world, tune);
  return {
    get body() {
      return body;
    },
    get state() {
      return locomotion(body);
    },
    get ads() {
      return view.ads;
    },
    get view() {
      return view;
    },
    tune,
    options,
    update,
    look,
    mouse,
    camera,
    ledge,
    assist,
    reset
  };
}
export {
  PROFILES,
  STEP,
  VERSION,
  WEAPONS,
  advance,
  aimCorrection,
  assistTarget,
  bayDeck,
  boxWorld,
  browserInput,
  buttonState,
  carrierFrame,
  climbPoint,
  controls,
  createArsenal,
  createBoarding,
  createBodyMotion,
  createContactTrack,
  createHumanFPS,
  createStow,
  deckProbe,
  driverLink,
  findClimb,
  flatWorld,
  focusContact,
  locomotion,
  measure,
  meleeTarget,
  movementKeys,
  newView,
  pilotBuild,
  sameContact,
  sampleView,
  seatWeight,
  spawn,
  step,
  turn,
  viewStep,
  visibleThroughBoxes
};
