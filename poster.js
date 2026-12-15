// A two-colour fight bill. Plates are painted once per viewport, with the
// animated fighters between the background and a dry-brushed bottom edge.
const Poster = (() => {
    const ink = '#171820',
        stock = '#fff1cc';
    function polygon(g, color, coords) {
        g.fillStyle = color;
        g.beginPath();
        for (let i = 0; i < coords.length; i += 2) g.lineTo(coords[i], coords[i + 1]);
        g.closePath();
        g.fill();
    }
    function fleck(g, random, x, y, r, color, stretch = 1) {
        g.fillStyle = color;
        g.beginPath();
        g.ellipse(x, y, r * stretch, r * (0.35 + 0.63 * random()), -0.45 + random() * 0.4, 0, Math.PI * 2);
        g.fill();
    }
    // A small unfiltered repeat gives flat colours the same paper tooth.
    function grain() {
        const c = document.createElement('canvas'),
            random = Circuit.random(1593);
        c.width = c.height = 240;
        const g = c.getContext('2d'),
            image = g.createImageData(240, 240);
        for (let i = 0; i < image.data.length; i += 4) {
            const n = random();
            image.data[i] = n > 0.49 ? 255 : 32;
            image.data[i + 1] = n > 0.49 ? 241 : 21;
            image.data[i + 2] = n > 0.49 ? 205 : 32;
            image.data[i + 3] = Math.round(28 * Math.abs(n - 0.49));
        }
        g.putImageData(image, 0, 0);
        for (let i = 0; i < 310; i++)
            fleck(
                g,
                random,
                240 * random(),
                240 * random(),
                random() * 0.88,
                random() > 0.5 ? '#ffefc430' : '#1c132036',
                1 + random()
            );
        document.documentElement.style.setProperty('--fibre', 'url(' + c.toDataURL() + ')');
    }
    grain();

    function side(g, w, h, side, top, mobile) {
        const random = Circuit.random(4771 + side);
        const [base, dark, bright] = side
            ? ['#ec4630', '#a01f2e', '#ff8352']
            : ['#2aa6ac', '#12607c', '#7be2cd'];
        g.save();
        if (side) {
            g.translate(w, 0);
            g.scale(-1, 1);
        }
        const focus = 0.51 * w,
            y0 = h * (mobile ? 0.335 : 0.36);
        g.fillStyle = base;
        g.fillRect(0, 0, w, h);
        // Fans of colour, broken by the occasional hairline at the opposite edge.
        for (let i = 0; i < 48; i++) {
            const left = i % 3 === 1;
            const x = left ? 0 : random() * 0.55 * w,
                y = left ? random() * top : i % 2 ? 0 : top;
            const m = 0.22 + random() * 0.69,
                wide = 2 + random() ** 3 * w * 0.055;
            g.globalAlpha = i % 3 === 0 ? 0.19 : 0.33;
            polygon(g, i % 2 ? dark : bright, [
                x,
                y,
                focus + (x - focus) * m,
                y0 + (y - y0) * m,
                x + (left ? 0 : wide),
                y + (left ? wide : 0),
            ]);
        }
        const u = Math.max(0.75, Math.min(1.65, w / 1300, h / 690));
        // Coarse half-tone bands that dissolve toward the middle of the paper.
        const grid = (mobile ? 6 : 8) * u;
        g.fillStyle = dark;
        g.globalAlpha = 0.46;
        g.beginPath();
        for (let row = 0; row * grid < top; row++) {
            const y = grid * row;
            for (let x = ((row % 2) * grid) / 2; x < 0.62 * w; x += grid) {
                const strength = Math.max(
                    0,
                    Math.min(1, 1.4 - (x / w) * 3.6 - (y / top) * 1.1, 1.3 - y / top)
                );
                const field = Math.max(
                    strength,
                    Math.min(0.89, (x / w - 0.4) * 8 + (0.18 - y / top) * 0.86),
                    (y / top - 0.76) * 3.1
                );
                const r = grid * Math.min(0.47, 0.47 * field);
                if (r < 0.35) continue;
                g.moveTo(x + r, y);
                g.arc(x, y, r, 0, Math.PI * 2);
            }
        }
        g.fill();

        for (let j = 0; j < 2; j++) {
            const x = 0.04 + random() * 0.04,
                y = 0.2 + 0.36 * j;
            for (let i = 0; i < 142; i++) {
                const size = (0.48 + random() ** 5 * 6) * u;
                const dx = (random() + random() - 1) * 0.18;
                g.globalAlpha = 0.38 + random() * 0.42;
                fleck(
                    g,
                    random,
                    (x + dx) * w,
                    (y - dx * 1.9 + 0.14 * (random() - 0.5)) * top,
                    size,
                    i % 8 ? dark : stock,
                    1 + random()
                );
            }
        }
        for (let j = 0; j < 56; j++) {
            const x = random() * w * 0.15,
                y = random() * top;
            const n = random() * 0.27;
            g.globalAlpha = 0.2 + random() * 0.65;
            polygon(g, j % 4 ? dark : stock, [
                x,
                y,
                x + (focus - x) * n,
                y + (y0 - y) * n,
                x,
                y + (0.6 + random() ** 2 * 4) * u,
            ]);
        }
        // Thin lines of white ink pulled out from the point of impact.
        for (let j = 0; j < 46; j++) {
            const x = (0.37 + random() * 0.21) * w,
                y = random() > 0.5 ? 0 : top;
            const n = 0.08 + random() ** 2 * 0.78;
            g.globalAlpha = 0.4 + random() * 0.5;
            polygon(g, j % 4 === 0 ? stock : dark, [
                x,
                y,
                x + (focus - x) * n,
                y + (y0 - y) * n,
                x + (0.37 + random() ** 4 * 6) * u,
                y,
            ]);
        }
        g.restore();
    }
    function paint(g, w, h, pixel) {
        const mobile = w < 720 && h > w;
        const top = h * (mobile ? 0.526 : 0.665);
        const random = Circuit.random(803);
        const split = (y) => w * (0.5 + (0.5 - y / top) * (mobile ? 0.082 : 0.105));
        const seam = [];
        for (let y = 0; y <= top + 12; y += 4) seam.push(split(y) + random() * 5, y);
        side(g, w, h, 0, top, mobile);
        g.save();
        g.beginPath();
        g.moveTo(w, 0);
        for (let i = 0; i < seam.length; i += 2) g.lineTo(seam[i], seam[i + 1]);
        g.lineTo(w, h);
        g.clip();
        side(g, w, h, 1, top, mobile);
        g.restore();

        const u = Math.min(w / 1100, h / 650);
        // Tear through the two printed sheets.
        for (const [dx, fat, col] of [
            [2, 17, ink],
            [-4, 11, stock],
        ]) {
            const edge = [],
                other = [];
            for (let i = 0; i < seam.length; i += 2) {
                const a = seam[i] + dx * u,
                    b = seam[i + 1];
                edge.push(a - u * (fat + random() * 7), b);
                other.unshift(a + u * (fat + random() ** 5 * 15), b);
            }
            polygon(g, col, edge.concat(other));
        }
        for (let i = 0; i < 120; i++) {
            const y = random() * top;
            fleck(
                g,
                random,
                split(y) + (random() - 0.5) * w * 0.09,
                y,
                (0.5 + random() ** 5 * 4) * u,
                i % 4 ? ink : stock,
                1.4
            );
        }
        // Foreground is cropped to the actual printed edge.
        const front = document.createElement('canvas');
        front.width = g.canvas.width;
        front.height = g.canvas.height;
        const c = front.getContext('2d');
        c.scale(pixel, pixel);
        const edge = (x) =>
            top + Math.sin(Math.PI * (x / w)) * h * 0.025 - Math.cos((x / w) * 5 + 0.3) * h * 0.009;
        const pts = [-1, h];
        for (let x = -1; x <= w + 4; x += 2.5) pts.push(x, edge(x) - random() * 2.8 * u);
        polygon(c, ink, pts.concat([w + 4, h]));
        for (let i = 0; i < 920; i++) {
            const x = random() * w,
                y = edge(x);
            const l = (3 + Math.pow(random(), 3) * 150) * u;
            const thick = (0.3 + random() ** 3 * 8) * u,
                dy = h * 0.043 * random() ** 2;
            const dir = x < w / 2 ? -1 : 1;
            polygon(c, ink, [x, y + 3, x + l * dir, y - dy, x + dir * l * 0.22, y - thick]);
        }
        for (let i = 0; i < 1700; i++) {
            const x = random() * w,
                y = edge(x) - h * (random() ** 3 * 0.101 - 0.005);
            fleck(c, random, x, y, (0.5 + random() ** 7 * 5) * u, i % 18 ? ink : stock, 1 + random());
        }
        for (let i = 0; i < 90; i++) {
            const x = random() * w,
                y = edge(x) + random() * h * 0.028;
            const dx = (random() ** 3 * 50 + 4) * u;
            polygon(c, x < w * 0.5 ? '#27b5bd9a' : '#ff523eac', [
                x,
                y,
                x + dx,
                y - (1 + dx * 0.21),
                x + dx * 0.3,
                y + 0.8 * u,
            ]);
        }
        return front;
    }
    return { paint };
})();
