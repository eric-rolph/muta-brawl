// The scenery is painted once per venue and viewport. Keep collision and drawing
// in the same 1200-unit coordinate system, including ultrawide and touch screens.
const Ring = (() => {
    const world = document.querySelector('#world'),
        ctx = world.getContext('2d');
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
        zoom = 1;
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
        stamp(w / 2, base, zone.name.toUpperCase(), color, label);
        fill(ctx, '#110d29', w / 2 - width / 2 - 2, base + 6, width + 4, 9);
        fill(ctx, color, w / 2 - width / 2, base + 8, width * t, 5);
        if (!inside) stamp(w / 2, base + label + 18, 'CLEAR', '#75ffbe', label * 0.77);
        else if (zone.direction || zone.safeCenter) {
            const dir = zone.direction || Math.sign(zone.x - player.x);
            stamp(w / 2, base + label + 18, dir > 0 ? 'RIGHT  »' : '«  LEFT', '#fff6ad', label * 0.84);
        }
    }
    function event(e) {
        const heavy = e.move !== 'jab',
            thump = ['hit', 'break', 'parry', 'block', 'hazardHit'].includes(e.type);
        if (thump) shake = heavy ? 8 : 3;
        const label = {
            hazardMiss: 'OPEN!',
            hazardHit: 'CRUSH!',
            fusion: e.name?.toUpperCase(),
            parry: 'PARRY!',
            break: 'BREAK!',
            hit: e.counter ? 'COUNTER!' : e.armored ? 'ARMOR' : null,
            block: 'BLOCK',
            evade: 'EVADE',
            heal: '+' + e.amount,
            phase: 'FRENZY!',
            ready: 'READY!',
        }[e.type];
        if (!thump && !label && e.type !== 'tick') return;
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
        const min = Math.min(fighters[0].x, fighters[1].x),
            max = Math.max(fighters[0].x, fighters[1].x);
        const target = Math.min(w / scale / (max - min + 364), w < 720 ? 1.85 : 1.13);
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
            if (f.intent) stamp(x, up, f.intent + '!', '#ffda49', 23 * unit);
            else if (power) {
                stamp(x, up, f.move === 'special' ? 'SPECIAL!' : 'HEAVY!', '#ffb03a', 23 * unit);
                fill(ctx, '#150d27', x - 55 * unit, up + 4, 110 * unit, 6);
                fill(ctx, '#ff5256', x - 55 * unit, up + 4, 110 * f.progress * unit, 6);
            } else if (f.state === 'windup' && f.index === 1 && f.move === 'jab') {
                stamp(x, up, 'JAB', '#fff', 18 * unit);
            } else if (f.buff > 0) stamp(x, up, 'POWER UP', '#ffda49', 19 * unit);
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
            const t = e.life,
                x = px(e.x),
                y = floor + e.y * scale;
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
            if (e.label) stamp(tx, ty - 29 * unit, e.label, e.color, 24 * unit);
            if (e.damage)
                stamp(tx, ty, '−' + e.damage, e.color, (e.type === 'tick' ? 18 : e.heavy ? 37 : 28) * unit);
            ctx.globalAlpha = 1;
        }
        fx = fx.filter((e) => e.life < 0.71);
        if (duel.hazard) warningText(duel.hazard, fighters[0], unit);
    }
    return {
        preview,
        battle,
        event,
        clear() {
            shake = 0;
            fx = [];
            center = 600;
            zoom = 1;
        },
    };
})();
