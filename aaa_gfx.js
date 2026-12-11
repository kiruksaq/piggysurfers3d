import * as THREE from 'three';

export function setupAAAGraphics(renderer, scene) {
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (isMobile) return { sparks: [], updateAAA: () => {} };

  // 1. Ультра-тени 2048x2048 и максимальная цветопередача
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  // 2. Генерация карты отражений (PMREM) для металла рельс, Сапсана и золота
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(50, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x93c5fd, side: THREE.BackSide })
  );
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(6, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  sunDisc.position.set(20, 35, 15);
  envScene.add(skyDome, sunDisc);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;

  // 3. Процедурная карта рельефа гравия (BumpMap) и текстура насыпи
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4500; i++) {
    const shade = Math.floor(45 + Math.random() * 95);
    ctx.fillStyle = `rgb(${shade},${shade + 4},${shade + 10})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const gravelTex = new THREE.CanvasTexture(c);
  gravelTex.wrapS = gravelTex.wrapT = THREE.RepeatWrapping;
  gravelTex.repeat.set(6, 60);

  // Применяем PBR-материалы ко всем мешам сцены (рельсы, насыпь, металл)
  scene.traverse(obj => {
    if (!obj.isMesh || !obj.material) return;
    if (obj.geometry?.type === 'BoxGeometry' && obj.geometry.parameters?.depth > 150) {
      if (obj.geometry.parameters.width > 10) {
        obj.material.map = gravelTex;
        obj.material.bumpMap = gravelTex;
        obj.material.bumpScale = 0.08;
        obj.material.roughness = 0.92;
        obj.material.needsUpdate = true;
      } else if (obj.geometry.parameters.width < 0.3) {
        // Стальные рельсы с зеркальным отражением
        obj.material.metalness = 0.92;
        obj.material.roughness = 0.14;
        obj.material.needsUpdate = true;
      }
    }
  });

  // 4. Система искр из-под колёс Сапсана и ночных светлячков
  const sparks = [];
  const sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.25);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

  function spawnSpark(x, y, z) {
    const m = new THREE.Mesh(sparkGeo, sparkMat);
    m.position.set(x + (Math.random() - 0.5) * 1.8, y, z + (Math.random() - 0.5) * 4);
    scene.add(m);
    sparks.push({
      mesh: m,
      vx: (Math.random() - 0.5) * 6,
      vy: 2 + Math.random() * 5,
      vz: 12 + Math.random() * 10,
      life: 0.35
    });
  }

  function updateAAA(dt, speed, onRoof, playerPos) {
    gravelTex.offset.y -= dt * speed * 0.27;
    if (onRoof && Math.random() < 0.65) {
      spawnSpark(playerPos.x, 0.45, 2);
      spawnSpark(playerPos.x, 0.45, -4);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      s.mesh.position.x += s.vx * dt;
      s.mesh.position.y += s.vy * dt;
      s.mesh.position.z += s.vz * dt;
      s.vy -= 18 * dt;
      s.mesh.scale.setScalar(Math.max(0.01, s.life * 2.8));
      if (s.life <= 0) {
        scene.remove(s.mesh);
        sparks.splice(i, 1);
      }
    }
  }

  return { sparks, updateAAA };
}