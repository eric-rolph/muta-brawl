// The scenery is painted once per venue and viewport. Keep collision and drawing
// in the same 1200-unit coordinate system, including ultrawide and touch screens.
function createRing(world, { replay = false } = {}) {
    const ctx = world.getContext('2d');
    const bg = document.createElement('canvas'),
        g = bg.getContext('2d');
    let cover = null,
        previews = [];
    let w,
        h,
        floor,
        scale,
        high,
        pixel,
        key,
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

    function ground(x, y, size) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size / 260, size / 260);
        ctx.fillStyle = '#15151ed9';
        ctx.beginPath();
        ctx.ellipse(-6, 0, 102, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        poly(ctx, '#15151eaa', -114, 2, -43, -4, 74, -6, 99, -4, 19, 3, 54, 6, -148, 6, -86, 2);
        poly(ctx, '#15151eaa', -123, 12, 72, 5, 60, 9);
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
            g.save();
            if (battle) {
                cover = null;
                Venues.paint(g, venue, w, h, floor, Math.min(w / 1260, h / 648), Circuit.random(756 * venue));
            } else {
                cover = Poster.paint(g, w, h, pixel);
                previews = [];
            }
            g.restore();
        }
        now += dt;
        ctx.setTransform(pixel, 0, 0, pixel, 0, 0);
        shake = Math.max(0, shake - dt * 41);
        if (shake > 0 && !reduced)
            ctx.translate(Math.sin(now * 150) * shake, Math.cos(now * 120) * shake * 0.6);
        const pan = battle ? (600 - center) * scale * 0.24 : 0;
        const padding = battle ? 0.085 * w : 0;
        ctx.save();
        ctx.translate(-padding + pan, 0);
        ctx.scale(1 + (padding * 2) / w, 1);
        ctx.drawImage(bg, 0, 0, w, h);
        if (battle && !reduced && Venues.animate)
            Venues.animate(ctx, venue, w, h, floor, Math.min(w / 1260, h / 648), now);
        ctx.restore();
        return true;
    }
    function preview(venue, player, enemy, reduce, dt, style) {
        if (!start(venue, false, reduce, dt)) return;
        const mobile = w < 720 && h > w;
        const size = Math.min(mobile ? 0.764 * w : 0.649 * w, h * (mobile ? 0.845 : 1.155));
        const faceY = (mobile ? 0.33 : 0.408) * h;
        // Close-ups hold a poster pose, with the jaws, arms and eyes still live.
        [player, enemy].forEach((c, i) => {
            const dir = i ? -1 : 1;
            const faceX = w * (i ? 0.78 : 0.22);
            const prev = previews[i];
            // Procedurally rolled rivals can share an id across the two routes.
            const identity = i ? [c.id, c.name, style].join('/') : c.id;
            if (!prev || prev.c !== identity)
                previews[i] = { c: identity, time: now, swap: !!prev };
            const age = now - previews[i].time;
            const punch = reduce || !previews[i].swap ? 0 : Math.max(0, 1 - age / 0.21) ** 3;
            const x = faceX - dir * size * (0.062 + punch * 0.18);
            ctx.save();
            ctx.translate(x, faceY);
            ctx.rotate(dir * (0.032 - punch * 0.1));
            Beasts.draw(ctx, c, 0, size * 0.683, size, !i, {
                poster: true,
                entrance: i && !reduce ? (age - 0.1) / 0.86 : -1,
                style: i ? style : null,
                alternate: i && Beasts.alternate(player, enemy),
                time: reduce ? 0 : now * 0.6 + i * 1.71,
                reduce,
                state: 'idle',
                progress: 0,
                crowned: venue === 6 && i === 1,
            });
            ctx.restore();
        });
        ctx.drawImage(cover, 0, 0, w, h);
    }
    function stamp(x, y, msg, color, size) {
        ctx.save();
        ctx.translate(x, y);
        ctx.transform(1, 0, -0.12, 1, 0, 0);
        ctx.font = size + 'px Anton, Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineJoin = 'round';
        ctx.lineWidth = size * 0.21;
        ctx.strokeStyle = '#171820';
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
        fill(ctx, '#171820e0', x - radius, y - 25 * unit, 2 * radius, 25 * unit);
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
        fill(ctx, '#171820', w / 2 - width / 2 - 2, base + 6, width + 4, 9);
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
        ctx.fillStyle = '#171820';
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
                ? { range: 'ECHO MISSED', guard: 'ECHO BLOCKED', evade: 'ECHO DODGED', armor: 'ECHO STOPPED' }[e.reason]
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

    // Each hit opens with a white contact frame. The black edge and warm
    // core then separate into dry slashes and little droplets of ink.
    function strikeInk(x, y, e, t) {
        const size = high * (e.type === 'wall' ? 0.54 : e.heavy ? 0.4 : 0.267);
        const guard = e.type === 'parry' || e.type === 'block';
        const accent = guard ? '#39d3ce' : e.chase ? '#158f9b' : '#f04322';
        const light = guard ? '#b6fff2' : e.chase ? '#68fff1' : '#ffcf32';
        const ink = '#171820';
        const k = 1 - (1 - t) ** 3;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size, size);
        if (e.type === 'wall') ctx.scale(0.65, 1.28);
        else if (e.chase) ctx.scale(1, 1.43);
        ctx.rotate(e.seed);
        ctx.globalAlpha = Math.min(1, (1 - t) * 1.9);
        for (let j = 0; j < 14; j++) {
            ctx.rotate(0.4488);
            const len = 0.42 + 0.55 * Math.sin(j * 11.45 + e.seed) ** 2 + (j % 5 === 1 ? 0.31 : 0);
            const tip = len * (0.7 + k * 0.63);
            const base = len * (k - 0.26);
            const width = (0.03 + 0.076 * (j % 3 === 0 ? 1 : 0.4)) * (1 - t);
            poly(
                ctx,
                j % 2 ? ink : accent,
                base,
                -width,
                tip,
                0,
                base + width * 1.6,
                width * 0.8,
                base - width,
                2 * width
            );
            poly(ctx, j % 3 ? light : '#fff9dc', base, -width * 0.45, tip * 0.87, 0, base, width * 0.52);
            if (j % 2) {
                const r = 0.013 + 0.021 * (1 - t);
                ctx.fillStyle = j % 3 ? ink : light;
                ctx.beginPath();
                ctx.ellipse(tip + 0.04, -0.09, r * 1.3, r * 0.61, -0.28, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        if (t < 0.51) {
            ctx.scale(1 - t * 1.9, 1 - t * 1.9);
            poly(
                ctx,
                '#fffbe7',
                -0.66,
                0,
                -0.19,
                -0.1,
                -0.28,
                -0.51,
                0.02,
                -0.19,
                0.31,
                -0.61,
                0.2,
                -0.11,
                0.82,
                -0.14,
                0.25,
                0.08,
                0.31,
                0.45,
                0.02,
                0.19,
                -0.32,
                0.6,
                -0.21,
                0.12
            );
        }
        ctx.restore();
    }
    function event(e) {
        if (e.type === 'chase' || e.type === 'wall') {
            if (e.type === 'wall') shake = 6;
            fx.push({ ...e, life: 0, seed: 1.23 });
            return;
        }
        if (e.type === 'windup') {
            fx = fx.filter((old) => !['parry', 'block', 'evade', 'hazardMiss'].includes(old.type));
            return;
        }
        if (e.type.startsWith('echo')) {
            if (e.type === 'echoWarning') return; // Live warning uses the simulation clock.
            if (e.signature && (e.type === 'echoStrike' || e.type === 'echoMiss')) {
                fx.push({ ...e, type: 'finale', life: 0, missed: e.type === 'echoMiss' });
            }
            // A same-tick confirmation should replace MARKED immediately.
            if (e.type !== 'echoStrike') {
                fx = fx.filter((old) => old.type !== 'echoMiss' && old.type !== 'echoMark');
            }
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
    function affliction(f, x, y, reduced) {
        // Edge bubbles and embers read by shape even in a mirror match.
        const phase = reduced ? 0 : now;
        const both = f.poison > 0 && f.burn > 0;
        for (let i = 0; i < 6; i++) {
            const t = (i * 0.43 + phase * 0.98) % 1;
            const side = i % 2 ? -1 : 1;
            const poison = f.poison > 0 && (!both || side === 1);
            const k = (0.45 + 0.55 * Math.sin(i * 12 + 1) ** 2) * Math.sin(Math.PI * t);
            ctx.save();
            ctx.translate(
                x + side * high * (0.275 + 0.07 * Math.sin(i + phase * 3)),
                y - high * (0.055 + 0.61 * t)
            );
            const scale = high * 0.026 * k;
            ctx.scale(scale, scale);
            if (poison) {
                ctx.beginPath();
                ctx.arc(0, 0, 1, 0, Math.PI * 2);
                ctx.strokeStyle = '#171820';
                ctx.lineWidth = 0.5;
                ctx.stroke();
                ctx.fillStyle = '#abe135';
                ctx.fill();
                ctx.fillStyle = '#fffcc5';
                ctx.beginPath();
                ctx.arc(-0.28, -0.33, 0.34, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.rotate(0.2 * Math.sin(i * 3 + phase * 14));
                poly(ctx, '#541927', -1, 0.32, -0.2, -2.66, 0.29, -1.12, 1.33, -1.77, 1, 1, 0, 1.52);
                poly(ctx, '#f54920', -0.79, 0.36, -0.21, -2.06, 0.09, -0.56, 1, -1.3, 0.73, 0.85, 0.1, 1.23);
                poly(ctx, '#ffe94b', -0.49, 0.44, -0.03, -0.71, 0.53, 0.58, 0, 1);
            }
            ctx.restore();
        }
    }
    // A few low, broken arcs stay behind a sliding foot. Keep the upper
    // half of the silhouette completely clear for the next attack.
    function skid(x, size, direction, progress) {
        ctx.save();
        ctx.translate(x, floor);
        const u = size / 250;
        ctx.scale(direction * u, u);
        ctx.globalAlpha *= Math.min(1, (1 - progress) * 2.5);
        const travel = progress * (2 - progress);
        for (let i = 0; i < 5; i++) {
            const v = ((i * 11) % 5) / 5;
            const start = 10 + v * 48;
            const end = start + travel * (62 + v * 126);
            const y = -4 - v * 8;
            const col = i % 2 ? '#171820' : '#fff0c7';
            poly(ctx, col, start, y, end, y - 11 * v, start + 10, y - 3);
            const k = (1 - progress) * 8 + 2;
            ctx.beginPath();
            ctx.ellipse(end + 6, y - 5 - travel * 28 * v, k, k * 0.34, -0.52, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
        }
        ctx.restore();
    }

    // A dry brush trail, with the longest streaks crossing the launch point.
    // Leave the dust there when the hunter brakes or cancels into a swing.
    function chaseTrail(e, f, px) {
        const t = e.life / 0.36;
        if (t >= 1) return;
        const dir = f.facingRight ? 1 : -1;
        const from = px(e.x);
        const x = px(f.x);
        skid(from, high * 0.78, -dir, t);
        ctx.save();
        ctx.translate(from, floor);
        ctx.scale(dir * high, high);
        ctx.globalAlpha = 1 - t * t;
        for (let j = 0; j < 6; j++) {
            const a = -0.04 - t * (0.13 + j * 0.063);
            const b = -0.03 - t * (0.06 + 0.12 * Math.sin(j * 7) ** 2);
            const r = (0.03 + j * 0.005) * Math.sin(Math.PI * t);
            ctx.beginPath();
            ctx.ellipse(a, b, r * 1.5, r, 0.39, 0, Math.PI * 2);
            ctx.fillStyle = j % 2 ? '#fff1cc' : '#e5bb86';
            ctx.fill();
            ctx.lineWidth = 0.009;
            ctx.strokeStyle = '#171820';
            ctx.stroke();
        }
        ctx.translate(((x - from) * dir) / high, 0);
        const length = Math.min(1.7, 1.03 + Math.abs(x - from) / high);
        for (let j = 0; j < 12; j++) {
            const reach = length * (0.67 + 0.31 * Math.sin(j * 11 + t * 6) ** 2);
            const y = -0.08 - j * 0.055;
            const dy = (0.012 + (j % 3) * 0.01) * (1 - t * t);
            poly(ctx, j % 3 ? '#171820' : '#127a8d', 0.13, y - dy, -reach, y + 0.034, 0.06, y + dy);
            poly(ctx, j % 3 ? '#65eadd' : '#fff5ce', 0.1, y, -reach * 0.91, y + 0.033, 0.04, y + dy * 0.8);
        }
        ctx.restore();
    }

    function wallImpact(e, x, y, unit, reduced) {
        const t = e.life / 0.54;
        if (t >= 1) return;
        const edge = x + e.side * high * 0.33;
        if (!reduced && t < 0.56) {
            strikeInk(edge, y, e, t / 0.56);
            ctx.save();
            ctx.translate(edge, y);
            ctx.scale(e.side * high, high);
            ctx.globalAlpha = 1 - t / 0.56;
            // A split, nearly vertical edge reads even on stages with no literal wall.
            for (const side of [1, -1]) {
                ctx.scale(1, side);
                const height = 0.38 + t * 0.46;
                poly(ctx, '#171820', -0.04, 0, 0.09, height, 0.09, 0.29, 0.15, height, 0.07, 0);
                poly(ctx, '#fff09b', 0, 0, 0.09, height, 0.05, 0);
            }
            ctx.restore();
        }
        const size = 23 * unit;
        const label = 'REBOUND!' + (e.damage ? ' −' + e.damage : '');
        ctx.save();
        ctx.font = size + 'px Anton, Impact, sans-serif';
        const margin = ctx.measureText(label).width / 2 + 0.42 * size;
        const tx = Math.min(w - margin, Math.max(margin, x + e.side * high * 0.49));
        const ty = floor - high * 0.94;
        ctx.globalAlpha = Math.min(1, (1 - t) * 4);
        stamp(tx, ty, label, '#ffe578', size);
        if (e.absorbed) shieldAmount(tx, ty + size, -e.absorbed, unit);
        ctx.restore();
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
        const portrait = w < 720 && h > w;
        const cap = replay ? 0.52 : portrait ? 0.305 : h < 500 ? 0.407 : h < 650 ? 0.438 : 0.467;
        const limit = Math.min(h > w || w < 720 ? 1.94 : 1.13, (cap * h) / high);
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
        const unit = Math.max(0.68, high / 250),
            px = (x) => w / 2 + (x - center) * scale;
        for (const f of fighters) {
            const x = px(f.x);
            ground(x, floor, high);
            if (!reduced && f.state === 'dodge') skid(x, high, -Math.sign(f.dash), f.progress);
            else if (!reduced && f.state === 'hurt' && Math.abs(f.vx) > 80 && (duel.rules < 4 || !f.y))
                skid(x, high, -Math.sign(f.vx), f.progress);
            else if (!reduced && f.state === 'strike' && f.heavy && f.progress < 0.62)
                skid(x, high * 0.78, f.facingRight ? -1 : 1, f.progress / 0.62);
        }
        if (echo?.warning) allyLane(echo.warning, px, unit, reduced);
        const cues = [];
        for (const e of fx) {
            if (e.type === 'finale') finaleImpact(e, px, unit, reduced, false);
            if (e.type === 'chase' && !reduced) chaseTrail(e, fighters[e.source], px);
        }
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
                alternate: f.index && Beasts.alternate(fighters[0].creature, f.creature),
                crowned: f.index === 1 && duel.style === 'Apex',
                style: duel.brains[f.index]?.style,
                state: f.state,
                progress: after ? Math.min(1, after * 2.5) : f.progress,
                heavy: f.heavy,
                move: f.move,
                chase: f.attack?.chase,
                read: f.attack?.read,
                flight: duel.rules >= 4 && f.state === 'hurt'
                    ? Math.min(1, -f.y / 15 + Math.max(0, -f.vy / 1000)) : 0,
                fall: f.vy / 440,
                rebound: (front * f.vx) / 460,
                reduce: reduced,
                distance: Math.abs(fighters[0].x - fighters[1].x) * scale,
            });
            if (f.shield > 0) mendShield(x, y, f.shield, unit, reduced);
            if (f.state === 'guard') {
                const color = f.parry > 0 ? '#ffcf32' : '#63dfcf';
                ctx.save();
                ctx.translate(x, y - high * 0.46);
                ctx.scale(front, 1);
                ctx.beginPath();
                ctx.arc(high * 0.015, 0, high * 0.55, -0.9, 0.9);
                ctx.lineWidth = 9 * scale;
                ctx.strokeStyle = '#171820';
                ctx.stroke();
                ctx.lineWidth = 5 * scale;
                ctx.strokeStyle = color;
                ctx.fillStyle = color + '2b';
                ctx.stroke();
                ctx.fill();
                ctx.beginPath();
                ctx.arc(high * 0.015, 0, high * 0.58, -0.67, 0.25);
                ctx.lineWidth = 2 * scale;
                ctx.strokeStyle = '#fff1cc';
                ctx.stroke();
                ctx.restore();
            }
            const up = Math.max(h * 0.22, y - high - 13 * unit);
            const tellX = Math.max(74 * unit, Math.min(w - 74 * unit, x));
            function attackStrip(width, label, color, alert) {
                const half = (width * unit) / 2;
                ctx.save();
                ctx.translate(tellX, up);
                poly(
                    ctx,
                    '#171820',
                    -half,
                    -26 * unit,
                    half * 1.1,
                    -28 * unit,
                    half * 0.96,
                    -19 * unit,
                    half * 1.06,
                    -20 * unit,
                    half,
                    10 * unit,
                    -half,
                    10 * unit,
                    -half * 0.95,
                    -8 * unit,
                    -half * 1.1,
                    -6 * unit
                );
                stamp(0, 0, label, color, 22 * unit);
                fill(ctx, '#5f4543', -half, 4 * unit, half * 2, 5 * unit);
                fill(ctx, alert, -half, 4 * unit, half * 2 * f.progress, 5 * unit);
                ctx.restore();
            }
            // Side identity follows the fighter through cross-ups and mirror bouts.
            const side = f.index ? '#ff6247' : '#63dfcf';
            const mark = Math.min(floor + high * 0.065, h * 0.812);
            ctx.save();
            ctx.translate(x, mark);
            ctx.scale(unit, unit);
            poly(ctx, '#171820', -34, -4, 41, -5, 34, 0, 14, 2, 0, 11, -14, 2, -42, 2);
            if (f.index) poly(ctx, side, -27, -2, 34, -3, 12, 0, 0, 7, -12, 0);
            else poly(ctx, side, -32, 0, -25, -2, 29, -2, 12, 0, 0, 7, -11, 0);
            ctx.restore();
            cues.push(() => {
                if (f.state === 'windup' && f.attack?.grudge) {
                    const trait = Duel.trait(duel.grudge, f.genes[duel.grudge]).name;
                    attackStrip(160, trait.toUpperCase() + '!', '#ffe8ae', '#ff5b37');
                } else if (f.state === 'windup' && f.attack?.read) {
                    const palm = f.attack.read === 'parry';
                    attackStrip(141, palm ? 'PALMS · DODGE!' : 'SWEEP · PARRY!', '#ffeef4', '#ff4782');
                } else if (f.state === 'windup' && f.attack?.fang) {
                    attackStrip(100, 'LASH!', '#f2ffbd', '#b7f53a');
                } else if (f.index === 1 && duel.escapeReady) {
                    const tell = duel.canChase ? 'ESCAPE READY' : 'ESCAPE  −' + Duel.escapeCost;
                    stamp(tellX, up, tell, '#ffb6b0', 21 * unit);
                } else if (f.index === 1 && duel.chaseRead && (duel.canChase ||
                    fighters[0].state === 'chase' || (fighters[0].state === 'windup' && fighters[0].attack?.chase))) {
                    const threat = duel.chaseResponse === 'parry' ? 'PARRIES ' : 'DODGES ';
                    stamp(tellX, up, threat + duel.chaseRead.toUpperCase(), '#ffbb89', 19 * unit);
                } else if (f.state === 'windup' && f.attack?.chase) {
                    attackStrip(110, f.move === 'jab' ? 'UPPERCUT!' : 'SPIKE!', '#70ffe5', '#70ffe5');
                } else if (f.state === 'windup' && f.attack?.reversal) {
                    attackStrip(133, '↶ ' + f.move.toUpperCase() + '!', '#ffafb9', '#ff527a');
                } else if (f.intent) stamp(tellX, up, 'RIVAL ' + f.intent, '#ffda49', 20 * unit);
                else if (f.reading || (f.openFor > 0 && f.parry))
                    stamp(tellX, up, 'RIVAL PARRY', '#ffda49', 20 * unit);
                else if (f.openFor > 0 && f.invincible) stamp(tellX, up, 'SLIP!', '#ffda49', 20 * unit);
                else if (f.openFor > 0 && !f.buff) stamp(x, up, 'OPEN!', '#51f3ef', 23 * unit);
                else if (power) {
                    attackStrip(103, f.move === 'special' ? 'SPECIAL!' : 'HEAVY!', '#ffcf32', '#ff5642');
                } else if (f.state === 'windup' && f.index === 1 && f.move === 'jab') {
                    stamp(x, up, 'JAB', '#fff', 18 * unit);
                } else if (f.buff > 0) stamp(x, up, 'POWER UP', '#ffda49', 19 * unit);
            });
            if (f.poison > 0 || f.burn > 0) affliction(f, x, y, reduced);
        }
        for (const e of fx) {
            if (e.type === 'finale') finaleImpact(e, px, unit, reduced, true);
            if (e.type === 'wall') wallImpact(e, px(e.x), floor + e.y * scale, unit, reduced);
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
            if (e.type === 'finale' || e.type === 'chase' || e.type === 'wall') continue;
            const t = e.life,
                x = px(e.x),
                y = floor + e.y * scale;
            if (e.type.startsWith('echo')) {
                // The reaction can outlast its burst. A later whiff from the
                // same double cannot undo the link or cancel the player's hit.
                if (e.type === 'echoMiss' && echo?.reacted && !e.signature) continue;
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
                const f = fighters[e.target];
                const front = f && e.type !== 'hazardHit' ? (f.facingRight ? 1 : -1) : 0;
                strikeInk(x + front * high * 0.18, y, e, t / 0.24);
            }
            ctx.globalAlpha = Math.min(1, (0.72 - t) * 5);
            // Damage travels outside the exchange. Leave the air above each
            // face free for the next windup, even during hitstop or a parry.
            const affected = ['hit', 'break', 'block', 'tick', 'evade', 'hazardHit'].includes(e.type)
                ? e.target
                : e.source;
            const owner = fighters[affected];
            const dx = owner ? px(owner.x) : x;
            const away = owner ? Math.sign(owner.x - fighters[1 - affected].x) : x < w / 2 ? -1 : 1;
            let margin = 30 * unit;
            if (e.label) {
                ctx.font = 24 * unit + 'px Anton, Impact, sans-serif';
                margin = Math.max(58 * unit, ctx.measureText(e.label).width * 0.5 + 9 * unit);
            }
            const tx = Math.max(margin, Math.min(w - margin, dx + away * high * (0.51 + 0.12 * t)));
            const lane = e.type === 'tick' ? 0.28 : e.thump ? 0.48 : 0.69;
            const ty = floor - high * (lane + 0.18 * t);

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
