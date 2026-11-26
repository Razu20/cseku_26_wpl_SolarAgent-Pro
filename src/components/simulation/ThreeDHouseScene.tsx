'use client';

import { ContactShadows, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Appliance, SimulationResult, SystemType } from '../../lib/solarSimulation';

type ThreeDHouseSceneProps = {
  result: SimulationResult;
  panelCount: number;
  cutaway: boolean;
  systemType: SystemType;
  appliances: Appliance[];
};

// ─── Root component ─────────────────────────────────────────────────────────
// We keep a single stable <Canvas> and pass cutaway/result as props to avoid
// the synchronous-unmount race condition that React r18 throws when the whole
// Canvas is torn down while a render is still in-flight.
export function ThreeDHouseScene({ result, panelCount, cutaway, systemType, appliances }: ThreeDHouseSceneProps) {
  // Defer cutaway toggle so the DOM update never races with the ongoing render.
  const [deferredCutaway, setDeferredCutaway] = useState(cutaway);
  useEffect(() => {
    // scheduleIdleCallback / rAF gives React time to finish before switching.
    const id = window.requestAnimationFrame(() => setDeferredCutaway(cutaway));
    return () => window.cancelAnimationFrame(id);
  }, [cutaway]);

  return (
    <div className="three-d-scene" aria-label="Interactive 3D solar house simulation">
      {/* Single stable Canvas — never unmounted, only props change */}
      <Canvas shadows dpr={[1, 1.75]} camera={{ position: [14.5, 9.5, 16.5], fov: 40 }}>
        <SceneContents result={result} panelCount={panelCount} cutaway={deferredCutaway} systemType={systemType} appliances={appliances} />
      </Canvas>
      <div className="three-d-help">Drag to orbit · Scroll to zoom · Shift-drag to pan</div>
    </div>
  );
}

// ─── Scene contents (inside Canvas — safe from unmount races) ───────────────
function SceneContents({ result, panelCount, cutaway, systemType, appliances }: ThreeDHouseSceneProps) {
  return (
    <>
      <color attach="background" args={['#9bd5f7']} />
      <fog attach="fog" args={['#9bd5f7', 22, 40]} />

      {/* Sky gradient via hemisphere */}
      <hemisphereLight args={['#c8e8ff', '#3d6b47', 1.0]} />
      <ambientLight intensity={0.55} />

      {/* Primary sun-like directional light */}
      <directionalLight
        castShadow
        intensity={2.6}
        position={[-9, 14, 8]}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0005}
      />
      {/* Soft fill light from opposite side */}
      <directionalLight intensity={0.5} position={[10, 6, -4]} />

      <HouseModel result={result} panelCount={panelCount} cutaway={cutaway} systemType={systemType} appliances={appliances} />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={8}
        maxDistance={32}
        target={[0, 2.2, 0]}
      />
    </>
  );
}

// ─── Top-level house group ───────────────────────────────────────────────────
function HouseModel({ result, panelCount, cutaway, systemType, appliances }: ThreeDHouseSceneProps) {
  const active = result.solarPower > 0 || result.acPower > 0;
  const panelRows = Math.max(1, Math.ceil(panelCount / 4));
  const pumpApp = appliances.find(a => a.id === 'pump');
  const pumpActive = Boolean(pumpApp && pumpApp.quantity > 0 && result.activeAppliances.some(a => a.id === 'pump'));

  return (
    <>
      <group position={[0, -0.15, 0]}>
        {/* Ground plane */}
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[42, 34]} />
          <meshStandardMaterial color="#4d9b59" roughness={0.95} metalness={0} />
        </mesh>

        {/* Path / driveway */}
        <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 6.5]}>
          <planeGeometry args={[2.6, 5.4]} />
          <meshStandardMaterial color="#c2b280" roughness={1} />
        </mesh>

        {/* Garden shrubs */}
        <Shrub position={[5.6, 0, 5.0]} />
        <Shrub position={[-5.6, 0, 5.0]} />
        <Shrub position={[6.3, 0, 3.2]} />
        <Shrub position={[-6.3, 0, 3.2]} />

        {/* Trees */}
        <Tree position={[10.5, 0, -1.5]} />
        <Tree position={[-10.5, 0, -2.5]} />

        <HouseShell cutaway={cutaway} appliances={appliances} result={result} />
        <SolarRoof panelCount={panelCount} rows={panelRows} active={active} />
        <Equipment result={result} systemType={systemType} />
        {pumpApp && pumpApp.quantity > 0 && <WaterPumpUnit count={pumpApp.quantity} active={pumpActive} />}
        <ElectricalFlow result={result} systemType={systemType} />
        <Appliances result={result} visible={cutaway} />
        <ContactShadows position={[0, 0.02, 0]} opacity={0.45} scale={18} blur={2.8} far={9} />
      </group>
      <SunIndicator result={result} />
    </>
  );
}

// ─── Decorative elements ─────────────────────────────────────────────────────
function Shrub({ position }: { position: [number, number, number] }) {
  return (
    <mesh position={position} castShadow>
      <sphereGeometry args={[0.52, 10, 10]} />
      <meshStandardMaterial color="#2d7a3a" roughness={0.95} />
    </mesh>
  );
}

function Tree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Trunk */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.22, 1.8, 10]} />
        <meshStandardMaterial color="#6b4226" roughness={1} />
      </mesh>
      {/* Foliage layers */}
      <mesh position={[0, 2.4, 0]} castShadow>
        <coneGeometry args={[1.5, 2.2, 10]} />
        <meshStandardMaterial color="#1e6b35" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.4, 0]} castShadow>
        <coneGeometry args={[1.1, 1.8, 10]} />
        <meshStandardMaterial color="#237840" roughness={0.9} />
      </mesh>
    </group>
  );
}

