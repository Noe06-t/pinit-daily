import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundEngine } from './sound';

export type EarthHeroOptions = {
  onEarthClick: () => void;
  onHoverChange?: (hovering: boolean) => void;
};

export type EarthHero = {
  setActivated: (activated: boolean) => void;
  dispose: () => void;
};

const TEX_PATHS = {
  milkyWay: '/assets/earth/8k_stars_milky_way.jpg',
  earthDay: '/assets/earth/8k_earth_daymap.jpg',
  earthNight: '/assets/earth/8k_earth_nightmap.jpg',
  earthClouds: '/assets/earth/8k_earth_clouds.jpg',
  moon: '/assets/earth/8k_moon.jpg',
} as const;

const keyWorldDir = new THREE.Vector3(3.6, 1.4, 3.8).normalize();

function createSolidDataTexture(
  r: number,
  g: number,
  b: number,
  colorSpace: THREE.ColorSpace,
  a = 255
): THREE.DataTexture {
  const data = new Uint8Array([r, g, b, a]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.colorSpace = colorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSoftHaloTexture(inner: string, mid: string, outer: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.38, mid);
  grad.addColorStop(0.75, outer);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildEarthOceanRoughnessMap(img: HTMLImageElement, maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    const isOcean = b > r * 1.35 && b > g * 1.12 && r < 58;
    const isSnow = r > 195 && g > 195 && b > 195;
    const rough = isOcean ? 92 : isSnow ? 175 : 228;
    data[i] = rough;
    data[i + 1] = rough;
    data[i + 2] = rough;
    data[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  const roughTex = new THREE.CanvasTexture(canvas);
  roughTex.colorSpace = THREE.NoColorSpace;
  roughTex.anisotropy = maxAnisotropy;
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.ClampToEdgeWrapping;
  return roughTex;
}

function buildEarthCloudTexture(
  img: HTMLImageElement,
  targetMaxWidth: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const width = Math.min(targetMaxWidth, 2048);
  const height = Math.max(1, Math.round((img.height / Math.max(1, img.width)) * width));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  ctx.drawImage(img, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const luma = ((data[i] ?? 0) + (data[i + 1] ?? 0) + (data[i + 2] ?? 0)) / 3;
    let alpha = 0;
    if (luma > 10) {
      const norm = (luma - 10) / 245;
      alpha = Math.min(255, Math.round(Math.pow(norm, 0.68) * 255));
    }
    data[i] = 255;
    data[i + 1] = 255;
    data[i + 2] = 255;
    data[i + 3] = alpha;
  }

  ctx.putImageData(imageData, 0, 0);
  const cloudTex = new THREE.CanvasTexture(canvas);
  cloudTex.colorSpace = THREE.SRGBColorSpace;
  cloudTex.anisotropy = maxAnisotropy;
  cloudTex.wrapS = THREE.RepeatWrapping;
  cloudTex.wrapT = THREE.ClampToEdgeWrapping;
  return cloudTex;
}

function createScaledTextureFromImage(
  img: HTMLImageElement,
  targetMaxWidth: number,
  colorSpace: THREE.ColorSpace,
  maxAnisotropy: number
): THREE.Texture {
  if (img.width <= targetMaxWidth) {
    const tex = new THREE.Texture(img);
    tex.colorSpace = colorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  const scale = targetMaxWidth / img.width;
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  ctx.drawImage(img, 0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function detectSoftwareGl(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

export function createEarthHero(container: HTMLElement, options: EarthHeroOptions): EarthHero {
  let activated = false;

  const isSoftwareGl = detectSoftwareGl();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#040812');

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  scene.environment = pmremGenerator.fromScene(envScene, 0.04).texture;
  envScene.dispose();
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(
    38,
    (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
    0.1,
    120
  );
  camera.position.set(0, 0.08, 5.2);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const maxTexSize = renderer.capabilities.maxTextureSize || 4096;
  const earthMaxW = isSoftwareGl ? 1024 : Math.min(maxTexSize, 4096);
  const moonMaxW = isSoftwareGl ? 1024 : Math.min(maxTexSize, 2048);

  const disposableTextures: THREE.Texture[] = [];

  const fallbackMilkyWay = createSolidDataTexture(4, 8, 18, THREE.SRGBColorSpace);
  const fallbackDay = createSolidDataTexture(16, 52, 108, THREE.SRGBColorSpace);
  const fallbackNight = createSolidDataTexture(0, 0, 0, THREE.SRGBColorSpace);
  const fallbackRough = createSolidDataTexture(190, 190, 190, THREE.NoColorSpace);
  const fallbackClouds = createSolidDataTexture(255, 255, 255, THREE.SRGBColorSpace, 0);
  const fallbackMoon = createSolidDataTexture(140, 142, 148, THREE.SRGBColorSpace);
  disposableTextures.push(fallbackMilkyWay, fallbackDay, fallbackNight, fallbackRough, fallbackClouds, fallbackMoon);

  const skyGeo = new THREE.SphereGeometry(48, 64, 48);
  const skyMat = new THREE.MeshBasicMaterial({
    map: fallbackMilkyWay,
    color: new THREE.Color('#ffffff'),
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
  });
  const milkyWayMesh = new THREE.Mesh(skyGeo, skyMat);
  milkyWayMesh.rotation.set(0.3, -0.4, -0.38);
  scene.add(milkyWayMesh);

  const starCount = 380;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const starPalette = [new THREE.Color('#E0F2FE'), new THREE.Color('#F8FAFC'), new THREE.Color('#FEF3C7')];
  for (let i = 0; i < starCount; i++) {
    const r = 14 + Math.random() * 20;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    starPositions[i * 3 + 2] = r * Math.cos(phi);
    const c = starPalette[i % starPalette.length];
    if (c) {
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.045,
    vertexColors: true,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  const earthRadius = 1.44;
  const earthGroup = new THREE.Group();
  earthGroup.rotation.z = THREE.MathUtils.degToRad(21);
  scene.add(earthGroup);

  const earthUniforms = {
    uKeyLightDir: { value: keyWorldDir.clone() },
  };

  const earthGeo = new THREE.SphereGeometry(earthRadius, 96, 72);
  const earthMat = new THREE.MeshStandardMaterial({
    map: fallbackDay,
    roughnessMap: fallbackRough,
    roughness: 1.0,
    metalness: 0.06,
    envMapIntensity: 0.55,
    emissive: new THREE.Color('#FFD27D'),
    emissiveMap: fallbackNight,
    emissiveIntensity: 1.5,
  });
  earthMat.onBeforeCompile = (shader) => {
    shader.uniforms.uKeyLightDir = earthUniforms.uKeyLightDir;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWorldNormalEarth;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvWorldNormalEarth = normalize(mat3(modelMatrix) * normal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform vec3 uKeyLightDir;\nvarying vec3 vWorldNormalEarth;`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
float earthDayFactor = dot(normalize(vWorldNormalEarth), normalize(uKeyLightDir));
float earthNightMask = smoothstep(0.18, -0.22, earthDayFactor);
totalEmissiveRadiance *= earthNightMask;`
      );
  };

  const earthMesh = new THREE.Mesh(earthGeo, earthMat);
  earthMesh.rotation.y = -1.65;
  earthGroup.add(earthMesh);

  const cloudGeo = new THREE.SphereGeometry(earthRadius * 1.016, 96, 72);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#FFFFFF'),
    map: fallbackClouds,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    roughness: 0.85,
    metalness: 0.0,
    envMapIntensity: 0.4,
  });
  const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
  cloudMesh.rotation.y = -1.65;
  cloudMesh.renderOrder = 1;
  earthGroup.add(cloudMesh);

  const atmosGeo = new THREE.SphereGeometry(earthRadius * 1.075, 72, 54);
  const atmosUniforms = {
    uColor: { value: new THREE.Color('#38BDF8') },
    uIntensity: { value: 0.95 },
  };
  const atmosMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: atmosUniforms,
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float rim = pow(0.66 - dot(vNormal, normalize(vViewPos)), 2.8);
        gl_FragColor = vec4(uColor, clamp(rim * uIntensity, 0.0, 0.9));
      }
    `,
  });
  const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
  atmosMesh.renderOrder = 2;
  earthGroup.add(atmosMesh);

  const moonOrbit = new THREE.Group();
  moonOrbit.rotation.z = THREE.MathUtils.degToRad(-11);
  scene.add(moonOrbit);

  const moonGeo = new THREE.SphereGeometry(0.19, 64, 48);
  const moonMat = new THREE.MeshStandardMaterial({
    map: fallbackMoon,
    bumpScale: 0.014,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.25,
  });
  const moonMesh = new THREE.Mesh(moonGeo, moonMat);
  moonMesh.position.set(2.45, 0.72, -1.25);
  moonOrbit.add(moonMesh);

  const hemiLight = new THREE.HemisphereLight('#7DD3FC', '#020617', 0.32);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#F0F9FF', 1.65);
  keyLight.position.copy(keyWorldDir).multiplyScalar(6);
  scene.add(keyLight);

  const backLightPivot = new THREE.Group();
  scene.add(backLightPivot);

  const backRimLight = new THREE.PointLight('#FBBF24', 18, 18, 1.4);
  backRimLight.position.set(0, 0.22, -2.3);
  backLightPivot.add(backRimLight);

  const rimDirLight = new THREE.DirectionalLight('#FDBA74', 1.75);
  rimDirLight.position.set(0, 0.28, -3.5);
  backLightPivot.add(rimDirLight);

  const haloTex = createSoftHaloTexture(
    'rgba(186, 230, 253, 0.52)',
    'rgba(251, 191, 36, 0.24)',
    'rgba(56, 189, 248, 0.05)'
  );
  disposableTextures.push(haloTex);

  const backHaloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  backHaloSprite.position.set(0, 0.14, -1.95);
  backHaloSprite.scale.set(5.1, 5.1, 1);
  backLightPivot.add(backHaloSprite);

  let disposed = false;

  const loadImage = (url: string, onReady: (img: HTMLImageElement) => void) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (disposed) return;
      onReady(img);
    };
    img.src = url;
  };

  loadImage(TEX_PATHS.milkyWay, (img) => {
    const tex = createScaledTextureFromImage(img, earthMaxW, THREE.SRGBColorSpace, maxAniso);
    disposableTextures.push(tex);
    skyMat.map = tex;
    skyMat.needsUpdate = true;
  });

  loadImage(TEX_PATHS.earthDay, (img) => {
    const dayTex = createScaledTextureFromImage(img, earthMaxW, THREE.SRGBColorSpace, maxAniso);
    const roughTex = buildEarthOceanRoughnessMap(img, maxAniso);
    disposableTextures.push(dayTex, roughTex);
    earthMat.map = dayTex;
    earthMat.roughnessMap = roughTex;
    earthMat.needsUpdate = true;
  });

  loadImage(TEX_PATHS.earthNight, (img) => {
    const nightTex = createScaledTextureFromImage(img, earthMaxW, THREE.SRGBColorSpace, maxAniso);
    disposableTextures.push(nightTex);
    earthMat.emissiveMap = nightTex;
    earthMat.needsUpdate = true;
  });

  loadImage(TEX_PATHS.earthClouds, (img) => {
    const cloudTex = buildEarthCloudTexture(img, earthMaxW, maxAniso);
    disposableTextures.push(cloudTex);
    cloudMat.map = cloudTex;
    cloudMat.needsUpdate = true;
  });

  loadImage(TEX_PATHS.moon, (img) => {
    const moonTex = createScaledTextureFromImage(img, moonMaxW, THREE.SRGBColorSpace, maxAniso);
    const moonBumpTex = createScaledTextureFromImage(img, moonMaxW, THREE.NoColorSpace, maxAniso);
    disposableTextures.push(moonTex, moonBumpTex);
    moonMat.map = moonTex;
    moonMat.bumpMap = moonBumpTex;
    moonMat.needsUpdate = true;
  });

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  const vec2 = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();

  let hoveringEarth = false;
  let isDragging = false;
  let dragDistance = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let userYawVel = 0;
  let parallaxX = 0;
  let parallaxY = 0;
  let lastHoverCheck = 0;

  const updateMouseFromEvent = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    vec2.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    vec2.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const handlePointerMove = (e: PointerEvent) => {
    updateMouseFromEvent(e);
    parallaxX = vec2.x * 0.2;
    parallaxY = vec2.y * 0.12;

    if (isDragging) {
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      dragDistance += Math.hypot(dx, dy);
      earthMesh.rotation.y += dx * 0.006;
      cloudMesh.rotation.y += dx * 0.006;
      earthGroup.rotation.x = THREE.MathUtils.clamp(earthGroup.rotation.x + dy * 0.0035, -0.4, 0.4);
      userYawVel = dx * 0.0018;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      return;
    }

    const now = performance.now();
    if (now - lastHoverCheck < 40) return;
    lastHoverCheck = now;
    raycaster.setFromCamera(vec2, camera);
    const hits = raycaster.intersectObject(earthMesh, false);
    const isHit = hits.length > 0;
    if (isHit !== hoveringEarth) {
      hoveringEarth = isHit;
      renderer.domElement.style.cursor = isHit ? 'pointer' : 'default';
      options.onHoverChange?.(isHit);
    }
  };

  const handlePointerDown = (e: PointerEvent) => {
    updateMouseFromEvent(e);
    raycaster.setFromCamera(vec2, camera);
    const hits = raycaster.intersectObject(earthMesh, false);
    if (hits.length > 0) {
      isDragging = true;
      dragDistance = 0;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      // Capture the pointer so we still get the matching pointerup even if
      // the release happens outside this element (or, since this app runs in
      // a Reddit iframe, outside the iframe itself) — without this, isDragging
      // can get stuck `true` and the next unrelated click anywhere on the
      // page would be misread as "released on the earth" and re-trigger
      // onEarthClick.
      renderer.domElement.setPointerCapture(e.pointerId);
    }
  };

  const endDrag = (e?: PointerEvent) => {
    if (isDragging && dragDistance < 7) {
      soundEngine.playPinDrop();
      options.onEarthClick();
    }
    isDragging = false;
    if (e && renderer.domElement.hasPointerCapture(e.pointerId)) {
      renderer.domElement.releasePointerCapture(e.pointerId);
    }
  };

  const handlePointerUp = (e: PointerEvent) => endDrag(e);
  const handlePointerCancel = (e: PointerEvent) => {
    isDragging = false;
    if (renderer.domElement.hasPointerCapture(e.pointerId)) {
      renderer.domElement.releasePointerCapture(e.pointerId);
    }
  };
  // Defensive reset: if the iframe loses focus mid-drag (e.g. the pointer was
  // released over the parent Reddit page, outside this iframe entirely), no
  // pointer event reaches us at all. Without this, isDragging would stay
  // stuck `true` forever and misfire on the next unrelated click.
  const handleBlur = () => {
    isDragging = false;
  };

  renderer.domElement.addEventListener('pointermove', handlePointerMove);
  renderer.domElement.addEventListener('pointerdown', handlePointerDown);
  renderer.domElement.addEventListener('pointerup', handlePointerUp);
  renderer.domElement.addEventListener('pointercancel', handlePointerCancel);
  window.addEventListener('blur', handleBlur);

  const handleResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', handleResize);

  const handleContextLost = (e: Event) => {
    e.preventDefault();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

  let frameId = 0;
  const clock = new THREE.Clock();

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext();
    if (!(gl instanceof WebGL2RenderingContext)) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;
    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();

    if (!isDragging) {
      earthMesh.rotation.y += delta * 0.036 + userYawVel;
      cloudMesh.rotation.y += delta * 0.048 + userYawVel;
      userYawVel *= 0.92;
    } else {
      cloudMesh.rotation.y += delta * 0.012;
    }
    milkyWayMesh.rotation.y += delta * 0.0025;
    stars.rotation.y += delta * 0.004;

    moonOrbit.rotation.y = elapsed * 0.018;
    moonMesh.rotation.y += delta * 0.016;

    backLightPivot.rotation.y = elapsed * 0.22;
    backLightPivot.position.y = Math.sin(elapsed * 0.26) * 0.22;

    const targetScale = hoveringEarth || activated ? 1.055 : 1.0;
    const nextScale = THREE.MathUtils.damp(earthGroup.scale.x, targetScale, 5, delta);
    earthGroup.scale.setScalar(nextScale);

    const targetAtmos = hoveringEarth || activated ? 1.28 : 0.95;
    atmosUniforms.uIntensity.value = THREE.MathUtils.damp(
      atmosUniforms.uIntensity.value,
      targetAtmos,
      5,
      delta
    );

    const targetCamZ = activated ? 4.35 : 5.2;
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 4.5, delta);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, parallaxX, 3.5, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 0.08 + parallaxY, 3.5, delta);
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick();

  return {
    setActivated: (next: boolean) => {
      activated = next;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('blur', handleBlur);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointercancel', handlePointerCancel);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      skyGeo.dispose();
      skyMat.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      moonGeo.dispose();
      moonMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      backHaloSprite.material.dispose();
      for (const tex of disposableTextures) {
        tex.dispose();
      }
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
