// The scenery is painted once per venue and viewport. Keep collision and drawing
// in the same 1200-unit coordinate system, including ultrawide and touch screens.
function createRing(world, { replay = false } = {}) {
    const ctx = world.getContext('2d');
    const bg = document.createElement('canvas'),
        g = bg.getContext('2d');
    const palettes = [
        ['#181446', '#6536a6', '#f65797', '#ffb96c', '#fc3a78', '#44eaff'],
        ['#090d34', '#154988', '#32989b', '#d8ff96', '#0ff5af', '#d7fa3b'],
        ['#301338', '#973260', '#ef5340', '#ffc653', '#ff8729', '#ffe064'],
        ['#0a1546', '#324cb8', '#57cbfc', '#a7fafb', '#37caff', '#e672ff'],
        ['#1f0a34', '#571b87', '#bf2195', '#ff91a4', '#e13bea', '#7afbff'],
        ['#110d29', '#53185a', '#d82951', '#ff8e4a', '#ff364a', '#ffd456'],
    ];
    let w,
        h,
        floor,
        scale,
        high,
        pixel,
        key,
        accent,
        now = 0;
    let fx = [],
        shake = 0,
        center = 600,
        zoom = 1,
        seek = false;
    function fill(c, col, x, y, width, height) {
        c.fillStyle = col;
        c.fillRect(x, y, width, height);
    }
    function poly(c, col, ...pts) {
        c.fillStyle = col;
        c.beginPath();
        for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
        c.closePath();
        c.fill();
    }
    function grad(y, y2, ...colors) {
        const a = g.createLinearGradient(0, y, 0, y2);
        colors.forEach((color, i) => a.addColorStop(i / (colors.length - 1), color));
        return a;
    }
    function glow(c, x, y, r, color, amount = 1) {
        const a = c.createRadialGradient(x, y, 0, x, y, r);
        a.addColorStop(0, color);
        a.addColorStop(1, color.slice(0, 7) + '00');
        c.save();
        c.globalAlpha *= amount;
        fill(c, a, x - r, y - r, r * 2, r * 2);
        c.restore();
    }
    function line(c, color, width, ...pts) {
        c.beginPath();
        for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
        c.strokeStyle = color;
        c.lineWidth = width;
        c.stroke();
    }

    function paint(level) {
        const rand = Circuit.random(756 * level);
        const [night, sky, haze, gold, pink, blue] = palettes[level - 1];
        accent = blue;
        const top = floor - 0.076 * h,
            u = Math.min(w / 1260, h / 648);
        fill(g, grad(0, top, night, sky, haze, gold), 0, 0, w, h);
        for (let i = 0; i < 180; i++) {
            const x = rand() * w,
                y = rand() * top * 0.56;
            fill(g, '#fff9', x, y, 1 + rand(), 1 + rand());
        }
        if (level > 1 && window.Venues) {
            Venues.paint(g, level, w, h, top, u, rand, palettes[level - 1]);
        } else {
            skyline(rand, top, u, night, gold, pink, blue);
        }
        arena(rand, top, u, blue, pink, gold);
    }
    function skyline(rand, top, u, night, gold, pink, blue) {
        const sy = top * 0.58,
            sr = Math.min(top * 0.33, w * 0.19);
        const sx = w * 0.5;
        glow(g, sx, sy, sr * 1.9, gold, 0.52);
        g.save();
        g.beginPath();
        g.arc(sx, sy, sr, 0, Math.PI * 2);
        g.clip();
        const sun = grad(sy - sr, sy + sr, '#fff2bb', gold, pink);
        fill(g, sun, sx - sr, sy - sr, 2 * sr, sr);
        for (let j = 0; j < 10; j++)
            fill(g, sun, sx - sr, sy + (j * sr) / 10, 2 * sr, sr * (0.095 - j * 0.006));
        g.restore();
        for (let i = 0; i < 30; i++) {
            const x = rand() * w,
                y = rand() * top * 0.8,
                l = rand() * 0.26 * w;
            poly(g, '#ffebf215', x, y, x + l, y - 3, x + l * 0.65, y + rand() * 8, x - 45, y + 5);
        }
        for (let layer = 0; layer < 3; layer++) {
            const color = ['#43255b59', '#241b58a0', '#151333'][layer];
            for (let x = -50; x < w;) {
                const bw = (24 + rand() * 55 + layer * 15) * u;
                const y =
                    top *
                    (0.94 -
                        (0.15 + rand() * 0.55) *
                            (1 - Math.sin((Math.PI * x) / w) * 0.53) *
                            (1 - layer * 0.14));
                fill(g, color, x, y, bw, top - y);
                fill(g, color, x + bw * 0.15, y - bw * 0.16, bw * 0.6, bw * 0.16);
                fill(g, '#10102f44', x, y, bw * 0.42, top - y);
                const edge = x > w / 2 ? x : x + bw - 1;
                fill(g, pink + '80', edge, y, 1, top - y);
                if (rand() < 0.6) {
                    const a = x + bw * 0.28,
                        b = y - rand() * bw;
                    fill(g, color, a, b, 2, y - b);
                    glow(g, a, b, 7, pink);
                    fill(g, '#fff', a, b, 2, 2);
                }
                const lamp = rand() < 0.52 ? blue : gold;
                for (let j = y + 6 * u; j < top; j += 9 * u) {
                    if (rand() > 0.86) continue;
                    for (let k = x + 4 * u; k < x + bw - 4 * u; k += 8 * u) {
                        if (rand() > 0.54) fill(g, lamp + (rand() > 0.78 ? '8a' : '30'), k, j, 4 * u, 3 * u);
                    }
                }
                if (rand() < 0.3) fill(g, blue + 'b0', x + 5 * u, y + 5 * u, 2.6 * u, bw * 0.9);
                x += bw + u * (rand() * 12 - 1);
            }
        }
        // Hanging power cables, watchtowers and floodlights.
        for (const side of [1, -1]) {
            g.save();
            if (side < 0) {
                g.translate(w, 0);
                g.scale(-1, 1);
            }
            for (let i = 0; i < 4; i++) {
                g.beginPath();
                g.moveTo(0, top * (0.18 + i * 0.03));
                g.quadraticCurveTo(w * 0.14, top * (0.45 + i * 0.11), w * (0.32 + i * 0.035), -10);
                g.strokeStyle = '#161333';
                g.lineWidth = i === 3 ? 3 : 1.6;
                g.stroke();
            }
            const x = 0.063 * w,
                y = top * 0.38;
            fill(g, '#13112c', x - 7 * u, y, 14 * u, top - y);
            g.translate(x, y);
            g.rotate(-0.27);
            poly(
                g,
                grad(22, top, '#c1ecff40', '#a2b7ff00'),
                -46 * u,
                0,
                47 * u,
                0,
                180 * u,
                top,
                -65 * u,
                top
            );
            fill(g, '#14112c', -52 * u, -27 * u, 104 * u, 54 * u);
            const neon = side === 1 ? blue : pink;
            for (let i = -2; i <= 2; i++)
                for (let j = -1; j <= 1; j++) {
                    glow(g, i * 19 * u, j * 16 * u, 32 * u, neon, 0.65);
                    fill(g, '#fff7ed', i * 19 * u - 6 * u, j * 16 * u - 4 * u, 12 * u, 8 * u);
                }
            g.restore();
        }
        fill(g, grad(top * 0.5, top, '#22104400', night + 'bb'), 0, top * 0.5, w, top * 0.5);
    }
    function arena(rand, top, u, blue, pink, gold) {
        // A crowd of small horned silhouettes, hand lights and a steel crash barrier.
        for (let i = 0; i < w / (10 * u); i++) {
            const x = rand() * w,
                y = top - (18 + rand() * 68) * u;
            g.save();
            g.translate(x, y);
            g.scale(u, u);
            const col = rand() < 0.5 ? '#141330' : '#211842';
            poly(g, col, -17, 110, -13, 13, -6, 9, -9, -9, -3, -4, 4, -4, 10, -9, 7, 8, 15, 15, 19, 110);
            const d = rand() < 0.5 ? 1 : -1;
            line(g, col, 6, 10 * d, 19, 22 * d, 4, 24 * d, -10);
            if (rand() < 0.4) {
                const l = rand() < 0.5 ? pink : blue;
                glow(g, 24 * d, -20, 20, l, 0.6);
                line(g, l, 3.5, 24 * d, -10, 28 * d, -30);
            }
            if (rand() < 0.32) fill(g, gold, 0, 2, 4, 1.5);
            g.restore();
        }
        fill(g, '#100e28', 0, top - 15 * u, w, 15 * u);
        const rail = g.createLinearGradient(0, 0, w, 0);
        rail.addColorStop(0, blue);
        rail.addColorStop(0.5, '#ffe4fc');
        rail.addColorStop(1, pink);
        g.shadowBlur = 12;
        g.shadowColor = pink;
        fill(g, rail, 0, top - 11 * u, w, 3 * u);
        g.shadowBlur = 0;
        for (let i = 0; i < w; i += 100 * u) fill(g, '#130d2d', i, top - 14 * u, 9 * u, 11 * u);
        fill(g, grad(top, h, '#58406e', '#31214c', '#100e27', '#0a091d'), 0, top, w, h - top);
        for (let i = -16; i < 17; i++)
            line(g, '#110d287a', 1.6, w / 2 + (i * w) / 16, top, w / 2 + (i * w) / 6, h);
        for (let i = 0; i < 8; i++) fill(g, '#110d2855', 0, top + (i * i + 1) * u * 4, w, 1.8);
        g.save();
        g.translate(w / 2, floor);
        g.scale(1, 0.155);
        for (const r of [253, 260, 380]) {
            g.beginPath();
            g.arc(0, 0, r * u, 0, Math.PI * 2);
            g.strokeStyle = '#dbadfc33';
            g.lineWidth = (r === 253 ? 3 : 9) * u;
            g.stroke();
        }
        for (let j = 0; j < 2; j++) glow(g, (j ? 1 : -1) * 0.31 * w, 0, w * 0.27, j ? pink : blue, 0.34);
        g.restore();
        for (let i = 0; i < 390; i++)
            fill(g, '#ffe4fc1c', rand() * w, top + rand() * (h - top), rand() * 13 * u, rand() * 2 * u);
        fill(g, grad(0, h, '#0d0c26b0', '#16123900', '#0d0c2600', '#0c0b22fa'), 0, 0, w, h);
    }

    function ground(x, y, size, shade) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, 0.14);
        glow(ctx, 0, 0, size * 0.69, shade, 0.55);
        glow(ctx, 0, 0, size * 0.6, '#070319');
        ctx.fillStyle = '#0a061bbb';
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.38, size * 0.21, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    function start(venue, battle, reduced, dt) {
        w = world.clientWidth;
        h = world.clientHeight;
        if (!w || !h) return false;
        const mobile = w < 720 && h > w,
            short = h < 500;
        floor = h * (battle ? (mobile ? 0.59 : short ? 0.75 : 0.775) : mobile ? 0.531 : 0.697);
        high = battle ? Math.min(w * 0.215, h * 0.447) : Math.min(h * 0.51, w * (mobile ? 0.42 : 0.32));
        scale = Math.min(w / 1200, high / 240);
        pixel = Math.min(1.65, devicePixelRatio, 2400 / w);
        const id = [venue, w, h, battle, pixel].join();
        if (id !== key) {
            key = id;
            world.width = bg.width = Math.round(w * pixel);
            world.height = bg.height = Math.round(h * pixel);
            g.scale(pixel, pixel);
            paint(venue);
        }
        now += dt;
        ctx.setTransform(pixel, 0, 0, pixel, 0, 0);
        shake = Math.max(0, shake - dt * 41);
        if (shake > 0 && !reduced)
            ctx.translate(Math.sin(now * 150) * shake, Math.cos(now * 120) * shake * 0.6);
        const pan = battle ? (600 - center) * scale * 0.24 : 0;
        const padding = battle ? 0.085 * w : 2;
        ctx.drawImage(bg, -padding + pan, -2, w + padding * 2, h + 4);
        if (!reduced)
            for (let i = 0; i < 48; i++) {
                const x = (i * 191 + now * (7 + (i % 9))) % w;
                const y = floor - ((i * 389 + now * (19 + (i % 11))) % (floor * 0.82));
                ctx.globalAlpha = 0.4 + 0.34 * Math.cos(now * 3 + i);
                fill(ctx, i % 2 ? accent : '#ffc588', x, y, 1.5 + (i % 3), 2);
            }
        ctx.globalAlpha = 1;
        return true;
    }
    function preview(venue, player, enemy, reduce, dt) {
        if (!start(venue, false, reduce, dt)) return;
        [player, enemy].forEach((c, i) => {
            const spread = w < 720 ? 0.244 : 0.242;
            const x = w * (0.5 + (i ? spread : -spread));
            ground(x, floor, high, i ? '#ff376b' : '#42daf9');
            Beasts.draw(ctx, c, x, floor, high, !i, {
                time: reduce ? 0 : now + i * 1.7,
                state: 'idle',
                progress: 0,
                crowned: venue === 6 && i === 1,
            });
        });
    }
    function stamp(x, y, msg, color, size) {
        ctx.save();
        ctx.translate(x, y);
        ctx.transform(1, 0, -0.12, 1, 0, 0);
        ctx.font = size + 'px Anton, Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.lineWidth = size * 0.21;
        ctx.strokeStyle = '#100e28';
        ctx.strokeText(msg, 0, 0);
        ctx.fillStyle = color;
        ctx.fillText(msg, 0, 0);
        ctx.restore();
    }
    // A striped marker shows the true collision interval. Its timer stays at
    // the top of the stage so neither fighter can obscure the escape window.
    function warning(zone, px, player, unit, reduced) {
        const t = zone.progress;
        if (zone.safeCenter) {
            fill(
                ctx,
                '#59ffab44',
                px(zone.x - zone.radius),
                floor - high,
                zone.radius * scale * 2,
                high + 20 * unit
            );
            fill(
                ctx,
                '#59ffab',
                px(zone.x - zone.radius),
                floor + 9 * unit,
                zone.radius * scale * 2,
                6 * unit
            );
        }
        for (const [left, right] of Duel.bands(zone)) {
            dangerBand(px((left + right) / 2), (right - left) * scale * 0.5, unit, zone.color, t, reduced);
        }
    }
    function dangerBand(x, radius, unit, color, t, reduced) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - radius, 0, 2 * radius, floor + 14 * unit);
        ctx.clip();
        const a = ctx.createLinearGradient(0, floor - high * 1.7, 0, floor);
        a.addColorStop(0, color + '00');
        a.addColorStop(1, color + '88');
        fill(ctx, a, x - radius, 0, 2 * radius, floor);
        const y = floor + 12 * unit;
        fill(ctx, '#100d29e0', x - radius, y - 25 * unit, 2 * radius, 25 * unit);
        for (let j = -1; j < 16; j++) {
            const l = x - radius + ((j + (reduced ? 0 : (now * 2) % 1)) * radius) / 7;
            poly(
                ctx,
                color,
                l,
                y,
                l + 0.07 * radius,
                y,
                l + 0.17 * radius,
                y - 24 * unit,
                l + 0.1 * radius,
                y - 24 * unit
            );
        }
        ctx.restore();
        for (const sign of [-1, 1]) {
            const start = x + sign * radius;
            line(ctx, color, 3 * unit, start, floor - high * (0.4 + t), start, floor + 15 * unit);
            for (let i = 0; i < 6; i++) {
                const y = floor - high * (reduced ? i / 6 : (now + i / 6) % 1);
                fill(ctx, color, start + sign * unit * 4, y, 3 * unit, 8 * unit);
            }
        }
    }
    function warningText(zone, player, unit) {
        const inside = Duel.danger(zone, player.x);
        const t = zone.progress,
            color = inside ? zone.color : '#53ffbe';
        const label = Math.max(18, 25 * unit),
            width = Math.min(w * 0.47, 220 * unit);
        const base = h * (h > w ? 0.294 : 0.273);
        stamp(
            w / 2,
            base,
            (zone.inherited ? 'ECHO · ' : '') +
                zone.name.toUpperCase() +
                (zone.pulse ? ' ' + zone.pulse + '/2' : ''),
            color,
            label
        );
        fill(ctx, '#110d29', w / 2 - width / 2 - 2, base + 6, width + 4, 9);
        fill(ctx, color, w / 2 - width / 2, base + 8, width * t, 5);
        if (!inside) stamp(w / 2, base + label + 18, zone.pulse ? 'STAY' : 'CLEAR', '#75ffbe', label * 0.77);
        else if (zone.direction || zone.safeCenter) {
            const dir = zone.direction || Math.sign(zone.x - player.x);
            stamp(w / 2, base + label + 18, dir > 0 ? 'RIGHT  »' : '«  LEFT', '#fff6ad', label * 0.84);
        }
    }
    const echoColors = {
        Normal: '#ffe578',
        Toxic: '#bdff55',
        Volcanic: '#ff9553',
        Cybernetic: '#5bfbff',
    };
    const ally = '#51f3ef';
    const finaleColors = { Viper: '#b7f53a', Phantom: '#d77dff' };

    // Friendly assists paint a thin turquoise runway. Reserve the striped
    // danger area and the overhead warning for attacks that can hurt you.
    function allyLane(zone, px, unit, reduced) {
        const x = px(zone.x),
            r = zone.radius * scale;
        const t = zone.progress,
            acid = zone.signature === 'Viper';
        const tint = finaleColors[zone.signature];
        ctx.save();
        ctx.translate(x, floor);
        const field = ctx.createLinearGradient(0, -high * 0.42, 0, 0);
        field.addColorStop(0, tint + '00');
        field.addColorStop(1, ally + '88');
        fill(ctx, field, -r, -high * 0.42, 2 * r, high * 0.42);
        // Inward charge bars meet at impact, without changing the hit width.
        const d = unit * 5;
        for (const side of [1, -1]) {
            ctx.save();
            ctx.scale(side, 1);
            line(ctx, '#0c2944', d * 1.7, r, -4 * d, r, 0, 0, 0);
            line(ctx, ally, d * 0.85, r, -4 * d, r, 0, 0, 0);
            fill(ctx, tint, r * (1 - t), -d, r * t, d * 0.7);
            poly(ctx, ally, r - d, -4 * d, r, -6 * d, r + d, -4 * d, r, -2 * d);
            if (!reduced) {
                for (let i = 0; i < 9; i++) {
                    const p = (t * 1.6 + i * 0.618) % 1;
                    const u = (r * (i + 0.5)) / 9;
                    const v = -p * high * (acid ? 0.4 : 0.6);
                    ctx.globalAlpha = 1 - p;
                    if (acid) {
                        ctx.beginPath();
                        ctx.arc(u, v, (0.6 + (i % 3) * 0.4) * d, 0, Math.PI * 2);
                        ctx.lineWidth = 1.6 * unit;
                        ctx.strokeStyle = tint;
                        ctx.stroke();
                    } else {
                        line(ctx, tint, 2 * unit, u, v, u - d, v + 4 * d);
                    }
                }
            }
            ctx.restore();
        }
        ctx.restore();
    }

    function allyTag(zone, px, unit) {
        const size = Math.max(12, Math.min(18, unit * 15));
        const half = size * 4.4;
        const x = Math.min(w - half - 4, Math.max(half + 4, px(zone.x)));
        const y = Math.min(floor + 10 * unit + size * 1.56, h * 0.833);
        poly(
            ctx,
            '#0a1736',
            x - half,
            y + 3,
            x - half + 5,
            y - size,
            x + half,
            y - size,
            x + half - 5,
            y + 3
        );
        stamp(x, y, 'ALLY · ' + zone.name.toUpperCase(), ally, size);
    }

    function finaleImpact(e, px, unit, reduced, foreground) {
        const t = e.life / 0.46;
        if (t >= 1 || (foreground && reduced)) return;
        const r = e.radius * scale,
            acid = e.signature === 'Viper';
        const tint = finaleColors[e.signature];
        ctx.save();
        ctx.translate(px(e.laneX), floor);
        ctx.scale(e.direction || 1, 1);
        ctx.globalAlpha = (1 - t * t) * (e.missed ? 0.55 : 1);
        if (!foreground) fill(ctx, ally, -r, -4 * unit, r * 2, 4 * unit);
        if (reduced) {
            fill(ctx, tint, -r, -9 * unit, r * 2, 5 * unit);
        } else if (acid) {
            // Alternating jets crest at different heights, then break into drops.
            for (let i = -5; i <= 5; i++) {
                // Keep the high jets behind the faces. Short sprays frame the feet.
                if (Boolean(i % 2) !== foreground) continue;
                const u = (i * r) / 5.65;
                const jet = foreground ? 0.38 + 0.09 * Math.cos(i * 3.5) : 0.7 + 0.27 * Math.cos(i * 16);
                const v = -high * jet * Math.sin(Math.PI * t ** 0.63);
                const a = (i + 3) * unit * t * 9;
                const spray = ctx.createLinearGradient(0, v, 0, 0);
                spray.addColorStop(0, tint + 'c0');
                spray.addColorStop(1, '#18f8c750');
                ctx.beginPath();
                ctx.moveTo(u - r * 0.12, 0);
                ctx.quadraticCurveTo(u, v * 0.65, u + a, v);
                ctx.quadraticCurveTo(u + a * 0.35, v * 0.54, u + r * 0.12, 0);
                ctx.fillStyle = spray;
                ctx.fill();
                glow(ctx, u, -6 * unit, r * 0.39, ally, foreground ? 0.4 : 0.74);
                for (let j = 0; j < 3; j++) {
                    ctx.beginPath();
                    ctx.arc(u + a + 7 * j * unit, v - t * 46 * unit * j, (5 - j) * unit, 0, 2 * Math.PI);
                    ctx.fillStyle = j ? tint : '#edffab';
                    ctx.fill();
                }
            }
        } else {
            const sweep = Math.min(1, t * 4);
            // Cross the two slashes through the victim, one on each side.
            const side = foreground ? 1 : -1;
            const y = -high * (0.48 + t * side * 0.21);
            const rise = high * side * 0.43;
            ctx.beginPath();
            ctx.moveTo(-r, y - rise);
            ctx.quadraticCurveTo(-r * (1 - sweep), y + 0.5 * rise, r * (2 * sweep - 1), y + rise);
            for (const [weight, color] of [
                [21, tint + '66'],
                [10, tint],
                [5, ally],
                [2, '#ffffff'],
            ]) {
                ctx.strokeStyle = color;
                ctx.lineWidth = weight * unit * (1 - t);
                ctx.stroke();
            }
            if (!foreground) glow(ctx, 0, -high * 0.46, high * 0.49, tint, 0.54);
        }
        ctx.restore();
    }

    // Compose the rig at full opacity first. Tinting the assembled silhouette
    // keeps the arm and jaw joints from showing through a translucent body.
    let hologram, silhouette;
    function drawEcho(echo, fighters, px, reduced) {
        const ghost = echo.ghost;
        const color = finaleColors[ghost.signature] || echoColors[echo.element];
        const donor = echo.donor || fighters[0].creature;
        const dir = ghost.facingRight ? 1 : -1;
        const x = px(ghost.x);
        const overlap = Math.min(...fighters.map((f) => Math.abs(px(f.x) - x))) / high;
        const lift = reduced ? 0 : Math.max(0, 0.48 - overlap) * 0.59;
        const size = high * 0.82;
        const y = floor + ghost.y * scale - high * (0.09 + lift);
        const opacity = ghost.alpha * 0.91;
        if (!hologram) {
            const canvas = document.createElement('canvas');
            canvas.width = 640;
            canvas.height = 448;
            hologram = canvas.getContext('2d');
            silhouette = canvas.cloneNode().getContext('2d');
        }
        const c = hologram;
        c.clearRect(0, 0, 640, 448);
        Beasts.draw(c, donor, 320, 400, 360, ghost.facingRight, {
            time: reduced ? 0 : now,
            state: ghost.state,
            progress: ghost.progress,
            heavy: ghost.heavy,
        });
        c.save();
        c.globalCompositeOperation = 'source-atop';
        const tint = c.createLinearGradient(0, 30, 0, 400);
        tint.addColorStop(0, '#c3fff9aa');
        tint.addColorStop(0.34, color + '4d');
        tint.addColorStop(0.72, '#38ccffb2');
        tint.addColorStop(1, '#a86affa6');
        fill(c, tint, 0, 0, 640, 448);
        for (let i = reduced ? 0 : (now * 55) % 8; i < 448; i += 8) {
            fill(c, '#ecffff52', 0, i, 640, 2);
        }
        c.restore();

        ctx.save();
        ctx.translate(x, y);
        const ratio = size / 360;
        ctx.scale(ratio, ratio);
        ctx.globalAlpha = opacity;
        glow(ctx, 0, -183, 265, color, 0.48);
        if (ghost.signature === 'Phantom' && !reduced) {
            ctx.globalAlpha = opacity * 0.23;
            ctx.drawImage(c.canvas, -320 - dir * 99, -427);
        }
        // A narrow outline in the donor color and a separated scan trail.
        silhouette.clearRect(0, 0, 640, 448);
        silhouette.drawImage(c.canvas, 0, 0);
        silhouette.save();
        silhouette.globalCompositeOperation = 'source-in';
        fill(silhouette, color, 0, 0, 640, 448);
        silhouette.restore();
        ctx.globalAlpha = opacity * 0.76;
        ctx.drawImage(silhouette.canvas, -320 + dir * 4, -405);
        ctx.drawImage(silhouette.canvas, -320 - dir * 4, -399);
        if (!reduced) {
            ctx.globalAlpha = opacity * 0.3;
            for (let i = 0; i < 24; i++) {
                const row = (i * 91 + 120 * now) % 391;
                const length = 24 + 38 * (1 + Math.sin(i * 13 + now * 7));
                ctx.drawImage(silhouette.canvas, 0, row, 640, 5, -320 - dir * length, row - 400, 640, 5);
            }
        }
        ctx.globalAlpha = opacity * 0.9;
        ctx.drawImage(c.canvas, -320, -400);
        ctx.restore();
    }

    function markTimer(echo, foe, px, unit) {
        const color = echoColors[echo.element];
        const radius = Math.max(14, unit * 16);
        const remaining = Math.min(1, echo.mark / Echo.window);
        const x = px(foe.x),
            y = floor + foe.y * scale - high * 0.13;
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.arc(0, 0, radius + 3, 0, 2 * Math.PI);
        ctx.fillStyle = '#100e28';
        ctx.fill();
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI * (remaining * 2 - 0.5));
        ctx.strokeStyle = color;
        ctx.lineWidth = radius * 0.22;
        ctx.stroke();
        const d = radius * 0.43;
        for (const offset of [-d, 0]) {
            line(ctx, '#fffdef', radius * 0.17, offset, -d, offset + d, 0, offset, d);
        }
        ctx.restore();
    }

    function shieldIcon(x, y, radius, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(radius, radius);
        ctx.lineJoin = 'round';
        poly(ctx, '#161235', 0, -1, 0.88, -0.62, 0.74, 0.36, 0, 1, -0.74, 0.36, -0.88, -0.62);
        ctx.strokeStyle = '#161235';
        ctx.lineWidth = 0.52;
        ctx.stroke();
        ctx.strokeStyle = color;
        ctx.lineWidth = 0.23;
        ctx.stroke();
        poly(ctx, color, 0, -0.64, 0.54, -0.4, 0.44, 0.18, 0, 0.62);
        ctx.restore();
    }

    // One crest per ten points of Mend, circling low to keep the guard arc clear.
    function mendShield(x, y, strength, unit, reduced) {
        const count = Math.min(3, Math.ceil(strength / 10));
        for (let i = 0; i < count; i++) {
            const angle = reduced ? (i - (count - 1) / 2) * 0.91 : now * 2.45 + (i * Math.PI * 2) / count;
            const front = Math.cos(angle);
            const sx = x + high * 0.36 * Math.sin(angle);
            const sy = y - high * (0.19 - front * 0.09);
            const radius = (10.5 + 2.5 * front) * unit;
            glow(ctx, sx, sy, radius * 2.1, '#ffb122', 0.72);
            shieldIcon(sx, sy, radius, echoColors.Normal);
        }
    }

    function shieldAmount(x, y, amount, unit) {
        const color = amount > 0 ? echoColors.Normal : '#78f5ff';
        shieldIcon(x - unit * 17, y - unit * 8, unit * 9, color);
        stamp(x + 8 * unit, y, (amount > 0 ? '+' : '−') + Math.abs(amount), color, unit * 21);
    }

    function echoBurst(e, x, y, playerX, unit, reduced) {
        const t = e.life;
        const color = echoColors[e.element];
        const reaction = e.type === 'echoReact';
        const cast = e.type === 'echoCast';
        const miss = e.type === 'echoMiss';
        const signs = { Normal: '+', Toxic: '−', Volcanic: '−', Cybernetic: '+' };
        const label = reaction
            ? e.name.toUpperCase() +
              (e.boosted ? '!' : '') +
              (e.shield ? '' : ' ' + signs[e.element] + e.amount)
            : cast
              ? 'ECHO!'
              : miss
                ? { range: 'TOO FAR', guard: 'BLOCKED', evade: 'DODGED', armor: 'ARMOR' }[e.reason]
                : e.type === 'echoMark'
                  ? 'MARKED'
                  : '';
        const life = reaction ? 0.7 : cast || label ? 0.44 : 0.31;
        if (t >= life) return;
        const p = t / life;
        const fade = Math.min(1, (1 - p) * 3);
        ctx.save();
        ctx.globalAlpha = fade;
        if (!reduced && !miss && e.type !== 'echoMark') {
            const r = high * (0.08 + Math.sqrt(p) * (reaction ? 0.53 : cast ? 0.47 : 0.18));
            ctx.save();
            ctx.translate(x, y);
            ctx.globalAlpha = (1 - p) * 0.86;
            glow(ctx, 0, 0, r, color, 0.53);
            if (reaction && (e.element === 'Normal' || e.element === 'Cybernetic')) {
                // Energy travels back to the fighter who triggered the reaction.
                for (let i = 0; i < 9; i++) {
                    const a = Math.min(1, Math.max(0, p * 1.7 - i * 0.077));
                    const dx = (playerX - x) * a,
                        dy = -Math.sin(Math.PI * a) * high * 0.39;
                    glow(ctx, dx, dy, 14 * unit, color);
                    fill(ctx, '#ffffff', dx - unit * 2, dy - unit * 2, unit * 4, unit * 4);
                }
            }
            ctx.lineWidth = (1 - p) * unit * 4;
            ctx.strokeStyle = color;
            for (let i = 0; i < 8; i++) {
                ctx.rotate(Math.PI * 0.25);
                ctx.beginPath();
                if (reaction && e.element === 'Toxic') {
                    ctx.arc(r, 0, unit * ((i % 3) + 1) * 4, 0, Math.PI * 2);
                } else if (reaction && e.element === 'Volcanic') {
                    poly(ctx, color, r * 0.63, 0, r, -0.1 * r, 1.28 * r, 0, r, 0.1 * r);
                } else {
                    ctx.arc(0, 0, r, 0, 0.54);
                }
                ctx.stroke();
            }
            ctx.restore();
        }
        const rise = reduced ? 0 : p * 18 * unit;
        if (label) {
            const sx = Math.max(71 * unit, Math.min(w - 71 * unit, x));
            stamp(sx, y + high * 0.28 - rise, label, color, (reaction ? 23 : 19) * unit);
        }
        if (e.damage) stamp(x, y + 8 * unit - rise, '−' + e.damage, color, 18 * unit);
        if (e.shield > 0) shieldAmount(playerX, floor - high * 0.33 - rise, e.shield, unit);
        ctx.restore();
    }

    function event(e) {
        if (e.type.startsWith('echo')) {
            if (e.type === 'echoWarning') return; // Live warning uses the simulation clock.
            if (e.signature && (e.type === 'echoStrike' || e.type === 'echoMiss')) {
                fx.push({ ...e, type: 'finale', life: 0, missed: e.type === 'echoMiss' });
            }
            // A same-tick confirmation should replace MARKED immediately.
            if (e.type !== 'echoStrike') {
                fx = fx.filter((old) => old.type !== 'echoMiss' && old.type !== 'echoMark');
            }
            if (e.type === 'echoMiss' && fx.some((old) => old.type === 'echoReact')) return;
            fx.push({ ...e, life: 0 });
            return;
        }
        const heavy = e.move !== 'jab',
            thump = ['hit', 'break', 'parry', 'block', 'hazardHit'].includes(e.type);
        if (thump) shake = heavy ? 8 : 3;
        const label = {
            hazardMiss: 'RIVAL OPEN!',
            hazardHit: 'CRUSH!',
            fusion: e.name?.toUpperCase(),
            parry: e.source === 0 ? 'PARRIED!' : 'RIVAL PARRY',
            break: 'BREAK!',
            hit: e.counter ? 'COUNTER!' : e.armored ? 'ARMOR' : null,
            block: 'BLOCK',
            evade: 'EVADE',
            heal: '+' + e.amount,
            phase: 'FRENZY!',
            ready: 'READY!',
        }[e.type];
        if (!thump && !label && e.type !== 'tick' && e.type !== 'hazardPulse') return;
        // Keep the most recent impact readable during chains and stacked poison.
        if (e.type === 'tick') {
            const prior = fx.find((old) => old.type === 'tick' && old.target === e.target && old.life < 0.14);
            if (prior) {
                prior.damage += e.damage;
                prior.absorbed = (prior.absorbed || 0) + (e.absorbed || 0);
                return;
            }
        }
        if (thump) fx = fx.filter((old) => !old.thump || old.target !== e.target);
        const color =
            {
                fusion: '#7affed',
                parry: '#54faff',
                heal: '#5bff9b',
                block: '#9ad9ff',
                phase: '#ff3768',
                tick: '#bbf568',
            }[e.type] || (heavy ? '#ffce33' : '#fff6ec');
        fx.push({ ...e, thump, label, color, life: 0, seed: Math.random() * 6, heavy });
    }
    function battle(venue, duel, reduced, dt, after) {
        if (!start(venue, true, reduced, dt)) return;
        const fighters = duel.fighters;
        // Follow the midpoint and widen to keep both silhouettes visible, even on a phone.
        const echo = duel.echo;
        const ghostX = echo?.ghost?.x ?? fighters[0].x;
        const min = Math.min(fighters[0].x, fighters[1].x, ghostX),
            max = Math.max(fighters[0].x, fighters[1].x, ghostX);
        // A small landscape replay needs room above the horns for attack tells.
        const limit = replay ? (0.52 * h) / high : w < 720 ? 1.85 : 1.13;
        const target = Math.min(w / scale / (max - min + 364), limit);
        if (seek && !reduced) {
            zoom = target;
            center = (min + max) / 2;
        }
        seek = false;
        const ease = reduced ? 0 : 1 - Math.exp(-dt * 7);
        zoom = Math.min(zoom + (target - zoom) * ease, target);
        center += ((min + max) / 2 - center) * ease * 0.76;
        scale *= zoom;
        high *= zoom;
        const radius = (w * 0.5) / scale;
        center = Math.max(max + 174 - radius, Math.min(min - 174 + radius, center));
        const unit = Math.max(0.72, high / 250),
            px = (x) => w / 2 + (x - center) * scale;
        for (const f of fighters) {
            const x = px(f.x);
            ground(x, floor, high, f.index ? '#ff376b' : '#42daf9');
        }
        if (echo?.warning) allyLane(echo.warning, px, unit, reduced);
        const cues = [];
        for (const e of fx) if (e.type === 'finale') finaleImpact(e, px, unit, reduced, false);
        if (echo?.ghost) drawEcho(echo, fighters, px, reduced);
        if (duel.hazard) warning(duel.hazard, px, fighters[0], unit, reduced);
        for (const f of [...fighters].sort((a, b) => Number(!a.attack) - Number(!b.attack)).reverse()) {
            const x = px(f.x),
                y = floor + f.y * scale,
                front = f.facingRight ? 1 : -1;
            const power = f.state === 'windup' && f.move !== 'jab' && f.move !== 'hazard';
            if (power || f.meter >= 100 || f.buff > 0)
                glow(
                    ctx,
                    x,
                    y - high * 0.5,
                    high * 0.72,
                    power ? '#ff344b' : '#ffce36',
                    0.35 + Math.sin(now * 20) * 0.1
                );
            Beasts.draw(ctx, f.creature, x, y, high, f.facingRight, {
                time: now,
                crowned: f.index === 1 && duel.style === 'Apex',
                state: f.state,
                progress: after ? Math.min(1, after * 2.5) : f.progress,
                heavy: f.heavy,
                move: f.move,
                reduce: reduced,
                distance: Math.abs(fighters[0].x - fighters[1].x) * scale,
            });
            if (f.shield > 0) mendShield(x, y, f.shield, unit, reduced);
            if (f.state === 'guard') {
                const color = f.parry > 0 ? '#ffda49' : '#5decff';
                ctx.save();
                ctx.translate(x, y - high * 0.46);
                ctx.scale(front, 1);
                ctx.beginPath();
                ctx.arc(high * 0.015, 0, high * 0.55, -0.9, 0.9);
                ctx.lineWidth = 6 * scale;
                ctx.strokeStyle = color;
                ctx.fillStyle = color + '26';
                ctx.stroke();
                ctx.fill();
                ctx.restore();
            }
            const up = Math.max(h * 0.22, y - high - 11 * unit);
            // Side identity follows the fighter through cross-ups and mirror bouts.
            const side = f.index ? '#ff4376' : '#51f3ef';
            const mark = Math.min(floor + high * 0.065, h * 0.812);
            poly(ctx, side, x - 13 * unit, mark, x + 13 * unit, mark, x, mark + 9 * unit);
            line(ctx, side, 3 * unit, x - 35 * unit, mark, x + 35 * unit, mark);
            cues.push(() => {
                if (f.state === 'windup' && f.attack?.reversal) {
                    fill(ctx, '#1d102e', x - 70 * unit, up - 25 * unit, 140 * unit, 25 * unit + 5);
                    stamp(x, up, '↶ ' + f.move.toUpperCase() + '!', '#fdabfa', 22 * unit);
                    fill(ctx, '#150d27', x - 70 * unit, up + 4, 140 * unit, 6);
                    fill(ctx, '#ff77dc', x - 70 * unit, up + 4, 140 * f.progress * unit, 6);
                } else if (f.intent) stamp(x, up, 'RIVAL ' + f.intent, '#ffda49', 20 * unit);
                else if (f.reading || (f.openFor > 0 && f.parry))
                    stamp(x, up, 'RIVAL PARRY', '#ffda49', 20 * unit);
                else if (f.openFor > 0 && !f.buff) stamp(x, up, 'OPEN!', '#51f3ef', 23 * unit);
                else if (power) {
                    fill(ctx, '#150d27', x - 55 * unit, up - 25 * unit, 110 * unit, 25 * unit + 5);
                    stamp(x, up, f.move === 'special' ? 'SPECIAL!' : 'HEAVY!', '#ffb03a', 23 * unit);
                    fill(ctx, '#150d27', x - 55 * unit, up + 4, 110 * unit, 6);
                    fill(ctx, '#ff5256', x - 55 * unit, up + 4, 110 * f.progress * unit, 6);
                } else if (f.state === 'windup' && f.index === 1 && f.move === 'jab') {
                    stamp(x, up, 'JAB', '#fff', 18 * unit);
                } else if (f.buff > 0) stamp(x, up, 'POWER UP', '#ffda49', 19 * unit);
            });
            if (f.poison > 0 || f.burn > 0) {
                for (let i = 0; i < 7; i++)
                    glow(
                        ctx,
                        x + Math.sin(i * 8 + now * 2) * high * 0.35,
                        y - high * ((i * 0.25 + now * 0.7) % 0.7),
                        high * 0.082,
                        f.poison > 0 ? '#abff25' : '#ff791c',
                        0.8
                    );
            }
        }
        for (const e of fx) if (e.type === 'finale') finaleImpact(e, px, unit, reduced, true);
        if (!reduced && after > 0 && after < 0.42) {
            ctx.save();
            const p = after / 0.42;
            ctx.globalAlpha = Math.sin(Math.PI * p) * 0.4;
            ctx.translate(w / 2, h * 0.48);
            for (let i = 0; i < 50; i++) {
                ctx.rotate(Math.PI / 25);
                const r = h * (0.31 + 0.18 * Math.sin(i * 9) ** 2 + p * 0.25);
                poly(ctx, i % 3 === 0 ? '#ffb638' : '#fff8cc', r, 0, w, 22, w, 44);
            }
            ctx.restore();
        }
        for (const e of fx) {
            e.life += dt;
            if (e.type === 'finale') continue;
            const t = e.life,
                x = px(e.x),
                y = floor + e.y * scale;
            if (e.type.startsWith('echo')) {
                echoBurst(e, x, y, px(fighters[0].x), unit, reduced);
                continue;
            }
            if (!reduced && e.type.startsWith('hazard') && t < 0.41) {
                const col =
                    e.name === 'Acid Wake' ? '#ceff51' : e.name === 'Ghost Step' ? '#dc68fa' : '#ffcf44';
                ctx.save();
                ctx.globalAlpha = 1 - t / 0.41;
                for (const [lo, hi] of e.bands) {
                    for (let k = 0; k <= 12; k++) {
                        const dx = px(lo + ((hi - lo) * k) / 12);
                        const end = floor - high * (0.3 + Math.sin(k * 13) * 0.25 + t * 2);
                        poly(
                            ctx,
                            col,
                            dx - 11 * unit,
                            floor,
                            dx + (k - 6) * t * 30,
                            end,
                            dx + 16 * unit,
                            floor
                        );
                    }
                    glow(ctx, px((lo + hi) / 2), floor, high * 0.8, col, 0.66);
                }
                ctx.restore();
            }
            if (!reduced && e.thump && t < 0.24) {
                const s = t / 0.24;
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(e.seed);
                ctx.globalAlpha = 1 - s;
                for (let j = 0; j < 12; j++) {
                    ctx.rotate(Math.PI / 6);
                    const d = s * high * 0.45,
                        l = (0.18 + 0.12 * Math.sin(j * 14)) * (e.heavy ? 1.5 : 1) * high;
                    poly(ctx, j % 3 ? e.color : '#fff', d, 0, d + l, 0, d, high * 0.067 * (1 - s));
                }
                glow(ctx, 0, 0, high * 0.3, '#ffffff');
                ctx.restore();
            }
            ctx.globalAlpha = Math.min(1, (0.72 - t) * 5);
            const tx = Math.min(w - 58 * unit, Math.max(58 * unit, x + (x < w / 2 ? -1 : 1) * high * 0.22));
            const ty = y - (34 + t * 96) * unit;
            if (e.type === 'hazardMiss') {
                const rival = fighters[e.source];
                if (rival.state === 'hurt' && t < 0.52)
                    stamp(
                        Math.max(75 * unit, Math.min(w - 75 * unit, px(rival.x))),
                        Math.max(h * 0.23, floor - high - 13 * unit),
                        e.label,
                        '#51f3ef',
                        22 * unit
                    );
            } else if (e.label) stamp(tx, ty - 29 * unit, e.label, e.color, 24 * unit);
            if (e.damage)
                stamp(tx, ty, '−' + e.damage, e.color, (e.type === 'tick' ? 18 : e.heavy ? 37 : 28) * unit);
            if (e.absorbed > 0) shieldAmount(tx, ty + (e.damage ? 24 * unit : 0), -e.absorbed, unit);
            ctx.globalAlpha = 1;
        }
        fx = fx.filter((e) => e.life < 0.71);
        // Priority tells sit over floating damage, healing and assist effects.
        for (const drawCue of cues) drawCue();
        if (echo?.warning) allyTag(echo.warning, px, unit);
        if (echo?.mark > 0 && !after) markTimer(echo, fighters[1], px, unit);
        if (duel.hazard) warningText(duel.hazard, fighters[0], unit);
    }
    return {
        preview,
        battle,
        event,
        clear(seconds) {
            shake = 0;
            fx = [];
            center = 600;
            zoom = 1;
            seek = Number.isFinite(seconds);
            if (seek) now = seconds;
        },
    };
}
const Ring = createRing(document.querySelector('#world'));
