// The jiggle: one damped spring per breast with a softer tip on it, a soft contact between the two, and the bone
// pose that shows it.
import * as THREE from "three";

const FREQ_HZ = 2.0, DAMPING = 0.12, MAX_TRAVEL = 0.035, OVERTRAVEL = 1.3, DEPTH_GAIN = 0.5, PRESS_IN = 0.008;
const FREQ_SPREAD = 0.06, DAMPING_SPREAD = 0.1;
const CONTACT_GAP = 0.015, CONTACT_STIFFNESS = 150, CONTACT_SOFT = 0.012, CONTACT_DRAG = 30, CONTACT_MAX = 0.022;
const BREAST_RADIUS = 0.078, SQUASH = 0.8;
const SWING = 2.5, SLIDE = 0.85, SUBSTEP_HZ = 240;
const BOINK_PRESS = 0.003, BOINK_HARD = 0.7;
const JIGGLE_SPEED = 0.2, JIGGLE_REST = 0.06, JIGGLE_STILL = 0.2, JIGGLE_GAP = 0.3, JIGGLE_PUSH = 2.5;
const TIP_FREQ_HZ = 3.3, TIP_DAMPING = 0.2, TIP_GAIN = 0.6, TIP_TRAVEL = 0.012, TIP_SWING = 4;
const TIP_W = 2 * Math.PI * TIP_FREQ_HZ;
const BONES = ["breast_L", "breast_R"], TIPS = ["tip_L", "tip_R"];

export const drive = new THREE.Vector3();
export const springs = [];

const force = new THREE.Vector3(), apart = new THREE.Vector3(), offset = new THREE.Vector3();
const lag = new THREE.Vector3();
const swing = new THREE.Quaternion(), back = new THREE.Quaternion(), euler = new THREE.Euler();
let restGap = 0, press = 0, parted = true, heard = () => {};
let sinceJiggle = JIGGLE_GAP, pushed = false, felt = () => {};
const driveAtJiggle = new THREE.Vector3(), shift = new THREE.Vector3();
let tuning = { stiffness: 1, damping: 1, gravity: 1, coupling: 1 };

export function onBoink(fn) {
  heard = fn;
}

export function attach(model) {
  springs.length = 0;
  BONES.forEach((name, i) => {
    const bone = model.getObjectByName(name);
    const tip = model.getObjectByName(TIPS[i]);
    if (!bone || !tip || !bone.parent) return;
    const world = bone.getWorldQuaternion(new THREE.Quaternion());
    const along = (axis) => new THREE.Vector3().setComponent(axis, 1).applyQuaternion(world);
    const side = [0, 1, 2].sort((p, q) => Math.abs(along(q).x) - Math.abs(along(p).x))[0];
    springs.push({
      bone, restP: bone.position.clone(), restQ: bone.quaternion.clone(), side,
      tip, tipP: tip.position.clone(), tipQ: tip.quaternion.clone(), tipToLocal: world.clone().invert(),
      y: new THREE.Vector3(), u: new THREE.Vector3(),
      toLocal: bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert(),
      centre: bone.getWorldPosition(new THREE.Vector3()),
      x: new THREE.Vector3(), v: new THREE.Vector3(), heading: new THREE.Vector3(), slow: 0,
      w: 2 * Math.PI * FREQ_HZ * (1 + FREQ_SPREAD * i), zeta: DAMPING * (1 + DAMPING_SPREAD * i),
    });
  });
  restGap = springs.length >= 2 ? springs[0].centre.distanceTo(springs[1].centre) : 0;
}

export function onJiggle(fn) {
  felt = fn;
}

export function nudge(spring, vx, vy) {
  spring.v.x += vx;
  spring.v.y += vy;
  pushed = true;
}

export function advance(dt) {
  const n = Math.max(1, Math.round(dt * SUBSTEP_HZ));
  for (let i = 0; i < n; i++) step(dt / n);
  pose();
}

