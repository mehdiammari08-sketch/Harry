import * as THREE from 'three';

export function createNaturaLabelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  // Off-white warm botanical paper base matching real Natura sticker
  ctx.fillStyle = '#EFECE5';
  ctx.fillRect(0, 0, size, size);

  // Subtle organic paper grain
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const alpha = Math.random() * 0.035;
    ctx.fillStyle = i % 2 === 0 ? `rgba(110, 100, 82, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle inner circular border
  ctx.strokeStyle = 'rgba(54, 58, 45, 0.16)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.465, 0, Math.PI * 2);
  ctx.stroke();

  // Helper to draw small botanical olive twig
  const drawLeaf = (x: number, y: number, angle: number, len: number, color: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.45, -len * 0.28, len, 0);
    ctx.quadraticCurveTo(len * 0.45, len * 0.28, 0, 0);
    ctx.fill();
    ctx.restore();
  };

  // Top botanical olive branch cluster
  ctx.strokeStyle = '#536243';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 62, 162);
  ctx.quadraticCurveTo(cx, 146, cx + 66, 158);
  ctx.stroke();

  drawLeaf(cx - 46, 158, -0.5, 42, '#536243');
  drawLeaf(cx - 18, 152, -0.9, 36, '#6B7A54');
  drawLeaf(cx + 8, 150, 0.4, 38, '#536243');
  drawLeaf(cx + 32, 155, -0.45, 40, '#6B7A54');
  // Small olive berries
  ctx.fillStyle = '#3B4230';
  ctx.beginPath();
  ctx.arc(cx - 6, 165, 9, 0, Math.PI * 2);
  ctx.arc(cx + 15, 167, 8, 0, Math.PI * 2);
  ctx.fill();

  // Brand title: NATURA
  ctx.fillStyle = '#24231F';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 108px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('NATURA', cx, 260);

  // Subtitle: BAUME À LÈVRES NATUREL
  ctx.fillStyle = '#3B3933';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('BAUME À LÈVRES NATUREL', cx, 326);

  // Small dark botanical heart/dot accent
  ctx.fillStyle = '#2A2925';
  ctx.beginPath();
  ctx.arc(cx - 6, 366, 6, 0, Math.PI * 2);
  ctx.arc(cx + 6, 366, 6, 0, Math.PI * 2);
  ctx.moveTo(cx - 12, 368);
  ctx.lineTo(cx, 382);
  ctx.lineTo(cx + 12, 368);
  ctx.fill();

  // Side coconut & olive motifs
  const drawCoconutMotif = (mx: number, my: number, flip: number) => {
    ctx.save();
    ctx.translate(mx, my);
    ctx.scale(flip, 1);
    // Brown shell half
    ctx.fillStyle = '#5D4431';
    ctx.beginPath();
    ctx.ellipse(0, 12, 34, 24, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // White coconut meat rim
    ctx.fillStyle = '#FAF8F2';
    ctx.beginPath();
    ctx.ellipse(-4, 6, 28, 17, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Inner hollow
    ctx.fillStyle = '#DDD6C7';
    ctx.beginPath();
    ctx.ellipse(-6, 5, 17, 10, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Small olive leaf behind
    drawLeaf(16, -8, -0.8, 34, '#66754E');
    drawLeaf(22, 4, -0.2, 30, '#4E5D3D');
    ctx.restore();
  };

  drawCoconutMotif(196, 438, 1);
  drawCoconutMotif(size - 196, 438, -1);

  // Center Label Body
  ctx.fillStyle = '#1E1D19';
  ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('BAUME À LÈVRES', cx, 436);

  ctx.fillStyle = '#24231E';
  ctx.font = '700 31px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('INGRÉDIENTS : 90% Naturels', cx, 504);

  ctx.fillStyle = '#33312B';
  ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('(Beurre de Karité, Cire d\'Abeille,', cx, 548);
  ctx.fillText('Huile de Coco)', cx, 586);

  ctx.fillStyle = '#22211D';
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('10% Non Naturel (Vitamine E)', cx, 646);

  ctx.fillStyle = '#3B3932';
  ctx.font = '600 23px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CONTENANCE: 3g / Made in Morocco', cx, 712);

  // Bottom twin olive leaves
  drawLeaf(cx - 4, 795, -2.4, 42, '#353B2B');
  drawLeaf(cx + 4, 795, -0.75, 42, '#4E5B3E');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createTravertineTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base warm Moroccan travertine limestone
  cCtx.fillStyle = '#E4DDD0';
  cCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#B8B8B8';
  rCtx.fillRect(0, 0, size, size);

  // Sedimentary mineral streaks
  for (let i = 0; i < 42; i++) {
    const y = Math.random() * size;
    const h = 4 + Math.random() * 18;
    const shade = i % 3 === 0 ? 'rgba(196, 184, 165, 0.25)' : 'rgba(247, 243, 236, 0.28)';
    cCtx.fillStyle = shade;
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    cCtx.bezierCurveTo(size * 0.33, y + (Math.random() - 0.5) * 18, size * 0.66, y + (Math.random() - 0.5) * 18, size, y);
    cCtx.lineTo(size, y + h);
    cCtx.lineTo(0, y + h);
    cCtx.closePath();
    cCtx.fill();
  }

  // Travertine natural pores
  for (let i = 0; i < 950; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const rx = 1 + Math.random() * 6;
    const ry = 0.6 + Math.random() * 1.8;
    cCtx.fillStyle = 'rgba(155, 142, 122, 0.22)';
    cCtx.beginPath();
    cCtx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    cCtx.fill();

    rCtx.fillStyle = 'rgba(240, 240, 240, 0.45)';
    rCtx.beginPath();
    rCtx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    rCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

export function createOliveWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#B78E5D';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 36; i++) {
    const y = (i / 36) * size;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(116, 76, 38, 0.34)' : 'rgba(218, 182, 134, 0.24)';
    ctx.lineWidth = 2 + Math.random() * 4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(
      size * 0.35,
      y + Math.sin(i * 0.7) * 14,
      size * 0.65,
      y - Math.cos(i * 0.5) * 14,
      size,
      y,
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(32, 27, 20, 0.42)');
  grad.addColorStop(0.55, 'rgba(32, 27, 20, 0.14)');
  grad.addColorStop(1, 'rgba(32, 27, 20, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
