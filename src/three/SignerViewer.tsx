import { useEffect, useRef } from 'react';
import * as THREE from 'three';

// Visor 3D ligero: torso + cabeza + dos manos riggeadas por articulaciones.
// Las poses por glosa son keyframes minimos listos para ser sustituidos por
// keyframes reales capturados desde LandmarkSample.
const POSES: Record<string, { r: number[]; l: number[]; head: number }> = {
  DEFAULT: { r: [0.5, -0.3, 0.35], l: [-0.5, -0.3, 0.35], head: 0 },
  HOLA: { r: [0.55, 0.9, 0.45], l: [-0.5, -0.3, 0.35], head: 0 },
  ADIOS: { r: [0.55, 0.7, 0.45], l: [-0.5, -0.3, 0.35], head: 0 },
  GRACIAS: { r: [0.2, 0.75, 0.5], l: [-0.5, -0.3, 0.35], head: 0.15 },
  SI: { r: [0.5, 0.4, 0.4], l: [-0.5, -0.3, 0.35], head: 0.3 },
  NO: { r: [0.5, 0.4, 0.4], l: [-0.5, -0.3, 0.35], head: -0.3 },
  AYUDA: { r: [0.4, 1.0, 0.4], l: [-0.4, 0.4, 0.3], head: 0 },
  EMERGENCIA: { r: [0.5, 1.1, 0.4], l: [-0.5, 1.1, 0.4], head: 0 },
};

interface Props {
  activeGloss: string | null;
  className?: string;
}

export default function SignerViewer({ activeGloss, className }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const glossRef = useRef<string | null>(activeGloss);
  glossRef.current = activeGloss;

  useEffect(() => {
    const mount = mountRef.current!;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / mount.clientHeight, 0.1, 100);
    camera.position.set(0, 1.1, 3.4);
    camera.lookAt(0, 0.9, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(2, 4, 3);
    scene.add(key);

    const skin = new THREE.MeshStandardMaterial({ color: 0xfbbf24 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0x38bdf8 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.8, 6, 12), cloth);
    torso.position.y = 0.65;
    scene.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), skin);
    head.position.y = 1.45;
    scene.add(head);

    const mkHand = (side: 1 | -1) => {
      const hand = new THREE.Group();
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.05), skin);
      hand.add(palm);
      for (let i = 0; i < 5; i++) {
        const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.1, 4, 6), skin);
        f.position.set((i - 2) * 0.035, 0.15, 0);
        hand.add(f);
      }
      scene.add(hand);
      return { hand, side };
    };
    const right = mkHand(1);
    const left = mkHand(-1);

    let raf = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      const t = clock.getElapsedTime();
      const gloss = glossRef.current;
      const pose = (gloss && POSES[gloss]) || POSES.DEFAULT;
      // Wave leve para glosas de saludo, pulso para el resto.
      const wave = gloss === 'HOLA' || gloss === 'ADIOS' ? Math.sin(t * 6) * 0.15 : Math.sin(t * 2) * 0.03;
      right.hand.position.set(pose.r[0], pose.r[1] + wave, pose.r[2]);
      left.hand.position.set(pose.l[0], pose.l[1] - wave * 0.5, pose.l[2]);
      head.rotation.y = pose.head;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    tick();

    const onResize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className={className}>
      <div ref={mountRef} className="w-full h-64 sm:h-80 rounded-xl overflow-hidden" aria-label="Visor 3D de avatar firmante" />
      <p className="text-xs text-slate-400 mt-1">
        Rig base listo para keyframes LSM — pose activa: <strong>{activeGloss ?? 'reposo'}</strong>
      </p>
    </div>
  );
}
