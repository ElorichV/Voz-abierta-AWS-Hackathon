import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import rig from '../lexicon/hand-rig.json';
import { letterOf, signs, type HandPose, type Movement } from './motion';

type Side = 'R' | 'L';
type Shape = { orientation: number[] | null; rotations: Record<Side, Record<string, number[]>> };
const shapes = rig.shapes as Record<string, Shape>;
const v = (values: number[]) => new THREE.Vector3(values[0], values[1], values[2]);
const up = v([0, 1, 0]);
const restFinger = v([-1, 0, 0]);
const restPalm = v([0, -1, 0]);
const dirs: Record<string, number[]> = {
  arriba: [0, 1, 0], abajo: [0, -1, 0], frente: [0, 0, 1], adentro: [0, 0, -1],
  lado: [1, 0, 0], afuera: [-1, 0, 0],
};
const locations: Record<string, number[]> = {
  neutral: [-0.13, 1.24, 0.25], deletreo: [-0.26, 1.40, 0.27], reposo: [-0.26, 1.04, 0.07],
  frente: [0, 1.70, 0.15], sien: [-0.11, 1.59, 0.14], ojo: [-0.035, 1.655, 0.15],
  nariz: [0, 1.63, 0.16], boca: [0, 1.595, 0.17], barbilla: [0, 1.54, 0.16],
  mejilla: [-0.08, 1.60, 0.15], oreja: [-0.11, 1.63, 0.07], cabeza: [0, 1.77, 0.07],
  cuello: [0, 1.49, 0.13], pecho: [-0.02, 1.34, 0.15], hombro: [-0.16, 1.4, 0.12],
  estomago: [0, 1.14, 0.16], cintura: [-0.10, 1.05, 0.16],
};
const mirror = (point: THREE.Vector3, side: Side) => { if (side === 'L') point.x *= -1; return point; };
const quaternion = (values?: number[]) => values
  ? new THREE.Quaternion(values[0], values[1], values[2], values[3]).normalize()
  : new THREE.Quaternion();
const restPose: HandPose = { shape: 'plana', loc: 'reposo', palma: 'lado', dedos: 'abajo' };

function wrist(side: Side, pose: HandPose, trained: boolean) {
  const source = shapes[pose.shape]?.orientation;
  if (trained && source) {
    const q = quaternion(source);
    return side === 'L' ? new THREE.Quaternion(q.x, -q.y, -q.z, q.w) : q;
  }
  const finger = mirror(v(dirs[pose.dedos] ?? dirs.arriba), side);
  let palm = mirror(v(dirs[pose.palma] ?? dirs.frente), side);
  if (Math.abs(palm.dot(finger)) > 0.95) palm = v(Math.abs(finger.z) > 0.95 ? dirs.abajo : dirs.frente);
  palm.addScaledVector(finger, -palm.dot(finger)).normalize();
  const sourceFinger = mirror(restFinger.clone(), side);
  const basis = (a: THREE.Vector3, b: THREE.Vector3) => new THREE.Matrix4().makeBasis(a, b, a.clone().cross(b));
  return new THREE.Quaternion().setFromRotationMatrix(basis(finger, palm).multiply(basis(sourceFinger, restPalm).transpose()));
}

function movementOffset(mov: Movement | undefined, u: number, side: Side) {
  const progress = THREE.MathUtils.clamp(u, 0, 1);
  if (mov?.tipo === 'trazo' && mov.puntos && mov.puntos.length > 1) {
    const step = progress * (mov.puntos.length - 1);
    const i = Math.min(Math.floor(step), mov.puntos.length - 2);
    return mirror(v(mov.puntos[i]).lerp(v(mov.puntos[i + 1]), step - i), side);
  }
  const a = 2 * Math.PI * progress;
  if (mov?.tipo === 'circulo') return mirror(v([Math.cos(a) - 1, Math.sin(a), 0]).multiplyScalar(0.035), side);
  if (mov?.tipo === 'oscilar') return mirror(v(mov.eje ?? [1, 0, 0]).multiplyScalar(0.03 * Math.sin(3 * a) * Math.sin(a / 2)), side);
  return new THREE.Vector3();
}

