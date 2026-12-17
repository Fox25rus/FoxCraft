'use strict';

/* ============================================================
   CUBECRAFT — Небо, солнце, луна, звёзды и игровые часы
   ============================================================ */

/* ------------------------------------------------------------------
   Небо, солнце, луна, звёзды
   ------------------------------------------------------------------ */
const SKY_NIGHT = new THREE.Color(0x070b1a);
const SKY_DAY = new THREE.Color(0x8ec9ef);
const SKY_DUSK = new THREE.Color(0xef8a4b);
const skyTmp = new THREE.Color();
const sunDir = new THREE.Vector3();

function updateSky(dt, advanceTime = true) {
  if (currentDimension === 'sweetie_fox') {
    skyColor.setRGB(0.95, 0.48, 0.16);
    if (scene && scene.background && scene.background.isColor) scene.background.copy(skyColor);
    if (scene && scene.fog) {
      scene.fog.color.setRGB(0.92, 0.44, 0.16);
      scene.fog.near = Math.max(18, renderDistance * CHUNK_SIZE * 0.38);
      scene.fog.far = Math.max(58, renderDistance * CHUNK_SIZE * 1.05);
    }
    dayLightUniform.value = 0.96;
    warmTintUniform.value.set(1.16, 0.88, 0.68);
    if (hemiLight) {
      hemiLight.intensity = 1.15;
      hemiLight.color.setRGB(1.0, 0.78, 0.56);
      hemiLight.groundColor.setRGB(0.45, 0.22, 0.12);
    }
    if (dirLight) {
      dirLight.intensity = 1.05;
      dirLight.color.setRGB(1.0, 0.82, 0.52);
    }
    if (sunMesh) sunMesh.visible = true;
    if (moonMesh) moonMesh.visible = false;
    if (stars) stars.visible = false;
    if (cloudGroup) cloudGroup.visible = true;
    return;
  }
  if (currentDimension === 'nether') {
    skyColor.setRGB(0.24, 0.055, 0.055);
    if (scene && scene.background && scene.background.isColor) scene.background.copy(skyColor);
    if (scene && scene.fog) {
      scene.fog.color.copy(skyColor);
      scene.fog.near = Math.max(12, renderDistance * CHUNK_SIZE * 0.25);
      scene.fog.far = Math.max(36, renderDistance * CHUNK_SIZE * 0.85);
    }
    dayLightUniform.value = 0.78;
    warmTintUniform.value.set(1.18, 0.78, 0.62);
    if (hemiLight) {
      hemiLight.intensity = 0.95;
      hemiLight.color.setRGB(1.0, 0.55, 0.42);
      hemiLight.groundColor.setRGB(0.32, 0.12, 0.10);
    }
    if (dirLight) {
      dirLight.intensity = 0.75;
      dirLight.color.setRGB(1.0, 0.68, 0.45);
    }
    if (sunMesh) sunMesh.visible = false;
    if (moonMesh) moonMesh.visible = false;
    if (stars) stars.visible = false;
    if (cloudGroup) cloudGroup.visible = false;
    return;
  }
  if (cloudGroup) cloudGroup.visible = true;
  if (advanceTime) worldTime = (worldTime + dt / DAY_LENGTH) % 1;
  const angle = worldTime * Math.PI * 2;
  const sunHeight = Math.sin(angle);

  const day = smoothstep(-0.12, 0.22, sunHeight);
  const twilight = Math.max(0, 1 - Math.abs(sunHeight) * 3.2);

  skyTmp.copy(SKY_NIGHT).lerp(SKY_DAY, day).lerp(SKY_DUSK, twilight * 0.55);
  skyColor.copy(skyTmp);
  if (scene.background && scene.background.isColor) scene.background.copy(skyColor);

  if (player && player.headInWater) {
    scene.fog.color.setHex(0x123a63);
    scene.fog.near = 1;
    scene.fog.far = 28;
  } else {
    const maxDist = renderDistance * CHUNK_SIZE;
    scene.fog.color.copy(skyColor);
    scene.fog.near = Math.max(22, maxDist * 0.52);
    scene.fog.far = Math.max(46, maxDist * 0.96);
  }

  const light = 0.28 + 0.72 * day;
  dayLightUniform.value = light;

  if (hemiLight) hemiLight.intensity = 0.6 + 0.5 * day;
  if (dirLight) dirLight.intensity = 0.4 + 0.9 * day;

  if (cloudGroup && player) {
    const drift = (worldTime * DAY_LENGTH * 1.4) % 160;
    cloudGroup.position.set(
      Math.floor(player.pos.x / 160) * 160 + drift - 80,
      192,
      Math.floor(player.pos.z / 160) * 160
    );
    const cloudMat = cloudGroup.userData.material;
    if (cloudMat) {
      cloudMat.color.setScalar(0.32 + 0.68 * day);
      cloudMat.opacity = 0.45 + 0.35 * day;
    }
  }

  if (stars) {
    stars.material.opacity = clamp(-sunHeight * 2.4, 0, 1) * 0.9;
    stars.visible = stars.material.opacity > 0.01;
    stars.position.copy(camera.position);
  }

  sunDir.set(Math.cos(angle), Math.sin(angle), 0.25).normalize();

  if (sunMesh) {
    sunMesh.position.copy(camera.position).addScaledVector(sunDir, 280);
    sunMesh.lookAt(camera.position);
    sunMesh.visible = sunHeight > -0.12;
  }
  if (moonMesh) {
    moonMesh.position.copy(camera.position).addScaledVector(sunDir, -280);
    moonMesh.lookAt(camera.position);
    moonMesh.visible = sunHeight < 0.12;
  }
}

function clockString() {
  const hours = (worldTime * 24 + 6) % 24;
  const hh = String(Math.floor(hours)).padStart(2, '0');
  const mm = String(Math.floor((hours % 1) * 60)).padStart(2, '0');
  return hh + ':' + mm;
}