// ─── House shell: walls + proper gable roof + windows + door ────────────────
function HouseShell({ cutaway, appliances, result }: { cutaway: boolean; appliances: Appliance[]; result: SimulationResult }) {
  return (
    <group>
      {/* ── Main walls (10.4 × 7.6 × 4.4) ── */}
      {/* Front wall (hidden in cutaway so interior is completely clear) */}
      <mesh castShadow receiveShadow position={[0, 2.2, 3.8]} visible={!cutaway}>
        <boxGeometry args={[10.4, 4.4, 0.22]} />
        <meshStandardMaterial color="#e8c48a" roughness={0.82} metalness={0.02} />
      </mesh>
      {/* Back wall */}
      <mesh castShadow receiveShadow position={[0, 2.2, -3.8]}>
        <boxGeometry args={[10.4, 4.4, 0.22]} />
        <meshStandardMaterial color="#e8c48a" roughness={0.82} metalness={0.02} />
      </mesh>
      {/* Left wall */}
      <mesh castShadow receiveShadow position={[-5.2, 2.2, 0]}>
        <boxGeometry args={[0.22, 4.4, 7.6]} />
        <meshStandardMaterial color="#e8c48a" roughness={0.82} metalness={0.02} />
      </mesh>
      {/* Right wall */}
      <mesh castShadow receiveShadow position={[5.2, 2.2, 0]}>
        <boxGeometry args={[0.22, 4.4, 7.6]} />
        <meshStandardMaterial color="#e8c48a" roughness={0.82} metalness={0.02} />
      </mesh>
      {/* Floor slab */}
      <mesh receiveShadow position={[0, 0.08, 0]}>
        <boxGeometry args={[10.4, 0.16, 7.6]} />
        <meshStandardMaterial color="#c9a86c" roughness={0.9} />
      </mesh>
      {/* Ceiling (hidden in cutaway) */}
      <mesh position={[0, 4.46, 0]} visible={!cutaway}>
        <boxGeometry args={[10.4, 0.14, 7.6]} />
        <meshStandardMaterial color="#f0ddb8" roughness={0.85} />
      </mesh>

      {/* ── Proper gable roof (hidden in cutaway so top-down view is unobstructed) ── */}
      <group visible={!cutaway}>
        <GableRoof opacity={1} cutaway={false} />
      </group>

      {/* ── Front facade details (only shown in exterior) ── */}
      <group visible={!cutaway}>
        <FrontFacade />
      </group>

      {/* ── Cutaway interior (always mounted, toggled via visible for zero unmount race) ── */}
      <group visible={cutaway}>
        <InteriorDetails appliances={appliances} result={result} />
      </group>
    </group>
  );
}

// ─── Gable roof built from 2 sloped panels + 2 gable end-walls ─────────────
function GableRoof({ opacity, cutaway }: { opacity: number; cutaway: boolean }) {
  const roofColor = '#7a4a2e';
  const ridgeHeight = 6.3;
  const eaveHeight = 4.53;
  const halfSpan = 4.0; // half-width of roof
  const length = 11.2;  // ridge length

  // Slope angle for the two panels
  const angle = Math.atan2(ridgeHeight - eaveHeight, halfSpan);

  const roofMat = (
    <meshStandardMaterial
      color={roofColor}
      roughness={0.88}
      metalness={0.04}
      transparent={opacity < 1}
      opacity={opacity}
      depthWrite={!cutaway}
    />
  );

  // Panel geometry: width along slope
  const slopeLen = Math.sqrt((ridgeHeight - eaveHeight) ** 2 + halfSpan ** 2) + 0.3;
  const panelMidY = (ridgeHeight + eaveHeight) / 2;
  const panelMidZ = halfSpan / 2;

  return (
    <group>
      {/* Front slope (south: tilts down toward +Z) */}
      <mesh castShadow receiveShadow position={[0, panelMidY, panelMidZ]} rotation={[angle, 0, 0]}>
        <boxGeometry args={[length, 0.18, slopeLen]} />
        {roofMat}
      </mesh>
      {/* Back slope (north: tilts down toward -Z) */}
      <mesh castShadow receiveShadow position={[0, panelMidY, -panelMidZ]} rotation={[-angle, 0, 0]}>
        <boxGeometry args={[length, 0.18, slopeLen]} />
        {roofMat}
      </mesh>

      {/* Ridge beam */}
      <mesh position={[0, ridgeHeight + 0.1, 0]}>
        <boxGeometry args={[length, 0.2, 0.22]} />
        <meshStandardMaterial color="#5c3519" roughness={0.9} transparent={opacity < 1} opacity={opacity} depthWrite={!cutaway} />
      </mesh>

      {/* Gable end-wall triangles (flush with left & right walls) */}
      <GableTriangle positionX={-5.2} opacity={opacity} cutaway={cutaway} />
      <GableTriangle positionX={5.2} opacity={opacity} cutaway={cutaway} />

      {/* Fascia boards on eaves */}
      <mesh position={[0, eaveHeight - 0.07, 4.1]}>
        <boxGeometry args={[length, 0.18, 0.18]} />
        <meshStandardMaterial color="#5c3519" roughness={0.9} transparent={opacity < 1} opacity={opacity} depthWrite={!cutaway} />
      </mesh>
      <mesh position={[0, eaveHeight - 0.07, -4.1]}>
        <boxGeometry args={[length, 0.18, 0.18]} />
        <meshStandardMaterial color="#5c3519" roughness={0.9} transparent={opacity < 1} opacity={opacity} depthWrite={!cutaway} />
      </mesh>
    </group>
  );
}

