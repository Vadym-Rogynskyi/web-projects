import { Canvas, useFrame } from "@react-three/fiber";
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, Group, MathUtils, PointsMaterial, Vector3 } from "three";
import { useEffect, useMemo, useRef, useState } from "react";

const zoneY = [1.75, 0.86, -0.03, -0.92, -1.82];
const zoneColors = ["#59e6d7", "#56bfd2", "#4588d1", "#6e70c5", "#a27de2"];

function randomSource(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createParticles(activeIndex: number) {
  const random = randomSource(73105);
  const positions: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < 4_200; i += 1) {
    const x = (random() - 0.5) * 2.1;
    const y = random() * 4.85 - 2.42;
    const z = (random() - 0.5) * 0.72;
    const layer = Math.min(zoneColors.length - 1, Math.max(0, Math.floor((2.45 - y) / 0.98)));
    const color = new Color(zoneColors[layer]);
    if (layer === activeIndex) color.lerp(new Color("#d2fff9"), 0.46);
    if (random() > 0.78) color.lerp(new Color("#f7ae70"), 0.4);
    positions.push(x, y, z);
    colors.push(color.r, color.g, color.b);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();
  return geometry;
}

function OceanModel({ activeIndex, tour, reducedMotion }: { activeIndex: number; tour: boolean; reducedMotion: boolean }) {
  const group = useRef<Group>(null);
  const geometry = useMemo(() => createParticles(activeIndex), [activeIndex]);
  const focus = useMemo(() => new Vector3(), []);
  const cameraPoint = useMemo(() => new Vector3(), []);
  const activeColor = zoneColors[activeIndex] ?? zoneColors[0];
  const pointsMaterial = useMemo(() => new PointsMaterial({
    size: 0.021,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.78,
    vertexColors: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }), []);

  useFrame(({ camera }, delta) => {
    if (group.current && !reducedMotion) {
      group.current.rotation.y = MathUtils.damp(group.current.rotation.y, 0.025, 0.55, delta);
      group.current.position.y = Math.sin(performance.now() * 0.00022) * 0.035;
    }
    focus.set(0, tour ? zoneY[activeIndex] ?? 0 : 0, 0);
    cameraPoint.set(0.08, focus.y + (tour ? 0.08 : 0.1), tour ? 4.1 : 6.5);
    camera.position.lerp(cameraPoint, 1 - Math.exp(-delta * (tour ? 1.65 : 0.85)));
    camera.lookAt(focus);
  });

  return (
    <group ref={group}>
      <points geometry={geometry}>
        <primitive object={pointsMaterial} attach="material" />
      </points>
      <mesh>
        <cylinderGeometry args={[1.12, 1.02, 5.2, 32, 1, true]} />
        <meshBasicMaterial color="#5bd5db" transparent opacity={0.045} wireframe depthWrite={false} />
      </mesh>
      {zoneY.map((y, index) => (
        <group key={y} position={[0, y, 0]}>
          <mesh>
            <boxGeometry args={[2.0, 0.84, 0.48]} />
            <meshBasicMaterial color={zoneColors[index]} transparent opacity={index === activeIndex ? 0.095 : 0.032} depthWrite={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.08, index === activeIndex ? 0.014 : 0.007, 8, 80]} />
            <meshBasicMaterial color={zoneColors[index]} transparent opacity={index === activeIndex ? 0.82 : 0.28} />
          </mesh>
          <mesh>
            <sphereGeometry args={[index === activeIndex ? 0.12 : 0.055, 18, 18]} />
            <meshBasicMaterial color={zoneColors[index]} transparent opacity={index === activeIndex ? 0.95 : 0.5} />
          </mesh>
        </group>
      ))}
      <group position={[0.42, -2.12, 0.02]}>
        <mesh position={[0, -0.13, 0]}>
          <coneGeometry args={[0.18, 0.52, 6]} />
          <meshBasicMaterial color="#516878" />
        </mesh>
        <mesh position={[0, 0.17, 0]}>
          <sphereGeometry args={[0.23, 18, 16]} />
          <meshBasicMaterial color="#ed9e62" transparent opacity={0.68} />
        </mesh>
      </group>
      <group position={[-0.45, -0.52, 0.55]}>
        <mesh>
          <octahedronGeometry args={[0.16, 0]} />
          <meshBasicMaterial color="#e5f3ff" />
        </mesh>
        <pointLight color={activeColor} intensity={1.2} distance={1.8} />
      </group>
      <pointLight color="#348aa9" intensity={1.2} distance={7} position={[1.6, 1.1, 2.3]} />
      <pointLight color={activeColor} intensity={0.55} distance={3.6} position={[0, zoneY[activeIndex] ?? 0, 1.1]} />
    </group>
  );
}

export default function OceanScene({ activeIndex = 0, tour = false, className = "" }: { activeIndex?: number; tour?: boolean; className?: string }) {
  const [reducedMotion, setReducedMotion] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [inView, setInView] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "140px" });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className={`ocean-canvas ${className}`} role="img" aria-label="Illustrative three-dimensional descent through five ocean depth zones">
      <Canvas
        frameloop={inView ? "always" : "never"}
        camera={{ position: [0.08, 0.1, 6.5], fov: 37, near: 0.1, far: 30 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <ambientLight intensity={0.54} />
        <OceanModel activeIndex={activeIndex} tour={tour} reducedMotion={reducedMotion} />
      </Canvas>
      <span className="canvas-caption">ILLUSTRATIVE DESCENT · LAYERS NOT TO SCALE</span>
    </div>
  );
}
