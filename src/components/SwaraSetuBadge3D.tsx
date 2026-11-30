import React, { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

function createLanyardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 0, 128, 512);

  // Subtle woven fabric grain
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 512; y += 4) {
    ctx.fillRect(0, y, 128, 1);
  }

  // Vertical Vercel-style lanyard typography
  ctx.save();
  ctx.translate(64, 256);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SwaraSetu  26  •  Aparajitha', 0, 0);
  ctx.restore();

  // Metal rivet/grommet circle
  ctx.strokeStyle = '#71717a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 430, 11, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createVercelStyleBadgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 720;
  const ctx = canvas.getContext('2d')!;

  // Matte obsidian black card
  ctx.fillStyle = '#0e0e10';
  ctx.fillRect(0, 0, 512, 720);

  // Subtle matte grain
  ctx.fillStyle = 'rgba(255,255,255,0.015)';
  for (let i = 0; i < 1600; i++) {
    ctx.fillRect(
      Math.random() * 512,
      Math.random() * 720,
      1.5,
      1.5
    );
  }

  // Top punch slot
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.roundRect(216, 22, 80, 14, 7);
  ctx.fill();

  // Top micro metadata (matches Vercel Ship header)
  ctx.fillStyle = '#e4e4e7';
  ctx.font = '700 18px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('30/NOV/26', 32, 62);

  ctx.textAlign = 'right';
  ctx.fillText('VOICE AI', 480, 62);

  // Sculptural oversized stacked letters on the right (inspired by SHIP)
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';

  // 'S'
  ctx.font = '900 116px sans-serif';
  ctx.fillText('S', 355, 178);

  // 'E' / geometric bars
  ctx.fillRect(306, 224, 96, 18);
  ctx.fillRect(306, 260, 74, 18);
  ctx.fillRect(306, 296, 96, 18);
  ctx.fillRect(306, 224, 18, 90);

  // 'T'
  ctx.fillRect(322, 344, 96, 18);
  ctx.fillRect(361, 344, 18, 92);

  // Small white triangle ▲ on left (exact Vercel motif)
  ctx.beginPath();
  ctx.moveTo(46, 260);
  ctx.lineTo(34, 280);
  ctx.lineTo(58, 280);
  ctx.closePath();
  ctx.fill();

  // Large, crisp Left-aligned Identity: SwaraSetu + built by Team Aparajitha
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 66px sans-serif';
  ctx.fillText('SwaraSetu', 30, 495);

  ctx.fillStyle = '#d4d4d8';
  ctx.font = '600 28px sans-serif';
  ctx.fillText('built by', 32, 548);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px sans-serif';
  ctx.fillText('Team Aparajitha', 32, 598);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = '700 18px monospace';
  ctx.fillText('TE • HI • TA • EN-IN', 32, 660);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 16;
  return texture;
}

interface BadgeMeshProps {
  dragRot: { x: number; y: number };
  isDragging: boolean;
}

const BadgeMesh: React.FC<BadgeMeshProps> = ({ dragRot, isDragging }) => {
  const groupRef = useRef<THREE.Group>(null);
  const badgeTex = useMemo(() => createVercelStyleBadgeTexture(), []);
  const lanyardTex = useMemo(() => createLanyardTexture(), []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    const targetY = isDragging ? dragRot.y : Math.sin(t * 1.0) * 0.14 + dragRot.y;
    const targetX = isDragging ? dragRot.x : Math.cos(t * 0.8) * 0.04 + dragRot.x;

    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      targetY,
      0.09
    );
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      targetX,
      0.09
    );
  });

  return (
    <group ref={groupRef} position={[0, -0.18, 0]}>
      {/* Black Lanyard Strap */}
      <mesh position={[0, 2.25, 0]}>
        <boxGeometry args={[0.38, 1.9, 0.035]} />
        <meshStandardMaterial map={lanyardTex} roughness={0.75} />
      </mesh>

      {/* Chrome Keyring */}
      <mesh position={[0, 1.38, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.14, 0.025, 16, 32]} />
        <meshStandardMaterial color="#e4e4e7" metalness={0.95} roughness={0.15} />
      </mesh>

      {/* Chrome Clasp Body */}
      <mesh position={[0, 1.18, 0]}>
        <cylinderGeometry args={[0.055, 0.08, 0.24, 16]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.95} roughness={0.18} />
      </mesh>

      {/* Matte Black 3D Badge Card */}
      <RoundedBox args={[1.7, 2.38, 0.06]} radius={0.07} smoothness={4}>
        <meshPhysicalMaterial
          map={badgeTex}
          roughness={0.48}
          metalness={0.08}
          clearcoat={0.25}
          clearcoatRoughness={0.45}
        />
      </RoundedBox>
    </group>
  );
};

class WebGLErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

interface SwaraSetuBadge3DProps {
  className?: string;
}

export const SwaraSetuBadge3D: React.FC<SwaraSetuBadge3DProps> = ({
  className = '',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragRot, setDragRot] = useState({ x: 0, y: 0 });
  const lastPos = useRef({ x: 0, y: 0 });

  const fallbackBadge = (
    <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl bg-[#0e0e10] p-2 text-center text-white shadow-xl">
      <span className="text-xs font-extrabold">SwaraSetu</span>
      <span className="text-[9px] text-zinc-400">built by Team Aparajitha</span>
    </div>
  );

  return (
    <div
      onPointerDown={(e) => {
        setIsDragging(true);
        lastPos.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (!isDragging) return;
        const dx = e.clientX - lastPos.current.x;
        const dy = e.clientY - lastPos.current.y;
        lastPos.current = { x: e.clientX, y: e.clientY };
        setDragRot((prev) => ({
          x: Math.max(-0.5, Math.min(0.5, prev.x + dy * 0.01)),
          y: prev.y + dx * 0.015,
        }));
      }}
      onPointerUp={() => setIsDragging(false)}
      onPointerLeave={() => setIsDragging(false)}
      title="Drag to spin 3D SwaraSetu badge (built by Team Aparajitha)"
      className={`cursor-grab select-none active:cursor-grabbing ${className}`}
    >
      <WebGLErrorBoundary fallback={fallbackBadge}>
        <Canvas
          camera={{ position: [0, 0.15, 3.65], fov: 42 }}
          dpr={[1, 2]}
          gl={{ alpha: true, antialias: true }}
        >
          <ambientLight intensity={1.15} />
          <directionalLight position={[2.5, 4, 5]} intensity={1.8} />
          <directionalLight position={[-3, 1, 3]} intensity={0.9} color="#e4e4e7" />
          <spotLight position={[0, 5, 2]} intensity={1.2} angle={0.4} penumbra={0.8} />
          <BadgeMesh dragRot={dragRot} isDragging={isDragging} />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
};