function handsAt(gloss: string, side: Side, t: number, reduced: boolean) {
  const letter = side === 'R' ? letterOf(gloss) : undefined;
  const frames = signs[gloss];
  if (letter) {
    return { a: letter, b: letter, blend: 0, trained: letter.usar_orientacion_entrenada,
      offset: reduced ? new THREE.Vector3() : movementOffset(letter.mov, (t - 0.12) / 0.47, side) };
  }
  if (!frames || !frames.length) return { a: restPose, b: restPose, blend: 0, trained: false, offset: new THREE.Vector3() };
  const next = reduced ? -1 : frames.findIndex((f) => f.t > t);
  const i = next === -1 ? frames.length - 1 : Math.max(0, next - 1);
  const a = frames[i][side] ?? restPose;
  const b = next > 0 ? frames[next][side] ?? restPose : a;
  const u = next > 0 ? (t - frames[i].t) / (frames[next].t - frames[i].t) : 0;
  return { a, b, blend: u * u * (3 - 2 * u), trained: false, offset: movementOffset(b.mov, u, side) };
}

interface Props {
  activeGloss: string | null;
  stepKey?: number;
  className?: string;
}

export default function SignerViewer({ activeGloss, stepKey, className }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const step = useRef({ gloss: activeGloss, key: stepKey });
  const [unavailable, setUnavailable] = useState(false);
  step.current = { gloss: activeGloss, key: stepKey };

  useEffect(() => {
    const mount = mountRef.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setUnavailable(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x102338);
    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 10);
    mount.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-hidden', 'true');

    const geometry = new Set<THREE.BufferGeometry>();
    const skin = new THREE.MeshStandardMaterial({ color: 0xf0bc92, roughness: 0.68 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0x286884, roughness: 0.8 });
    const features = new THREE.MeshStandardMaterial({ color: 0x242436 });
    const mesh = (g: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D) => {
      geometry.add(g);
      const object = new THREE.Mesh(g, material);
      parent.add(object);
      return object;
    };
    const torso = mesh(new THREE.CapsuleGeometry(0.155, 0.22, 8, 20), cloth, scene);
    torso.position.y = 1.2;
    torso.scale.set(1.19, 1, 0.62);
    const head = mesh(new THREE.SphereGeometry(0.095, 32, 24), skin, scene);
    head.position.y = 1.62;
    head.scale.y = 1.18;
    const eyes = new THREE.SphereGeometry(0.01, 12, 8);
    for (const x of [-0.032, 0.032]) mesh(eyes, features, scene).position.set(x, 1.637, 0.087);
    const neck = mesh(new THREE.CylinderGeometry(0.039, 0.045, 0.10, 16), skin, scene);
    neck.position.y = 1.496;
    scene.add(new THREE.HemisphereLight(0xf6f8ff, 0x526274, 2.0));
    const key = new THREE.DirectionalLight(0xffe7cf, 2.2);
    key.position.set(-1, 3, 2);
    scene.add(key);

    const sleeve = new THREE.CylinderGeometry(0.041, 0.054, 1, 16);
    const forearm = new THREE.CylinderGeometry(0.024, 0.038, 1, 16);
    function makeHand(side: Side) {
      const skeleton = rig.bones.filter((bone) => bone.name.endsWith(`_${side}`));
      const rest = skeleton.find((bone) => bone.name === `hand_${side}`)!;
      const hand = new THREE.Group();
      scene.add(hand);
      const palm = mesh(new THREE.CapsuleGeometry(0.028, 0.034, 6, 14), skin, hand);
      palm.rotation.z = Math.PI / 2;
      palm.position.x = side === 'R' ? -0.042 : 0.042;
      palm.scale.set(0.53, 1, 1.23);
      const joints = new Map<string, THREE.Group>([[rest.name, hand]]);
      for (const bone of skeleton) {
        if (bone === rest) continue;
        const parent = joints.get(bone.parent)!;
        const parentBone = skeleton.find((b) => b.name === bone.parent)!;
        const joint = new THREE.Group();
        joint.position.copy(v(bone.head).sub(v(parentBone.head)));
        parent.add(joint);
        joints.set(bone.name, joint);
        if (bone.name.startsWith('meta_')) continue;
        const delta = v(bone.tail).sub(v(bone.head));
        const radius = bone.name.startsWith('thumb') ? 0.011 : bone.name.startsWith('pinky') ? 0.0075 : 0.009;
        const segment = mesh(new THREE.CapsuleGeometry(radius, Math.max(0.001, delta.length() - radius), 4, 8), skin, joint);
        segment.position.copy(delta).multiplyScalar(0.5);
        segment.quaternion.setFromUnitVectors(up, delta.normalize());
      }
      joints.delete(rest.name);
      return { side, hand, joints, upper: mesh(sleeve, cloth, scene), lower: mesh(forearm, skin, scene) };
    }
    const hands = [makeHand('R'), makeHand('L')];
    function armSegment(object: THREE.Mesh, start: THREE.Vector3, end: THREE.Vector3) {
      const delta = end.clone().sub(start);
      object.position.copy(start).lerp(end, 0.5);
      object.scale.y = delta.length();
      object.quaternion.setFromUnitVectors(up, delta.normalize());
    }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onResize = () => {
      const width = Math.max(1, mount.clientWidth);
      const height = Math.max(1, mount.clientHeight);
      camera.aspect = width / height;
      camera.position.set(0, 1.38, Math.max(1.47, 1.39 / camera.aspect));
      camera.lookAt(0, 1.38, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const observer = new ResizeObserver(onResize);
    observer.observe(mount);
    onResize();
    let raf = 0;
    let started = performance.now();
    let last = started - 16;
    let previous = step.current;
    const tick = (now: number) => {
      if (step.current.gloss !== previous.gloss || step.current.key !== previous.key) started = now;
      previous = step.current;
      const smoothing = motion.matches ? 1 : 1 - Math.exp(-18 * Math.min((now - last) / 1000, 0.05));
      last = now;
      for (const { side, hand, joints, upper, lower } of hands) {
        const { a, b, blend, offset, trained } = handsAt(previous.gloss ?? '', side, (now - started) / 1000, motion.matches);
        const target = (pose: HandPose) => mirror(v(locations[pose.loc ?? 'deletreo'] ?? locations.neutral).add(v(pose.offset ?? [0, 0, 0])), side);
        hand.position.lerp(target(a).lerp(target(b), blend).add(offset), smoothing);
        hand.quaternion.slerp(wrist(side, a, trained).slerp(wrist(side, b, trained), blend), smoothing);
        for (const [name, joint] of joints) {
          const bone = name.slice(0, -2);
          const q = (pose: HandPose) => quaternion(shapes[pose.shape]?.rotations[side][bone]);
          joint.quaternion.slerp(q(a).slerp(q(b), blend), smoothing);
        }
        const shoulder = mirror(v([-0.165, 1.39, 0]), side);
        const elbow = shoulder.clone().lerp(hand.position, 0.42).add(mirror(v([-0.12, -0.14, 0.02]), side));
        armSegment(upper, shoulder, elbow);
        armSegment(lower, elbow, hand.position);
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick(started);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      geometry.forEach((g) => g.dispose());
      [skin, cloth, features].forEach((material) => material.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div className={className}>
      <div ref={mountRef} role="img" className="h-64 w-full overflow-hidden rounded-xl bg-slate-900 sm:h-80" aria-label="Visor del avatar de señas" />
      {unavailable && <p className="mt-1 text-sm text-amber-200">El visor 3D necesita WebGL. Puedes seguir leyendo las glosas.</p>}
      <p className="mt-1 text-sm text-slate-300" aria-live="polite">
        Pose activa: <strong>{activeGloss?.replace(/^LETRA_/, '') ?? 'reposo'}</strong>
      </p>
    </div>
  );
}
