// Gera o card de compartilhamento em PNG (1080x1350, formato de post) com <canvas>.

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export async function renderCard(w) {
  const W = 1080, H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const font = (size, weight = 700) => `${weight} ${size}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

  // Fundo em gradiente com "blobs"
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1a0b3d');
  bg.addColorStop(1, '#05030f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of [[150, 200, 420, '#ff3d9a55'], [950, 350, 380, '#7c5cff66'], [600, 1250, 460, '#00e0b444']]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  // Cabeçalho
  ctx.fillStyle = '#ffffffaa';
  ctx.font = font(34, 600);
  ctx.fillText('GITWRAPPED', 80, 110);

  const avatar = await loadImage(w.user.avatar);
  if (avatar) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(160, 260, 80, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(avatar, 80, 180, 160, 160);
    ctx.restore();
  }
  ctx.fillStyle = '#fff';
  ctx.font = font(62);
  ctx.fillText(w.user.name.slice(0, 22), 270, 250);
  ctx.fillStyle = '#ffffffaa';
  ctx.font = font(36, 500);
  ctx.fillText(`@${w.user.login}`, 270, 305);

  // Persona
  ctx.font = font(96);
  ctx.fillText(w.persona.emoji, 80, 490);
  ctx.fillStyle = '#fff';
  ctx.font = font(64);
  ctx.fillText(w.persona.name, 200, 470);
  ctx.fillStyle = '#c9b8ff';
  ctx.font = font(36, 600);
  ctx.fillText(w.title, 200, 520);

  // Grade de números
  const stats = [
    [w.repos.total, 'repositórios'],
    [w.repos.stars, 'estrelas'],
    [w.activity.commits, 'commits recentes'],
    [`${w.activity.longestStreak}d`, 'maior sequência'],
  ];
  stats.forEach(([value, label], i) => {
    const x = 80 + (i % 2) * 470, y = 580 + Math.floor(i / 2) * 200;
    ctx.fillStyle = '#ffffff12';
    roundRect(ctx, x, y, 450, 180, 28);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = font(78);
    ctx.fillText(String(value), x + 36, y + 100);
    ctx.fillStyle = '#ffffffaa';
    ctx.font = font(30, 500);
    ctx.fillText(label, x + 36, y + 148);
  });

  // Barra de linguagens
  ctx.fillStyle = '#fff';
  ctx.font = font(36);
  ctx.fillText('Linguagens', 80, 1040);
  let x = 80;
  const barW = W - 160;
  const totalPct = w.languages.reduce((s, l) => s + l.percent, 0) || 1;
  w.languages.forEach((l) => {
    const lw = (l.percent / totalPct) * barW;
    ctx.fillStyle = l.color;
    ctx.fillRect(x, 1070, lw, 34);
    x += lw;
  });
  ctx.font = font(28, 500);
  let lx = 80;
  for (const l of w.languages.slice(0, 4)) {
    ctx.fillStyle = l.color;
    ctx.beginPath();
    ctx.arc(lx + 10, 1150, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffffcc';
    const label = `${l.name} ${l.percent}%`;
    ctx.fillText(label, lx + 30, 1160);
    lx += ctx.measureText(label).width + 70;
  }

  // Rodapé com pontuação
  ctx.fillStyle = '#fff';
  ctx.font = font(44);
  ctx.fillText(`Dev Score ${w.score} · ${w.rank}`, 80, 1270);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
