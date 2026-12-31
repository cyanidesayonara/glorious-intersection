// A very large cushion, and what lies on it. The prize is painted at its true size.
type G = CanvasRenderingContext2D;
const oval = (g: G, x: number, y: number, a: number, b: number, f: string | CanvasGradient) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
const line = (g: G, w: number, c: string, ...p: number[]) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!); g.stroke(); };
const THINGS: Record<string, (g: G) => void> = {
  first: g => line(g, 2.4, '#c9ccd2', -4, 9, -13, 0, -9, -8, 12, 5, 9, 12, -9, 1, -5, -4, 7, 4), rush: g => { g.strokeStyle = '#b0793f'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 15, 10, 0.3, 0, 7); g.stroke(); },
  silence: g => { oval(g, 0, 0, 12, 10, '#35506e'); oval(g, 0, 0, 8, 6.5, '#46658a'); for (const [x, y] of [[-3, -2], [3, -2], [-3, 3], [3, 3]]) oval(g, x!, y!, 1.3, 1.1, '#17222f'); }, press: g => { line(g, 6, '#d9a93a', -10, 5, 8, -4); line(g, 3, '#2b2a2d', 10, -5, 12, -6); line(g, 6, '#d98a94', -12, 6, -11, 5.5); },
  crossing: g => { g.rotate(-0.2); g.fillStyle = '#e8dcb8'; g.fillRect(-15, -8, 30, 16); g.fillStyle = '#9e3450'; g.fillRect(-12, -5, 14, 3); oval(g, 9, 2, 2.4, 2.4, '#7a1a2e'); }, fog: g => { const s = g.createRadialGradient(-3, -4, 1, 0, 0, 11); s.addColorStop(0, '#fff'); s.addColorStop(0.4, '#cfe0e4'); s.addColorStop(1, '#6f8d95'); oval(g, 0, 0, 10, 10, s); },
  gym: g => { g.fillStyle = '#fdfbf4'; g.beginPath(); g.moveTo(-10, -4); g.lineTo(2, -10); g.lineTo(11, -4); g.lineTo(-1, 2); g.fill(); g.fillStyle = '#e2ddcd'; g.fill(new Path2D('M-10 -4L-1 2V12L-10 6Z')); g.fillStyle = '#c9c2ae'; g.fill(new Path2D('M11 -4L-1 2V12L11 6Z')); }, motorcade: g => { oval(g, 0, 0, 12, 8, '#8b867c'); oval(g, -2, -2, 7, 4, '#a7a297'); },
  blackout: g => { line(g, 2.6, '#d8b984', -13, 7, 9, -5); line(g, 3.4, '#241d1a', 6, -3.5, 13, -8); }, maintenance: g => { oval(g, 0, 0, 6, 4, '#3b3226'); oval(g, -1, -1, 3, 1.6, '#6a5c45'); }, endless: g => { oval(g, 0, 0, 3.4, 3, '#5d3a22'); oval(g, -1, -1, 1.2, 1, '#9a6b44'); },
  roundabout: g => { g.strokeStyle = '#b9bcc2'; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, 10, 8, 0, 0, 7); g.stroke(); g.strokeStyle = '#e6e8ec'; g.lineWidth = 1.4; g.stroke(); }, drought: g => { oval(g, 0, 1, 8, 6, 'rgba(190,215,225,.75)'); oval(g, -3, -1, 2, 1.3, '#fff'); }, exchange: g => line(g, 2, '#e0c594', -17, 5, 17, -5),
  parade: g => { g.strokeStyle = '#ff5a76'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-18, 3); g.bezierCurveTo(-8, -9, 2, 11, 18, -3); g.stroke(); }, birthday: g => { oval(g, 0, 0, 6, 4.4, '#e7c98a'); oval(g, -2, -2, 2.6, 1.8, '#fbeec9'); oval(g, 3, 1, 1.6, 1.2, '#b98544'); },
};

export function paintPrize(c: HTMLCanvasElement, day: string) {
  const g = c.getContext('2d')!, W = c.width, H = c.height, k = W / 1200; g.save(); g.scale(k, k); const h = H / k, x = 600, y = h * 0.58;
  g.fillStyle = '#5a3a24'; g.fillRect(0, 0, 1200, h); g.fillStyle = '#d7a23c'; g.fillRect(16, 16, 1168, h - 32); g.fillStyle = '#8a6420'; g.fillRect(34, 34, 1132, h - 68); const back = g.createRadialGradient(x, h * 0.4, 60, x, h * 0.45, 760); back.addColorStop(0, '#46564f'); back.addColorStop(1, '#141a18'); g.fillStyle = back; g.fillRect(46, 46, 1108, h - 92);
  const beam = g.createLinearGradient(0, 0, 0, y); beam.addColorStop(0, 'rgba(255,240,200,.42)'); beam.addColorStop(1, 'rgba(255,240,200,.05)'); g.fillStyle = beam; g.beginPath(); g.moveTo(x - 60, 46); g.lineTo(x + 60, 46); g.lineTo(x + 330, y); g.lineTo(x - 330, y); g.fill();
  oval(g, x, y + 205, 470, 46, 'rgba(0,0,0,.45)');
  // Velvet, four tassels, a dent in the middle for something heavier.
  const velvet = g.createRadialGradient(x - 80, y - 60, 40, x, y + 30, 480); velvet.addColorStop(0, '#d23a5a'); velvet.addColorStop(0.55, '#9b1f3c'); velvet.addColorStop(1, '#4e0c1d'); g.fillStyle = velvet; g.beginPath(); g.moveTo(x - 430, y - 60); g.bezierCurveTo(x - 200, y - 150, x + 200, y - 150, x + 430, y - 60); g.bezierCurveTo(x + 400, y + 30, x + 420, y + 110, x + 450, y + 190); g.bezierCurveTo(x + 200, y + 225, x - 200, y + 225, x - 450, y + 190); g.bezierCurveTo(x - 420, y + 110, x - 400, y + 30, x - 430, y - 60); g.fill(); g.strokeStyle = '#d7a23c'; g.lineWidth = 9; g.stroke();
  for (const [a, b, s] of [[-430, -60, -1], [430, -60, 1], [-450, 190, -1], [450, 190, 1]] as const) { oval(g, x + a, y + b, 17, 17, '#e0b04a'); for (let i = 0; i < 7; i++) line(g, 4, i % 2 ? '#d7a23c' : '#b07f22', x + a + s * 8, y + b + 8, x + a + s * (18 + i * 4), y + b + 64 - i * 3); }
  const dent = g.createRadialGradient(x, y + 24, 8, x, y + 20, 150); dent.addColorStop(0, 'rgba(50,4,16,.7)'); dent.addColorStop(1, 'rgba(50,4,16,0)'); oval(g, x, y + 20, 150, 62, dent);
  g.save(); g.translate(x, y + 22); oval(g, 2, 7, 13, 5, 'rgba(20,0,6,.55)'); THINGS[day]?.(g); g.restore(); g.restore();
}
