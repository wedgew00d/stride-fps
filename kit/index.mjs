// STRIDE v0.8.0. High-level entry for a different game. No Three.js, DOM or WebGL required.
import { PROFILES, spawn, turn, advance, locomotion } from './controller.mjs'
import { controls } from './gestures.mjs'
import { findClimb } from './traversal.mjs'
import { assistTarget, aimCorrection, visibleThroughBoxes } from './assist.mjs'
export { controls, movementKeys, buttonState } from './gestures.mjs'
export { assistTarget, aimCorrection, visibleThroughBoxes } from './assist.mjs'
export { findClimb, climbPoint } from './traversal.mjs'
import { newView, viewStep, sampleView } from './view.mjs'
export { PROFILES, STEP, spawn, step, turn, advance, locomotion } from './controller.mjs'
export { newView, viewStep, sampleView } from './view.mjs'
export { flatWorld, boxWorld } from './world.mjs'
export { measure } from './bench.mjs'
export { createArsenal, WEAPONS, meleeTarget } from './arsenal.mjs'
export { browserInput } from './input.mjs'

export const VERSION = '0.8.0'

// "config" accepts the JSON object exported by the range, or just {name:'FLOW'}.
// Movement axes are local to the current yaw. A jump is a one-frame press.
export function createHumanFPS(world, config = {}, origin = {}) {
  if (!world?.clear || !world?.move) throw new TypeError('A world with clear() and move() is required')
  const name = config.name ?? 'CORE'
  if (!Object.hasOwn(PROFILES, name)) throw new RangeError('Unknown profile: ' + name)
  const tune = { ...PROFILES[name] }
  for (const k of Object.keys(tune)) {
    const value = config.controller?.[k]
    if (value === undefined) continue
    if (!Number.isFinite(value) || value < 0) throw new RangeError('Invalid controller.' + k)
    tune[k] = value
  }
  if (tune.run <= 4.9 || !tune.gravity || !tune.radius || !tune.lowHeight || tune.lowHeight > tune.height)
    throw new RangeError('Check sprint, gravity, radius and standing/crouching heights')
  const options = { ...controls, sense:100, touch:100, pad:100, weapon:true, aimScale:68, invert:false, motion:70, fov:103, fovGain:6.4, auto:false, ...config.options }
  let body = spawn(origin, tune)
  let view = newView(body, tune)

  let previous=null, manual=0
  const visible=(eye,target)=>!!world.boxes && visibleThroughBoxes(world.boxes,eye,target)
  function reset(at = origin) {
    previous=null;manual=0
    body = spawn(at, tune)
    view = newView(body, tune)
    return body
  }
  // These angles have already been scaled by the caller. No dt or filtering is applied.
  function look(yaw, pitch) {
    manual+=Math.hypot(yaw,pitch)
    turn(body, yaw, pitch)
  }
  // Convenience for an unscaled Pointer Lock event. Do not ALSO call look on the same event.
  function mouse(dx, dy) {
    const gain = .0017 * options.sense / 100 * (1 - view.ads * (1 - options.aimScale / 100))
    look(dx * gain, dy * gain * (options.invert ? 1 : -1))
  }
  function update(input, seconds, afterTick) {
    if(!input.aim){manual=0;previous=null}
    const cmd = options.auto ? { ...input, run:true } : input
    return advance(body, cmd, seconds, world, tune, (s, offset) => {
      viewStep(view, s, tune, offset)
      afterTick?.(s, offset)
    })
  }
  function camera(aspect = 16 / 9) {
    return sampleView(view, body, {
      aspect, motion:options.motion / 100, fov:options.fov, fovGain:options.fovGain
    })
  }
  // Optional: call once after update and BEFORE reading the camera and firing.
  // A custom world without boxes must supply the line-of-sight predicate.
  function assist(targets, seconds, canSee=visible) {
    const hit=options.weapon!==false&&body.aiming&&view.ads>.2&&!body.climb
      ? assistTarget(camera(),targets,options,canSee,previous) : null
    const correction=aimCorrection(hit,Math.min(.125,seconds),view.ads,manual)
    turn(body,correction.yaw,correction.pitch)
    manual=0
    previous=hit?.target??null
    return hit
  }
  const ledge=()=>findClimb(body,world,tune)
  return {
    get body() { return body },
    get state() { return locomotion(body) },
    get ads() { return view.ads },
    get view() { return view },
    tune, options, update, look, mouse, camera, ledge, assist, reset
  }
}
export {focusContact, sameContact, createContactTrack} from './contact.mjs'

export {createBodyMotion,pilotBuild,seatWeight,deckProbe} from './body.mjs'
export {createStow} from './stow.mjs'
export {carrierFrame,bayDeck,driverLink} from './carrier.mjs'
export {createBoarding} from './boarding.mjs'
