// Practical example for the range. This controller uses position to time the obstacles.
// For apples-to-apples measurements use the separate fixed-input bench in kit/bench.mjs.
export function autopilot(s,t){
  const sliding=s.z<2.55&&s.z>-.87
  const takeoff=-14+t.run*t.jump/t.gravity
  const jump=s.z<takeoff&&s.z>takeoff-.26&&s.grounded
  return {forward:s.z> -31.25?1:0,run:true,low:sliding,jump,aim:false}
}
