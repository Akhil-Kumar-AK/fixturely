import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Style = 'bigears' | 'globe' | 'plate' | 'crystal' | 'cup';
type Spec = { style: Style; ball?: { color: number; seams: number } };

/** Trophy design per game (original shapes, loosely inspired by famous silverware). */
const SPEC: Record<string, Spec> = {
  football: { style: 'bigears' },
  foosball: { style: 'bigears' },
  cricket: { style: 'globe' },
  volleyball: { style: 'globe', ball: { color: 0xf8fafc, seams: 0x1d4ed8 } },
  basketball: { style: 'globe', ball: { color: 0xea580c, seams: 0x1c1917 } },
  throwball: { style: 'cup' },
  badminton: { style: 'plate' },
  tabletennis: { style: 'plate' },
  chess: { style: 'crystal' },
  esports: { style: 'crystal' },
  carrom: { style: 'cup' },
  tugofwar: { style: 'cup' },
};

const v2 = (pts: [number, number][]) => pts.map(([x, y]) => new THREE.Vector2(x, y));
const tube = (pts: [number, number, number][], r: number, mat: THREE.Material) =>
  new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 80, r, 14, false), mat);

export type Medal = 'gold' | 'silver' | 'bronze';
const METAL: Record<Medal, { color: number; rough: number }> = {
  gold: { color: 0xf0c050, rough: 0.2 },
  silver: { color: 0xe3e8ee, rough: 0.12 },
  bronze: { color: 0xc9824a, rough: 0.24 },
};

function build(spec: Spec, accent: THREE.Color, medal: Medal): THREE.Group {
  const g = new THREE.Group();
  const metal = new THREE.MeshPhysicalMaterial({
    color: METAL[medal].color,
    metalness: 1,
    roughness: METAL[medal].rough,
    clearcoat: 0.7,
    clearcoatRoughness: 0.1,
  });
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x14161c, metalness: 0.4, roughness: 0.35, clearcoat: 1 });
  const add = (m: THREE.Object3D) => { g.add(m); return m; };

  // shared plinth + base
  const plinth = add(new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.45, 64), new THREE.MeshPhysicalMaterial({ color: accent.clone().multiplyScalar(0.35), metalness: 0.2, roughness: 0.3, clearcoat: 1 })));
  plinth.position.y = -0.62;
  const glow = add(new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.025, 12, 96), new THREE.MeshBasicMaterial({ color: medal === 'gold' ? accent.clone().lerp(new THREE.Color(0xffffff), 0.35) : new THREE.Color(METAL[medal].color) })));
  glow.rotation.x = Math.PI / 2;
  glow.position.y = -0.4;
  const base = add(new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.6, 0.4, 48), dark));
  base.position.y = -0.2;
  const band = add(new THREE.Mesh(new THREE.CylinderGeometry(0.535, 0.535, 0.08, 48), metal));
  band.position.y = -0.12;

  if (spec.style === 'bigears') {
    add(new THREE.Mesh(new THREE.LatheGeometry(v2([[0, 0], [0.42, 0], [0.42, 0.1], [0.2, 0.18], [0.13, 0.4], [0.12, 0.72], [0.2, 0.86], [0.42, 1.02], [0.56, 1.35], [0.63, 1.8], [0.64, 2.2], [0.6, 2.32], [0.56, 2.3], [0.5, 1.9], [0, 1.75]]), 96), metal));
    for (const s of [1, -1]) {
      add(tube([[0.6 * s, 2.22, 0], [1.05 * s, 2.72, 0], [1.5 * s, 2.5, 0], [1.5 * s, 1.95, 0], [1.12 * s, 1.5, 0], [0.62 * s, 1.35, 0]], 0.075, metal));
    }
  } else if (spec.style === 'cup') {
    add(new THREE.Mesh(new THREE.LatheGeometry(v2([[0, 0], [0.4, 0], [0.4, 0.08], [0.17, 0.16], [0.11, 0.5], [0.15, 0.62], [0.32, 0.72], [0.6, 0.95], [0.74, 1.4], [0.78, 1.9], [0.82, 1.98], [0.76, 1.96], [0.68, 1.5], [0, 1.25]]), 96), metal));
    for (const s of [1, -1]) add(tube([[0.72 * s, 1.75, 0], [1.2 * s, 1.72, 0], [1.22 * s, 1.25, 0], [0.66 * s, 1.0, 0]], 0.07, metal));
    const lid = add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 16), metal));
    lid.position.y = 2.12;
  } else if (spec.style === 'globe') {
    const stand = add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.18, 48), metal));
    stand.position.y = 0.09;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const p = (r: number, y: number, tw: number): [number, number, number] => [Math.cos(a + tw) * r, y, Math.sin(a + tw) * r];
      add(tube([p(0.26, 0.15, 0), p(0.5, 0.75, 0.35), p(0.6, 1.4, 0.7), p(0.42, 1.95, 1.05)], 0.07, metal));
    }
    const ball = add(new THREE.Mesh(new THREE.SphereGeometry(0.62, 64, 48), spec.ball ? new THREE.MeshPhysicalMaterial({ color: spec.ball.color, roughness: 0.45, clearcoat: 0.6 }) : metal));
    ball.position.y = 2.45;
    const seamMat = spec.ball ? new THREE.MeshStandardMaterial({ color: spec.ball.seams, roughness: 0.5 }) : new THREE.MeshPhysicalMaterial({ color: new THREE.Color(METAL[medal].color).multiplyScalar(0.7), metalness: 1, roughness: 0.3 });
    const ring = (rx: number, ry: number) => { const t = add(new THREE.Mesh(new THREE.TorusGeometry(0.625, 0.018, 8, 96), seamMat)); t.position.y = 2.45; t.rotation.set(rx, ry, 0); };
    ring(Math.PI / 2, 0); ring(0, 0); ring(0, Math.PI / 2); ring(0, Math.PI / 4); ring(0, -Math.PI / 4);
  } else if (spec.style === 'plate') {
    const stem = add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.9, 32), metal));
    stem.position.y = 0.45;
    const plate = new THREE.Group();
    plate.add(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.06, 96), metal));
    for (const [r, w] of [[1.2, 0.05], [0.95, 0.025], [0.62, 0.02]] as const) {
      const t = new THREE.Mesh(new THREE.TorusGeometry(r, w, 12, 96), metal);
      t.rotation.x = Math.PI / 2; t.position.y = 0.04;
      plate.add(t);
    }
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: accent, metalness: 0.6, roughness: 0.25, clearcoat: 1 }));
    boss.position.y = 0.03;
    plate.add(boss);
    plate.rotation.x = Math.PI / 2 - 0.18;
    plate.position.y = 2.05;
    add(plate);
  } else {
    // crystal obelisk with a floating star
    const glass = new THREE.MeshPhysicalMaterial({ color: accent.clone().lerp(new THREE.Color(0xffffff), 0.75), metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.8, ior: 1.5, clearcoat: 1, attenuationColor: accent, attenuationDistance: 2.5, emissive: accent, emissiveIntensity: 0.35 });
    const col = add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.55, 2.3, 6, 1), glass));
    col.position.y = 1.15;
    const tip = add(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.5, 6), glass));
    tip.position.y = 2.55;
    const star = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), metal));
    star.position.y = 1.3;
    star.name = 'spin';
  }
  return g;
}