function GableTriangle({ positionX, opacity, cutaway }: { positionX: number; opacity: number; cutaway: boolean }) {
  // Build triangle geometry manually
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-3.9, 0);
    s.lineTo(3.9, 0);
    s.lineTo(0, 1.8);
    s.closePath();
    return s;
  }, []);

  const geo = useMemo(() => new THREE.ShapeGeometry(shape), [shape]);

  return (
    <mesh
      position={[positionX, 4.53, 0]}
      rotation={[0, positionX < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
      geometry={geo}
    >
      <meshStandardMaterial
        color="#e8c48a"
        roughness={0.82}
        side={THREE.DoubleSide}
        transparent={opacity < 1}
        opacity={opacity}
        depthWrite={!cutaway}
      />
    </mesh>
  );
}

// ─── Front façade: windows, door, porch ─────────────────────────────────────
function FrontFacade() {
  return (
    <group>
      {/* Door frame */}
      <mesh position={[0, 1.35, 3.93]}>
        <boxGeometry args={[1.35, 2.7, 0.04]} />
        <meshStandardMaterial color="#4a2810" roughness={0.8} />
      </mesh>
      {/* Door panel */}
      <mesh position={[0, 1.35, 3.965]} castShadow>
        <boxGeometry args={[1.15, 2.5, 0.03]} />
        <meshStandardMaterial color="#6b3c1f" roughness={0.75} metalness={0.05} />
      </mesh>
      {/* Door knob */}
      <mesh position={[0.42, 1.2, 3.995]}>
        <sphereGeometry args={[0.06, 10, 10]} />
        <meshStandardMaterial color="#c8a84b" metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Porch step */}
      <mesh position={[0, 0.08, 4.4]} receiveShadow>
        <boxGeometry args={[2.2, 0.16, 0.9]} />
        <meshStandardMaterial color="#c2b48a" roughness={0.9} />
      </mesh>
      {/* Porch overhang */}
      <mesh position={[0, 2.95, 4.3]} castShadow>
        <boxGeometry args={[2.6, 0.14, 1.0]} />
        <meshStandardMaterial color="#7a4a2e" roughness={0.85} />
      </mesh>

      {/* Front windows */}
      <Window position={[-3.3, 1.95, 3.93]} rotation={[0, 0, 0]} />
      <Window position={[3.3, 1.95, 3.93]} rotation={[0, 0, 0]} />

      {/* Left side windows */}
      <Window position={[-5.33, 1.95, 1.4]} rotation={[0, -Math.PI / 2, 0]} />
      <Window position={[-5.33, 1.95, -1.4]} rotation={[0, -Math.PI / 2, 0]} />

      {/* Right side windows */}
      <Window position={[5.33, 1.95, 1.4]} rotation={[0, Math.PI / 2, 0]} />
      <Window position={[5.33, 1.95, -1.4]} rotation={[0, Math.PI / 2, 0]} />

      {/* Back windows */}
      <Window position={[-2.8, 1.95, -3.93]} rotation={[0, Math.PI, 0]} />
      <Window position={[2.8, 1.95, -3.93]} rotation={[0, Math.PI, 0]} />

      {/* Foundation / plinth */}
      <mesh receiveShadow position={[0, 0.2, 0]}>
        <boxGeometry args={[10.8, 0.4, 8.0]} />
        <meshStandardMaterial color="#c9b08a" roughness={0.9} />
      </mesh>

      {/* Chimney */}
      <mesh castShadow position={[3.2, 5.7, -1.2]}>
        <boxGeometry args={[0.7, 1.9, 0.7]} />
        <meshStandardMaterial color="#b05c3a" roughness={0.88} />
      </mesh>
      <mesh position={[3.2, 6.72, -1.2]}>
        <boxGeometry args={[0.8, 0.14, 0.8]} />
        <meshStandardMaterial color="#8a3c20" roughness={0.9} />
      </mesh>
    </group>
  );
}

function Window({ position, rotation }: { position: [number, number, number]; rotation: [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      {/* Window frame (flush against exterior wall face) */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[1.2, 1.2, 0.04]} />
        <meshStandardMaterial color="#5c3519" roughness={0.8} />
      </mesh>
      {/* Glass pane (cleanly in front of frame, opaque glossy so no z-fighting) */}
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[1.0, 1.0, 0.02]} />
        <meshStandardMaterial color="#7dd3fc" metalness={0.25} roughness={0.12} />
      </mesh>
      {/* Cross mullion H */}
      <mesh position={[0, 0, 0.048]}>
        <boxGeometry args={[1.0, 0.055, 0.015]} />
        <meshStandardMaterial color="#5c3519" roughness={0.8} />
      </mesh>
      {/* Cross mullion V (offset slightly in Z from H so they never z-fight) */}
      <mesh position={[0, 0, 0.058]}>
        <boxGeometry args={[0.055, 1.0, 0.015]} />
        <meshStandardMaterial color="#5c3519" roughness={0.8} />
      </mesh>
    </group>
  );
}

// ─── Interior (shown only in cutaway) ────────────────────────────────────────
const FAN_SLOTS: [number, number, number][] = [
  [-2.7, 4.02, -1.6],
  [2.7, 4.02, -1.6],
  [-2.7, 4.02, 1.6],
  [2.7, 4.02, 1.6],
  [-1.3, 4.02, 0.0],
  [1.3, 4.02, 0.0],
];

