(function (global) {
'use strict';

let initialized = false, stationGroup = null, foamDots = [];

function isInGame() {
  const g = global.game;
  if (g && (g.active || g.playing || g.mesh)) {
    const menu = document.getElementById('menu') || document.getElementById('screen-menu');
    if (menu && menu.classList.contains('on')) return false;
    return true;
  }
  const exitBtn = document.getElementById('btn-exit');
  return Boolean(exitBtn && exitBtn.offsetParent !== null);
}

function setupSceneVisuals() {
  if (!global.THREE || !global.scene || !global.podium) return false;
  const THREE = global.THREE;
  const Y_TOP = 0.52;

  stationGroup = new THREE.Group();
  global.podium.add(stationGroup);

  const archMat = new THREE.MeshStandardMaterial({ color: '#2b8ce0', roughness: 0.25, metalness: 0.35 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: '#1b6cb5', roughness: 0.3, metalness: 0.4 });
  const nozzleMat = new THREE.MeshStandardMaterial({ color: '#ffd147', roughness: 0.25, metalness: 0.5 });

  [-2.18, 2.18].forEach(x => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.35, 14), pillarMat);
    pillar.position.set(x, Y_TOP + 0.67, -0.55);
    pillar.castShadow = true;
    stationGroup.add(pillar);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.08, 14), nozzleMat);
    base.position.set(x, Y_TOP + 0.04, -0.55);
    stationGroup.add(base);
  });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.18, 0.075, 12, 48, Math.PI), archMat);
  arch.position.set(0, Y_TOP + 1.34, -0.55);
  arch.castShadow = true;
  stationGroup.add(arch);

  for (let i = 1; i <= 7; i++) {
    const a = (i / 8) * Math.PI;
    const nz = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.14, 10), nozzleMat);
    nz.position.set(Math.cos(a) * 2.1, Y_TOP + 1.34 + Math.sin(a) * 2.1, -0.55);
    nz.rotation.z = a + Math.PI / 2;
    stationGroup.add(nz);
  }

  function addBottle(x, z, r, h, c1, c2) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), new THREE.MeshStandardMaterial({ color: c1, roughness: 0.3 }));
    b.position.y = h / 2; b.castShadow = true; g.add(b);
    const lbl = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, h * 0.45, 16), new THREE.MeshBasicMaterial({ color: c2 }));
    lbl.position.y = h * 0.5; g.add(lbl);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.48, h * 0.25, 12), nozzleMat);
    cap.position.y = h + h * 0.12; g.add(cap);
    g.position.set(x, Y_TOP, z);
    stationGroup.add(g);
  }

  addBottle(-1.72, 0.85, 0.14, 0.38, '#ff5c8a', '#ffffff');
  addBottle(-1.46, 1.08, 0.10, 0.28, '#38bdf8', '#fef08a');
  addBottle(-1.88, 0.48, 0.11, 0.32, '#a855f7', '#ffffff');

  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.28, 16), new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.3 }));
  bucket.position.set(1.68, Y_TOP + 0.14, 0.88); bucket.castShadow = true; stationGroup.add(bucket);

  const sponge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.14), new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.6 }));
  sponge.position.set(1.38, Y_TOP + 0.045, 1.15); sponge.rotation.y = 0.5; sponge.castShadow = true; stationGroup.add(sponge);

  const foamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92 });
  for (let i = 0; i < 28; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.065 + (i % 3) * 0.025, 8, 8), foamMat);
    const ang = (i / 28) * Math.PI * 2, rad = 1.88 + (i % 4) * 0.07;
    f.userData = { ang, rad, speed: 0.25 + (i % 3) * 0.08, phase: i * 0.9 };
    f.position.set(Math.cos(ang) * rad, Y_TOP + 0.03, Math.sin(ang) * rad);
    f.scale.set(1.35, 0.55, 1.35);
    stationGroup.add(f);
    foamDots.push(f);
  }

  const rim = new THREE.DirectionalLight('#ffffff', 0.85);
  rim.position.set(0, 5, -6);
  global.scene.add(rim);
  return true;
}

function startVisualLoop() {
  function tick(now) {
    const t = now * 0.001;
    if (stationGroup) stationGroup.visible = !isInGame();
    for (let i = 0; i < foamDots.length; i++) {
      const f = foamDots[i], u = f.userData;
      const a = u.ang + t * u.speed * 0.2, r = u.rad + Math.sin(t * 2.5 + u.phase) * 0.03;
      f.position.x = Math.cos(a) * r; f.position.z = Math.sin(a) * r;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const iv = setInterval(() => {
  if (!initialized && setupSceneVisuals()) {
    initialized = true;
    clearInterval(iv);
    startVisualLoop();
  }
}, 250);
setTimeout(() => clearInterval(iv), 15000);

})(window);
