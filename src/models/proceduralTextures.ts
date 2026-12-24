import * as THREE from 'three';

/**
 * Speckled warm stoneware ceramic glaze texture.
 */
export function createCeramicSpeckleTexture(
  baseHex = '#F4EDE0',
  speckHex = '#7A5D44'
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const rx = Math.abs((Math.sin(i * 17.31) * 8191.23) % 1);
    const ry = Math.abs((Math.sin(i * 43.87) * 5291.77) % 1);
    const r = 0.6 + (i % 4) * 0.45;
    ctx.fillStyle = speckHex;
    ctx.globalAlpha = 0.14 + (i % 5) * 0.06;
    ctx.beginPath();
    ctx.arc(rx * size, ry * size, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Hand-poured latte art rosetta & golden crema texture.
 */
export function createLatteArtTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.52);
  grad.addColorStop(0, '#9B5B2A');
  grad.addColorStop(0.68, '#7A4219');
  grad.addColorStop(1, '#582B0E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#FFF9EE';
  for (let i = 0; i < 7; i++) {
    const y = cy + 95 - i * 32;
    const spread = 115 - i * 11;
    ctx.beginPath();
    ctx.ellipse(cx - spread * 0.42, y, spread * 0.44, 15, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + spread * 0.42, y, spread * 0.44, 15, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(cx - 22, cy - 118, 28, 0, Math.PI * 2);
  ctx.arc(cx + 22, cy - 118, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6B3814';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 155);
  ctx.lineTo(cx, cy + 135);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(218, 145, 58, 0.72)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let t = 0; t < 38; t++) {
    const angle = t * 0.42;
    const r = t * 4.6;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (t === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Roasted coffee bean geometry with pinched center crease.
 */
export function createCoffeeBeanGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.18, 24, 20);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    v.y *= 1.38;
    v.x *= 0.96;
    v.z *= 0.72;

    if (v.z < 0) {
      v.z *= 0.55;
    } else {
      const creaseWave = Math.sin(v.y * 5.2) * 0.018;
      const distToCrease = Math.abs(v.x - creaseWave);
      const indent = Math.exp(-Math.pow(distToCrease * 16, 2)) * 0.058;
      v.z -= indent;
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted botanical leaf geometry.
 */
export function createBotanicalLeafGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.28);
  shape.bezierCurveTo(0.16, -0.18, 0.19, 0.08, 0, 0.3);
  shape.bezierCurveTo(-0.19, 0.08, -0.16, -0.18, 0, -0.28);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 14,
  });

  geo.center();
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    v.z += Math.sin((v.y + 0.28) * 3.8) * 0.055 + Math.abs(v.x) * 0.2;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted strawberry geometry.
 */
export function createStrawberryGeometry(): THREE.BufferGeometry {
  const points: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.22),
    new THREE.Vector2(0.08, -0.16),
    new THREE.Vector2(0.15, -0.04),
    new THREE.Vector2(0.18, 0.08),
    new THREE.Vector2(0.14, 0.17),
    new THREE.Vector2(0.05, 0.2),
    new THREE.Vector2(0.0, 0.2),
  ];
  const geo = new THREE.LatheGeometry(points, 24);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Beveled dark chocolate square geometry.
 */
export function createChocolateSquareGeometry(): THREE.BufferGeometry {
  const s = 0.17;
  const shape = new THREE.Shape();
  shape.moveTo(-s, -s);
  shape.lineTo(s, -s);
  shape.lineTo(s, s);
  shape.lineTo(-s, s);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

/**
 * Whipped cream swirl dome geometry.
 */
export function createWhippedCreamDomeGeometry(): THREE.BufferGeometry {
  const points: THREE.Vector2[] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = t * 0.78;
    const radius = (1 - t) * 0.62 + Math.sin(t * Math.PI * 5) * 0.045 * (1 - t * 0.6);
    points.push(new THREE.Vector2(Math.max(0.005, radius), y));
  }
  const geo = new THREE.LatheGeometry(points, 40);
  geo.computeVertexNormals();
  return geo;
}