function step(dt) {
  const push = contact();
  if (press === 0) parted = true;
  else if (parted && press > BOINK_PRESS) {
    parted = false;
    const speed = Math.max(0, -closing());
    heard(speed > BOINK_HARD, speed);
  }
  springs.forEach((s, i) => {
    force.copy(drive);
    force.z *= DEPTH_GAIN;
    const stretch = 1 + (s.x.length() / MAX_TRAVEL) ** 2;
    force.addScaledVector(s.x, -s.w * s.w * stretch * tuning.stiffness)
     .addScaledVector(s.v, -2 * s.zeta * s.w * tuning.damping);
    if (springs.length >= 2 && push !== 0) {
      force.addScaledVector(apart, (i === 0 ? push : -push) * tuning.coupling);
    }
    force.y += (tuning.gravity - 1) * -9.8;
    lag.copy(drive);
    lag.z *= DEPTH_GAIN;
    lag.sub(force).multiplyScalar(TIP_GAIN);
    lag.addScaledVector(s.y, -TIP_W * TIP_W).addScaledVector(s.u, -2 * TIP_DAMPING * TIP_W);
    s.u.addScaledVector(lag, dt);
    s.y.addScaledVector(s.u, dt).clampLength(0, TIP_TRAVEL);
    s.v.addScaledVector(force, dt);
    s.x.addScaledVector(s.v, dt);
    s.x.clampLength(0, OVERTRAVEL * MAX_TRAVEL);
    if (s.x.z < -PRESS_IN) {
      s.x.z = -PRESS_IN;
      s.v.z = Math.max(s.v.z, 0);
    }
  });
  settle();
  jiggle(dt);
}

function jiggle(dt) {
  let turned = false;
  for (const s of springs) {
    const speed = s.v.length();
    s.slow = speed < JIGGLE_REST ? s.slow + dt : 0;
    if (s.slow > JIGGLE_STILL) s.heading.set(0, 0, 0);
    else if (speed > JIGGLE_SPEED) {
      if (s.heading.lengthSq() === 0) s.heading.copy(s.v);
      else if (s.heading.dot(s.v) < 0) {
        s.heading.copy(s.v);
        turned = true;
      }
    }
  }
  sinceJiggle += dt;
  if (shift.copy(drive).sub(driveAtJiggle).lengthSq() > JIGGLE_PUSH * JIGGLE_PUSH) pushed = true;
  if (!turned || !pushed || sinceJiggle < JIGGLE_GAP) return;
  sinceJiggle = 0;
  pushed = false;
  driveAtJiggle.copy(drive);
  felt();
}

function separate() {
  const [a, b] = springs;
  const delta = apart.copy(a.centre).add(a.x).sub(b.centre).sub(b.x);
  const gap = delta.length();
  if (gap > 1e-6) apart.divideScalar(gap);
  else apart.set(1, 0, 0);
  return gap;
}

function closing() {
  return springs[0].v.dot(apart) - springs[1].v.dot(apart);
}

function contact() {
  press = 0;
  if (springs.length < 2) return 0;
  press = Math.max(0, restGap - CONTACT_GAP - separate());
  if (press === 0) return 0;
  return (CONTACT_STIFFNESS * press * (1 + (press / CONTACT_SOFT) ** 2) - CONTACT_DRAG * closing()) / 2;
}

function settle() {
  if (springs.length < 2) return;
  const [a, b] = springs;
  const limit = restGap - CONTACT_GAP - CONTACT_MAX, gap = separate();
  if (gap >= limit) return;
  a.x.addScaledVector(apart, (limit - gap) / 2);
  b.x.addScaledVector(apart, (gap - limit) / 2);
  const speed = closing();
  if (speed < 0) {
    a.v.addScaledVector(apart, -speed / 2);
    b.v.addScaledVector(apart, speed / 2);
  }
}

function pose() {
  const narrow = 1 - SQUASH * Math.min(press, CONTACT_MAX) / BREAST_RADIUS, grow = 1 / Math.sqrt(narrow);
  for (const s of springs) {
    offset.copy(s.x).multiplyScalar(SLIDE).applyQuaternion(s.toLocal);
    s.bone.position.copy(s.restP).add(offset);
    lean(s.bone, s.x, SWING, s.toLocal, s.restQ);
    s.bone.scale.setScalar(grow).setComponent(s.side, narrow);
    s.tip.position.copy(s.tipP).add(offset.copy(s.y).applyQuaternion(s.tipToLocal));
    lean(s.tip, s.y, TIP_SWING, s.tipToLocal, s.tipQ);
  }
}

function lean(bone, travel, gain, toLocal, restQ) {
  swing.setFromEuler(euler.set(-travel.y * gain, travel.x * gain, 0));
  bone.quaternion.copy(toLocal).multiply(swing).multiply(back.copy(toLocal).invert()).multiply(restQ);
}

export function setPhysicsTuning(next) {
  tuning = { ...tuning, ...next };
}

export function pulseSprings(vx, vy) {
  for (const s of springs) nudge(s, vx, vy);
}