/**
 * Real 3D trophy (three.js) with metallic studio reflections. Rises into view when `show`
 * turns true, turns slowly, and can be dragged to spin.
 */
export default function Trophy3D({ gameId, accent, show, className, medal = 'gold' }: { gameId: string; accent: string; show: boolean; className?: string; medal?: Medal }) {
  const host = useRef<HTMLDivElement>(null);
  const showRef = useRef(show);
  showRef.current = show;

  useEffect(() => {
    const el = host.current!;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab';

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

    const ac = new THREE.Color(accent);
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));
    const key = new THREE.SpotLight(0xfff1d6, 60, 20, Math.PI / 6, 0.5);
    key.position.set(0, 7, 3);
    scene.add(key);
    for (const x of [-4, 4]) {
      const rim = new THREE.PointLight(ac.clone().lerp(new THREE.Color(0xffffff), 0.3), 25, 12);
      rim.position.set(x, 2.5, -2);
      scene.add(rim);
    }

    const trophy = build(SPEC[gameId] ?? SPEC.carrom, ac, medal);
    scene.add(trophy);

    // frame the whole trophy (plus room for its bob and handles) whatever its shape or the box size
    const bounds = new THREE.Box3().setFromObject(trophy);
    const centre = bounds.getCenter(new THREE.Vector3());
    const dims = bounds.getSize(new THREE.Vector3());
    const size = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const fitH = (dims.y / 2) / Math.tan(vFov / 2);
      const fitW = (Math.max(dims.x, dims.z) / 2) / (Math.tan(vFov / 2) * camera.aspect);
      const dist = Math.max(fitH, fitW) * 1.06 + Math.max(dims.x, dims.z) * 0.32;
      camera.position.set(0, centre.y + dims.y * 0.08, dist);
      camera.lookAt(0, centre.y, 0);
      camera.updateProjectionMatrix();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(el);

    // drag to spin
    let spin = 0, dragging = false, lastX = 0;
    const down = (e: PointerEvent) => { dragging = true; lastX = e.clientX; renderer.domElement.setPointerCapture(e.pointerId); e.stopPropagation(); };
    const move = (e: PointerEvent) => { if (!dragging) return; spin = (e.clientX - lastX) * 0.01; trophy.rotation.y += spin; lastX = e.clientX; };
    const up = () => { dragging = false; };
    renderer.domElement.addEventListener('pointerdown', down);
    renderer.domElement.addEventListener('pointermove', move);
    renderer.domElement.addEventListener('pointerup', up);
    renderer.domElement.addEventListener('pointercancel', up);

    let rise = reduce ? 1 : 0;
    let raf = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      const dt = Math.min(0.05, clock.getDelta());
      const target = showRef.current ? 1 : 0;
      rise += (target - rise) * Math.min(1, dt * (reduce ? 60 : 2.6));
      const e = 1 - Math.pow(1 - rise, 3);
      trophy.position.y = -2.4 * (1 - e) + (reduce ? 0 : Math.sin(clock.elapsedTime * 1.2) * 0.04 * e);
      trophy.scale.setScalar(0.7 + 0.3 * e);
      trophy.visible = rise > 0.01;
      if (!dragging) { spin *= 0.95; trophy.rotation.y += reduce ? 0 : 0.0045 + spin; }
      const star = trophy.getObjectByName('spin');
      if (star) star.rotation.y += 0.03;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [gameId, accent, medal]);

  return <div ref={host} className={className} aria-hidden />;
}