const BULB_SLOTS: [number, number, number][] = [
  [-2.7, 4.32, 1.6],
  [2.7, 4.32, 1.6],
  [-2.7, 4.32, -1.6],
  [2.7, 4.32, -1.6],
  [-4.2, 4.32, 0.0],
  [4.2, 4.32, 0.0],
  [-1.3, 4.32, 2.9],
  [1.3, 4.32, 2.9],
  [-1.3, 4.32, -2.9],
  [1.3, 4.32, -2.9],
  [-4.2, 4.32, 2.7],
  [4.2, 4.32, 2.7],
];

function InteriorDetails({ appliances, result }: { appliances: Appliance[]; result: SimulationResult }) {
  const isOn = (id: string) => result.activeAppliances.some(a => a.id === id);
  const fanApp = appliances.find(a => a.id === 'fan');
  const lightApp = appliances.find(a => a.id === 'light');
  const tvApp = appliances.find(a => a.id === 'tv');
  const fridgeApp = appliances.find(a => a.id === 'fridge');
  const customApps = appliances.filter(a => !['fan', 'light', 'tv', 'fridge', 'pump'].includes(a.id) && a.quantity > 0);

  const fanCount = Math.min(fanApp?.quantity ?? 0, FAN_SLOTS.length);
  const lightCount = Math.min(lightApp?.quantity ?? 0, BULB_SLOTS.length);
  const tvCount = Math.min(tvApp?.quantity ?? 0, 3);
  const fridgeCount = Math.min(fridgeApp?.quantity ?? 0, 3);

  const fanActive = Boolean(fanApp && fanApp.quantity > 0 && isOn('fan'));
  const lightActive = Boolean(lightApp && lightApp.quantity > 0 && isOn('light'));
  const tvActive = Boolean(tvApp && tvApp.quantity > 0 && isOn('tv'));
  const fridgeActive = Boolean(fridgeApp && fridgeApp.quantity > 0 && isOn('fridge'));

  return (
    <group>
      {/* Interior dividing wall (partition) */}
      <mesh position={[0, 2.2, 0.3]}>
        <boxGeometry args={[0.1, 4.2, 7.0]} />
        <meshStandardMaterial color="#f5e8d0" roughness={0.9} />
      </mesh>

      {/* Floor tiles */}
      <mesh receiveShadow position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10.0, 7.2]} />
        <meshStandardMaterial color="#d4b896" roughness={0.7} metalness={0.02} />
      </mesh>

      {/* Living room area (left of partition) */}
      {/* Sofa */}
      <group position={[-2.6, 0.42, -0.8]}>
        <mesh castShadow>
          <boxGeometry args={[2.6, 0.5, 1.05]} />
          <meshStandardMaterial color="#4a6fa5" roughness={0.8} />
        </mesh>
        {/* Back rest */}
        <mesh position={[0, 0.5, -0.44]} castShadow>
          <boxGeometry args={[2.6, 0.9, 0.18]} />
          <meshStandardMaterial color="#4a6fa5" roughness={0.8} />
        </mesh>
        {/* Cushions */}
        <mesh position={[-0.7, 0.3, 0.1]}>
          <boxGeometry args={[0.95, 0.22, 0.78]} />
          <meshStandardMaterial color="#6b8cc5" roughness={0.75} />
        </mesh>
        <mesh position={[0.7, 0.3, 0.1]}>
          <boxGeometry args={[0.95, 0.22, 0.78]} />
          <meshStandardMaterial color="#6b8cc5" roughness={0.75} />
        </mesh>
      </group>

      {/* Coffee table */}
      <mesh position={[-2.6, 0.26, 0.9]} castShadow>
        <boxGeometry args={[1.3, 0.08, 0.65]} />
        <meshStandardMaterial color="#8b6240" roughness={0.6} metalness={0.05} />
      </mesh>
      {/* Table legs */}
      {[[-0.55, -0.22], [0.55, -0.22], [-0.55, 0.22], [0.55, 0.22]].map(([lx, lz], i) => (
        <mesh key={i} position={[-2.6 + lx, 0.1, 0.9 + lz]}>
          <cylinderGeometry args={[0.04, 0.04, 0.26, 8]} />
          <meshStandardMaterial color="#6b4a28" roughness={0.7} />
        </mesh>
      ))}

      {/* Dynamic TVs */}
      {Array.from({ length: tvCount }, (_, i) => {
        const positions: [number, number, number][] = [
          [-4.85, 1.8, -0.8],
          [-0.2, 1.8, -0.8],
          [4.85, 1.8, 1.8],
        ];
        const pos = positions[i];
        return (
          <group key={`tv-${i}`} position={pos}>
            <mesh>
              <boxGeometry args={[0.08, 0.76, 1.4]} />
              <meshStandardMaterial color="#1a1a2e" roughness={0.3} metalness={0.4} />
            </mesh>
            <mesh position={[pos[0] < 0 ? 0.03 : -0.03, 0, 0]}>
              <boxGeometry args={[0.04, 0.64, 1.2]} />
              <meshStandardMaterial
                color={tvActive ? '#38bdf8' : '#0d1b2a'}
                roughness={0.1}
                metalness={0.6}
                emissive={tvActive ? '#0284c7' : '#000000'}
                emissiveIntensity={tvActive ? 0.85 : 0}
              />
            </mesh>
          </group>
        );
      })}

      {/* Kitchen area (right of partition) */}
      {/* Counter */}
      <mesh position={[3.2, 0.68, -2.5]} castShadow>
        <boxGeometry args={[3.2, 0.1, 1.05]} />
        <meshStandardMaterial color="#e8e0d4" roughness={0.4} metalness={0.1} />
      </mesh>
      <mesh position={[3.2, 0.35, -2.5]}>
        <boxGeometry args={[3.2, 0.7, 1.05]} />
        <meshStandardMaterial color="#c8beb0" roughness={0.6} />
      </mesh>

      {/* Dynamic Refrigerators */}
      {Array.from({ length: fridgeCount }, (_, i) => (
        <group key={`fridge-${i}`} position={[4.4 - i * 1.15, 0.9, -0.7]}>
          <mesh castShadow>
            <boxGeometry args={[0.85, 1.75, 0.78]} />
            <meshStandardMaterial color="#f0f0ee" roughness={0.3} metalness={0.2} />
          </mesh>
          <mesh position={[0.44, 0.2, 0]}>
            <boxGeometry args={[0.05, 0.5, 0.06]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.7} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.74, 0.4]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial
              color={fridgeActive ? '#22c55e' : '#64748b'}
              emissive={fridgeActive ? '#22c55e' : '#000000'}
              emissiveIntensity={fridgeActive ? 1.0 : 0}
            />
          </mesh>
        </group>
      ))}

      {/* Dining table */}
      <group position={[1.7, 0.0, 1.8]}>
        <mesh position={[0, 0.44, 0]} castShadow>
          <boxGeometry args={[1.5, 0.08, 0.95]} />
          <meshStandardMaterial color="#8b6240" roughness={0.6} metalness={0.05} />
        </mesh>
        {/* Chairs */}
        <DiningChair position={[-0.9, 0, 0]} />
        <DiningChair position={[0.9, 0, 0]} />
      </group>

      {/* Dynamic Ceiling Fans (3-blade) */}
      {FAN_SLOTS.slice(0, fanCount).map((pos, i) => (
        <InteriorFan key={`fan-${i}`} position={pos} active={fanActive} />
      ))}

      {/* Dynamic LED Bulbs */}
      {BULB_SLOTS.slice(0, lightCount).map((pos, i) => (
        <group key={`bulb-${i}`} position={pos}>
          {/* Socket */}
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.05, 0.07, 0.08, 10]} />
            <meshStandardMaterial color="#64748b" roughness={0.5} />
          </mesh>
          {/* Bulb */}
          <mesh>
            <sphereGeometry args={[0.12, 12, 12]} />
            <meshStandardMaterial
              color={lightActive ? '#ffe97a' : '#cbd5e1'}
              emissive={lightActive ? '#ffd54f' : '#000000'}
              emissiveIntensity={lightActive ? 1.3 : 0}
              roughness={0.25}
            />
          </mesh>
        </group>
      ))}
      {lightActive && lightCount > 0 && (
        <>
          <pointLight position={[-2.0, 3.8, 0.5]} intensity={Math.min(2.4, 0.6 + lightCount * 0.25)} distance={7} color="#ffd27a" />
          <pointLight position={[2.0, 3.8, 0.5]} intensity={Math.min(2.4, 0.6 + lightCount * 0.25)} distance={7} color="#ffd27a" />
        </>
      )}

      {/* Custom appliances */}
      {customApps.slice(0, 6).map((app, i) => {
        const active = isOn(app.id);
        return (
          <group key={app.id} position={[-3.3 + i * 0.65, 0.35, 2.2]}>
            <mesh castShadow>
              <boxGeometry args={[0.42, 0.36, 0.38]} />
              <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.08, 0.2]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshStandardMaterial
                color={active ? '#22c55e' : '#94a3b8'}
                emissive={active ? '#22c55e' : '#000000'}
                emissiveIntensity={active ? 1.2 : 0}
              />
            </mesh>
          </group>
        );
      })}

      {/* Inverter on wall (interior) */}
      <mesh position={[-3.7, 1.4, 1.5]} castShadow>
        <boxGeometry args={[0.12, 0.65, 0.42]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} metalness={0.1} />
      </mesh>
    </group>
  );
}

