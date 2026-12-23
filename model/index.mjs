// STRIDE 0.7.3 • optional renderer. Pure movement remains in kit/index.mjs.
export {createViewmodel,defaults,viewFov} from './viewmodel.mjs'
export {createArms,createArm} from './arms.mjs'
export {createHand} from './hand.mjs'
export {DIGITS,GRIPS,blendPose,fingerPose,setFingerPose} from './fingers.mjs'
export {solveArm,lengths} from './ik.mjs'
export {createSurfaces,finishes,lightTent} from './surfaces.mjs'
export {createRifle,createPistol,createSticks} from './weapons.mjs'
export {target,blendTarget,gripTarget,worldTarget,climbTarget,freeHand,wallClearance,exposureAt} from './interaction.mjs'
export {weaponPose,mechanism,interactionPose} from './animation.mjs'
export {exchangeTime,carryMagazine} from './reload.mjs'
export {createFlash} from './vfx.mjs'

export {createHandling,sampleHandling} from '../kit/handling.mjs'
export {impactField,boxNormal} from './impacts.mjs'
export {fingerTip,contactTarget,contactPose} from './contact.mjs'
export {pilotSeat,pilotControls,pilotView} from './pilot.mjs'

export {createBodyRig,solveLeg} from './body.mjs'
export {createBodyShadow} from './body-shadow.mjs'
export {stowTransform} from './stow.mjs'

export {createLegFraming} from './leg-framing.mjs'
