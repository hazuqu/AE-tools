ae.videoInput();
const p = ae.params({
  threshold: { num: 'threshold', default: 80, min: 0, max: 255 },
  cell: { num: 'size', default: 25, min: 8, max: 100 },
});

let font;
let small;

function preload() {
  font = loadFont('https://cdn.jsdelivr.net/fontsource/fonts/press-start-2p@latest/latin-400-normal.ttf');
}

function setup() {
  createCanvas(1920, 1080);
  textFont(font);
  textAlign(CENTER, CENTER);
}

function draw() {
  const w = max(4, round(p.cell));
  const cols = ceil(width / w), rows = ceil(height / w);
  if (!small || small.width !== cols || small.height !== rows) {
    small = createGraphics(cols, rows);
    small.pixelDensity(1);
  }
  small.clear();
  small.image(ae.video, 0, 0, cols, rows);
  small.loadPixels();

  const bomb = (x, y) => {
    if (x < 0 || y < 0 || x >= cols || y >= rows) return false;
    const i = (x + y * cols) * 4;
    return (small.pixels[i] + small.pixels[i + 1] + small.pixels[i + 2]) / 3 > p.threshold;
  };

  const colors = ['#000000', 'blue', 'green', 'red', 'navy', 'brown', 'darkcyan', 'black', 'gray'];
  background(255);
  textSize(w * 0.6);
  const s = w / 25;
  const ol = 2 * s, ol2 = 4 * s;
  noStroke();
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      const px = x * w, py = y * w;
      fill('#909090');
      rect(px, py, w, w);
      fill('#C0C0C0');
      rect(px + ol, py + ol, w - ol * 2, w - ol * 2);
      if (bomb(x, y)) {
        fill('#646464');
        rect(px, py, w, w);
        fill('#FFF');
        triangle(px, py, px + w, py, px, py + w);
        fill('#BFBCBD');
        rect(px + ol2, py + ol2, w - ol2 * 2, w - ol2 * 2);
        continue;
      }
      let n = 0;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if ((i || j) && bomb(x + i, y + j)) n++;
      if (n > 0) {
        fill(colors[n]);
        text(n, px + w / 2, py + w / 2);
      }
    }
  }
}
