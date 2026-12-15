import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const MovingTrainBackground: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    let scene: THREE.Scene;
    let camera: THREE.PerspectiveCamera;
    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let envRT: THREE.WebGLRenderTarget | null = null;
    let rafId = 0;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    scene.background = new THREE.Color('#D5E8FF');
    scene.fog = new THREE.Fog('#DCEBFF', 42, 130);

    camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 200);
    camera.position.set(14.5, 5.4, 21.5);
    camera.lookAt(0, 2.0, -4);

    // Environment & Lighting
    try {
      pmremGenerator = new THREE.PMREMGenerator(renderer);
      envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
    } catch {
      // Fallback lighting handles environments without PMREM
    }

    const hemiLight = new THREE.HemisphereLight('#F0F7FF', '#94B48C', 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFF8EC', 1.9);
    sunLight.position.set(22, 34, 18);
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight('#93C5FD', 0.55);
    fillLight.position.set(-18, 12, -16);
    scene.add(fillLight);

    // Ground countryside meadow & embankment
    const groundMat = new THREE.MeshStandardMaterial({ color: '#CBE4BE', roughness: 0.92, metalness: 0.0 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.35;
    scene.add(ground);

    const ballastMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.95, metalness: 0.02 });
    const ballastBed = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.36, 220), ballastMat);
    ballastBed.position.set(0, -0.18, -10);
    scene.add(ballastBed);

    // Steel Rails (twin gauge rails)
    const railMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.28, metalness: 0.85 });
    [-0.85, 0.85].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 220), railMat);
      rail.position.set(rx, 0.08, -10);
      scene.add(rail);
    });

    // Overhead contact wire
    const wireMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.7 });
    const catenaryWire = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 220, 6), wireMat);
    catenaryWire.rotation.x = Math.PI / 2;
    catenaryWire.position.set(0, 5.15, -10);
    scene.add(catenaryWire);

    const upperWire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 220, 6), wireMat);
    upperWire.rotation.x = Math.PI / 2;
    upperWire.position.set(0, 5.6, -10);
    scene.add(upperWire);

    // Scrolling Sleepers, OHE Masts & Scenic Trees
    const sleeperGeo = new THREE.BoxGeometry(2.55, 0.12, 0.28);
    const sleeperMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.88 });
    const sleepers: THREE.Mesh[] = [];
    const SLEEPER_COUNT = 85;
    const SLEEPER_SPACING = 1.65;
    for (let i = 0; i < SLEEPER_COUNT; i++) {
      const s = new THREE.Mesh(sleeperGeo, sleeperMat);
      s.position.set(0, 0.02, -70 + i * SLEEPER_SPACING);
      scene.add(s);
      sleepers.push(s);
    }

    const mastMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.45, metalness: 0.65 });
    const mastAccentMat = new THREE.MeshStandardMaterial({ color: '#EA580C', roughness: 0.5 });
    const masts: THREE.Group[] = [];
    const MAST_COUNT = 12;
    const MAST_SPACING = 13;

    for (let i = 0; i < MAST_COUNT; i++) {
      const mast = new THREE.Group();
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.2, 0.18), mastMat);
      post.position.set(-2.7, 2.9, 0);
      mast.add(post);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.12, 0.12), mastMat);
      arm.position.set(-1.25, 5.45, 0);
      mast.add(arm);

      const brace = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.07, 0.07), mastAccentMat);
      brace.position.set(-2.0, 4.95, 0);
      brace.rotation.z = 0.55;
      mast.add(brace);

      mast.position.z = -75 + i * MAST_SPACING;
      scene.add(mast);
      masts.push(mast);
    }

    // Scenic Rolling Hills & Cypress/Neem Trees along track sides
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#78553A', roughness: 0.9 });
    const foliageMat1 = new THREE.MeshStandardMaterial({ color: '#4D8B55', roughness: 0.82 });
    const foliageMat2 = new THREE.MeshStandardMaterial({ color: '#65A36A', roughness: 0.85 });
    const roadsideTrees: THREE.Group[] = [];
    for (let i = 0; i < 20; i++) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.5, 6), trunkMat);
      trunk.position.y = 0.75;
      tree.add(trunk);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.3 + (i % 3) * 0.28, 3.2 + (i % 2) * 0.8, 7),
        i % 2 === 0 ? foliageMat1 : foliageMat2
      );
      canopy.position.y = 2.6;
      tree.add(canopy);
      const side = i % 2 === 0 ? -1 : 1;
      tree.position.set(side * (7.5 + (i % 4) * 3.2), -0.35, -75 + i * 7.2);
      scene.add(tree);
      roadsideTrees.push(tree);
    }

    // Distant soft blue hills
    const hillMat = new THREE.MeshStandardMaterial({ color: '#9FC5E8', roughness: 0.95 });
    [-42, -12, 24, 58].forEach((hx, idx) => {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(20 + idx * 3, 14 + (idx % 2) * 5, 6), hillMat);
      hill.position.set(hx - 26, 4.5, -88 - idx * 8);
      scene.add(hill);
    });

    // Shared Train Materials (Royal Cobalt + Pearl White + Vibrant Saffron Stripe)
    const bodyWhiteMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.28, metalness: 0.2 });
    const cobaltBlueMat = new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.3, metalness: 0.35 });
    const saffronMat = new THREE.MeshStandardMaterial({ color: '#EA580C', roughness: 0.35, metalness: 0.2 });
    const roofGreyMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.4, metalness: 0.45 });
    const darkChassisMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65, metalness: 0.5 });
    const wheelSteelMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.35, metalness: 0.8 });
    const windowMat = new THREE.MeshStandardMaterial({
      color: '#1E3A5F',
      emissive: '#38BDF8',
      emissiveIntensity: 0.22,
      roughness: 0.15,
      metalness: 0.65,
    });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: '#FEF3C7',
      emissive: '#FBBF24',
      emissiveIntensity: 1.6,
    });

    const wheels: THREE.Mesh[] = [];

    function createBogie(zOffset: number): THREE.Group {
      const bogie = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.3, 2.2), darkChassisMat);
      frame.position.y = 0.45;
      bogie.add(frame);

      [-0.75, 0.75].forEach((wz) => {
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.85, 8), wheelSteelMat);
        axle.rotation.z = Math.PI / 2;
        axle.position.set(0, 0.38, wz);
        bogie.add(axle);

        [-0.86, 0.86].forEach((wx) => {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 16), wheelSteelMat);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(wx, 0.38, wz);
          bogie.add(wheel);
          wheels.push(wheel);
        });
      });

      bogie.position.z = zOffset;
      return bogie;
    }

    function createLocomotive(): THREE.Group {
      const loco = new THREE.Group();

      // Main hull
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.55, 10.6), cobaltBlueMat);
      hull.position.set(0, 2.05, 0);
      loco.add(hull);

      // Sloped aerodynamic nose (+Z front)
      const nose = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.0, 2.4), cobaltBlueMat);
      nose.position.set(0, 1.65, 5.75);
      nose.rotation.x = 0.28;
      loco.add(nose);

      // Pearl white side band & roof fairing
      const whiteUpper = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.9, 10.2), bodyWhiteMat);
      whiteUpper.position.set(0, 2.7, -0.1);
      loco.add(whiteUpper);

      const saffronStripe = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 11.4), saffronMat);
      saffronStripe.position.set(0, 1.55, 0.45);
      loco.add(saffronStripe);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.32, 9.8), roofGreyMat);
      roof.position.set(0, 3.42, -0.2);
      loco.add(roof);

      // Cab windshield & headlights
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 0.12), windowMat);
      windshield.position.set(0, 2.55, 5.36);
      windshield.rotation.x = -0.35;
      loco.add(windshield);

      [-0.78, 0.78].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 12), headlightMat);
        hl.rotation.x = Math.PI / 2;
        hl.position.set(hx, 1.25, 6.85);
        loco.add(hl);
      });

      // Roof Pantograph
      const pantoBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 1.2), roofGreyMat);
      pantoBase.position.set(0, 3.62, -2.0);
      loco.add(pantoBase);

      const pantoArm1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.08), saffronMat);
      pantoArm1.position.set(0, 4.1, -2.25);
      pantoArm1.rotation.x = 0.48;
      loco.add(pantoArm1);

      const pantoArm2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.08), cobaltBlueMat);
      pantoArm2.position.set(0, 4.7, -2.1);
      pantoArm2.rotation.x = -0.45;
      loco.add(pantoArm2);

      const pantoHead = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.25), railMat);
      pantoHead.position.set(0, 5.1, -1.9);
      loco.add(pantoHead);

      // Underframe & Bogies
      const underframe = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 11.4), darkChassisMat);
      underframe.position.set(0, 0.8, 0.2);
      loco.add(underframe);
      loco.add(createBogie(3.4));
      loco.add(createBogie(-3.2));

      return loco;
    }

    function createCoach(): THREE.Group {
      const coach = new THREE.Group();

      const body = new THREE.Mesh(new THREE.BoxGeometry(2.52, 2.55, 12.6), bodyWhiteMat);
      body.position.set(0, 2.05, 0);
      coach.add(body);

      const blueBand = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.72, 12.62), cobaltBlueMat);
      blueBand.position.set(0, 1.22, 0);
      coach.add(blueBand);

      const saffronLine = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.14, 12.64), saffronMat);
      saffronLine.position.set(0, 1.65, 0);
      coach.add(saffronLine);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.34, 12.4), roofGreyMat);
      roof.position.set(0, 3.45, 0);
      coach.add(roof);

      // Panoramic window ribbon + doors
      for (let wz = -4.6; wz <= 4.6; wz += 1.52) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.74, 1.08), windowMat);
        win.position.set(0, 2.38, wz);
        coach.add(win);
      }

      // Vestibule diaphragm connector
      const connector = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.35, 0.8), darkChassisMat);
      connector.position.set(0, 2.0, 6.55);
      coach.add(connector);

      const underframe = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.42, 12.4), darkChassisMat);
      underframe.position.set(0, 0.8, 0);
      coach.add(underframe);

      coach.add(createBogie(4.1));
      coach.add(createBogie(-4.1));

      return coach;
    }

    // Assemble complete Express Rake
    const trainGroup = new THREE.Group();
    const loco = createLocomotive();
    loco.position.set(0, 0, 12);
    trainGroup.add(loco);

    for (let c = 0; c < 4; c++) {
      const coach = createCoach();
      coach.position.set(0, 0, -1.0 - c * 13.4);
      trainGroup.add(coach);
    }

    scene.add(trainGroup);

    const clock = new THREE.Clock();
    let elapsed = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      const trackSpeed = 24;

      // Scroll sleepers backward to give crisp sensation of high-speed rail travel
      for (const s of sleepers) {
        s.position.z -= trackSpeed * dt;
        if (s.position.z < -75) {
          s.position.z += SLEEPER_COUNT * SLEEPER_SPACING;
        }
      }

      // Scroll OHE masts
      for (const m of masts) {
        m.position.z -= trackSpeed * dt;
        if (m.position.z < -80) {
          m.position.z += MAST_COUNT * MAST_SPACING;
        }
      }

      // Scroll trees
      for (const t of roadsideTrees) {
        t.position.z -= trackSpeed * dt * 0.92;
        if (t.position.z < -85) {
          t.position.z += 20 * 7.2;
        }
      }

      // Rotate all bogie wheels realistically
      const angularVel = (trackSpeed / 0.38) * dt;
      for (const w of wheels) {
        w.rotation.x += angularVel;
      }

      // Subtle suspension sway & gentle camera breathing
      trainGroup.position.y = Math.sin(elapsed * 4.5) * 0.018;
      trainGroup.position.z = Math.sin(elapsed * 0.45) * 2.2;
      camera.position.x = 14.2 + Math.sin(elapsed * 0.25) * 1.1;
      camera.position.y = 5.2 + Math.cos(elapsed * 0.22) * 0.35;
      camera.lookAt(0, 2.0, -3.5);

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(rafId);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (mat) {
          if (Array.isArray(mat)) {
            mat.forEach((m) => m.dispose());
          } else {
            mat.dispose();
          }
        }
      });

      if (envRT) envRT.dispose();
      if (pmremGenerator) pmremGenerator.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-gradient-to-b from-sky-200 via-blue-100 to-emerald-100"
    />
  );
};
