/* Orthographic Blender render rig. Dimensions here use the model's x, z axes.
 * ATLAS cells 0–15 match art/sculpt.py. One rig works with any combination of genes.
 */
(() => {
    'use strict';

    const sheets = {};
    const ready = Promise.all(
        ['Normal', 'Toxic', 'Volcanic', 'Cybernetic'].map((element) => {
            const atlas = (sheets[element] = new Image());
            atlas.src = new URL('assets/beasts/' + element + '.webp', document.currentScript.src);
            return atlas.decode();
        })
    );

    const clamp = (value) => Math.max(0, Math.min(1, value));
    function ease(value) {
        const u = clamp(value);
        return u * u * (3 - 2 * u);
    }

    // Hold the first frame through hitstop. The art follows the opponent's exact
    // on-screen distance, which can be much longer than an arm for Venom Coil.
    function superArt(ctx, element, t, reach) {
        const fade = 1 - ease((t - 0.15) / 0.72);
        if (!fade) return;
        ctx.save();
        ctx.globalAlpha *= fade;
        const stroke = (color, width) => {
            ctx.lineWidth = width;
            ctx.strokeStyle = color;
            ctx.stroke();
        };
        function ribbon(color, x, z, length, width) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(x, -z);
            ctx.lineTo(x - length, -z - width);
            ctx.lineTo(x + 0.21, -z - width * 2);
            ctx.fill();
        }
        function glow(x, z, size, color) {
            const g = ctx.createRadialGradient(x, -z, 0, x, -z, size);
            g.addColorStop(0, '#fffaba');
            g.addColorStop(0.31, color + 'dd');
            g.addColorStop(1, color + '00');
            ctx.fillStyle = g;
            ctx.fillRect(x - size, -z - size, size * 2, size * 2);
        }
        if (element === 'Toxic') {
            const start = 2.74 - t * 1.51;
            const end = Math.max(start + 1.3, Math.min(12, reach));
            ctx.lineCap = 'round';
            glow(start, 3.32, 1.21, '#75ee17');
            for (const phase of [0, Math.PI]) {
                ctx.beginPath();
                for (let i = 0; i <= 38; i++) {
                    const u = i / 38;
                    const x = start + (end - start) * u;
                    const z = 3.28 + Math.sin(u * 8 + phase - t * 13) * Math.sin(u * Math.PI) * 0.49;
                    ctx.lineTo(x, -z);
                }
                stroke('#217835', 0.31);
                stroke('#b7ff28', 0.19);
                stroke('#ffffbd', 0.074);
            }
            for (let i = 0; i < 13; i++) {
                const u = (i * 0.629 + t * 1.48) % 1;
                const x = start + (end - start) * u;
                const z = 3.27 + (0.5 + t) * Math.sin(i * 17 + t * 4);
                ctx.beginPath();
                ctx.arc(x, -z, 0.046 + 0.026 * (i % 4), 0, Math.PI * 2);
                ctx.fillStyle = i % 3 ? '#b4ff43' : '#f7ffcf';
                ctx.fill();
            }
        } else if (element === 'Volcanic') {
            const center = Math.min(7, Math.max(4.4, reach));
            glow(center, 0.72, 3.17, '#ff3503');
            for (let i = -2; i <= 2; i++) {
                const x = center + i * (0.71 + t * 0.51);
                const rise = 1 + t * 0.49;
                const height = (4.7 - Math.abs(i) * 1.07) * rise;
                const z = 0.12 + 7 * Math.max(0, t - 0.39);

                for (const [w, color] of [
                    [1, '#e82810'],
                    [0.72, '#ff8b16'],
                    [0.46, '#ffef8f'],
                ]) {
                    ctx.beginPath();
                    ctx.moveTo(x - 0.53 * w, -z);
                    ctx.lineTo(x + (0.49 + i * 0.18) * rise, -height * w - z);
                    ctx.lineTo(x + 0.52 * w, -z);
                    ctx.fillStyle = color;
                    ctx.fill();
                }
            }
        } else if (element === 'Cybernetic') {
            for (let i = 0; i < 14; i++) {
                const x = 0.61 + 2.9 * Math.cos(i * 81) + t * 3;
                ribbon(
                    i % 2 ? '#33e3ff' : '#d7feff',
                    x,
                    i * 0.37 + 0.39,
                    4 + (i % 4) * 0.56,
                    0.023 + 0.025 * (i % 3)
                );
            }
            const end = Math.max(4.56, Math.min(8.14, reach));
            glow(end - 0.38, 3.42, 2.02, '#04d8fc');
            for (let n = 0; n < 3; n++) {
                ctx.beginPath();
                for (let i = 0; i < 9; i++) {
                    const x = end - 1.24 + i * 0.31;
                    const z = 3.34 + Math.sin(i * 43 + n * 71 + t * 34) * (0.63 + n * 0.27);
                    ctx.lineTo(x, -z);
                }
                stroke('#268dfe', 0.162);
                stroke('#e4ffff', 0.059);
            }
        } else {
            for (let i = 0; i < 12; i++) {
                ribbon(
                    i % 3 ? '#ff8b14' : '#ffeda5',
                    2 + Math.sin(i * 43) * 2,
                    i * 0.4 + 0.3,
                    6 + t * 2,
                    0.07 + 0.036 * (i % 3)
                );
            }
            const x = Math.max(3.68, Math.min(7, reach));
            glow(x, 3.17, 2.53, '#ff8020');
            ctx.beginPath();
            ctx.ellipse(x - 1.41, -3.24, 1.74 + t, 2.34 + t * 1.71, 0, -1.73, 1.73);
            stroke('#f55517', 0.55);
            stroke('#ffba3a', 0.354);
            stroke('#fffbd9', 0.157);
        }
        ctx.restore();
    }

    function draw(ctx, creature, x, y, height, facingRight = true, pose = {}) {
        const parts = creature.parts;
        const t = (pose.time || 0) + (facingRight ? 0 : 1.37);
        const action = pose.state || 'idle';
        const p = clamp(pose.progress || 0);
        const heavy = pose.heavy || action === 'special';
        const impact = action === 'strike' || action === 'special';
        // Contact is frame zero of strike, when the simulation enters hitstop.
        const launch = action === 'windup' ? ease((p - 0.84) / 0.16) : 0;
        const hit = impact ? 1 - ease((p - 0.15) / 0.85) : launch;
        const coil = action === 'windup' ? ease(p * 1.85) * (1 - launch) : 0;
        const special = action === 'special' || pose.move === 'special' ? hit : 0;
        const rush = parts.Head.element === 'Normal' ? special : 0;
        const venom = parts.Head.element === 'Toxic' ? special : 0;
        const erupt = parts.Head.element === 'Volcanic' ? special : 0;
        const flash = parts.Head.element === 'Cybernetic' ? special : 0;
        const brace = action === 'guard' ? 1 : 0;
        const hurt = action === 'hurt' ? 1 - ease(p) : 0;
        const down = action === 'ko' ? ease(p * 1.45) : 0;
        const dodge = action === 'dodge' ? Math.sin(p * Math.PI) : 0;
        const cheer = action === 'victory' ? 0.88 + 0.12 * Math.cos(t * 9) : 0;
        const running = action === 'run';
        const stride = running ? Math.sin(t * 16) : 0;
        const lift = running ? Math.cos(t * 16) : 0;
        const inhale = Math.sin(t * 4);
        const sway = Math.sin(t * 4 + 0.9);
        const step = hit * (heavy ? 1.03 : 0.8);
        const lean =
            step +
            flash * 0.12 +
            rush * 0.17 -
            venom * 0.52 +
            (running ? 0.36 : 0) -
            coil * 0.47 -
            hurt * 0.61 -
            dodge * 0.93;
        const crouch = brace * 0.39 + coil * 0.42 + hit * 0.21 + dodge * 0.73 - erupt * 0.44;
        const bob = (running ? Math.abs(lift) * 0.23 : inhale * 0.086) - crouch + cheer * 0.28;
        const torsoZ = 2.59 + bob;
        const torsoX = lean + sway * 0.06;
        const pitch = lean * 0.22 + brace * 0.11 - cheer * 0.06 + rush * 0.31 - erupt * 0.29;
        const units = height / 6.29;

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(facingRight ? units : -units, units);
        if (action === 'ko') {
            // Rock back onto the spines with a single bounce.
            ctx.translate(1.8 * down, -1.68 * down - 0.24 * Math.abs(Math.sin(p * Math.PI * 2)));
            ctx.rotate(-1.54 * down);
        }

        // Clip the empty edges of the transparent tiles to reduce overdraw.
        function sprite(part, tile, cx, z, angle = 0, sx = 1, sz = 1, radius = 2.28) {
            if (!part || part.isSevered) return;
            const sheet = sheets[part.element] || sheets.Normal;
            if (!sheet.naturalWidth) return;
            const size = sheet.naturalWidth / 4;
            const r = (size * radius) / 4.8;
            ctx.save();
            ctx.translate(cx, -z);
            ctx.rotate(angle);
            ctx.scale(sx, sz);
            ctx.drawImage(
                sheet,
                ((tile % 4) + 0.5) * size - r,
                (Math.floor(tile / 4) + 0.5) * size - r,
                r * 2,
                r * 2,
                -radius,
                -radius,
                radius * 2,
                radius * 2
            );
            ctx.restore();
        }

        function leg(near) {
            const side = near ? -1 : 1;
            const gene = near ? parts.RightLeg : parts.LeftLeg;
            const foot = side * (0.77 + 0.55 * stride + hit * 0.19);
            const ground = 0.94 + Math.max(0, side * lift * 0.5);
            const twist = stride * side * 0.39 - lean * 0.075;
            const hipX = torsoX * 0.78 + side * 0.45,
                hipZ = torsoZ - 0.53;
            const dx = hipX - foot,
                dz = hipZ - ground;
            sprite(
                gene,
                near ? 14 : 15,
                foot + dx * 0.42,
                ground + dz * 0.42,
                Math.atan2(dx, dz),
                1,
                Math.max(0.84, Math.hypot(dx, dz) / 1.24),
                1.04
            );
            sprite(gene, near ? 9 : 10, foot, ground, twist, 1, 1, 1.32);
        }

        // The hand is the target. Solve the elbow on the outside of the bend so
        // the wrist stays attached when it travels through a heavy cross.
        function arm(near) {
            const gene = near ? parts.RightArm : parts.LeftArm;
            const tile = near ? 3 : 6;
            const swing = near === Boolean(heavy) ? hit - rush - venom - erupt : 0;
            const preload = near === Boolean(heavy) ? coil : 0;
            const anchorX = torsoX + (near ? -0.94 : 0.94) + swing * (near ? 1.12 : 0.16);
            const anchorZ = torsoZ + 0.65 + swing * 0.19;
            let handX, handZ;
            if (near) {
                handX =
                    torsoX +
                    0.13 +
                    stride * 0.73 +
                    brace * 1.17 -
                    preload * 0.87 +
                    swing * 3.12 -
                    hurt * 0.8 -
                    cheer * 1.97 +
                    0.05 * sway -
                    rush * 0.97 -
                    erupt * 0.64 -
                    flash * 0.2;
                handZ =
                    torsoZ -
                    0.21 +
                    0.098 * sway +
                    brace * 1.29 +
                    preload * 0.26 +
                    swing * 1.23 +
                    hurt * 0.54 +
                    cheer * 2.61 +
                    erupt * 2.7 +
                    venom * 0.99;
            } else {
                handX =
                    torsoX +
                    2.28 -
                    stride * 0.48 +
                    swing * 1.29 -
                    preload * 0.57 -
                    brace * 0.11 -
                    hurt * 0.52 -
                    cheer * 0.57 -
                    rush * 1.2 -
                    erupt * 0.63 -
                    flash * 0.36;
                handZ =
                    torsoZ +
                    0.26 -
                    0.106 * sway +
                    brace * 0.85 +
                    swing * 0.69 -
                    preload * 0.36 +
                    cheer * 2.19 +
                    hurt * 0.58 +
                    erupt * 1.92 -
                    venom * 0.77 +
                    flash * 1.01;
            }
            const dx = handX - anchorX,
                dz = handZ - anchorZ;
            const dist = Math.max(0.1, Math.hypot(dx, dz));
            const offset = Math.sqrt(Math.max(0.02, 1.23 ** 2 - (dist * dist) / 4)) / dist;
            const bend = near ? offset : offset * (1 - 2 * cheer - 2 * erupt);
            const elbowX = anchorX + dx / 2 + dz * bend;
            const elbowZ = anchorZ + dz / 2 - dx * bend;

            function bone(cell, ax, az, bx, bz, length) {
                const w = bx - ax,
                    h = bz - az;
                const scale = Math.max(0.88, Math.hypot(w, h) / length);
                sprite(gene, cell, ax + w * 0.46, az + h * 0.46, Math.atan2(-w, -h), 1, scale, 1.52);
            }

            bone(tile, anchorX, anchorZ, elbowX, elbowZ, 1.17);
            bone(tile + 1, elbowX, elbowZ, handX, handZ, 1.04);
            const size = 1.04 + swing * 0.16;
            sprite(
                gene,
                tile + 2,
                handX,
                handZ,
                -0.28 - brace * 0.57 + swing * 0.29 - cheer * 0.76,
                size,
                size,
                1.05
            );
        }

        if (action === 'special' && !pose.reduce) {
            superArt(ctx, parts.Head.element, p, pose.distance / units || 5);
        }

        // Tail anchored at the lower back, with a slightly delayed counter-swing.
        const wag = Math.sin(t * 3.1) * 0.12 + stride * 0.21 - hit * 0.24 + coil * 0.21;
        sprite(
            parts.Tail,
            2,
            -1.85 + lean * 0.46 + 2.3 * down,
            1.62 + bob * 0.49 + 1.35 * wag - 0.91 * down,
            wag - 1.18 * down
        );
        leg(false);
        arm(false);
        sprite(parts.Torso, 1, torsoX, torsoZ, pitch, 1, 1 + inhale * 0.015, 1.79);
        leg(true);

        const snarl = hurt * 0.86 + hit * 0.53 + cheer * 0.93 + coil * 0.35 + venom * 0.51;
        const nod = Math.sin(t * 4 - 0.65) * 0.033 + pitch * 0.43 - hurt * 0.24 - cheer * 0.19;
        const faceX = torsoX + 0.38 + pitch * 0.71 + venom * 0.48 + rush * 0.45;
        const faceZ = torsoZ + 1.67 + inhale * 0.039 - brace * 0.08 - rush * 0.65;
        const blink = down || hurt > 0.56 || (!impact && t % 3.71 > 3.61);
        sprite(parts.Head, blink ? 12 : 0, faceX, faceZ, nod, 1, 1 + 0.016 * inhale);
        sprite(
            parts.Head,
            11,
            faceX - snarl * 0.078,
            faceZ - snarl * 0.197 - 0.035 * sway,
            nod + snarl * 0.14
        );
        if (pose.crowned || (creature.origin === 'arena' && creature.name === 'Overlord')) {
            sprite(parts.Head, 13, faceX + 0.09, faceZ + 1.21, nod + 0.11, 1.1, 1.1, 1.31);
        }
        arm(true);
        ctx.restore();
    }

    window.Beasts = { ready, draw };
})();
