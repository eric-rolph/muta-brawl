// Six painted city districts. World units put the soles at 502 and the back edge at 445.
// The skyline extends up and the horizon extends sideways as the camera changes shape.
(() => {
    'use strict';
    const tau = Math.PI * 2;
    let pulp;
    function paper(g, w, top, bottom) {
        // A faint two-tone paper grain shared across the six plates.
        if (!pulp) {
            pulp = document.createElement('canvas');
            pulp.width = 223;
            pulp.height = 197;
            const ctx = pulp.getContext('2d'),
                img = ctx.createImageData(223, 197);
            let seed = 21;
            for (let i = 0; i < img.data.length; i += 4) {
                seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
                img.data[i] = img.data[i + 1] = img.data[i + 2] = seed & 65536 ? 245 : 37;
                img.data[i + 3] = seed >>> 28;
            }
            ctx.putImageData(img, 0, 0);
        }
        g.fillStyle = g.createPattern(pulp, 'repeat');
        g.fillRect(0, top, w, bottom - top);
    }
    function paint(g, level, w, h, floor, u, rand) {
        const W = w / u,
            C = W / 2,
            skyline = 502 - floor / u,
            bottom = 502 + (h - floor) / u;
        const ink = '#273847',
            pearl = '#fff2cf',
            red = '#bf5645',
            sun = '#e9b04f';
        const r = (a, b) => a + rand() * (b - a),
            pick = (arr) => arr[Math.floor(rand() * arr.length)];
        g.save();
        g.translate(0, floor - 502 * u);
        g.scale(u, u);
        g.lineCap = 'round';
        g.lineJoin = 'round';
        function wash(top, end, ...colors) {
            const f = g.createLinearGradient(0, top, 0, end);
            colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
            return f;
        }
        function local(x, y, scale, fn, angle = 0) {
            g.save();
            g.translate(x, y);
            g.rotate(angle);
            if (Array.isArray(scale)) g.scale(scale[0], scale[1]);
            else g.scale(scale, scale);
            fn();
            g.restore();
        }
        function box(c, x, y, width, height, edge, l = 1) {
            g.fillStyle = c;
            g.fillRect(x, y, width, height);
            if (edge) {
                g.strokeStyle = edge;
                g.lineWidth = l;
                g.strokeRect(x, y, width, height);
            }
        }
        function poly(c, ...xy) {
            g.beginPath();
            for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
            g.closePath();
            g.fillStyle = c;
            g.fill();
        }
        function line(c, l, ...xy) {
            g.beginPath();
            for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
            g.strokeStyle = c;
            g.lineWidth = l;
            g.stroke();
        }
        function path(d, fill, edge, l = 1) {
            const p = new Path2D(d);
            if (fill) {
                g.fillStyle = fill;
                g.fill(p);
            }
            if (edge) {
                g.strokeStyle = edge;
                g.lineWidth = l;
                g.stroke(p);
            }
        }
        function oval(c, x, y, rx, ry = rx, edge, l = 1, a = 0) {
            g.beginPath();
            g.ellipse(x, y, rx, ry, a, 0, tau);
            g.fillStyle = c;
            g.fill();
            if (edge) {
                g.lineWidth = l;
                g.strokeStyle = edge;
                g.stroke();
            }
        }
        function text(c, s, x, y, size, width, face = 'Impact, Arial Black, sans-serif') {
            g.font = 'bold ' + size + 'px ' + face;
            g.fillStyle = c;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(s, x, y, width);
        }
        function wire(c, l, x, y, x1, y1, sag) {
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo((x + x1) * 0.5, (y + y1) * 0.5 + 2 * sag, x1, y1);
            g.lineWidth = l;
            g.strokeStyle = c;
            g.stroke();
        }
        // Dry brush, horizontal blade. The gap on the lower edge catches the paper.
        function brush(c, x, y, d, h = 2) {
            poly(
                c,
                x,
                y,
                x + d * 0.17,
                y - h * 0.42,
                x + d * 0.83,
                y - h * 0.33,
                x + d,
                y,
                x + d * 0.8,
                y + h * 0.23,
                x + d * 0.88,
                y + h * 0.46,
                x + d * 0.3,
                y + h * 0.21,
                x + d * 0.11,
                y + h * 0.4
            );
        }
        function grit(x, y, w, h, n, col, length = 12, size = 2.4) {
            for (let j = 0; j < n; j++) brush(pick(col), r(x, x + w), r(y, y + h), r(1, length), r(0.4, size));
        }
        function hatching(x, y, n, dx, dy, space, col) {
            for (let i = 0; i < n; i++) {
                const b = x + space * i;
                const f = r(0.46, 1);
                line(col, r(0.5, 1.5), b, y, b + dx * f, y + dy * f);
            }
        }
        function cloud(x, y, sc, white, shade, mid) {
            // A billowing bank with a lit windward rim, painted in three passes.
            local(x, y, sc, () => {
                path(
                    'M-209 2Q-191 -10 -149 -14Q-160 -28 -136 -32Q-134 -55 -101 -56Q-112 -72 -91 -81Q-95 -105 -67 -102Q-56 -119 -33 -114C-43 -145 -4 -183 30 -161Q57 -169 61 -140Q94 -138 94 -103Q120 -103 123 -77Q150 -78 150 -54Q185 -60 195 -29L238 -24L219 -19L281 -5L150 1L103 9L-38 7L-92 10Z',
                    white
                );
                path(
                    'M-175 -4L-128 -14Q-127 -34 -103 -33Q-98 -47 -78 -43Q-94 -65 -71 -75Q-83 -91 -57 -94Q-41 -95 -40 -81Q-16 -84 -16 -66C-8 -82 9 -87 24 -69Q39 -95 68 -79Q55 -100 78 -103Q82 -113 76 -126Q101 -101 81 -87Q115 -90 108 -58Q146 -51 139 -28Q160 -40 177 -19L222 -11L178 -8L205 -4L159 1L107 6L37 0L18 7L-65 6Z',
                    mid
                );
                path(
                    'M-117 -2Q-111 -25 -76 -23Q-58 -49 -37 -27Q-16 -56 14 -41Q31 -64 60 -46Q95 -53 105 -24Q136 -23 144 -10L177 -5L124 0L97 5L69 -1L-40 3Z',
                    shade
                );
                path(
                    'M-18 -112Q-6 -145 23 -129Q31 -143 48 -128Q26 -136 25 -110Q6 -122 -18 -112M-125 -40Q-113 -56 -100 -44Q-110 -48 -125 -40M-87 -66Q-92 -78 -80 -79Z',
                    mid
                );
                path(
                    'M-98 -33Q-75 -36 -67 -17Q-74 -30 -98 -33M4 -66Q24 -90 36 -67Q15 -82 4 -66M115 -34Q122 -55 141 -45Q123 -46 115 -34M-72 -85L-64 -79L-77 -76Z',
                    white
                );
                brush(white, -246, -10, 127, 4);
                brush(white, 152, -21, 98, 3);
                brush(mid, -210, 7, 133, 7);
                brush(shade, 39, 7, 165, 5);
            });
        }
        function sky(a, b, c) {
            box(wash(Math.min(-18, skyline), 360, a, b, c), 0, skyline - 1, W, 483 - skyline);
            for (let i = 0; i < 32; i++) {
                const x = r(-155, W),
                    y = r(skyline, 308);
                brush('#fffde126', x, y, r(19, 208), r(1, 5));
            }
        }
        function mountain(base, peak, low, high, interval = 18) {
            let x = -50,
                y = base,
                last = 1;
            while (x < W + 80) {
                const t = x / W,
                    oldx = x,
                    oldy = y;
                x += r(0.5, 1.65) * interval;
                last = last * 0.69 + r(-1.6, 1.6);
                y = base - peak * (0.5 + 0.24 * Math.sin(19 * t) + 0.25 * Math.sin(6 * t + 0.1) + last * 0.092);
                poly(low, oldx - 1, 453, oldx - 1, oldy, x, y, x + 1, 453);
                if (oldy < y) poly(high, oldx - 1, oldy, x, y, x + 6, y + 14, x + 1, y + 10, x - 8, y + 8);
            }
        }
        function skylineBand(y, depth, layers, tint) {
            const [wall, lit, win] = layers;
            for (let x = -60; x < W + 40;) {
                const d = r(18, 51) * depth,
                    h = r(28, 108) * depth;
                const py = y - h,
                    panel = Math.floor(r(1, 5)),
                    side = d * 0.32;
                box(wall, x, py, d, h + 100);
                box(lit, x + side, py, d - side, h + 100);
                box(wall, x + d * 0.08, py - 5 * depth, d * r(0.35, 0.71), 6 * depth);
                if (rand() < 0.25) line(wall, depth, x + d * 0.32, py, x + d * 0.32, py - r(8, 23) * depth);
                for (let j = py + 4 * depth; j < y + 42; j += 7 * depth) {
                    if (rand() < 0.43) continue;
                    for (let k = 0; k < panel; k++) {
                        const l = (d - side - 2) / panel;
                        box(win, x + side + 2 + k * l, j, l * 0.66, depth * r(1.3, 4));
                    }
                }
                x += d + r(-3, 8);
            }
            if (tint) box(wash(y - 105 * depth, y + 14, '#fff2d300', tint), 0, y - 113 * depth, W, 130 * depth);
        }
        function mast(x, y, sc, c) {
            local(x, y, sc, () => {
                line(c, 2, 0, 0, 0, -82, 1, -99);
                line(c, 1, -26, -86, 11, -86);
                for (let j = -24; j <= 11; j += 6) line(c, 1, j, -91, j + 1, -80);
                line(c, 0.8, -22, -69, 0, -46, 35, -69);
                line(c, 1.1, 0, -48, 0, -71, 16, -71);
            });
        }
        function tower(x, y, scale, base, light) {
            local(x, y, scale, () => {
                line(base, 1.1, 0, -68, 0, 22);
                for (let i = 0; i < 4; i++) box(base, -1.8 - i * 0.3, -47 + i * 11, 4 + i * 0.6, 7);
                for (const d of [-1, 1]) {
                    line(base, 3, d * 2, -11, d * 5, 45, d * 9, 65, d * 16, 104, d * 39, 164);
                    line(base, 1.8, d * 4, 55, d * 5, 86, d * 31, 164);
                    line(
                        light,
                        1.7,
                        d * 6,
                        74,
                        d * 10,
                        82,
                        d * 5,
                        90,
                        d * 14,
                        98,
                        d * 11,
                        105,
                        d * 20,
                        116,
                        d * 14,
                        122,
                        d * 29,
                        136,
                        d * 24,
                        142
                    );
                }
                for (let i = 0; i < 9; i++) {
                    const dx = 2 + i * 0.7;
                    line(base, 0.9, -dx, 7 * i, dx, 7 * i + 6, -dx - 1, 7 * i + 7);
                }
                line(base, 1.3, -20, 112, 0, 98, 20, 112, -19, 112, 24, 129, -24, 129, 20, 112);
                path('M-36 164Q0 103 36 164L29 164Q0 118 -29 164Z', base);
                box(base, -12, 48, 24, 10);
                box(light, -10, 51, 20, 3);
                box(base, -6, 4, 12, 4);
                box(base, -21, 99, 42, 6);
            });
        }
        function birds(x, y, scale, color) {
            local(x, y, scale, () => {
                path(
                    'M0 0Q9 -8 15 -1Q21 -12 34 -11Q23 -9 16 4Q11 -3 0 0M40 18Q45 12 53 17Q54 11 64 9Q58 12 54 21Q49 15 40 18M58 -24Q65 -28 68 -20Q73 -27 81 -25Q74 -22 67 -16Q63 -24 58 -24',
                    color
                );
            });
        }
        function brace(x, y, endX, endY, h, c, lit) {
            const w = Math.hypot(endX - x, endY - y);
            local(
                x,
                y,
                1,
                () => {
                    for (let i = 0; i < w; i += h * 1.6)
                        line(c, 2.7, i, 0, Math.min(i + h * 0.8, w), h, Math.min(w, i + h * 1.6), 0);
                    box(c, 0, -3, w, 5);
                    box(c, 0, h - 2, w, 5);
                    box(lit, 0, -3, w, 1.6);
                    box(lit, 0, h - 2, w, 1);
                },
                Math.atan2(endY - y, endX - x)
            );
        }
        function railing(x, y, end, bars, shade, light) {
            for (let i = x; i <= end; i += bars) {
                box(shade, i, y, 3.6, 46);
                box(light, i, y, 1, 46);
            }
            box(shade, x, y, end - x + 3, 5);
            box(light, x, y, end - x + 3, 1.7);
            box(shade, x, y + 22, end - x + 3, 2.3);
        }
        function surface(base, shade, lit, inside = 0) {
            box(base, 0, 443, W, bottom - 440);
            for (let i = 0; i < 155; i++) {
                const x = r(-151, W),
                    y = r(446, bottom);
                brush(i % 3 ? shade : lit, x, y, r(12, 165), r(0.8, 9));
            }
            for (let i = -20; i <= 20; i++) {
                const x = C + i * 139 + inside;
                const xf = x + ((x - C) * (bottom - 443)) / 490;
                line(shade, 2, x, 443, xf, bottom);
                line(lit, 1.2, x + 2, 443, xf + 3, bottom);
            }
            for (let y = 463; y < bottom; y += (y - 411) * 0.79) {
                line(shade, 2, 0, y, W, y);
                line(lit, 1, 0, y + 1, W, y + 1);
            }
            grit(0, 448, W, bottom - 445, 940, [lit, shade], 15, 3.2);
        }
        function chippedBand(y, h, c, back, n = 124) {
            box(c, 0, y, W, h);
            grit(0, y - 1, W, h + 1, n, [back], 12, 2.4);
        }
        function hatchEdge(y, h, base, gold) {
            box(base, 0, y, W, h);
            for (let i = -h; i < W + h; i += h * 2.5) poly(gold, i, y, i + h, y, i + h * 2, y + h, i + h, y + h);
            grit(-2, y, W, h, 260, ['#1d294984', '#faf7d447'], 14, 2.8);
        }

        // The regulars. The anchor is the top of the spectator's head.
        function fan(x, y, s, coat, pose, hat = 0, flip = 1) {
            const warm = ['#d99568', '#f3ba83', '#bd7757', '#fdcc91'];
            const skin = warm[pose % 4],
                hair = pose % 2 ? '#334351' : '#533f38';
            local(x, y, [s * flip, s], () => {
                const arm = (dir, high, bent) => {
                    const p = dir === 1 ? 12 : -11;
                    const end = high ? p + dir * (bent ? 10 : 21) : p + dir * 5;
                    const ey = high ? (bent ? 1 : -12) : 51;
                    const elbow = p + dir * (bent ? 13 : 8),
                        ey2 = high ? 18 : 39;
                    line(ink, 10, p, 26, elbow, ey2, end, ey);
                    line(skin, 7, p, 26, elbow, ey2, end, ey);
                    line(coat, 10, p, 26, p + (elbow - p) * 0.66, 26 + (ey2 - 26) * 0.66);
                    oval(skin, end, ey, 4.3, 4.6, ink, 1.2);
                    if (high) {
                        line('#b66e52', 1, end - 2, ey - 1, end + 2, ey - 2);
                        line(skin, 2, end - 3, ey - 2, end - 3, ey - 5);
                    }
                };
                arm(-1, [0, 2, 4].includes(pose), pose % 2);
                arm(1, [0, 1, 3, 4].includes(pose), pose !== 0);
                path('M-8 16 Q-16 17 -17 28L-13 40L-18 65L16 64L13 38L17 23Q11 15 3 15Z', coat, ink, 1.5);
                path('M-9 19L-4 24L13 29L8 26L-9 23L-7 33L-10 39L0 41L-9 42L14 49L-7 47L-3 52L-17 60Z', '#203e5759');
                line('#ffefca97', 1.8, 10, 21, 13, 24, 13, 29);
                if (pose === 0 || pose === 1) {
                    line(pearl, 2, 7, 25, 9, 42);
                    text(pearl, String(pose + 3), -1, 36, 13, 11);
                }
                path('M-6 14L-5 21L2 25L6 20L6 14Z', '#b87756', ink);
                path('M-8 2Q0 -5 8 2L10 9L12 11L10 12L8 18Q6 21 1 20L-5 18L-8 14Q-14 12 -10 8L-9 7Z', skin, ink, 1.3);
                path('M-11 10L-13 3L-9 4L-11 -1L-4 0Q0 -5 9 -1L13 3L7 3L9 6L1 4L3 7L-5 4L-6 13L-9 9Z', hair, ink, 1);
                line(ink, 1.6, 1, 8, 4, 9);
                line(ink, 1.3, 8, 8, 9, 8);
                if (pose < 3) {
                    path('M2 12L8 12L7 17L4 16Z', '#844841', ink, 0.8);
                    line(pearl, 1.4, 3, 13, 7, 13);
                } else line(ink, 1.2, 3, 15, 6, 16, 8, 15);
                if (hat === 1 || hat === 2) {
                    const cap = hat === 1 ? red : sun;
                    path('M-12 7C-15 -9 8 -11 9 1L18 2L13 5L5 5Z', cap, ink, 1.4);
                    line('#fce7b9', 1.3, 0, 0, 3, -1, 4, 3);
                    if (hat === 2) {
                        line(ink, 1.4, -13, 7, 14, 4);
                        box('#c78342', -5, -7, 3, 10);
                    }
                } else if (hat === 3) {
                    oval(ink, -6, -2, 6, 6);
                    line('#cd6652', 2, -9, 0, -5, -4, -2, -4);
                } else if (hat === 4) {
                    box(ink, -5, 7, 16, 4);
                    line('#a5d6d1', 1.2, 1, 8, 3, 8, 6, 9);
                    line('#a5d6d1', 1.2, 8, 8, 9, 8);
                    line(ink, 2, 0, 14, 7, 13);
                }
            });
        }
        function crowd(x, end, y, count, palette, scale = 1) {
            for (let i = 0; i < count; i++) {
                const ax = x + ((end - x) * i) / count;
                local(ax, y + r(-8, 6), scale, () => {
                    const c = pick(palette);
                    if (rand() < 0.45) line(c, 5, -8, 18, -18, 6, -16, -6);
                    if (rand() < 0.35) line(c, 4, 8, 18, 15, 8, 19, -2);
                    path('M-12 36L-10 14L-4 10Q-9 1 -3 -3Q5 -7 6 3L5 9L12 16L13 37Z', c);
                    box('#ffe7a55c', 1, 2, 4, 5);
                });
            }
        }
        function cat(x, y, s, c, patch) {
            local(x, y, s, () => {
                oval('#1d334c50', -9, 2, 40, 5);
                path('M-20 -4Q-32 1 -42 -7Q-56 -16 -58 -5Q-55 1 -50 -3Q-51 -6 -46 -3Q-33 11 -18 3Z', patch, ink, 2);
                path('M-23 1Q-35 -8 -25 -24Q-19 -38 -11 -40Q0 -46 6 -24L10 -5Q17 1 10 2Z', c, ink, 2);
                path('M-29 -10Q-25 -28 -13 -32L-9 -19L-16 -19L-12 -13L-20 -14L-16 -4L-24 -7Z', patch);
                path('M-5 -27Q3 -25 1 -15L-1 -1L-7 -1L-8 -8', c, ink, 1.5);
                line(ink, 1.2, -4, 0, -4, -3, 7, -3, 8, 0);
                path('M-12 -22Q-21 -26 -16 -43L-16 -54L-6 -48L3 -48L12 -55L14 -40Q20 -23 2 -21Z', c, ink, 1.8);
                path('M-15 -40L-15 -51L-6 -46L2 -47L-4 -33L-15 -30Z', patch);
                path('M9 -46L11 -50L12 -41 M-15 -42L-14 -50L-11 -45Z', '#cc7b71');
                line(ink, 1.8, -10, -33, -7, -35, -4, -33, -7, -35);
                line(ink, 1.7, 4, -33, 7, -35, 10, -33);
                line(ink, 1.2, -4, -29, -2, -28, 0, -30, 3, -28, 5, -30);
                line(ink, 0.9, -8, -29, -22, -31);
                line(ink, 0.9, 9, -28, 21, -29);
                line(red, 3, -12, -23, 5, -20);
                oval(sun, 1, -19, 3, 3, ink);
            });
        }
        function pot(x, y, scale) {
            local(x, y, scale, () => {
                for (let i = 0; i < 15; i++) {
                    const d = r(-29, 29),
                        h = r(-63, -29),
                        c = pick(['#31665c', '#60845d', '#92a567', '#436748']);
                    poly(c, 0, -10, d * 0.65, h + 3, d * 1.2, h, d * 0.7, h + 11);
                    line('#264655', 0.85, 0, -19, d * 0.8, h);
                }
                path('M-16 -21H15L11 0L-12 0Z', red, ink, 1.5);
                poly('#823f3a', -15, -19, 5, -16, -3, -1, -11, -1);
                box('#e48859', -17, -23, 34, 6, ink, 1);
            });
        }

        function laundry(x, y, width, tilt, colors) {
            const sag = 45;
            wire(ink, 1.9, x, y, x + width, y + tilt, sag);
            let pos = 0.095;
            colors.forEach(([c, t]) => {
                const xx = x + width * pos,
                    yy = y + tilt * pos + 4 * sag * pos * (1 - pos);
                const a = Math.atan2(tilt + 4 * sag * (1 - 2 * pos), width);
                const scale = t === 1 ? 0.8 : 1;
                local(
                    xx,
                    yy,
                    scale,
                    () => {
                        if (t === 1) {
                            path(
                                'M-12 0Q0 9 12 0L24 1L42 17L34 35L23 28L26 65Q8 56 -18 67L-23 25L-34 36L-42 16L-22 0Z',
                                c,
                                ink,
                                1.6
                            );
                            path('M-36 23L-24 15L-8 55L20 60L-17 65L-23 24L-34 34ZM12 15L27 20L22 35Z', '#36556a4f');
                            text('#fff1ce', '7', 2, 31, 33, 23);
                            line(ink, 1, -20, 57, -4, 56);
                            line('#fff9d5', 1.4, 33, 14, 24, 5, 12, 3);
                        } else if (t === 2) {
                            path('M-7 -1L7 -1L8 30Q5 41 -11 44Q-23 41 -16 33L-5 27Z', c, ink, 1.2);
                            line(red, 2, -6, 6, 6, 6);
                            line(red, 2, -7, 11, 5, 11);
                        } else {
                            path('M-22 1L21 -1Q19 46 42 70Q12 60 -6 75Q-22 40 -22 1Z', c, ink, 1.4);
                            path('M-20 2Q-14 14 -6 11L1 49L3 33Q8 54 29 64L-4 73Z', '#31557139');
                            if (!t) {
                                line('#d98650', 4, -7, 58, 12, 53, 29, 55);
                                line('#d98650', 2, -5, 65, 10, 61, 33, 62);
                            } else line('#fff3cb96', 2, -15, 13, -7, 41, 3, 55);
                        }
                        for (const dx of t === 2 ? [1] : [-19, 17]) {
                            box('#c69e67', dx, -5, 3, 11, ink, 0.8);
                        }
                    },
                    a - 0.03
                );
                pos += (t === 2 ? 30 : t === 1 ? 76 : 62) / width;
            });
        }
        function utility(x, y, scale) {
            local(x, y, scale, () => {
                path('M-15 430L-6 -168L6 -168L11 430Z', '#64717a', ink, 3);
                poly('#c6ad89', -3, -160, 1, 366, 10, 366, 5, -160);
                for (const j of [-31, 17, 71]) {
                    box(ink, -71, j, 138, 8);
                    box('#977055', -69, j + 1, 129, 2);
                    line(ink, 3, -54, j + 4, -11, j + 42);
                    line(ink, 2, 50, j + 4, 7, j + 37);
                    for (let i = -62; i < 64; i += 31) {
                        line(ink, 3, i, j - 4, i, j - 20);
                        for (let k = 0; k < 3; k++) oval('#95a7a0', i, j - 7 - k * 4, 4.5, 1.8, ink);
                    }
                }
                box('#5e777b', -40, 62, 25, 55, ink, 2);
                box('#b1b4a1', -28, 64, 12, 51);
                for (let j = 66; j < 117; j += 7) line(ink, 1, -37, j, -27, j - 1);
                path('M-30 117Q-30 151 -11 145M-45 67Q-78 115 -40 120', null, ink, 2);
                for (let i = 1; i < 8; i++) box(ink, -11, 123 + i * 28, 23, 4);
            });
        }
        function roof() {
            sky('#307490', '#73b9cb', '#f8e3b8');
            const clouds = (x, y, s) => cloud(x, y, s, '#fff7d9', '#a1cbd1', '#dae1d3');
            if (skyline < -159) {
                clouds(C - 230, skyline * 0.41, 2.25);
                clouds(C + 310, skyline * 0.18, 2.76);
                wire(ink, 4, -25, skyline * 0.68, W + 18, skyline * 0.92, 256);
                local(C - 762, skyline * 0.72, 2.36, () => {
                    laundry(0, 0, 810, -126, [
                        [pearl, 0],
                        ['#d86a51', 1],
                        ['#f7e2b9', 2],
                        ['#f6eac9', 2],
                        ['#4d7786', 1],
                        ['#df9f4c', 0],
                        ['#f7e2b9', 1],
                        ['#4c8595', 0],
                        ['#fff0c4', 2],
                    ]);
                });
            }
            clouds(C + 205, 288, 1.42);
            clouds(C - 261, 284, 0.92);
            clouds(C + 22, 301, 0.7);
            clouds(93, 225, 1);
            clouds(W - 53, 245, 0.93);
            brush('#fffddeaf', C - 390, 192, 332, 4);
            brush('#fff9dd94', C - 408, 197, 169, 2);
            mountain(327, 49, '#93b3b3', '#aac0b2');
            skylineBand(356, 0.85, ['#86a8ac', '#aec1b8', '#9db7b0']);
            tower(C - 222, 183, 1.03, '#a86256', '#ebafa0');
            skylineBand(400, 1.32, ['#7897a1', '#a4b5ab', '#82a1a6'], '#b8c8bb82');
            // Sunward apartments and the radio district.
            for (let j = 0; j < 11; j++) {
                const x = (j < 6 ? 15 : W - 501) + (j % 6) * 87;
                const y = 319 + r(-31, 48);
                box('#829398', x, y, 75, 154);
                box(j % 3 === 0 ? '#99a69f' : '#b5b8a8', x + 26, y, 49, 154);
                box('#868e8c', x + 9, y - 14, 27, 14);
                box('#e1d3ae', x + 20, y - 14, 16, 14);
                if (j % 3 === 1) mast(x + 15, y - 7, 0.48, '#546f7d');
                for (let k = 0; k < 6; k++) {
                    box('#718998', x + 29, y + 9 + 17 * k, 36, 7);
                    box('#dfc9a4', x + 45, y + 9 + 17 * k, 11, 7);
                    box('#436773', x + 4, y + 11 + 17 * k, 17, 4);
                    box('#f2d7ad', x + 25, y + 17 + 17 * k, 50, 2);
                }
            }
            birds(C + 150, 184, 0.78, '#587c87');
            birds(C - 100, 224, 0.46, '#688d90');
            box(wash(269, 420, '#ffecbd00', '#fde3af66'), 212, 260, W - 424, 182);
            // The pressurized water tank on the bathhouse roof.
            local(W - 237, 213, 1, () => {
                mast(58, 65, 1.56, '#344b55');
                brace(-64, 169, 79, 169, 13, ink, '#bda988');
                for (let i = -43; i <= 43; i += 86) {
                    line(ink, 9, i, 85, i * 1.37, 177);
                    line('#ac7951', 4, i + 2, 85, i * 1.37 + 2, 177);
                    line(ink, 5, i, 98, -i * 1.3, 168);
                    line('#b68863', 1.7, i + 3, 98, -i * 1.3 + 2, 168);
                }
                path('M-38 84V146Q-38 159 -59 159H-70V202M13 80V174Q13 184 23 185H117', null, ink, 9);
                path('M-36 84V146Q-36 161 -60 161H-69V202M15 80V174Q15 182 23 182H117', null, '#97a39a', 4);
                path('M-56 -16Q-53 -38 0 -38Q52 -38 56 -17V78C56 114 -56 114 -56 78Z', '#c78053', ink, 2.8);
                path('M-55 -13Q-41 3 -13 1L-13 100Q-50 96 -55 81Z', '#86584c');
                path('M-13 1Q23 1 47 -9L47 88Q22 103 -13 101Z', '#de995e');
                for (let i = -47; i < 55; i += 10) {
                    line('#674d48b8', 0.9, i, -18, i, 96 - Math.pow(i / 14, 2));
                    line('#ffd57680', 1, i + 1, -14, i + 1, 96 - Math.pow(i / 14, 2));
                }
                for (let dy of [-11, 13, 72]) {
                    local(0, dy, 1, () => {
                        path('M-57 -2Q-14 18 58 -2L58 4Q-3 23 -57 4Z', '#586064', ink, 1.5);
                        path('M-19 10Q16 12 53 0', null, '#d1c19f', 1.4);
                    });
                }
                oval('#535e63', 0, -16, 57, 14, ink, 2);
                path('M-64 -14Q-35 -42 -4 -47Q32 -46 62 -14Q-7 -38 -64 -14Z', '#84928e', ink, 2);
                poly('#efd79f', -4, -46, 40, -23, 23, -25);
                line(ink, 1.4, -55, -16, -6, -44, -25, -22);
                box(ink, -10, -52, 17, 7);
                // Bathhouse sign painted directly, so it also works offline without local glyphs.
                path(
                    'M-6 37L0 42M-7 48L-2 51M-7 68L0 58M7 35H26V47H7ZM8 41H25M4 52H30M11 52L3 61M8 57H28L26 68H22M16 57Q13 63 6 66M22 57Q20 64 13 69',
                    null,
                    '#ffe6b2',
                    3.1
                );
                line(ink, 3, -68, 152, -65, 0, -61, -8, -58, -8);
                line(ink, 2, -53, 147, -49, 3);
                for (let j = 0; j < 143; j += 12) line(ink, 2, -66, j, -50, j + 2);
                mast(96, 169, 1, ink);
            });
            // Corner shop, air conditioner and shaded balcony.
            local(0, 0, 1, () => {
                box('#566b70', -4, 209, 198, 216, ink, 2);
                box('#8a816d', 159, 209, 41, 203, ink, 2);
                for (let i = 4; i <= 200; i += 9) box('#364b5166', i, 220, 2, 179);
                box('#303f48', 75, 265, 78, 98, ink, 2);
                box('#87aca3', 81, 268, 61, 44);
                poly('#dae2bc6e', 85, 270, 142, 270, 110, 310, 86, 310);
                line(ink, 4, 112, 268, 112, 322);
                for (let j = 0; j < 7; j++) {
                    const x = -4 + j * 29;
                    poly(j % 2 ? '#eddda6' : '#bf5645', x, 200, x + 29, 200, x + 38, 246, x + 9, 246);
                    path('M' + (x + 9) + ' 246v9q14 12 29 0v-9Z', j % 2 ? '#c8b189' : '#9c493f', ink, 1);
                    line('#783e3d77', 1, x, 201, x + 9, 246);
                }
                line(ink, 4, 0, 199, 198, 199, 209, 245, 0, 245);
                box('#d3c297', 148, 294, 89, 53, ink, 2);
                box('#96846a', 147, 297, 7, 49);
                oval('#40545a', 185, 321, 21, 21, ink, 1);
                for (let j = 6; j <= 21; j += 4) oval('#0000', 185, 321, j, j, '#a59b84', 1.4);
                for (let j = 211; j < 232; j += 4) line('#827b68', 2, j, 300, j, 317);
                text(red, 'K.O.', 220, 332, 10, 25);
                cat(217, 292, 0.8, '#f7dcaa', '#b76944');
                line(ink, 3, 232, 348, 204, 372, 199, 372);
                pot(124, 349, 1.2);
            });
            utility(144, 119, 1.06);
            wire(ink, 2.4, -20, 75, C + 126, skyline - 48, 97);
            wire(ink, 1.4, -20, 99, C + 206, skyline - 31, 93);
            wire(ink, 2, 170, 100, W + 150, -56, 112);
            wire(ink, 1.1, W - 197, 115, W + 150, skyline - 29, 62);
            laundry(100, 152, 382, -132, [
                [pearl, 0],
                ['#d86a51', 1],
                ['#f7e2b9', 2],
                ['#f6eac9', 2],
                ['#4d7786', 1],
                ['#df9f4c', 0],
            ]);
            laundry(W - 194, 154, 368, -146, [
                ['#edd2a2', 0],
                ['#36828b', 1],
                ['#c15646', 2],
            ]);
            wire(ink, 1.2, 482, 20, 758, skyline - 46, 12);
            // The parapet wraps around a small concrete ring.
            box('#867969', -4, 352, 313, 89);
            box('#b7ac91', -4, 352, 304, 16);
            box('#757a6e', W - 301, 368, 303, 65);
            line(ink, 2, W - 307, 367, W, 367);
            for (let j = 0; j < 6; j++) {
                pot(W - 235 + j * 41, 366, r(0.64, 1.05));
            }
            fan(178, 353, 0.93, sun, 0, 1);
            fan(226, 363, 0.78, '#4c8f90', 1, 3);
            fan(263, 342, 1.08, '#bd5c45', 3, 4);
            fan(W - 179, 333, 1.18, '#b66548', 1, 3, -1);
            fan(W - 248, 358, 0.88, pearl, 0, 1, -1);
            railing(-5, 385, W, 71, '#465c64', '#fce1ab');
            box('#716a66', 0, 405, W, 40);
            box('#b6a48b', 0, 410, W, 24);
            for (let j = 0; j < W; j += 100) {
                line('#655e56', 1, j, 410, j, 434);
                box('#827569', j + 21, 420, 32, 7);
                box('#d9c699', j + 21, 427, 32, 2);
            }
            box('#fbe2b1', 0, 406, W, 3);
            grit(0, 411, W, 23, 380, ['#8b7d6e', '#cabb9d', '#65544a9c']);
            // Long shadow of the billboard over weathered service concrete.
            const deck = wash(444, bottom, '#d6bc8d', '#c3a683', '#a68a74');
            surface(deck, '#7858404f', '#ffe2a76e');
            chippedBand(457, 6, '#eedaac', '#c6a779');
            oval('#0000', C, 515, 435, 45, '#ad4e3f', 8);
            oval('#0000', C, 515, 425, 40, '#f7e4b7', 2);
            poly('#f6deb0', C - 5, 470, C + 4, 470, C + 7, 565, C - 7, 565);
            for (let i = 0; i < 400; i++) {
                const theta = r(0, tau);
                brush('#c7a87c', C + Math.cos(theta) * 435, 515 + Math.sin(theta) * 45 + r(-4, 4), r(2, 12), r(0.6, 3.7));
            }
            local(97, 544, 1, () => {
                path('M-103 18L-24 0L-10 2L14 -9L48 -7L99 -26L69 -8L34 -1L20 -3L-47 21L-42 15Z', '#745447');
                path('M-28 4L-1 -14L-3 -23L26 -30M43 -4L52 8L69 12', null, '#765749', 1.3);
            });
            poly('#30445a5c', 0, 440, 180, 440, 339, 478, 234, 470, 284, 489, 0, 561);
            poly('#30445a42', W - 281, 442, W, 442, W, 570, W - 156, 499, W - 104, 502);
            line('#47526972', 5, 0, 492, 238, 582, 436, 627);
            line('#293c5366', 18, 0, 534, 355, 700);
            // Chipped utility posts are side framing, not controls.
            for (const x of [92, W - 115]) {
                box(ink, x - 4, 350, 25, 113);
                box('#b64d3c', x, 353, 18, 106);
                box('#f6b277', x, 354, 4, 103);
                box('#f0d99f', x - 1, 383, 19, 28);
                box('#6b5043', x - 5, 444, 27, 17);
                box('#e89f6a', x - 7, 346, 29, 9, ink, 2);
            }
        }

        function crane(x, y, scale, base, lit) {
            local(x, y, scale, () => {
                for (const s of [-1, 1]) {
                    line(base, 18, s * 58, 181, s * 54, 115, s * 15, 61, s * 15, 12);
                    line(lit, 5, s * 58 + 3, 181, s * 54 + 3, 115, s * 15 + 3, 61, s * 15 + 3, 12);
                }
                brace(-63, 103, 59, 103, 15, base, lit);
                line(base, 8, -74, 9, -14, -83, 35, 2);
                line(lit, 2, -72, 9, -13, -78, 29, 0);
                line(base, 2, -80, -4, -14, -96, 183, -73);
                line(base, 1.2, -82, 3, -14, -88, 183, -70);
                brace(-72, 5, 190, -73, 15, base, lit);
                box(base, -52, 12, 98, 21);
                box(lit, -52, 12, 94, 6);
                box(base, -91, -14, 45, 30);
                box(lit, -88, -12, 39, 21);
                box(base, -86, 0, 26, 5);
                box(base, -71, 24, 127, 6);
                box(lit, 17, -16, 36, 34, base, 2);
                box(base, 20, -13, 30, 17);
                line(lit, 2, 36, -13, 36, 5);
                box(base, 12, -20, 43, 4);
                line(base, 2, 178, -58, 178, 19, 187, 19, 187, -58);
                box(base, 175, 18, 16, 12);
                path('M183 27L183 32Q173 46 188 45L191 41', null, base, 3);
                for (let i = 0; i < 8; i++) line(base, 1, -33, 42 + 8 * i, -18, 42 + 8 * i);
                line(base, 2, -33, 34, -33, 106);
            });
        }
        function gull(x, y, s) {
            local(x, y, s, () => {
                path('M-3 2L-5 -9M5 -9L8 1M-1 2H-8M10 1H4', null, '#d37f35', 2);
                path('M-17 -19Q-20 -35 -11 -36Q-4 -37 2 -22L31 -17L22 -13L9 -7Q-10 -2 -16 -11Z', pearl, ink, 1.5);
                path('M-8 -17Q-1 -22 8 -19L35 -17Q12 -11 7 -10Z', '#839599', ink, 1.3);
                poly(ink, 15, -17, 33, -17, 21, -13);
                oval(ink, -13, -30, 1.6);
                path('M-17 -30L-29 -26L-16 -25Z', sun, ink, 0.8);
            });
        }
        function pier() {
            sky('#2e637b', '#70a6b7', '#fad7a0');
            if (skyline < -152) {
                cloud(C - 247, skyline * 0.23, 2.82, '#f2eed2', '#91b7bd', '#bbd0c4');
                cloud(C + 280, skyline * 0.34, 2.33, '#fff0cb', '#94b4b6', '#c6cfc0');
                birds(C - 140, skyline * 0.45, 3.8, '#364e64');
            }
            cloud(C - 180, 237, 1.08, '#f2eed2', '#91b7bd', '#bbd0c4');
            cloud(W - 185, 237, 0.78, '#fff0cb', '#94b4b6', '#c6cfc0');
            mountain(302, 68, '#87a7a5', '#c8c6a0', 24);
            mountain(318, 44, '#6b9294', '#99b5a3', 17);
            for (let i = 0; i < 5; i++) crane(C - 289 + i * 96, 284 - r(12, 25), r(0.32, 0.46), '#557886', '#9fb4ae');
            box('#456b77', 0, 303, W, 46);
            for (let i = 0; i < 95; i++) box(pick(['#617e7c', '#869b8e', '#a1987a']), r(0, W), r(286, 307), r(12, 25), 13);
            // Stone breakwater and water glitter.
            box(wash(314, 442, '#96b8ae', '#508f91', '#356674'), 0, 314, W, 135);
            grit(0, 315, W, 119, 468, ['#fff3cf8a', '#184b632f', '#cae2c368'], 55, 3.1);
            for (let i = 0; i < 63; i++) brush('#fff2c3c9', C - 70 + r(-83, 82), r(317, 431), r(7, 39), r(0.5, 2.7));
            local(C + 108, 311, 0.67, () => {
                path('M-110 -12L122 -19L99 0H-89Z', '#465b69');
                line('#e2b678', 3, -109, -12, 119, -17);
                for (let i = 0; i < 6; i++) {
                    box(i % 2 ? '#b37853' : '#8c9990', -105 + 24 * i, -28, 23, 13);
                    if (i < 4) box('#998371', -102 + i * 24, -40, 23, 11);
                }
                box('#ebd9b3', 45, -52, 38, 37);
                box('#63797c', 41, -44, 43, 6);
                box('#90614b', 70, -64, 11, 13);
                mast(49, -54, 0.28, '#495862');
            });
            birds(C + 144, 184, 1.35, '#374b55');
            birds(392, 264, 0.76, '#485d65');
            crane(28, 238, 1.23, '#415963', '#859496');
            crane(228, 212, 1.24, '#714947', '#da7b48');
            line('#bf6a4b', 4, 382, 159, 442, 142);
            // Cargo hoist and riveted counterweight at quay number eight.
            local(228, 212, 1.24, () => {
                box('#b35437', -37, 18, 68, 36, ink, 2);
                box('#dd7d43', 9, 19, 21, 32);
                text('#f4d6a6', '08', -13, 37, 28, 40);
                line(ink, 2, 182, 47, 149, 68, 213, 68, 184, 47);
                box('#927753', 144, 67, 77, 45, ink, 2);
                for (let i = 145; i <= 217; i += 10) line('#765638', 1.5, i, 69, i, 108);
                box('#b38e57', 144, 67, 77, 6, ink);
                box('#b18a51', 144, 102, 77, 7, ink);
                for (const i of [150, 184, 213]) box('#545352', i, 68, 4, 40);
                text(pearl, '↑↑', 201, 88, 13, 11, 'Arial');
            });
            // A trawler moored at low tide, bow facing the ring.
            local(W - 336, 352, 1, () => {
                line(ink, 3, 75, -99, 81, -223, 84, -223, 90, -92);
                line(ink, 3, 49, -178, 131, -178);
                line(ink, 2, 58, -193, 120, -193);
                line(ink, 2, 85, -205, 142, -93);
                line(ink, 1, 91, -217, 304, -118);
                wire(ink, 1.4, -34, -47, 81, -202, 31);
                wire(ink, 1, 102, -188, 294, -170, 33);
                box(pearl, 61, -194, 49, 5, ink);
                box(ink, 72, -189, 22, 4);
                for (let i = 0; i < 5; i++) {
                    const xx = 99 + i * 18,
                        yy = -196 + i * 5;
                    poly([sun, red, pearl][i % 3], xx, yy, xx + 17, yy + 6, xx + 3, yy + 21);
                }
                path('M10 -3L12 -57L71 -75L110 -76L122 -137L204 -135L217 -43L380 -51V-8Z', '#efe3bc', ink, 2.5);
                poly('#8eaaa0', 13, -53, 67, -71, 76, -4, 12, -4);
                box('#7c4e40', 193, -174, 36, 94, ink, 2);
                box('#b96242', 206, -175, 22, 92);
                box('#4a4f53', 188, -178, 46, 12, ink, 2);
                path('M18 -72L6 -120L193 -128L185 -70Z', '#d7ccaa', ink, 2);
                for (let i = 0; i < 6; i++) {
                    const a = 13 + i * 29,
                        b = -115 - i;
                    poly('#304754', a, b, a + 25, b, a + 24, b + 28, a + 5, b + 28);
                    poly('#659199', a + 4, b + 2, a + 17, b + 2, a + 7, b + 23);
                }
                box('#b5a98e', 5, -86, 178, 5);
                path('M-3 -127L198 -134V-123L1 -115Z', '#bf6043', ink, 2);
                line('#ffda9a', 2, 1, -125, 193, -132);
                for (let i = 0; i < 4; i++) oval('#33505a', 83 + 33 * i, -52, 9, 9, '#9a8365', 3);
                oval('#bb5539', 166, -25, 13, 13, ink, 2);
                oval(pearl, 166, -25, 6, 6, ink);
                for (let i = 0; i < 8; i++) line(ink, 2, -94 + i * 38, -55 + i * 3, -94 + i * 38, 0);
                line(ink, 2.5, -110, -55, 50, -39, 90, -39);
                line(ink, 1.1, -110, -44, 110, -23);
                path('M-132 -37 Q-25 -9 142 -10L403 -30V62L-83 51L-97 8Z', '#394654', ink, 3);
                path('M-132 -37Q-10 -8 139 -9L398 -30L380 -23Q44 12 -126 -28Z', '#e3cfa2');
                path('M-93 19Q-43 40 351 23L389 75L-70 58Z', '#a15542', ink, 1.2);
                text('#e7d5b1', 'KO-8', -65, -4, 16, 53);
                for (let i = 0; i < 4; i++) {
                    const tx = 25 + i * 87;
                    line(ink, 3, tx, -10, tx + 15, 39, tx + 17, -8);
                    oval('#222e38', tx + 7, 19, 16, 18, '#141e2e', 2);
                    oval('#58616a', tx + 7, 19, 9, 10, ink, 2);
                }
                path('M-151 44L-139 37L-54 44L-77 48L-33 50L-90 51Z', '#edf1d0');
                wire(ink, 4, -114, -18, -169, 80, 14);
            });
            // The dockhands have left their nets and crates.
            for (let i = 0; i < 2; i++) {
                const px = i ? 50 : 79,
                    py = i ? 355 : 279;
                box(i ? '#427279' : '#aa563e', px, py, 158, 78, ink, 3);
                for (let j = px + 11; j < px + 150; j += 14) {
                    box('#242d3d70', j, py + 7, 8, 63);
                    box('#ebc88283', j + 7, py + 7, 2, 64);
                }
                if (!i) {
                    box('#edd296', 127, 295, 76, 27, ink, 1);
                    text('#4c5557', 'PIER 08', 165, 309, 19, 68);
                }
            }
            fan(263, 372, 0.94, pearl, 1, 2);
            fan(304, 377, 1, '#618193', 3, 2);
            fan(W - 154, 354, 1.06, '#d08f49', 0, 1, -1);
            railing(219, 393, 344, 40, ink, '#d8cb98');
            box('#605f58', 0, 421, W, 32);
            for (let i = -3; i < 8; i++) line(ink, 4, 130 + i * 12, 419, 137 + i * 12, 439);
            hatchEdge(423, 16, ink, '#deb05b');
            // Broad painted boards, drips of salt and ropes.
            surface(wash(440, bottom, '#b6976a', '#8c7258', '#6b5954'), '#45383e54', '#f5d29a76');
            for (let i = -80; i < W; i += 79) {
                line('#624d44', 1.7, i, 443, i + (i - C) * 0.35, 628);
                for (let j = 0; j < 6; j++) {
                    const x = i + r(6, 62);
                    line('#52453f52', 1, x, 453, x + (x - C) * 0.06, 488);
                }
            }
            chippedBand(470, 5, '#edd79f', '#9e805e');
            chippedBand(538, 12, '#efe2b4', '#977857', 312);
            for (let i = 0; i < 7; i++) {
                const x = 230 + i * 121;
                box('#392f36a8', x, 449, 29, 2);
                oval('#3a3640', x, 449, 3.2, 1.8);
                oval('#3a3640', x + 31, 449, 3.2, 1.8);
            }
            function bollard(x) {
                local(x, 440, 1, () => {
                    oval('#1f36485c', -12, 15, 74, 9);
                    box(ink, -32, -1, 64, 13);
                    box('#3a5155', -17, -50, 37, 48, ink, 2);
                    box('#678480', -2, -47, 12, 41);
                    oval('#667774', 0, -50, 28, 7, ink, 3);
                    for (let j = 0; j < 4; j++) {
                        const y = -26 + j * 6;
                        wire('#433830', 9, -25, y, 26, y, 7);
                        wire('#af875a', 5, -25, y, 26, y, 7);
                    }
                });
            }
            bollard(146);
            bollard(W - 213);
            for (let i = 0; i < 5; i++) {
                oval('#0000', W - 173 + i * 2, 475 - i * 4, 53, 9, '#433930', 5);
                oval('#0000', W - 173 + i * 2, 475 - i * 4, 53, 9, '#baa36d', 3);
            }
            gull(117, 279, 0.73);
            gull(W - 216, 387, 1.09);
            gull(149, 384, 0.92);
        }

        function mill() {
            const steel = '#344251',
                soot = '#242e3a',
                rust = '#844e41',
                hot = '#ef8041',
                light = '#fac061';
            sky('#192b40', '#53545e', '#b67455');
            if (skyline < -143) {
                brace(-61, skyline * 0.65, W + 66, skyline * 0.4, 58, soot, '#67565a');
                brace(-45, skyline * 0.36, W + 38, skyline * 0.7, 37, soot, '#79564c');
                for (let i = 0; i < 5; i++) wire(soot, 6, -11, skyline * 0.31 - i * 43, W + 28, skyline * 0.7 + i * 24, 222);
                for (let x = 340; x < W; x += 399) {
                    line(soot, 6, x, skyline - 20, x, skyline * 0.24);
                    oval('#f6d185', x, skyline * 0.24, 41, 15, ink, 3);
                    poly(
                        soot,
                        x - 69,
                        skyline * 0.24,
                        x - 19,
                        skyline * 0.24 - 44,
                        x + 19,
                        skyline * 0.24 - 44,
                        x + 69,
                        skyline * 0.24
                    );
                }
            }
            box(wash(89, 439, '#313947', '#705458', '#ac5941', '#f7923d'), 0, 47, W, 392);
            // Sawtooth roof, smoke-stained clerestory and stacked boilers.
            for (let x = -32; x < W; x += 92) {
                box(steel, x, 96, 87, 177);
                for (let j = 0; j < 3; j++)
                    for (let k = 0; k < 5; k++) {
                        const c = pick(['#ccb68a', '#947764', '#89817b', '#9f8271', '#b49678']);
                        box(c, x + 4 + j * 27, 102 + 33 * k, 24, 29);
                    }
                box(soot, x - 7, 0, 9, 398);
                box('#aa775c', x - 6, 203, 2, 135);
                box('#493f4c', x - 14, 248, 25, 42, soot, 2);
            }
            for (let x = -221; x < W + 200; x += 351) {
                brace(x, -12, x + 117, 150, 21, soot, '#775746');
                brace(x + 104, 146, x + 315, -8, 22, soot, '#685445');
            }
            box(soot, -2, -9, W + 6, 18);
            box('#85655b', 0, 6, W, 1.5);
            brace(-3, 123, W, 124, 31, soot, '#6e5950');
            wire(soot, 6, 228, 156, C + 143, 157, 36);
            wire(soot, 2.4, 301, 152, C + 99, 158, 26);
            for (let i = 0; i < 4; i++) {
                const x = C - 296 + i * 194,
                    y = r(294, 337);
                box('#724e46', x, y, 138, 165);
                oval('#735049', x + 69, y, 69, 18, soot, 2);
                box('#8d5746', x + 52, y - 49, 29, 45, steel, 2);
                oval('#a9694a', x + 66, y - 8, 22, 6, steel, 2);
                box('#ab6545', x + 111, y, 25, 144);
                line('#503f44', 8, x + 16, y - 3, x + 16, y + 91);
                line('#e99657', 3, x + 19, y + 7, x + 19, y + 91);
                for (let j = 0; j < 4; j++) box('#503d40', x - 4, y + 8 + j * 24, 146, 5);
                box(soot, x + 58, y + 29, 35, 76);
                box(hot, x + 61, y + 32, 29, 70);
                box('#f9cb78', x + 65, y + 46, 17, 47);
            }
            railing(0, 305, W, 43, '#483941', '#b97d58');
            brace(0, 352, W, 352, 15, '#573f3f', '#b97852');
            poly('#ffd59735', 416, 126, 525, 126, 326, 426, 18, 426);
            poly('#ffd59730', C + 121, 116, C + 160, 116, C - 69, 424, C - 226, 424);
            poly('#eed8ac33', C + 84, 116, C + 99, 116, C - 191, 424, C - 236, 424);
            box(wash(182, 420, '#8d665600', '#b67552a8', '#ff9b4e9a'), 0, 182, W, 238);
            for (const x of [C - 116, C + 160]) {
                line(soot, 3, x, 144, x, 195);
                oval('#ffe6a9', x, 199, 8, 7);
                poly(soot, x - 20, 199, x - 5, 184, x + 5, 184, x + 20, 199);
            }
            // The ladle swings on two massive chain blocks.
            local(221, 234, 1, () => {
                for (const x of [-92, 2]) {
                    for (let i = -18; i < 1; i++) {
                        oval('#303744', x, -43 + i * 13, i % 2 ? 5 : 3.5, 10, '#172639', 3);
                        line('#746b63', 1.4, x + 2, -49 + i * 13, x + 2, -42 + i * 13);
                    }
                }
                line(soot, 22, -93, -44, -93, 41, -17, 39, 1, -45);
                line('#665455', 13, -93, -44, -93, 41, -17, 39, 1, -45);
                local(
                    0,
                    19,
                    1,
                    () => {
                        path('M-118 -35L104 -28L71 75Q8 103 -77 82Z', '#824e42', soot, 5);
                        path('M-115 -29L-51 -23L-27 82L-73 80Z', steel);
                        path('M73 -30L101 -30L70 71L34 80Z', '#b16043');
                        for (const y of [-15, 51]) {
                            const x = y === 51 ? 87 : 108;
                            box('#624541', -x - 8, y, x * 2, 10, soot, 2.7);
                            for (let i = -x; i < x - 10; i += 20) oval('#cc8554', i, y + 4, 2.4, 2, soot, 1);
                        }
                        text('#e6a765', 'M3', 26, 21, 43, 64);
                        oval(soot, -39, 21, 27, 26);
                        oval(steel, -39, 21, 19, 20, '#c17850', 2);
                        oval('#92523e', -39, 21, 10, 11, soot, 2);
                        path('M-132 -38Q-43 -59 118 -37L106 -15L-117 -20Z', steel, soot, 3);
                        path('M-114 -38Q10 -53 98 -36L116 -38L107 -26L41 -30L-53 -32Z', hot);
                        line('#fff3aa', 5, 6, -37, 53, -35, 96, -32, 115, -35);
                    },
                    0.34
                );
                path('M93 12 C128 7 160 34 159 128L157 160H134 Q149 63 123 32L113 27L91 27Z', '#dd5f33');
                path('M101 22Q160 13 150 165H139Q150 32 101 24Z', '#ffe28b');
                path('M114 19Q158 19 151 149L148 131Q152 26 114 19Z', '#fff9c0');
                for (let i = 0; i < 56; i++) {
                    const x = r(104, 177),
                        y = r(59, 165);
                    line(i % 3 ? light : hot, r(0.7, 2.6), x, y, x + r(-4, 4), y + r(-13, 2));
                }
                box(soot, 47, 148, 228, 54);
                box('#a75d42', 42, 147, 233, 8, soot, 2);
                line('#ffbf63', 3, 48, 148, 254, 148);
            });
            // Rolling mill drive and heat shields.
            local(W - 178, 278, 1, () => {
                for (let i = 0; i < 6; i++) {
                    const x = -60 + i * 35;
                    line(soot, 29, x, skyline - 310, x, -127 - i * 12, x + 91, -73 - i * 12, x + 113, -57);
                    line('#835343', 23, x, skyline - 310, x, -127 - i * 12, x + 91, -73 - i * 12, x + 113, -57);
                    line('#b27756', 5, x + 7, skyline - 310, x + 7, -130 - i * 12, x + 91, -77 - i * 12);
                }
                box(steel, -84, -61, 289, 222, ink, 4);
                oval(soot, 0, 0, 115, 114, '#e18a4f', 2);
                oval('#483943', 0, 0, 97, 97, '#9b5a43', 8);
                for (let j = 0; j < 12; j++)
                    local(
                        0,
                        0,
                        1,
                        () => {
                            box(soot, -16, -111, 32, 22);
                            path('M-6 -90L6 -90L14 -28L-11 -28Z', '#8e5040', soot, 2);
                            line('#de8050', 2, -5, -89, -9, -30);
                            oval('#df975a', 0, -102, 3);
                        },
                        (j * tau) / 12
                    );
                oval('#9d573b', 0, 0, 45, 45, soot, 6);
                oval('#543d40', 0, 0, 31, 31, '#c67340', 4);
                oval(soot, 0, 0, 17);
                oval(hot, 0, 0, 11);
                path('M-126 91L-92 59L120 59L152 177H-126Z', steel, soot, 4);
                hatchEdgeLocal();
                function hatchEdgeLocal() {
                    for (let i = -80; i < 105; i += 37) poly(sun, i, 75, i + 18, 75, i + 8, 94, i - 10, 94);
                }
                box('#b46040', -137, 98, 50, 59, soot, 2);
                oval(pearl, -112, 120, 16, 16, soot, 3);
                line(ink, 2, -112, 120, -105, 113);
                line(soot, 5, -98, 134, -80, 134, -71, 126);
            });
            steam(346, 363, 0.78);
            steam(385, 356, 1.12);
            crowd(C - 234, C + 231, 396, 25, ['#8d4e3a', '#92573d', '#6c4e47']);
            fan(163, 351, 1.05, '#ba6b3d', 3, 2);
            fan(211, 360, 0.95, '#617887', 1, 2);
            fan(262, 356, 1, '#e09842', 4, 4);
            fan(W - 270, 349, 1.14, '#d18549', 0, 2, -1);
            fan(W - 111, 353, 1.2, '#b37144', 1, 4, -1);
            railing(0, 380, W, 81, soot, '#e28b49');
            box(soot, 0, 417, W, 27);
            hatchEdge(420, 17, '#45333a', '#d28749');
            surface(wash(442, 684, '#755450', '#5a4b4c', '#3a404a'), '#201f338a', '#ffd79556');
            // Slits of incandescent heat in the expansion joints.
            for (let y of [453, 550]) {
                box(soot, 0, y, W, 14);
                for (let x = 0; x < W; x += 19) {
                    box('#f48340', x, y + 3, 13, 7);
                    box('#ffcf71', x + 1, y + 7, 12, 2);
                    oval('#ae866d', x + 16, y + 2, 1.3, 1.1);
                }
            }
            chippedBand(541, 6, '#d5984f', '#493f42');
            for (let i = 0; i < 64; i++) {
                const x = r(65, W - 20),
                    y = r(469, 543);
                brush('#dfa46252', x, y, r(20, 78), r(1, 5));
            }
        }

        function rail() {
            // A late train waits as a last shaft of orange catches the snowline.
            sky('#56658a', '#cb8790', '#f4c491');
            for (let j = 0; j < 19; j++) {
                const x = r(-110, W - 48),
                    y = r(74, 226);
                brush('#e7a69a', x, y, r(97, 238), r(6, 25));
                brush('#ffd194', x + 4, y + 5, r(66, 212), r(1, 6));
            }
            local(C - 67, 168, 1.12, () => {
                path(
                    'M-317 152L-207 103L-191 92L-174 90L-119 48L-114 50L-87 35L-80 36L-49 14L-31 12L-16 1L7 3L17 11L24 10L54 31L64 32L74 43L113 64L134 82L147 83L164 92L321 140L349 220H-340Z',
                    '#665b72'
                );
                path(
                    'M-12 2L8 3L22 14L24 12L55 33L62 33L94 54L78 48L116 75L103 72L154 107L102 85L119 100L61 58L76 78L13 21L42 67L21 50L83 134L44 97L-4 31L2 57L-23 9Z',
                    '#b47878'
                );
                path(
                    'M-85 39L-47 15L-30 13L-15 2L6 3L17 11L24 11L60 35L44 30L77 59L34 32L35 39L10 16L17 30L2 22L7 44L-13 24L-27 57L-25 29L-59 63L-44 36L-91 69L-47 25Z',
                    '#ffd3ae'
                );
                path('M-33 24L-13 10L-31 34L-24 27L-27 56L-17 34L-12 22L-9 28L-11 11L-18 8Z', '#aa8192');
                path('M-42 37L-85 93L-72 67L-126 102L-114 87L-173 118L-87 57L-111 80Z', '#75657f');
                brush('#efb09b', -235, 86, 171, 7);
                brush('#f4b498', -73, 102, 325, 6);
                brush('#fbd5a8', 42, 96, 235, 2);
            });
            mountain(309, 83, '#595e76', '#9c707c', 21);
            mountain(343, 73, '#47566c', '#715d6f', 13);
            skylineBand(372, 0.7, ['#535c72', '#796574', '#665569']);
            box('#eeb18f3a', 0, 295, W, 140);
            for (let i = 0; i < 3; i++) wire('#364259', 1.5, -30, 128 + 14 * i, W + 40, 68 + i * 30, 45 - i * 17);
            for (const x of [53, W - 404, W - 103]) {
                brace(x, 405, x, 102, 13, '#364052', '#c89680');
                line('#29374a', 4, x - 79, 137, x + 76, 137, x - 2, 184, x - 70, 137);
                for (let j = -2; j < 3; j++) box('#38435b', x + j * 21, 128, 8, 8, ink, 1);
            }
            birds(C + 131, 187, 0.8, '#614e60');
            if (skyline < -154) {
                cloud(C + 219, skyline * 0.35, 2.7, '#efc6a2', '#a17281', '#d59080');
                for (let i = 0; i < 3; i++)
                    wire('#273447', 3, -50, skyline * 0.89 + i * 30, W + 38, skyline * 0.42 + i * 38, 156);
                birds(C - 236, skyline * 0.39, 2.6, '#633d57');
            }
            // Distant local heads out beyond the platform edge.
            brace(0, 381, W, 381, 32, '#353e53', '#ac7d73');
            for (let x = 340; x < W; x += 149) {
                box('#9a7976', x, 325, 146, 57, '#514355', 1.8);
                box('#c59b7d', x + 4, 328, 137, 5);
                box('#655971', x + 26, 336, 96, 21);
                box('#dbaf86', x + 27, 339, 95, 15);
                for (let i = 0; i < 6; i++) box('#6e5663', x + 26 + i * 16, 337, 3, 19);
                box('#615161', x + 4, 336, 17, 44);
                box('#aa8879', x + 7, 339, 11, 18);
                box('#615161', x + 122, 336, 17, 44);
                box('#aa8879', x + 125, 339, 11, 18);
                box('#854e50', x, 362, 146, 7);
                box('#625367', x + 41, 320, 54, 5);
            }
            // Cast rails and timber sleepers.
            box('#454152', 0, 406, W, 44);
            for (let j = 0; j < W; j += 33) poly('#73616a', j, 405, j + 14, 405, j + 10, 440, j - 8, 440);
            line('#c2a191', 4, 0, 421, W, 421);
            // Rounded nose and the articulated carriage sides.
            local(
                263,
                293,
                1,
                () => {
                    path('M-306 -111L-4 -91L56 -69L80 98L-305 144Z', '#927471', ink, 3.2);
                    poly('#903f43', -282, -86, 30, -59, 37, 68, -307, 112);
                    poly('#bd5450', -286, 67, 24, 41, 24, 69, -307, 121);
                    poly('#ffd397', -291, 26, 35, 15, 35, 28, -291, 43);
                    for (let j = 0; j < 5; j++) {
                        local(-254 + j * 54, 0, 1 - j * 0.052, () => {
                            path('M-21 -49L17 -45L20 1L-18 4Z', '#223547', ink, 5);
                            path('M-19 -46L16 -42L17 -4L0 -3L-5 -17L-12 -10Z', '#517179');
                            path('M-19 -46L6 -43L-18 -9Z', '#a3ada2');
                            line('#18283c', 2, -22, -28, 18, -26);
                            if (j === 2 || j === 4) {
                                line('#642f3a', 2, -26, 80, -26, -62, 22, -58, 24, 78);
                                line('#d38268', 3, 16, 20, 16, 37);
                            }
                        });
                    }
                    path(
                        'M-46 -46Q-44 -85 -16 -87L56 -85Q82 -84 88 -47L103 71Q101 99 88 105L-23 113Q-44 112 -45 92Z',
                        '#c75d4b',
                        ink,
                        4
                    );
                    path('M-41 -59Q-36 -83 -15 -84L54 -82Q75 -82 82 -59Z', '#eee0b6');
                    path('M-41 -42H78L81 -49Q69 -70 57 -67L-18 -68Q-38 -68 -41 -42Z', '#5e4447');
                    path('M-43 -47L82 -46L90 11L-44 15Z', '#e2cfa9', ink, 1.6);
                    path('M-35 -42H19L18 5L-34 7ZM28 -42H76L81 3L28 5Z', '#30415a', ink, 2);
                    path('M-33 -39L15 -39L-15 0L-30 2ZM30 -39H71L40 -15L31 -16Z', '#62828b');
                    path('M-32 -37H-5L-31 -17ZM34 -35H58L31 -22Z', '#dda698');
                    line(ink, 2, -18, 9, 0, -15);
                    line(ink, 2, 58, 8, 74, -22);
                    box(ink, -2, -66, 51, 17);
                    text('#f8c173', 'EXP. 4', 23, -56, 13, 49);
                    line('#ffde9f', 1.6, -43, 17, 89, 13);
                    path('M-42 34L92 29L94 43L-44 48Z', '#eddda8');
                    for (const x of [-21, 68]) {
                        oval('#395060', x, 39, 14, 13, ink, 2);
                        oval('#ffcc78', x, 39, 11);
                        oval('#ffedcd', x + 2, 36, 6, 6);
                    }
                    text('#f4c9a1', '44', 24, 56, 21, 36);
                    path('M-43 74L101 67L94 106L-31 114Z', '#4a4650', ink, 3);
                    line('#a64042', 6, -38, 84, 95, 76);
                    box(ink, 2, 76, 52, 43);
                    box('#73616b', 5, 87, 49, 13, ink, 2);
                    path('M7 104Q-13 140 -23 106M48 97Q72 140 91 99', null, ink, 5);
                    line(ink, 4, -163, -113, -130, -148, -206, -184, -238, -183);
                    line(ink, 3, -110, -108, -82, -143, -161, -183, -195, -183);
                    box('#51434b', -203, -119, 117, 19, ink, 2);
                },
                -0.035
            );
            // The stationmaster's clock and tiled canopy.
            local(W - 220, 0, 1, () => {
                path('M-125 88L292 -106L301 166L-97 144Z', '#423a4d', ink, 4);
                line(ink, 5, -125, 89, 288, -105);
                line('#bc7b5c', 3, -120, 95, 289, -96);
                for (let j = 0; j < 10; j++) line('#93685b', 1.2, -104 + j * 24, 83 - j * 11, -93 + j * 25, 131);
                brace(-97, 143, 229, 159, 26, ink, '#b8745c');
                line(ink, 16, 75, 142, 75, 434);
                line('#805d55', 5, 81, 142, 81, 434);
                line(ink, 7, -57, 152, 74, 268, 224, 158);
                for (let j = 0; j < 4; j++) line(ink, 3, 124 + j * 11, 143, 124 + j * 11, 414);
                line(ink, 5, -65, 143, -65, 196);
                oval('#b05f4d', -65, 235, 48, 48, ink, 4);
                oval('#f8e3b0', -65, 235, 41, 41, ink, 3);
                for (let i = 0; i < 12; i++)
                    local(-65, 235, 1, () => box(ink, -1.5, -37, 3, i % 3 === 0 ? 9 : 4), (i * tau) / 12);
                line(ink, 5, -77, 256, -65, 235, -95, 248);
                oval('#ac4e47', -65, 235, 4);
                line(ink, 3, 8, 164, 8, 218);
                line(ink, 3, 133, 152, 133, 218);
                box('#325966', -5, 207, 152, 50, ink, 3);
                text('#f6e1b8', '4   ➜', 72, 231, 39, 120, 'Arial');
                fan(-1, 345, 1.13, '#4b737a', 3, 1, -1);
                fan(46, 364, 0.89, '#cf995b', 0, 3, -1);
                box(ink, -119, 383, 216, 55);
                for (let j = 0; j < 5; j++) box(j < 4 ? '#885050' : '#4b5663', -119, 383 + j * 10, 216, 7);
                cat(115, 391, 0.84, '#e8d4a8', '#ab5947');
            });
            surface(wash(442, bottom, '#c0a385', '#a98476', '#786376'), '#5a465971', '#f9e6bc4d');
            chippedBand(442, 9, '#f9d5a1', '#b88e74');
            chippedBand(457, 22, '#e0a44e', '#b98f62');
            for (let i = 0; i < W; i += 22) for (let j = 0; j < 2; j++) oval('#fed783', i, 464 + j * 9, 4.2, 2.8, '#b57b41', 1);
            poly('#2b364c4d', W - 283, 442, W, 442, W, 678, W - 753, 666);
            line('#3640595f', 17, W - 162, 444, W - 732, 648);
            fan(176, 353, 1.2, '#468288', 0, 1);
            fan(227, 365, 1.02, '#ebbb59', 2, 3);
            railing(0, 382, 259, 47, ink, '#e5ac88');
            box('#414650', 0, 420, 268, 23);
            for (let i = 0; i < 4; i++) box('#826765', 38 + i * 54, 423, 16, 17);
        }

        function lantern(x, y, s, c = '#d7573b') {
            local(x, y, s, () => {
                box('#332b3a', -7, -27, 14, 56, ink, 1.5);
                path('M-8 -23C-22 -22 -22 23 -7 25H7C23 21 22 -21 7 -23Z', c, ink, 1.6);
                path('M-6 -22Q-20 1 -6 21L3 19Q-1 0 4 -20Z', '#ffca646c');
                for (let i = 0; i < 8; i++) {
                    let y = -18 + 5 * i,
                        dx = 18 - (y * y) / 71;
                    line('#76393c87', 0.82, -dx, y, dx, y);
                }
                line('#fff0a3', 2, -10, -11, -11, -6, -11, 2);
                line('#41313c', 1.7, 0, 29, 0, 36);
                box(c, -2, 34, 4, 7);
            });
        }
        function steam(x, y, s) {
            local(x, y, s, () => {
                path(
                    'M-11 12Q-29 -11 -6 -30Q9 -46 -5 -65C-13 -91 23 -96 19 -124C31 -88 -7 -86 11 -60Q22 -39 5 -21Q-13 -4 -11 12M9 7Q3 -16 21 -27Q34 -43 23 -54Q45 -41 24 -18Q14 -13 9 7Z',
                    '#ffebc35b'
                );
            });
        }
        function market() {
            const dark = '#24283a',
                plum = '#453645',
                teal = '#3e7676',
                rice = '#ffce75';
            sky('#182e48', '#335675', '#987575');
            if (skyline < -142) {
                for (let j = 0; j < 8; j++) {
                    const x = j * 167 - 18,
                        y = skyline * r(0.5, 0.91);
                    box(j % 2 ? '#2a394f' : '#21354a', x, y, 162, 151 - y);
                    for (let yy = y + 10; yy < 163; yy += 45)
                        for (let k = 0; k < 4; k++)
                            box(pick(['#496682', '#c78260', '#354961', '#28354d']), x + 10 + k * 34, yy, 24, 27);
                }
                wire(dark, 7, -22, skyline * 0.76, W + 30, skyline * 0.94, 192);
                for (let j = 0; j < 9; j++) {
                    const t = j / 8;
                    lantern(-22 + (W + 52) * t, skyline * (0.76 + 0.18 * t) + 768 * t * (1 - t) + 57, 2.5);
                }
            }
            skylineBand(301, 1.63, ['#263e57', '#31506a', '#708082']);
            // Neon paint on old shutters. Lanterns supply the light.
            for (let x = 0; x < W; x += 80) {
                const top = r(133, 234);
                box(pick(['#38465b', '#463e50', '#294359']), x, top, 80, 273, dark, 2);
                box(dark, x - 2, top, 86, 9);
                for (let k = 0; k < 3; k++)
                    for (let i = 0; i < 3; i++) {
                        const col = pick(['#22354e', '#8e6961', '#4b7b85', '#c4865b']);
                        box(col, x + 6 + k * 23, top + 18 + 43 * i, 18, 31, dark, 1.6);
                    }
                if (rand() < 0.38) mast(x + 43, top, 0.58, dark);
                for (let j = 0; j < 4; j++) box(dark, x - 2, top + 55 + j * 44, 85, 4);
            }
            utility(C + 251, 171, 0.75);
            for (let i = 0; i < 4; i++) wire(dark, 1 + r(0, 1.4), 0, 61 + i * 17, W, 38 + i * 13, 112);
            wire(ink, 4, C - 319, 87, C + 239, 162, 80);
            box(wash(131, 437, '#59587d00', '#705c6a9f', '#7d6567'), 0, 123, W, 316);
            // Winding arcade and the row of far food stalls.
            for (let i = -3; i < 5; i++) {
                const x = C - 103 + i * 146;
                box('#3f4355', x, 305, 145, 140);
                box('#b58873', x + 8, 319, 128, 57);
                for (let k = 0; k < 6; k++) box('#865966', x + 11 + k * 21, 318, 3, 53);
                poly(i % 2 ? '#515261' : '#86525b', x - 5, 318, x + 4, 284, x + 138, 284, x + 149, 318);
                line('#bea584', 2, x - 4, 318, x + 146, 318);
                lantern(x + 21, 337, 0.56, '#e19466');
                lantern(x + 124, 337, 0.56, '#d3825e');
            }
            crowd(C - 361, C + 349, 381, 49, ['#354458', '#544659', '#40425a', '#604351'], 1.6);
            box(wash(262, 446, '#32465f00', '#40526d7f'), 0, 268, W, 187);
            wire(dark, 2, 211, 136, W - 216, 135, 93);
            for (let j = 0; j <= 10; j++) {
                const t = j / 10;
                lantern(211 + t * (W - 427), 156 + 373 * t * (1 - t), 0.87, j % 3 ? '#d76243' : '#e2aa5c');
            }
            // Noodle stall with a copper kettle and blue split curtains.
            box(plum, -7, 116, 312, 327, dark, 4);
            box(wash(228, 427, '#d16d3f', '#f0b162', '#d59559'), -18, 211, 302, 191);
            for (let i = 0; i < 17; i++) {
                box('#e6ad6d', i * 18, 255, 5, 68);
                box('#b7774a', i * 18 - 2, 252, 2, 68);
            }
            for (let j = 0; j < 3; j++) {
                const y = j * 8 + 181;
                line('#394358', 8, -2, y, 326, y + 3);
                line('#6f8990', 1.6, -2, y, 326, y + 3);
            }
            for (let i = 0; i < 7; i++) {
                const x = i * 43;
                path('M' + x + ' 213h40l-2 51l-42 3Z', i % 2 ? teal : '#36666e', ink, 2);
            }
            text('#f6dfa9', 'NOODLES', 191, 238, 27, 149);
            line('#fcc667', 4, 0, 210, 303, 210);
            box(dark, 284, 193, 12, 251);
            box('#91513d', 286, 203, 5, 231);
            fan(176, 306, 1.25, pearl, 3, 4);
            box('#693f3a', 0, 359, 316, 82, ink, 3);
            for (let j = 0; j < 29; j++) box('#8e513c', j * 11, 364, 3, 74);
            box('#b96a45', 0, 362, 319, 12, ink, 2);
            box('#eaac6c', 0, 361, 318, 4);
            for (let j = 0; j < 5; j++) box('#d9b076', 108, 336 + j * 5, 41, 4, ink);
            box('#785248', 198, 320, 72, 43, ink, 2);
            box('#b88966', 218, 321, 27, 41);
            oval('#c9a68c', 234, 318, 38, 6, ink, 1.5);
            oval('#805242', 234, 318, 30, 3);
            steam(222, 313, 0.65);
            steam(248, 308, 0.52);
            // Hand-painted catfish sign. The wires brace it against the rain.
            line(ink, 4, 132, 32, 143, 112);
            line(ink, 4, 275, 32, 246, 140);
            local(
                213,
                151,
                0.97,
                () => {
                    path(
                        'M-69 7Q-93 -2 -107 -30Q-84 -30 -68 -25Q-86 -39 -83 -48Q-58 -36 -48 -18Q-13 -43 5 -34L-4 -54Q26 -52 37 -28C85 -30 100 14 62 32Q22 55 -49 -3L-59 6L-68 31L-88 40Q-83 18 -69 7Z',
                        '#df7147',
                        dark,
                        4
                    );
                    path('M-36 -6Q-5 -9 5 2Q30 21 77 10Q49 59 -36 -6Z', '#ffcf81');
                    path('M5 -18Q-6 -7 21 8M40 -6Q29 22 19 27M14 -29Q-29 -13 -40 -25', null, '#844343', 2.5);
                    oval('#ffedab', 51, -7, 10, 12, dark, 2);
                    oval(dark, 55, -7, 5, 8);
                    path('M51 7Q79 -1 103 -6Q151 -11 121 -26M51 8C108 7 130 27 94 55M37 12Q4 61 -31 38', null, ink, 5);
                    path('M51 7Q79 -1 103 -6Q151 -11 121 -26M51 8C108 7 130 27 94 55M37 12Q4 61 -31 38', null, '#ffc575', 2.3);
                    path('M17 8Q-23 44 -32 30L-14 5Z', '#bd553b', ink, 3);
                    line('#ec995b', 2, -22, 24, 2, 13);
                    oval('#ffbd6c', -31, -16, 4);
                    oval('#ffbd6c', -20, -23, 3);
                    oval('#ffbd6c', -14, -13, 3);
                },
                -0.26
            );
            lantern(307, 287, 1.41);
            // Beverage machines stacked against the station wall.
            const rx = W - 235;
            box('#325560', rx - 69, 110, 317, 339, ink, 3);
            for (let j = 0; j < 32; j++) line('#2a424e', 2, rx - 67, 127 + j * 9, W, 127 + j * 9);
            box('#a84943', rx, 213, 161, 232, dark, 3);
            box('#e69b67', rx, 214, 161, 4);
            for (let j = 0; j < 3; j++) {
                const y = 226 + j * 36;
                box('#f2deaa', rx + 11, y, 138, 30, ink, 2);
                for (let i = 0; i < 8; i++) {
                    const x = rx + 17 + i * 16;
                    box([red, teal, sun, '#447291'][(i + j) % 4], x, y + 7, 10, 17, ink, 1);
                    line('#fff2bc', 1.2, x + 1, y + 11, x + 8, y + 11);
                    oval(sun, x + 6, y + 30, 3, 2, dark);
                }
            }
            box(dark, rx + 103, 344, 44, 30);
            box(rice, rx + 111, 351, 27, 7);
            box(plum, rx + 28, 404, 110, 26, ink, 3);
            box(dark, rx - 65, 89, 54, 187);
            box('#edc27c', rx - 61, 94, 46, 176);
            for (let i = 0; i < 3; i++) {
                const x = rx - 39,
                    y = 121 + 53 * i;
                oval('#b65044', x, y, 17, 17);
                local(x, y, 1, () => path('M-11 -3Q-3 -13 8 -4L13 -9V7L8 2Q0 9 -11 2ZM-5 -3Q-7 0 -4 0Z', pearl), i % 2 ? 3.1 : 0);
            }
            // Spectators squeeze under overlapping umbrellas.
            fan(rx - 26, 347, 1.22, '#d69b52', 3, 3, -1);
            fan(rx + 20, 362, 0.89, '#599390', 1, 1, -1);
            local(
                rx - 16,
                311,
                1,
                () => {
                    line(ink, 3, 0, -3, 0, 88);
                    path('M-78 24Q-60 -16 0 -13Q61 -17 77 24Q54 17 34 25Q0 14 -28 25Q-52 16 -78 24Z', '#39697b', ink, 2);
                    path('M-28 23Q-24 1 0 -12Q-37 -11 -73 20Q-48 15 -28 23M35 21Q23 -3 0 -12Q40 -4 61 18Z', '#5f97a0');
                    line(ink, 3, 0, -16, 0, -23);
                },
                -0.08
            );
            box(dark, rx - 107, 411, 179, 36);
            box('#996348', rx - 111, 409, 186, 10, ink, 1);
            for (let m = 0; m < 4; m++) box('#754644', rx - 97 + 45 * m, 421, 22, 14);
            // Long fractured street reflections.
            surface(wash(440, bottom, '#3a495f', '#384159', '#252e44'), '#1b243a82', '#7f8c9e5a', 52);
            for (let i = 0; i < 390; i++) {
                const x = r(5, W),
                    y = r(443, 625);
                const col =
                    x < 337
                        ? pick(['#d4905c', '#f2c26e', '#928267'])
                        : x > W - 315
                          ? pick(['#508d9c', '#bc6860', '#cc9873'])
                          : pick(['#758390', '#576e86', '#7c6d75']);
                brush(col + '95', x, y, r(5, 86), r(2, 10));
            }
            chippedBand(549, 5, '#c6bb90', '#665767');
            for (let j = 0; j < 6; j++) brush(rice, 50 + 27 * j, 451 + j * 4, r(45, 103), 6);
            poly('#241e3675', 0, 439, 307, 439, 362, 455, 258, 454, 176, 524, 0, 540);
            box('#332841', 0, 434, W, 9);
            box('#504052', 340, 415, W - 667, 17);
            for (let i = 344; i < W - 319; i += 71) box('#332942', i, 417, 64, 13);
            cat(347, 449, 0.86, '#d9c7a5', '#936045');
        }

        function temple() {
            sky('#7c637d', '#d58070', '#f6c892');
            cloud(C + 248, 248, 1.04, '#ffd396', '#ce8070', '#e9a479');
            cloud(C - 270, 218, 0.8, '#ffdaa1', '#d28474', '#edaa7d');
            mountain(330, 91, '#a3686b', '#c48671');
            mountain(352, 79, '#785367', '#995c63');
            // The pagoda on the other side of the ravine.
            local(C + 95, 283, 0.91, () => {
                line('#684853', 3, 0, -155, 0, 1);
                for (let i = 0; i < 8; i++) oval('#995d53', 0, -142 + i * 5, 2 + 0.49 * i, 2);
                for (let i = 0; i < 5; i++) {
                    local(0, -60 + i * 33, 1 + i * 0.095, () => {
                        box('#955852', -34, -5, 68, 29);
                        for (let j = -4; j < 5; j++) box('#754951', j * 7 - 2, 5, 5, 17);
                        path('M-65 0Q-34 5 0 -27Q29 2 65 0L71 -6L69 3L37 10H-38L-69 3L-72 -6Z', '#594358');
                        path('M-65 0Q-36 3 0 -26Q21 -6 42 -3Q21 -6 -6 -1Z', '#a15959');
                        line('#e59262', 1.7, -68, 1, -37, 5, 29, 5, 63, 1);
                    });
                }
            });
            brush('#f4b77e9e', C - 366, 282, 611, 22);
            brush('#edb6849e', C - 52, 315, 397, 17);
            for (let i = 0; i < 7; i++) {
                const x = i * 232 - 35,
                    y = 334 + r(-13, 13);
                box('#88554c', x - 27, y, 241, 80);
                for (let j = 0; j < 8; j++) box('#c37a55', x + j * 27, y, 20, 55);
                local(x + 89, y, 1, () => {
                    path('M-147 -6Q-97 2 -64 -31H51Q88 -5 142 -10L151 -18L144 -2L83 10H-67L-147 0Z', '#503c49');
                    line('#be7b58', 2, -141, -1, -74, 4, 75, 4, 144, -7);
                    for (let j = -61; j <= 62; j += 7) line('#795354', 1, j, -27, j * 1.8, -2);
                });
            }
            birds(C - 142, 197, 0.98, '#69454c');
            crowd(105, W - 101, 371, 96, ['#693e41', '#7c5047', '#85483e', '#6e4042'], 1.13);
            box(wash(245, 405, '#f9ab6900', '#c77c59aa'), 200, 224, W - 400, 183);
            // Gilded beams and sacred rope. The lintel is higher than a heavy's wind-up.
            for (const x of [157, W - 210]) {
                box('#843e3e', x - 34, Math.min(0, skyline), 68, 418 - Math.min(0, skyline), ink, 4);
                box('#c45136', x - 17, Math.min(0, skyline), 49, 408 - Math.min(0, skyline));
                box('#e27843', x + 15, Math.min(0, skyline), 9, 419 - Math.min(0, skyline));
                for (const y of [91, 162, 275, 356]) {
                    box('#54383a', x - 38, y, 76, 29, ink, 2);
                    box('#d49950', x - 38, y + 3, 76, 4);
                    for (let i = -29; i < 32; i += 15) oval('#f0b55a', x + i, y + 17, 3.6, 3, ink, 1);
                }
            }
            local(0, 0, [W / 1260, 1], () =>
                path('M-30 10Q234 75 636 69Q990 67 1297 11L1297 65Q680 158 -30 61Z', '#8d3b34', ink, 4)
            );
            box('#a34335', -5, 103, W + 5, 23, ink, 3);
            line('#e48d44', 4, 0, 107, W, 107);
            wire('#523836', 13, 150, 138, W - 173, 122, 58);
            wire('#daa35e', 8, 150, 135, W - 173, 119, 58);
            for (let i = 0; i < 48; i++) {
                const t = i / 48,
                    x = 150 + (W - 323) * t,
                    y = 135 - 16 * t + 232 * t * (1 - t);
                line('#755138', 1.6, x - 4, y + 3, x + 3, y - 3);
                if (i % 6 === 3)
                    local(x, y, 1, () => {
                        path('M-4 4H6V16L0 18V23L7 24V31L0 38H-8L1 29L-10 28V16Z', '#f2dfac', '#895a48', 1);
                    });
            }
            // Maple boughs spill across the top of the gate.
            function maple(x, y, s) {
                local(x, y, s, () => {
                    path('M-5 219L0 0L236 40L185 75L153 125L147 90L94 136L73 185L89 144L41 163L10 216Z', '#51383a');
                    line('#412c39', 7, 37, 144, 179, 79, 303, 144, 382, 163);
                    line('#724038', 4, 154, 133, 196, 86, 295, 62);
                    for (let i = 0; i < 190; i++) {
                        const lx = r(-37, 414),
                            ly = r(-24, 194) - lx * 0.23;
                        const color = pick(['#a94532', '#833835', '#cf653a', '#b94e32', '#df743e']);
                        oval(color, lx, ly, r(11, 35), r(7, 16));
                        for (let j = 0; j < 6; j++) {
                            const px = lx + r(-34, 36),
                                py = ly + r(-16, 19);
                            poly(j % 2 ? color : '#eba547a6', px, py, px + r(3, 9), py - 5, px + 12, py - 1, px + 3, py + 7);
                        }
                    }
                });
            }
            if (skyline < -55) {
                const y = skyline * 0.56;
                wire('#472f39', 9, -25, y, W + 26, y - 40, 148);
                for (let j = 0; j <= 10; j++) {
                    const t = j * 0.1;
                    lantern(-25 + t * (W + 51), y - 40 * t + 592 * t * (1 - t) + 55, 2.3);
                }
                maple(-23, y, 0.94);
                maple(W, y, [-0.9, 0.76]);
                for (let j = 0; j < 4; j++) brush('#ffc693', r(0, W), r(y, -22), r(80, 240), 4);
            }
            maple(-6, 19, 1);
            maple(W, 4, [-0.92, 0.86]);
            // Bronze lion of the Crown Gate, patina, mane and gilded face.
            local(207, 257, 1.1, () => {
                const patina = '#43736c',
                    bevel = '#92a281',
                    gold = '#e3a446',
                    shade = '#87503c';
                path('M-80 126Q-105 82 -73 47Q-94 16 -66 -21L46 -28L52 4Q62 45 44 68L71 103L55 130Z', patina, ink, 4);
                path('M-77 112L-57 56L7 29L-19 95L-2 124Z', '#314753');
                path(
                    'M-88 -85L-66 -73Q-44 -111 -4 -90Q29 -104 43 -70L82 -79Q84 -56 67 -45L76 -10Q85 34 51 39Q40 73 26 49L5 78L-26 56Q-60 77 -56 49Q-95 60 -83 29Q-124 11 -99 -27Q-114 -47 -88 -60Z',
                    '#335953',
                    ink,
                    5
                );
                for (let i = 0; i < 9; i++) {
                    const a = -2.3 + i * 0.5;
                    local(
                        -8 - 75 * Math.cos(a),
                        -14 + 66 * Math.sin(a),
                        1,
                        () => {
                            path(
                                'M-12 9Q-30 0 -21 -18L-23 -31L-13 -26Q16 -30 19 -12Q23 4 4 10Q-5 10 -7 0Q-10 -12 2 -13Q10 -12 6 -5L0 -3',
                                patina,
                                ink,
                                3.3
                            );
                            path('M-22 -28Q-3 -39 12 -22L1 -25L-3 -20L-14 -19Z', bevel);
                        },
                        -a
                    );
                }
                path(
                    'M-56 -61L-18 -54L6 -64L28 -55L63 -64L72 -46L56 -22L69 -10L68 22L45 40H-13L-41 25L-39 0L-58 -27Z',
                    gold,
                    ink,
                    4
                );
                path('M-56 -60L-34 -50L-27 -35L-39 -8L-7 26L47 31L-12 38L-39 25L-38 -1L-55 -25Z', '#ad683a');
                path('M-47 -42Q-28 -57 9 -29Q-21 -15 -34 -21ZM29 -27Q51 -58 68 -47Q56 -12 29 -27Z', '#ffecae', ink, 3);
                oval(ink, -11, -31, 7, 7);
                oval(ink, 46, -32, 6, 6);
                path('M-55 -54L-31 -60L4 -44L12 -26L-22 -44L-50 -42ZM31 -31L37 -48L61 -57L75 -54L46 -43Z', bevel, ink, 3);
                path(
                    'M-13 -20Q4 -26 12 -15Q25 -28 43 -19Q63 -15 53 6L25 -2L8 4L-19 2L-35 7Q-46 -9 -13 -20Z',
                    '#eeb653',
                    ink,
                    2.5
                );
                path('M3 -17Q20 -24 39 -18Q37 -10 21 -7Z', '#55383a');
                path('M-31 4L-8 -2L19 3L39 -3L61 5L45 24L-8 24Z', '#642e33', ink, 3);
                path('M-22 3L-11 1L-12 14ZM39 0L51 4L40 15ZM2 22L5 14L12 22ZM30 22L34 14L40 21Z', pearl);
                line('#ffd079', 4, -33, 19, -26, 27, -16, 28);
                path('M-38 -72L-50 -111L-14 -91L3 -123L22 -93L49 -110L38 -74Z', gold, ink, 4);
                line(shade, 4, -39, -83, 37, -85);
                oval('#be4437', 0, -88, 8, 8, ink, 2);
                for (const x of [-39, 45])
                    local(x, 97, 1, () => {
                        path('M-31 16L-28 -15L-16 -33L8 -34L18 -8L30 1L33 19Z', patina, ink, 3);
                        for (let j = -1; j < 2; j++) oval(bevel, j * 18, 13, 10, 10, ink, 2);
                    });
                box('#594248', -110, 118, 229, 45, ink, 3);
                box('#b48655', -118, 117, 247, 13, ink, 3);
                for (let j = -90; j < 99; j += 32) oval('#e7aa56', j, 145, 5, 5, ink);
            });
            // Festival drum corps on the right steps.
            local(W - 228, 303, 1, () => {
                lantern(-101, -87, 1.55);
                lantern(99, -98, 1.8);
                line(ink, 12, -60, 125, 38, -9);
                line(ink, 12, 43, 125, -41, -17);
                fan(89, 3, 1.77, '#cb5440', 0, 3, -1);
                line('#59332f', 7, 34, -15, 8, -49);
                line(pearl, 4, 34, -15, 8, -49);
                path('M-52 -42Q-23 -70 47 -42Q100 -16 51 64Q18 87 -68 56Z', '#99412f', ink, 4);
                for (let j = 0; j < 4; j++) line('#e9ba6b', 3, 22 + j * 8, -40, 48 + j * 5, 6, 24 + j * 7, 61);
                oval('#5b3641', -33, 6, 68, 64, ink, 4);
                oval('#d39758', -33, 6, 61, 57, ink, 3);
                oval('#f8d78d', -33, 6, 53, 49, '#875839', 3);
                for (let j = 0; j < 14; j++)
                    oval('#482e34', -33 + 60 * Math.cos((j * tau) / 14), 6 + 56 * Math.sin((j * tau) / 14), 3);
                for (let i = 0; i < 3; i++)
                    local(
                        -33,
                        6,
                        1,
                        () => {
                            path('M-9 0C-18 -31 36 -23 21 14Q25 -8 6 -3Q-3 9 -9 0Z', '#86523a');
                        },
                        (i * tau) / 3
                    );
            });
            railing(305, 375, W - 302, 44, '#6a3934', '#f6b466');
            box('#803934', 306, 404, W - 314, 36);
            box('#bd5842', 313, 408, W - 331, 12);
            box('#423644', 0, 428, W, 18);
            box('#d19957', 0, 434, W, 4);
            surface(wash(440, bottom, '#be8761', '#97695c', '#674e54'), '#472e3b7d', '#f6c17e66', -71);
            chippedBand(447, 4, '#fbc36d', '#64403f');
            chippedBand(540, 6, '#fac366', '#955843');
            for (let j = 0; j < 2; j++) oval('#0000', C, 502, 403 + j * 19, 57 + j * 5, '#ecc77d', 3);
            poly('#f2cd82', C - 112, 512, C - 146, 486, C - 51, 497, C, 475, C + 51, 497, C + 146, 486, C + 112, 512);
            box('#f2cd82', C - 112, 516, 222, 5);
            grit(C - 210, 492, 431, 36, 151, ['#a870549f', '#a3694da0']);
            for (let j = 0; j < 145; j++) {
                const x = r(0, W),
                    y = r(446, 625),
                    w = r(3, 10);
                if (Math.abs(x - C) < 313 && j % 8) continue;
                poly(j % 3 ? '#b34333' : '#d99640', x, y, x + w * 0.7, y - 3, x + w, y, x + 2 * w, y + 1, x + w * 0.6, y + 3);
            }
        }

        const sets = [roof, pier, mill, rail, market, temple];
        (sets[level - 1] || roof)();
        paper(g, W, skyline, bottom);
        g.restore();
    }

    // Only the moving accents are painted per frame. The still image is
    // complete in reduced-motion mode and for any menu using the same plate.
    function animate(g, level, w, h, floor, u, time) {
        const W = w / u,
            top = 502 - floor / u,
            ground = 502 + (h - floor) / u;
        g.save();
        g.translate(0, floor - 502 * u);
        g.scale(u, u);
        const alpha = g.globalAlpha;
        if (level === 1 || level === 2 || level === 4) {
            // Swifts leapfrogging one another past the wires.
            const phase = time * (level === 2 ? 34 : 25);
            for (let i = 0; i < 4; i++) {
                const x = ((phase + W * 0.41 + i * 1003) % (W + 60)) - 30;
                const y = 174 + 24 * Math.sin(i + time * 0.54) + 21 * Math.cos(x * 0.007 + i * 6);
                const f = 4 * Math.sin(i * 5 + time * 6);
                g.fillStyle = level === 4 ? '#634b56' : '#405f6c';
                g.beginPath();
                g.moveTo(x - 10, y - f);
                g.quadraticCurveTo(x - 4, y - 3, x, y);
                g.quadraticCurveTo(x + 6, y - 3, x + 10, y - f);
                g.lineTo(x, y + 2.5);
                g.fill();
            }
        }
        if (level === 2) {
            g.fillStyle = '#fff2b8';
            for (let i = 0; i < 19; i++) {
                const a = time * 2 + i * 133;
                const x = 304 + ((i * 92) % (W - 648)) + 12 * Math.sin(a * 0.5);
                const y = 319 + ((i * 57) % 99);
                const l = Math.max(0, Math.sin(a));
                g.globalAlpha = alpha * l * 0.8;
                g.fillRect(x, y, l * 28, 1.1);
                if (i % 5 === 2) g.fillRect(x + l * 14, y - 3 * l, 1.4, 6 * l);
            }
        } else if (level === 3) {
            for (let i = 0; i < 26; i++) {
                const t = (i * 0.3337214 + time * (0.47 + 0.033 * (i % 6))) % 1;
                const x = 366 + (((i * 47) % 99) - 51) * t * 1.7;
                const y = 380 - (91 + ((i * 37) % 118)) * t;
                g.globalAlpha = alpha * (1 - t);
                g.fillStyle = i % 3 ? '#fff07e' : '#ff9025';
                g.fillRect(x, y, 1.8, 2.2 + 3 * t);
            }
        } else if (level === 5) {
            g.strokeStyle = '#c3e5e5';
            g.lineWidth = 1;
            g.globalAlpha = 0.32 * alpha;
            g.beginPath();
            for (let i = 0; i < 93; i++) {
                const x = ((((i * 327.13 - time * 48) % (W + 72)) + W + 72) % (W + 72)) - 14;
                const y = ((i * 713.53 + time * 511) % (ground - top + 60)) + top - 31;
                g.moveTo(x, y);
                g.lineTo(x - 1.8, y + 15 + (i % 9));
            }
            g.stroke();
            g.beginPath();
            for (let j = 0; j < 16; j++) {
                const t = (time * 1.5 + j * 0.417) % 1;
                const x = (j * 747) % W,
                    y = 460 + ((j * 577) % 137);
                g.moveTo(x + 9 * t, y);
                g.ellipse(x, y, t * 9, t * 1.5, 0, 0, Math.PI * 1.9);
            }
            g.stroke();
        } else if (level === 6) {
            for (let i = 0; i < 12; i++) {
                const t = (time * (0.104 + 0.013 * (i % 3)) + i * 0.731) % 1;
                const x = ((i * 353.3) % W) + 53 * Math.sin(t * 7 + i * 4);
                const y = top + (457 - top) * t;
                const a = Math.cos(time * 3 + i);
                g.globalAlpha = alpha * Math.min(1, (1 - t) * 7);
                g.fillStyle = i % 3 ? '#ca5134' : '#e8a333';
                g.beginPath();
                g.moveTo(x, y);
                g.lineTo(x + 6, y - 5 * a);
                g.lineTo(x + 12, y + 6 * a);
                g.lineTo(x + 4, y + 3 * a);
                g.fill();
            }
        }
        g.restore();
    }
    window.Venues = { paint, animate };
})();