function DiningChair({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Seat */}
      <mesh position={[0, 0.44, 0]} castShadow>
        <boxGeometry args={[0.46, 0.06, 0.44]} />
        <meshStandardMaterial color="#6b8cc5" roughness={0.75} />
      </mesh>
      {/* Back */}
      <mesh position={[0, 0.74, -0.19]}>
        <boxGeometry args={[0.44, 0.52, 0.06]} />
        <meshStandardMaterial color="#6b8cc5" roughness={0.75} />
      </mesh>
      {/* Legs */}
      {[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.2, lz]}>
          <cylinderGeometry args={[0.025, 0.025, 0.42, 8]} />
          <meshStandardMaterial color="#5c3c1a" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function InteriorFan({ position, active }: { position: [number, number, number]; active: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current && active) ref.current.rotation.y += delta * 7;
  });
  return (
    <group position={position}>
      {/* Ceiling canopy */}
      <mesh position={[0, 0.36, 0]}>
        <cylinderGeometry args={[0.1, 0.13, 0.06, 14]} />
        <meshStandardMaterial color="#475569" roughness={0.5} />
      </mesh>
      {/* Downrod */}
      <mesh position={[0, 0.18, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.34, 10]} />
        <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* Motor hub + 3 blades (120° apart so it looks like a real ceiling fan, not a cross) */}
      <group ref={ref}>
        <mesh>
          <cylinderGeometry args={[0.16, 0.18, 0.1, 18]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.2} />
        </mesh>
        {[0, 1, 2].map(i => (
          <group key={i} rotation={[0, (i * 2 * Math.PI) / 3, 0]}>
            {/* Blade arm */}
            <mesh position={[0.18, 0, 0]}>
              <boxGeometry args={[0.14, 0.025, 0.05]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} />
            </mesh>
            {/* Wide tapered blade */}
            <mesh position={[0.48, -0.01, 0]} rotation={[0.08, 0, 0]}>
              <boxGeometry args={[0.56, 0.02, 0.16]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.35} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// ─── Solar roof panels ────────────────────────────────────────────────────────
function SolarRoof({ panelCount, rows, active }: { panelCount: number; rows: number; active: boolean }) {
  const ridgeHeight = 6.3;
  const eaveHeight = 4.53;
  const halfSpan = 4.0;
  const roofAngle = Math.atan2(ridgeHeight - eaveHeight, halfSpan);
  const rowStepZ = rows > 1 ? Math.min(1.25, 2.5 / (rows - 1)) : 0;

  const panelCoords = (index: number) => {
    const col = index % 4;
    const row = Math.floor(index / 4);
    const x = -2.85 + col * 1.9;
    const z = rows > 1 ? 2.9 - row * rowStepZ : 1.8;
    const yRoof = ridgeHeight - (z / halfSpan) * (ridgeHeight - eaveHeight);
    return { x, y: yRoof + 0.16, z };
  };

  const panels = Array.from({ length: panelCount }, (_, index) => {
    const { x, y, z } = panelCoords(index);
    return (
      <mesh
        key={index}
        castShadow
        position={[x, y, z]}
        rotation={[roofAngle, 0, 0]}
      >
        <boxGeometry args={[1.38, 0.07, 0.88]} />
        <meshStandardMaterial
          color={active ? '#1e6fdb' : '#17345e'}
          metalness={0.72}
          roughness={0.22}
          emissive={active ? '#0a3a90' : '#000000'}
          emissiveIntensity={active ? 0.6 : 0}
        />
      </mesh>
    );
  });

  // Panel frame
  const frameGeom = useMemo(() => new THREE.BoxGeometry(1.42, 0.04, 0.92), []);
  const frameMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8a9ab0', roughness: 0.5, metalness: 0.3 }), []);
  const panelFrames = Array.from({ length: panelCount }, (_, index) => {
    const { x, y, z } = panelCoords(index);
    return (
      <mesh
        key={`frame-${index}`}
        geometry={frameGeom}
        material={frameMat}
        position={[x, y - 0.04, z]}
        rotation={[roofAngle, 0, 0]}
      />
    );
  });

  return (
    <group>
      {panels}
      {panelFrames}
      <SceneLabel3D position={[0, 6.6 + rows * 0.1, 0]} title={`ROOFTOP PV · ${panelCount} MODULES`} />
    </group>
  );
}

// ─── 3D Sprite Label (avoids drei <Html> createRoot/unmount race in React 19) ─
function SceneLabel3D({
  position,
  title,
  subtitle,
  bg = 'rgba(15, 23, 42, 0.88)',
}: {
  position: [number, number, number];
  title: string;
  subtitle?: string;
  bg?: string;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const dpr = 2;
    const width = 340;
    const height = subtitle ? 92 : 56;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    if (ctx) {
      ctx.scale(dpr, dpr);
      const r = 12;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(4, 4, width - 8, height - 8, r);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(title, width / 2, subtitle ? 30 : height / 2);

      if (subtitle) {
        ctx.fillStyle = '#fde68a';
        ctx.font = '800 20px system-ui, -apple-system, sans-serif';
        ctx.fillText(subtitle, width / 2, 62);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }, [title, subtitle, bg]);

  useEffect(() => () => texture.dispose(), [texture]);

  const aspect = subtitle ? 340 / 92 : 340 / 56;
  const spriteHeight = subtitle ? 0.86 : 0.56;

  return (
    <sprite position={position} scale={[spriteHeight * aspect, spriteHeight, 1]}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}

// ─── Ground-mounted equipment boxes ─────────────────────────────────────────
function Equipment({ result, systemType }: { result: SimulationResult; systemType: SystemType }) {
  const inverterLabel =
    systemType === 'off-grid'
      ? 'OFF-GRID INVERTER'
      : systemType === 'grid-connected'
        ? 'GRID-TIE INVERTER'
        : 'HYBRID INVERTER';

  const gridLabelValue =
    result.exportedPower > 0
      ? `EXPORT ${Math.round(result.exportedPower)} W`
      : result.gridPower > 0
        ? `IMPORT ${Math.round(result.gridPower)} W`
        : 'STANDBY';

  return (
    <group>
      <EquipmentBox position={[-6.9, 1.1, 0.3]} color="#f8fafc" label={inverterLabel} value={`${Math.round(result.acPower)} W`} />
      {systemType !== 'grid-connected' && (
        <EquipmentBox position={[6.9, 1.0, 0.3]} color="#d4f0da" label="BATTERY BANK" value={`${result.batterySoc.toFixed(1)}%`} />
      )}
      {systemType !== 'off-grid' && (
        <UtilityGridPole
          position={systemType === 'hybrid' ? [9.0, 0, 2.4] : [6.9, 0, 0.3]}
          value={gridLabelValue}
        />
      )}
      {/* Physical Distribution Board / Breaker Box (positioned to the side on front-left wall) */}
      <group position={[-1.65, 2.35, 3.98]}>
        <mesh castShadow>
          <boxGeometry args={[0.76, 0.88, 0.22]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.08, 0.12]}>
          <boxGeometry args={[0.52, 0.46, 0.02]} />
          <meshStandardMaterial color="#0f172a" emissive="#1d4ed8" emissiveIntensity={result.acPower > 0 ? 0.7 : 0.15} />
        </mesh>
        <mesh position={[0, -0.25, 0.12]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshStandardMaterial
            color={result.acPower > 0 ? '#3b82f6' : '#64748b'}
            emissive={result.acPower > 0 ? '#3b82f6' : '#000000'}
            emissiveIntensity={result.acPower > 0 ? 1.2 : 0}
          />
        </mesh>
      </group>
      <SceneLabel3D position={[-1.65, 3.25, 4.05]} title="DISTRIBUTION BOARD" subtitle={`${Math.round(result.acPower)} W AC`} />
    </group>
  );
}

function UtilityGridPole({ position, value }: { position: [number, number, number]; value: string }) {
  return (
    <group position={position}>
      {/* Pole */}
      <mesh position={[0, 2.1, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.13, 4.2, 10]} />
        <meshStandardMaterial color="#64748b" roughness={0.7} metalness={0.25} />
      </mesh>
      {/* Crossarm */}
      <mesh position={[0, 3.9, 0]} castShadow>
        <boxGeometry args={[1.3, 0.1, 0.1]} />
        <meshStandardMaterial color="#475569" roughness={0.6} />
      </mesh>
      {/* Insulators */}
      {[-0.48, 0, 0.48].map((x, i) => (
        <mesh key={i} position={[x, 4.02, 0]}>
          <cylinderGeometry args={[0.05, 0.06, 0.14, 8]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.3} />
        </mesh>
      ))}
      {/* Net meter box */}
      <mesh position={[0, 1.25, 0.18]} castShadow>
        <boxGeometry args={[0.45, 0.58, 0.2]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.32, 0.29]}>
        <boxGeometry args={[0.26, 0.18, 0.02]} />
        <meshStandardMaterial color="#1e1b4b" emissive="#4c1d95" emissiveIntensity={0.9} />
      </mesh>
      <SceneLabel3D position={[0, 0.15, 0.3]} title="UTILITY GRID" subtitle={value} />
    </group>
  );
}

function WaterPumpUnit({ count, active }: { count: number; active: boolean }) {
  return (
    <group position={[6.8, 0, -3.1]}>
      {/* Water tank */}
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.55, 1.5, 16]} />
        <meshStandardMaterial color="#0284c7" roughness={0.45} />
      </mesh>
      {/* Pump motor */}
      <mesh position={[-0.75, 0.25, 0.2]} castShadow>
        <boxGeometry args={[0.5, 0.42, 0.4]} />
        <meshStandardMaterial color={active ? '#0ea5e9' : '#64748b'} metalness={0.4} roughness={0.4} />
      </mesh>
      {/* Status indicator */}
      <mesh position={[-0.75, 0.5, 0.2]}>
        <sphereGeometry args={[0.07, 10, 10]} />
        <meshStandardMaterial
          color={active ? '#22c55e' : '#94a3b8'}
          emissive={active ? '#22c55e' : '#000000'}
          emissiveIntensity={active ? 1.2 : 0}
        />
      </mesh>
      <SceneLabel3D position={[0, 1.8, 0]} title={`WATER PUMP ×${count}`} subtitle={active ? 'RUNNING' : 'IDLE'} />
    </group>
  );
}

function EquipmentBox({ position, color, label, value }: { position: [number, number, number]; color: string; label: string; value: string }) {
  return (
    <group position={position}>
      {/* Cabinet body */}
      <mesh castShadow>
        <boxGeometry args={[1.4, 1.75, 0.82]} />
        <meshStandardMaterial color={color} metalness={0.18} roughness={0.42} />
      </mesh>
      {/* Display panel */}
      <mesh position={[0, 0.28, 0.44]}>
        <boxGeometry args={[0.75, 0.38, 0.03]} />
        <meshStandardMaterial color="#0f2a50" emissive="#0b2a50" emissiveIntensity={0.9} />
      </mesh>
      {/* Ventilation slots */}
      {[-0.3, -0.1, 0.1, 0.3].map((y, i) => (
        <mesh key={i} position={[0, y, 0.42]}>
          <boxGeometry args={[0.6, 0.04, 0.02]} />
          <meshStandardMaterial color="#aaa" roughness={0.5} />
        </mesh>
      ))}
      {/* Base plinth */}
      <mesh position={[0, -1.0, 0]} receiveShadow>
        <boxGeometry args={[1.5, 0.08, 0.9]} />
        <meshStandardMaterial color="#c0c8d0" roughness={0.8} />
      </mesh>
      <SceneLabel3D position={[0, -1.28, 0]} title={label} subtitle={value} />
    </group>
  );
}

// ─── Animated 3D electrical conduits & directional energy pulses ─────────────
function ElectricalFlow({ result, systemType }: { result: SimulationResult; systemType: SystemType }) {
  const sourceActive = result.solarPower > 0;
  const batteryActive = systemType !== 'grid-connected' && result.batteryPower !== 0;
  const batteryCharging = result.batteryPower > 0;
  const gridActive = systemType !== 'off-grid' && (result.gridPower > 0 || result.exportedPower > 0);
  const gridExporting = result.exportedPower > 0;
  const acActive = result.acPower > 0;
  const gridOrigin: [number, number, number] = systemType === 'hybrid' ? [9.0, 1.3, 2.4] : [6.9, 1.3, 0.3];

  return (
    <group>
      {/* 1. DC Generation: Rooftop Solar Panels → Inverter (Amber/Yellow) */}
      <FlowConduit
        points={[
          [0, 5.55, 1.8],
          [-4.9, 4.9, 1.2],
          [-6.9, 3.3, 0.3],
          [-6.9, 1.98, 0.3],
        ]}
        active={sourceActive}
        color="#f59e0b"
        pulseCount={4}
        speed={0.38}
      />
      <SceneLabel3D
        position={[-6.0, 4.3, 0.8]}
        title="DC GENERATION"
        subtitle={sourceActive ? `SOLAR → INVERTER · ${Math.round(result.solarPower)} W` : 'NO SUNLIGHT'}
        bg="rgba(120, 53, 15, 0.9)"
      />

      {/* 2. Battery Flow: Inverter ↔ Battery Bank (Green, bidirectional) */}
      {systemType !== 'grid-connected' && (
        <>
          <FlowConduit
            points={[
              [-6.9, 0.75, -0.1],
              [-6.9, 0.32, -4.35],
              [6.9, 0.32, -4.35],
              [6.9, 0.75, -0.1],
            ]}
            active={batteryActive}
            reverse={!batteryCharging}
            color="#22c55e"
            pulseCount={5}
            speed={0.32}
          />
          <SceneLabel3D
            position={[0, 0.9, -4.4]}
            title="BATTERY FLOW"
            subtitle={
              batteryCharging
                ? `CHARGING · +${Math.round(result.batteryPower)} W`
                : result.batteryPower < 0
                  ? `SUPPLYING · ${Math.abs(Math.round(result.batteryPower))} W`
                  : 'BATTERY IDLE'
            }
            bg="rgba(20, 83, 45, 0.9)"
          />
        </>
      )}

      {/* 3. AC Distribution: Inverter → Distribution Board (on front-left wall) → House Rooms (Blue) */}
      <FlowConduit
        points={[
          [-6.2, 1.45, 0.6],
          [-5.55, 2.35, 4.02],
          [-2.03, 2.35, 4.02],
        ]}
        active={acActive}
        color="#3b82f6"
        pulseCount={4}
        speed={0.4}
      />
      {/* Branch 1: Distribution Board → Living Room fans, lights & TV */}
      <FlowConduit
        points={[
          [-1.65, 2.35, 3.82],
          [-2.5, 3.5, 1.8],
          [-2.7, 4.02, -1.6],
        ]}
        active={acActive}
        color="#60a5fa"
        pulseCount={3}
        speed={0.42}
        radius={0.032}
      />
      {/* Branch 2: Distribution Board → Kitchen fans, lights & refrigerators */}
      <FlowConduit
        points={[
          [-1.65, 2.35, 3.82],
          [1.2, 3.4, 2.0],
          [2.7, 4.02, -1.6],
        ]}
        active={acActive}
        color="#60a5fa"
        pulseCount={3}
        speed={0.42}
        radius={0.032}
      />
      <SceneLabel3D
        position={[-4.2, 2.95, 4.08]}
        title="AC DISTRIBUTION"
        subtitle={acActive ? `TO HOME LOADS · ${Math.round(result.acPower)} W` : 'NO LOAD'}
        bg="rgba(30, 58, 138, 0.9)"
      />

      {/* 4. Utility Grid Exchange: Grid Pole ↔ Distribution Board (Purple, bidirectional) */}
      {systemType !== 'off-grid' && (
        <FlowConduit
          points={[
            gridOrigin,
            [gridOrigin[0] * 0.65, 2.35, 4.08],
            [-1.27, 2.35, 4.02],
          ]}
          active={gridActive}
          reverse={gridExporting}
          color="#a855f7"
          pulseCount={4}
          speed={0.36}
        />
      )}
    </group>
  );
}

function FlowConduit({
  points,
  active,
  color,
  reverse = false,
  pulseCount = 4,
  speed = 0.35,
  radius = 0.048,
}: {
  points: [number, number, number][];
  active: boolean;
  color: string;
  reverse?: boolean;
  pulseCount?: number;
  speed?: number;
  radius?: number;
}) {
  const pulsesRef = useRef<(THREE.Mesh | null)[]>([]);
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.25),
    [points],
  );
  const tubeGeo = useMemo(() => new THREE.TubeGeometry(curve, 36, radius, 8, false), [curve, radius]);
  const pt = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => () => tubeGeo.dispose(), [tubeGeo]);

  useFrame(({ clock }) => {
    if (!active) return;
    const base = clock.getElapsedTime() * speed;
    for (let i = 0; i < pulseCount; i++) {
      const mesh = pulsesRef.current[i];
      if (!mesh) continue;
      let t = (base + i / pulseCount) % 1;
      if (reverse) t = 1 - t;
      curve.getPointAt(t, pt);
      mesh.position.copy(pt);
    }
  });

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={active ? color : '#64748b'}
          emissive={active ? color : '#000000'}
          emissiveIntensity={active ? 0.55 : 0}
          roughness={0.35}
          transparent
          opacity={active ? 0.92 : 0.28}
        />
      </mesh>
      {active &&
        Array.from({ length: pulseCount }, (_, i) => (
          <mesh
            key={i}
            ref={el => {
              pulsesRef.current[i] = el;
            }}
          >
            <sphereGeometry args={[radius * 2.3, 12, 12]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
    </group>
  );
}

// ─── Appliance overlays (cutaway only) ───────────────────────────────────────
function Appliances({ result, visible }: { result: SimulationResult; visible: boolean }) {
  return (
    <group visible={visible}>
      <SceneLabel3D
        position={[0, 0.15, 4.2]}
        title={`LIVE INTERIOR · ${result.activeAppliances.length} ACTIVE LOADS`}
        bg="rgba(22, 101, 52, 0.9)"
      />
    </group>
  );
}

// ─── Sun sphere ───────────────────────────────────────────────────────────────
function SunIndicator({ result }: { result: SimulationResult }) {
  const intensity = Math.max(0.2, result.irradiance / 1000);
  return (
    <mesh position={[-11, 11, -7]}>
      <sphereGeometry args={[1.0, 24, 24]} />
      <meshBasicMaterial color="#ffe47a" />
      <pointLight intensity={intensity * 5} distance={38} color="#ffd060" />
    </mesh>
  );
}
