import * as THREE from 'three';

export function setupAAAGraphics(renderer, scene) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  // Оставляем только сочные искры из-под колёс Сапсана без замутнения цветов сцены
  const sparks = [];
  const sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.28);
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