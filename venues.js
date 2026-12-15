// The five circuit backdrops after Neon Heights. Painted once per viewport.
// Landmarks use the arena's unit scale; horizons and side framing follow the viewport.
(() => {
    'use strict';

    function paint(g, level, w, h, top, u, rand, palette) {
        const [night] = palette;
        const ink = '#110e2c',
            tau = 2 * Math.PI;
        const W = w / u,
            H = top / u,
            C = W / 2;
        const box = (c, x, y, width, height) => {
            g.fillStyle = c;
            g.fillRect(x, y, width, height);
        };
        function gradient(x1, y1, x2, y2, colors) {
            const a = g.createLinearGradient(x1, y1, x2, y2);
            colors.forEach((color, i) => a.addColorStop(i / (colors.length - 1), color));
            return a;
        }
        const down = (y1, y2, ...colors) => gradient(0, y1, 0, y2, colors);
        const across = (x1, x2, ...colors) => gradient(x1, 0, x2, 0, colors);

        function path(points) {
            g.beginPath();
            for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
        }
        function poly(c, ...points) {
            path(points);
            g.closePath();
            g.fillStyle = c;
            g.fill();
        }
        function line(c, width, ...points) {
            path(points);
            g.lineWidth = width;
            g.strokeStyle = c;
            g.stroke();
        }
        function oval(c, x, y, rx, ry = rx, edge = 0) {
            g.beginPath();
            g.ellipse(x, y, rx, ry, 0, 0, tau);
            if (edge) {
                g.strokeStyle = c;
                g.lineWidth = edge;
                g.stroke();
            } else {
                g.fillStyle = c;
                g.fill();
            }
        }
        function glow(c, x, y, r, alpha) {
            const a = g.createRadialGradient(x, y, 0, x, y, r);
            a.addColorStop(0, c);
            a.addColorStop(1, c + '00');
            g.save();
            g.globalAlpha *= alpha;
            box(a, x - r, y - r, 2 * r, 2 * r);
            g.restore();
        }
        function local(x, y, fn, angle = 0, scale = 1) {
            g.save();
            g.translate(x, y);
            g.rotate(angle);
            g.scale(scale, scale);
            fn();
            g.restore();
        }
        function sides(fn) {
            for (const dir of [1, -1]) {
                g.save();
                if (dir === -1) {
                    g.translate(W, 0);
                    g.scale(-1, 1);
                }
                fn(dir);
                g.restore();
            }
        }
        function girders(x1, y1, x2, y2, c, depth) {
            const d = Math.hypot(x2 - x1, y2 - y1);
            local(
                x1,
                y1,
                () => {
                    box(c, 0, 0, d, 4);
                    box(c, 0, depth, d, 4);
                    for (let x = 0; x < d - depth; x += depth * 2) {
                        line(c, 3.1, x, 1, x + depth, depth, x + 2 * depth, 1);
                    }
                },
                Math.atan2(y2 - y1, x2 - x1)
            );
        }
        function cable(c, width, x, y, endX, endY, sag) {
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo((x + endX) / 2, Math.max(y, endY) + sag, endX, endY);
            g.strokeStyle = c;
            g.lineWidth = width;
            g.stroke();
        }
        function lightning(c, x, y, endX, endY, strength) {
            const points = [x, y];
            for (let j = 1; j < 10; j++) {
                points.push(
                    x + ((endX - x) * j) / 10 + (rand() - 0.5) * strength * 15,
                    y + ((endY - y) * j) / 10
                );
            }
            points.push(endX, endY);
            line(c + '23', strength * 6, ...points);
            line(c, strength * 1.6, ...points);
            line('#fff9e4', strength * 0.64, ...points);
            line(
                c,
                strength * 0.54,
                ...points.slice(8, 10),
                points[8] - 20,
                points[9] + 13,
                points[8] - 14,
                points[9] + 22,
                points[8] - 43,
                points[9] + 62
            );
        }
        function hills(baseY, jag, color, edge) {
            const ridge = [];
            for (let x = -50; x < W + 80; x += 33 + rand() * 34) {
                ridge.push(x, baseY - (Math.sin(x / 110) * 0.31 + rand()) * jag);
            }
            poly(color, -60, H, ...ridge, W + 100, H);
            if (edge) line(edge, 2, ...ridge);
        }

        function spillway() {
            const waterline = H * 0.83;
            const center = H * 0.59;
            glow('#12fbbd', C, center, 485, 0.84);
            hills(H * 0.57, 52, '#18597b91');
            for (let x = -50; x < W; x += 50 + rand() * 62) {
                const y = H * (0.38 + rand() * 0.27);
                box('#153558a8', x, y, 52, H - y);
                box('#144160bb', x + 7, y - 16, 37, 21);
                for (let j = 0; j < 4; j++) box('#72ffed8c', x + j * 10 + 4, y + 11, 7, 4);
                if (rand() > 0.57) {
                    box('#17345a', x + 20, y - 96, 11, 96);
                    box('#fc5d8d', x + 21, y - 98, 8, 5);
                }
            }
            sides((dir) => {
                const x = W * 0.257,
                    y = H * (dir === 1 ? 0.31 : 0.235);
                local(x, y, () => {
                    const steel = '#143251';
                    girders(0, 0, 0, H, steel, 26);
                    girders(-114, 0, 157, 0, steel, 16);
                    line(steel, 4, -112, 0, -4, -56, 154, 0);
                    box(steel, -37, -12, 39, 23);
                    box(steel, -110, -5, 34, 27);
                    box('#86c8c7aa', -33, -7, 27, 10);
                    line(steel, 2, 126, 6, 126, 69, 120, 75, 132, 76, 126, 66);
                    glow('#ff577c', -4, -56, 12, 1);
                    oval('#ffacc9', -4, -56, 2.9);
                });
            });
            box('#1a4a68', 0, center - 8, W, H);
            box('#18304f', 0, center, W, H);
            girders(0, center - 28, W, center - 28, '#153456', 19);
            // A circular sluice, sodium lamps and a fluorescent waterfall.
            local(C, center, () => {
                oval('#164a66', 0, 0, 186);
                oval('#173253', 0, 0, 177);
                oval('#178e8d', 0, 0, 155, 155, 11);
                oval('#52f8c0', 0, 0, 150, 150, 4);
                for (let i = 0; i < 24; i++)
                    local(
                        0,
                        0,
                        () => {
                            box(i % 3 ? '#2d6280' : '#aeed83', -5, -173, 10, 13);
                        },
                        (i * tau) / 24
                    );
                oval('#0c1935', 0, 0, 136);
                oval('#218a88', 0, 0, 118);
                for (let i = -4; i <= 4; i++) {
                    const length = Math.sqrt(125 ** 2 - (i * 25) ** 2);
                    box('#102840', i * 25 - 4, -length, 9, 2 * length);
                    box('#4fd3b7', i * 25 + 5, -length, 2, length);
                }
                box('#102840', -128, -54, 256, 12);
                box(down(-29, 140, '#9feb6f', '#26eb9a', '#039691'), -101, -29, 202, H);
                // Broken edges to the spill, vents running down the retaining wall.
                for (const dir of [1, -1]) {
                    g.save();
                    g.scale(dir, 1);
                    for (let j = 0; j < 5; j++) {
                        box('#102039', 225 + j * 18, 15, 9, 47);
                        box('#254966', 226 + j * 18, 15, 1, 47);
                    }
                    line('#6bedd59e', 3, 106, -22, 106, 38, 112, 61, 113, 112);
                    g.restore();
                }
                for (let i = 0; i < 23; i++) {
                    const x = rand() * 198 - 99;
                    box('#d5ff9f5c', x, -29, 2 + rand() * 7, 55 + 92 * rand());
                }
                glow('#8afc6b', 0, 0, 197, 0.39);
            });
            box(down(waterline, H, '#38eb9a', '#057480'), 0, waterline, W, H - waterline);
            for (let i = 0; i < 150; i++) {
                box('#ceff9f88', rand() * W, waterline + rand() * (H - waterline), 5 + rand() * 37, 2);
            }
            sides((dir) => {
                const y = H * (dir === 1 ? 0.34 : 0.28);
                const pipe = across(18, 143, '#14203c', '#35566e', '#222745', '#0e1835');
                box(pipe, 27, -2, 107, y + 9);
                for (const dy of [y - 55, y - 145, y - 229]) {
                    box('#11203d', 16, dy, 131, 24);
                    box('#397186', 18, dy + 2, 129, 5);
                    for (let ix = 28; ix < 140; ix += 21) oval('#648687', ix, dy + 14, 3);
                }
                box(ink, 11, y - 15, 141, 29);
                for (let i = 0; i < 6; i++) {
                    poly(
                        '#a6c64e',
                        11 + 23 * i,
                        y + 4,
                        23 + 23 * i,
                        y - 12,
                        34 + 23 * i,
                        y - 12,
                        22 + 23 * i,
                        y + 4
                    );
                }
                oval('#142036', 81, y + 14, 71, 21);
                oval('#65d358', 81, y + 14, 59, 13, 4);
                box(down(y, waterline, '#a8ed55', '#48ac58', '#1ee297'), 45, y + 14, 72, waterline - y);
                for (let i = 0; i < 13; i++) {
                    const x = 28 + 8 * i;
                    const l = 24 + rand() * (waterline - y - 96);
                    box(i % 3 === 0 ? '#c5ff66' : '#6fdd50', x, y + 13, 3, l);
                    oval('#baff43', x + 1, y + 29 + l, 2.7, 5);
                }
                glow('#7cf436', 81, y + 57, 136, 0.47);
                cable('#0f1836', 5, 130, -17, W * 0.31, -10, 146);
                cable('#101a36', 2, 127, -22, W * 0.37, -43, 193);
                for (let i = 0; i < 29; i++) {
                    const x = rand() * W * 0.38;
                    const a = rand() * 57 - 31;
                    const y = waterline - 17 - rand() * 72;
                    poly('#0b3043', x - 5, waterline, x + a, y, x + 4, waterline);
                }
            });
        }

        function foundry() {
            const vent = H * 0.385;
            glow('#ffbe43', C, vent, 399, 0.86);
            // Nested plumes with a rim of reflected fire.
            for (let i = 0; i < 43; i++) {
                const t = 1 - i / 43;
                const x = C + (rand() - 0.42) * (77 + t * 315);
                const y = vent - t * (vent + 41);
                const r = 28 + t * 80 + rand() * 27;
                oval(t > 0.4 ? '#8a2952' : '#e34538', x, y + 5, r, r * 0.63);
                oval(t > 0.4 ? '#481a3e' : '#7f2542', x, y, r, r * 0.63);
            }
            hills(H * 0.71, 77, '#842242a8');
            hills(H * 0.79, 59, '#661b3f');
            box('#361534', C - 49, vent + 3, 98, H - vent);
            sides(() => {
                const points = [
                    C,
                    vent,
                    C - 58,
                    vent,
                    C - 104,
                    vent + 19,
                    C - 138,
                    vent + 58,
                    C - 177,
                    vent + 76,
                    C - 276,
                    vent + 158,
                    C - 338,
                    vent + 174,
                    0,
                    H,
                    C + 1,
                    H,
                ];
                poly(down(vent, H, '#321835', '#571b3d', '#241635'), ...points);
                line('#fd7137', 5, ...points.slice(2, 16));
                for (let j = 0; j < 5; j++) {
                    let x = C - 29 - j * 7,
                        y = vent + 5;
                    const stream = [x, y];
                    for (let i = 0; i < 9; i++) {
                        x -= rand() * (12 + 8 * j);
                        y += 9 + rand() * 24;
                        stream.push(x, y);
                    }
                    line('#d6412e', 12 - j, ...stream);
                    line('#ffb931', 5 - j * 0.8, ...stream);
                }
            });
            glow('#ff7927', C, vent - 22, 133, 0.97);
            for (let i = 0; i < 88; i++) {
                const x = C + (rand() - 0.5) * 361;
                const y = vent - 13 - rand() * 111 + Math.abs(x - C) * 0.46;
                line(
                    i % 3 ? '#ff9637' : '#ffe58c',
                    1 + rand() * 3,
                    x,
                    y,
                    x + (x - C) * 0.09,
                    y - rand() * 14
                );
            }
            oval('#ff7949', C, vent + 5, 67, 15);
            oval('#ffe47c', C, vent + 1, 59, 9);
            hills(H * 0.89, 31, '#2c163b', '#ac3b3c');
            sides((dir) => {
                const steel = '#28132e';
                for (let j = 0; j < 4; j++) {
                    const x = W * (0.06 + 0.082 * j);
                    const y = H * (0.38 + rand() * 0.19);
                    poly(steel, x - 19, H, x - 10, y, x + 10, y, x + 24, H);
                    box('#541c35', x - 15, y, 30, 10);
                    oval('#fd6926', x, y, 15, 4);
                    glow('#ff5b20', x, y, 35, 0.9);
                }
                girders(-26, H * 0.2, W * 0.285, -19, '#2a1531', 32);
                girders(-15, H * 0.62, W * 0.39, H * 0.62, steel, 18);
                girders(0.211 * W, H * 0.61, 0.211 * W, H, steel, 31);
                const hook = H * (dir === 1 ? 0.37 : 0.285);
                // Ore ladles suspended on chain links.
                local(88, hook, () => {
                    for (let y = -hook; y <= 0; y += 16) {
                        oval(ink, 0, y, Math.round(y / 16) % 2 ? 3 : 8, 12, 5);
                    }
                    line(ink, 8, -54, 41, 0, 0, 54, 41);
                    poly(steel, -63, 35, 63, 35, 48, 109, -48, 109);
                    oval('#b63d31', 0, 37, 64, 18);
                    oval('#ffbc51', 0, 37, 62, 11);
                    for (let i = -2; i <= 2; i++) box('#853934', i * 18 - 4, 63, 7, 31);
                    line('#ff8827', 8, 24, 36, 24, 59, 29, 65, 29, 137);
                    line('#ffd96f', 3, 25, 36, 25, 57, 28, 65, 28, 89);
                    box('#ce5534', -54, 99, 108, 8);
                    for (let k = -2; k <= 2; k++) oval('#ff9261', 18 * k, 103, 2);
                    oval('#ffbd5f', 28, 154, 3, 6);
                    oval('#ff8e36', 28, 192, 2, 4);
                    glow('#fc641b', 0, 41, 109, 0.64);
                });
            });
        }

        function laboratory() {
            const y = H * 0.526;
            box(down(0, H, '#0d154198', '#192c70ac', '#081532c0'), 0, 0, W, H);
            for (let i = -16; i <= 16; i++) {
                line('#245190', 2, C + i * 100, 0, C + i * 63, y - 84, C + i * 63, H);
            }
            for (let i = 0; i < 8; i++) {
                box('#79a0ee38', 0, y + i * 33, W, 2);
                for (let j = 0; j < 16; j++) {
                    box('#97dcff75', W * rand(), y + i * 33 - 8, 4 + rand() * 24, 3);
                }
            }
            sides(() => {
                // Observation decks and suspended specimen cylinders.
                poly('#11173c', 0, 0, W * 0.46, 0, W * 0.37, H * 0.19, W * 0.2, H * 0.19, 0, H * 0.35);
                line('#6584f6', 5, 0, H * 0.35, W * 0.2, H * 0.19, W * 0.37, H * 0.19, W * 0.46, 0);
                for (let i = 0; i < 9; i++) {
                    const x = W * (0.11 + i * 0.026);
                    poly('#65caf9ba', x, H * 0.083, x + 13, H * 0.083, x - 3, H * 0.147, x - 20, H * 0.147);
                }
                for (const [x, height, radius] of [
                    [W * 0.29, 0.38, 41],
                    [W * 0.185, 0.3, 57],
                    [W * 0.051, 0.212, 79],
                ]) {
                    const top = H * height;
                    const c = radius === 57 ? '#de50cd' : '#169bef';
                    box(
                        across(x - radius, x + radius, '#1e2251', c, '#1663a3', '#19194c'),
                        x - radius,
                        top,
                        radius * 2,
                        H
                    );
                    box('#0e153b', x - radius * 1.06, top - 17, radius * 2.12, 33);
                    box(c, x - radius, top - 9, radius * 2, 6);
                    oval('#35b8f0', x, top + 16, radius, 11);
                    oval('#144e89', x, top + 11, radius, 11);
                    glow(c, x, top + 85, radius * 1.6, 0.65);
                    const sy = top + radius * 1.41;
                    local(
                        x,
                        sy,
                        () => {
                            const shade = '#142548';
                            g.globalAlpha *= 0.92;
                            oval(shade, 0, 6, 26, 35);
                            oval(shade, 1, -24, 31, 28);
                            poly(shade, -22, -27, -34, -59, -6, -38, 21, -27, 34, -59, 6, -38);
                            poly(shade, 8, -17, 29, -24, 44, -18, 40, -8, 21, -6);
                            poly(shade, -15, 13, -32, -4, -44, 9, -38, 20, -21, 12);
                            oval(shade, -15, 27, 16, 19);
                            oval(shade, 20, 24, 13, 16);
                            g.beginPath();
                            g.moveTo(-19, 32);
                            g.bezierCurveTo(-27, 54, 16, 86, 28, 49);
                            g.strokeStyle = shade;
                            g.lineWidth = 8;
                            g.stroke();
                            line('#6affff', 4.2, 5, -29, 22, -25);
                            glow('#6affff', 10, -28, 18, 0.5);
                        },
                        0.11,
                        radius / 60
                    );
                    for (let j = 0; j < 16; j++) {
                        oval(
                            '#d7ffff85',
                            x + (rand() - 0.5) * radius * 1.67,
                            top + 19 + rand() * 170,
                            rand() * 5,
                            rand() * 5,
                            1
                        );
                    }
                    box('#c4fffd7a', x - radius * 0.73, top + 31, 4, H);
                    box('#bcfaff38', x - radius * 0.62, top + 34, 11, H);
                    box('#55f8ff87', x + radius * 0.81, top + 25, 3, H);
                }
                cable('#141c40', 9, 0, 3, W * 0.28, -39, 138);
                cable('#19193e', 3, 0, -11, W * 0.34, -11, 186);
            });
            // A three-ring accelerator with a captive arc.
            local(C, y, () => {
                oval('#15194e', 0, 0, 188);
                oval('#667bce', 0, 0, 178, 178, 6);
                oval('#1c4f8b', 0, 0, 152);
                oval('#0f1743', 0, 0, 142);
                for (let i = 0; i < 48; i++)
                    local(
                        0,
                        0,
                        () => {
                            box(i % 3 ? '#3967a6' : '#64e2fb', -5, -171, 10, 16);
                            box('#8c94ff', -1, -140, 2, 7);
                        },
                        (i * tau) / 48
                    );
                oval('#1facf9', 0, 0, 128, 128, 6);
                oval('#8ffffa', 0, 0, 121, 121, 2);
                for (let i = 0; i < 6; i++)
                    local(
                        0,
                        0,
                        () => {
                            lightning('#83ccff', 0, -117, 0, -24, 1.46);
                        },
                        (i * tau) / 6
                    );
                glow('#146bfd', 0, 0, 153, 0.79);
                glow('#92feff', 0, 0, 83, 0.95);
                oval('#d5ffff', 0, 0, 28);
                for (let i = 1; i < 4; i++)
                    local(
                        0,
                        0,
                        () => {
                            oval('#8aeaffbb', 0, 0, 103, 32, 2);
                        },
                        (i * tau) / 3
                    );
            });
        }

        function blacklight() {
            const y = H * 0.534;
            box(down(0, H, '#090929af', '#310b5994', '#2a073c9d'), 0, 0, W, H);
            // Pixel equalizer, tightly cropped at both far ends of the stage.
            for (let i = -42; i <= 42; i++) {
                const x = C + 23 * i;
                const bars = Math.floor(5 + 8 * Math.abs(Math.cos(i / 7)) + 8 * rand());
                for (let j = 0; j < bars; j++) {
                    box(
                        j > 16 ? '#45ecfa91' : j > 8 ? '#db5bf8b0' : '#842de5ab',
                        x - 9,
                        H * 0.9 - j * 10,
                        18,
                        7
                    );
                }
            }
            sides((dir) => {
                const c = dir === 1 ? '#67dffa' : '#ff27af';
                girders(-13, H * 0.29, W * 0.42, -23, ink, 32);
                girders(W * 0.165, H * 0.205, W * 0.165, H * 0.715, '#1e123e', 29);
                for (let i = 0; i < 5; i++) {
                    const x = W * (0.082 + i * 0.059);
                    const y = H * (0.34 - i * 0.043);
                    const end = W * (0.46 + 0.25 * Math.cos(i * 7.42));
                    const beam = down(y, H * 0.88, c + '70', c + '00');
                    poly(beam, x - 11, y, x + 11, y, end + 82, H, end - 83, H);
                    oval(ink, x, y - 10, 22, 23);
                    glow(c, x, y, 54, 0.82);
                    oval('#feecff', x, y, 13, 7);
                }
                for (let i = 0; i < 3; i++) {
                    line(c + '18', 12, 0, H * (0.69 + i * 0.06), W * (0.87 - 0.15 * i), 0);
                    line(c + '98', 1.7, 0, H * (0.69 + i * 0.06), W * (0.87 - 0.15 * i), 0);
                }
                // Triple-stacked speaker banks in matching neon surrounds.
                local(
                    56,
                    y,
                    () => {
                        box(ink, -85, -128, 170, 543);
                        box('#381a5d', -73, -116, 146, 543);
                        for (let i = 0; i < 3; i++) {
                            const v = i * 154 - 34;
                            oval('#170f2f', 0, v, 68);
                            oval(c, 0, v, 61, 61, 3);
                            oval('#351952', 0, v, 51);
                            oval('#170f2f', 0, v, 39);
                            oval('#412573', 0, v, 28);
                            oval(c, 0, v, 23, 23, 1.7);
                            glow(c, -12, v - 8, 32, 0.39);
                        }
                    },
                    -0.14
                );
            });
            local(C, y, () => {
                glow('#fc1ac8', 0, 0, 272, 0.67);
                g.lineJoin = 'round';
                // Oversized neon mascot mounted behind the DJ.
                const mask = [
                    -120, -54, -157, -133, -76, -105, -44, -83, 44, -83, 76, -105, 157, -133, 120, -54, 125,
                    38, 69, 106, 0, 126, -69, 106, -125, 38, -120, -54,
                ];
                poly('#250e4a', ...mask);
                line('#0c0733', 27, ...mask);
                line('#ff2ad0', 14, ...mask);
                line('#ffcbfc', 3.6, ...mask);
                for (const dir of [1, -1]) {
                    g.save();
                    g.scale(dir, 1);
                    line('#221041', 22, 31, 13, 92, -10);
                    line('#78ffff', 13, 31, 13, 92, -10);
                    line('#ff42c4', 7, 124, -31, 148, -42, 142, 43, 127, 37);
                    line('#78f9ff', 9, 149, 14, 168, 12, 168, -19, 151, -19);
                    glow('#67f5ff', 73, 0, 76, 0.52);
                    g.restore();
                }
                line('#ff8aed', 6, -56, 41, -34, 71, -19, 49, 0, 73, 19, 49, 34, 71, 56, 41);
            });
        }

        function crown(x, y, size, color) {
            local(
                x,
                y,
                () => {
                    const shape = [
                        -101, -47, -52, -14, 0, -77, 52, -14, 101, -47, 82, 33, -82, 33, -101, -47,
                    ];
                    poly('#66213d', ...shape);
                    line(color, 11, ...shape);
                    line(color, 9, -82, 57, 82, 57);
                    poly(color, -16, 0, 0, -20, 16, 0, 0, 20);
                },
                0,
                size
            );
        }

        function tower() {
            const y = H * 0.46;
            const ember = '#ffab3b';
            // Storm clouds and lightning behind a silhouetted royal citadel.
            glow('#c82741', C, y, 434, 0.71);
            sides(() => {
                for (let i = 0; i < 48; i++) {
                    const x = rand() * W * 0.48;
                    const sy = (1 - (x / W) * 1.74) * H * 0.27 * rand();
                    const r = 36 + rand() * 140;
                    oval('#8e234f', x, sy + 5, r, r * 0.49);
                    oval(i % 2 ? '#290e35' : '#3d103d', x, sy, r, r * 0.49);
                }
                lightning('#ff8662', C - 139, 0, C - 294, y + 71, 4);
                lightning('#ef6b97', W * 0.173, 0, W * 0.128, y + 43, 2.7);
            });
            const radius = Math.min(141, H * 0.317);
            local(C, y, () => {
                glow('#ff6a22', 0, 0, radius * 1.63, 0.88);
                oval('#ff7739', 0, 0, radius + 7);
                oval('#ffcd61', 0, 0, radius + 3);
                oval(down(-radius, radius, '#2a0f37', '#a32b44'), 0, 0, radius);
                for (let i = 0; i < 36; i++)
                    local(
                        0,
                        0,
                        () => {
                            poly(
                                '#ffde8588',
                                -4,
                                -radius - 14,
                                0,
                                -radius - (i % 3 ? 22 : 41),
                                4,
                                -radius - 14
                            );
                        },
                        (i * tau) / 36
                    );
                crown(0, -7, 0.96, '#ffca67');
            });
            hills(H * 0.84, 64, '#521637');
            sides(() => {
                for (let i = 0; i < 7; i++) {
                    const x = W * (0.063 + 0.051 * i);
                    const base = H * (0.51 + rand() * 0.19);
                    const width = i % 2 ? 24 : 36;
                    const tip = base - width * 3.7;
                    box('#271231', x - width, base, 2 * width, H);
                    box('#3f163d', x - width, base, width, H);
                    poly('#24112d', x - width * 1.16, base, x, tip, x + width * 1.16, base);
                    line('#ed5638', 2, x, tip, x + width * 1.16, base, x + width, base, x + width, H);
                    line('#2b0d2e', 2, x, tip, x, tip - 29);
                    poly('#ed2850', x, tip - 23, x - 41, tip - 31, x - 33, tip - 19, x, tip - 9);
                    for (let k = -1; k <= 1; k++) {
                        const xx = x + k * width * 0.52;
                        poly(
                            '#ff9e57',
                            xx - 3,
                            base + 32,
                            xx - 3,
                            base + 16,
                            xx,
                            base + 9,
                            xx + 3,
                            base + 16,
                            xx + 3,
                            base + 32
                        );
                    }
                    box('#ad3852', x - width, base, width * 2, 4);
                }
                // Pointed house banners hang at the edges of the royal box.
                box('#200e2d', 0, 0, 43, H);
                const a = W * 0.091;
                line('#2d0f29', 15, 0, H * 0.207, a + 77, H * 0.207);
                line('#da6141', 3, 0, H * 0.199, a + 77, H * 0.199);
                oval(ember, a + 77, H * 0.207, 9);
                local(a, H * 0.207, () => {
                    poly(
                        across(-56, 56, '#5a102a', '#bb153f', '#841438'),
                        -56,
                        0,
                        56,
                        0,
                        56,
                        186,
                        0,
                        242,
                        -56,
                        186
                    );
                    line('#fc9845', 3, -49, 0, -49, 182, 0, 232, 49, 182, 49, 0);
                    crown(0, 88, 0.364, '#ffcb5b');
                });
            });
        }

        g.save();
        g.scale(u, u);
        g.beginPath();
        g.rect(0, 0, W, H);
        g.clip();
        [spillway, foundry, laboratory, blacklight, tower][level - 2]();
        // Keep high-contrast color above the silhouettes of the front rows.
        box(down(H * 0.45, H, '#19112d00', night + 'bb'), 0, H * 0.45, W, H * 0.55);
        g.restore();
    }

    window.Venues = { paint };
})();
