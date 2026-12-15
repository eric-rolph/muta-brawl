/* Shared ink and orthographic Blender render rig. Dimensions here use the model's x, z axes.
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

    // The ink drawings and the Blender renders share the same articulated joints.
    // Rasterize a drawing on first use only. Larger close-ups use a finer sheet.
    // A second set of spot colors for mirror matches. Transfer just the
    // matching species, leaving other grafts, paper and outlines intact.
    const away = {
        Normal: {
            // Snow leopard whites, blue kerchief
            '#ffd461': '#fffdf1',
            '#f59a28': '#d5dfe0',
            '#d95023': '#8393a1',
            '#802634': '#393958',
            '#ef3426': '#266aca',
            '#efbf83': '#b1bec2',
            '#ee8a2b': '#96bdcb',
            '#ce5422': '#658296',
        },
        Volcanic: {
            // Blue flame
            '#303040': '#263e5a',
            '#515465': '#416389',
            '#87889b': '#80aecc',
            '#7c7889': '#80aecc',
            '#a62722': '#275caa',
            '#fc3921': '#269ada',
            '#ff9a27': '#51f9f4',
            '#ffe374': '#ebffe5',
            '#c82422': '#178abb',
            '#ff7927': '#4bbdcd',
        },
        Toxic: {
            // Blue poison dart frog
            '#93ce40': '#31b4d9',
            '#deef56': '#7cf0ec',
            '#28935b': '#2360aa',
            '#195668': '#302f69',
            '#5db035': '#278cbf',
            '#a8d932': '#57c4df',
            '#d4ea61': '#7bd7e4',
            '#17695b': '#384991',
            '#fbff9a': '#e5ffff',
            '#ff4381': '#ff6734',
            '#ff9686': '#ffbf40',
            '#a6215d': '#a3312a',
        },
        Cybernetic: {
            // Brass, vermilion lacquer and a turquoise visor
            '#3987dd': '#e76a31',
            '#99e6ec': '#ffbe51',
            '#284892': '#a73124',
            '#283051': '#523038',
            '#768da5': '#b68658',
            '#d0f3f1': '#fff4ac',
            '#f4273d': '#4ce8de',
            '#881937': '#1b716d',
            '#295eae': '#ce5721',
            '#699db8': '#ef9744',
            '#26386e': '#833322',
            '#bf2145': '#15b7b0',
        },
    };
    function alternate(a, b) {
        const face = a.parts.Head.element;
        return face === b.parts.Head.element ? face : null;
    }
    const cells = new Map();
    function inkCell(element, tile, radius, large, swap) {
        const illustrator = [0, 11, 12].includes(tile) ? window.InkHeads : window.InkBody;
        if (!illustrator) return null;
        const key = element + '-' + tile + '-' + large + '-' + swap;
        if (cells.has(key)) return cells.get(key);
        const size = 2 * Math.ceil(radius * (large ? 218 : 93));
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const c = canvas.getContext('2d');
        c.translate(size / 2, size / 2);
        const scale = size / (200 * radius);
        c.scale(scale, scale);
        illustrator(c, element, tile, swap ? away[element] : undefined);
        cells.set(key, canvas);
        return canvas;
    }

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

    // A head determines the fighter's carriage. Its gait transfers to any
    // combination of legs. The foot at rest stays on the ground while the
    // other passes through. A frog brings both feet up on the same beat.
    function approach(kind, t) {
        if (kind === 'Toxic') {
            const phase = (t * 2.45) % 1;
            const bounce = Math.max(0, Math.sin(phase * Math.PI * 1.42));
            const spring = bounce * bounce;
            return {
                stride: 0.48 - spring * 0.88,
                lift: 0,
                hop: spring * 0.59,
                rise: spring * 0.71 - 0.51,
                reach: 0.18 + 0.24 * spring,
                tilt: 0.14 - 0.2 * spring,
                arms: 0.44 * spring,
            };
        }
        if (kind === 'Volcanic') {
            const phase = t * 10.9;
            const swing = Math.cos(phase);
            return {
                stride: 1.22 * Math.sin(phase),
                lift: swing,
                hop: 0,
                rise: 0.31 * Math.abs(swing) - 0.17,
                reach: 0.25,
                tilt: 0.065 * Math.sin(phase),
                arms: -0.26,
            };
        }
        if (kind === 'Cybernetic') {
            const phase = t * 14.3;
            const drive = (v) => Math.max(-1, Math.min(1, v * 1.42));
            const lift = drive(Math.cos(phase));
            return {
                stride: 0.85 * drive(Math.sin(phase)),
                lift,
                hop: 0,
                rise: 0.12 * lift * lift - 0.15,
                reach: 0.45,
                tilt: 0.115,
                arms: 0.19,
            };
        }
        const phase = t * 18.6;
        const lift = Math.cos(phase);
        return {
            stride: Math.sin(phase),
            lift,
            hop: 0,
            rise: Math.abs(lift) * 0.23 - 0.24,
            reach: 0.52,
            tilt: 0.09,
            arms: 0.09,
        };
    }

    // Heavy attacks carry a second, independent inheritance. A right-arm
    // graft brings the donor's arc, even on a completely different body.
    // Torso wind-up, angle, level, glove pull, glove height and wrist roll.
    const punchForm = {
        Normal: { lean: -0.14, turn: -0.089, level: -0.04, pull: -0.42, raise: 0.46, roll: -0.37 },
        Volcanic: { lean: 0.02, turn: -0.18, level: 0.52, pull: -1.08, raise: 2.04, roll: -1.03 },
        Toxic: { lean: 0.15, turn: 0.19, level: -0.49, pull: 0.48, raise: -0.81, roll: 0.72 },
        Cybernetic: { lean: -0.23, turn: 0.12, level: 0.11, pull: -1.59, raise: 0.55, roll: 0.21 },
    };

    // Follow-through starts after the contact hold. Every curve returns
    // to its bind pose at the same frame as the simulation's recovery.
    function followThrough(arm, t) {
        const swing = Math.sin(Math.PI * t);
        const settle = Math.sin(Math.PI * clamp((t - 0.48) / 0.52));
        if (arm === 'Volcanic') {
            // The hammer travels below the target and drags the shoulder down.
            return {
                hit: 1 - ease((t - 0.09) / 0.9),
                reach: 0.32 * swing,
                height: -1.14 * swing,
                hip: 0.19 * swing,
                rise: -0.34 * swing,
                turn: 0.21 * swing,
                roll: 0.76 * swing,
            };
        }
        if (arm === 'Toxic') {
            // An uppercut uncoils past the chin, then lands in a squat.
            return {
                hit: 1 - ease(t * 1.29),
                reach: -0.37 * swing,
                height: 1.5 * swing - 0.72 * settle,
                hip: -0.34 * swing,
                rise: 0.41 * swing - 0.54 * settle,
                turn: -0.22 * swing,
                roll: -0.9 * swing,
            };
        }
        if (arm === 'Cybernetic') {
            // A brief lock, a two-stage piston return and a recoil in the hips.
            const kick = Math.sin(Math.PI * clamp((t - 0.07) * 2.15));
            return {
                hit: 1 - 0.77 * ease((t - 0.18) * 3.9) - 0.23 * ease((t - 0.73) * 4.1),
                reach: -0.55 * settle,
                height: 0.21 * settle,
                hip: -0.48 * kick,
                rise: -0.12 * kick,
                turn: -0.12 * kick,
                roll: -0.29 * settle,
            };
        }
        // Snap the tiger's glove back to the cheek, then reset the guard.
        return {
            hit: 1 - ease(t * 1.54),
            reach: -0.52 * settle,
            height: 0.82 * settle,
            hip: -0.24 * settle,
            rise: 0.14 * swing,
            turn: -0.09 * settle,
            roll: -0.32 * settle,
        };
    }

    // Stances belong to the rival's tactics, independently of its genes.
    // Rear and lead fingertips are offsets from the two resting gloves.
    function stance(style, t) {
        switch (style) {
            case 'Slugger': {
                const roll = Math.sin(2.8 * t);
                return { weight: 0.18, height: -0.12, spread: 0.16, chin: -0.08, jaw: 0.44,
                    rearX: -0.58, rearZ: -0.41 + roll * 0.12, leadX: 0.06, leadZ: 0.28 };
            }
            case 'Flurry': {
                const skip = Math.cos(10.7 * t);
                return { weight: 0.17 * skip, height: 0.13 * Math.abs(skip), spread: -0.1,
                    chin: 0.075, jaw: 0.16, rearX: 0.42, rearZ: 0.54 + skip * 0.19,
                    leadX: 0.21 - 0.23 * skip, leadZ: 0.15 - skip * 0.19 };
            }
            case 'Sentinel':
                return { weight: -0.06, height: -0.18, spread: 0.17, chin: 0.12, jaw: 0,
                    rearX: 0.66, rearZ: 0.91, leadX: -0.34, leadZ: 0.49 };
            case 'Viper': {
                const weave = Math.sin(4.7 * t);
                return { weight: 0.24 + 0.14 * weave, height: -0.32, spread: 0.23, chin: 0.13, jaw: 0.55,
                    rearX: -0.36, rearZ: 0.18, leadX: 0.6 + weave * 0.21, leadZ: -0.43 };
            }
            case 'Phantom': {
                const slip = Math.cos(3.75 * t);
                return { weight: -0.36 + 0.18 * slip, height: -0.06, spread: 0.03, chin: -0.12,
                    jaw: 0.16, rearX: 0.63, rearZ: 0.74, leadX: 0.27, leadZ: -0.73 + 0.13 * slip };
            }
            case 'Apex':
                return { weight: -0.11, height: 0.1, spread: 0.25, chin: -0.105, jaw: 0.64,
                    rearX: -0.86, rearZ: -0.2, leadX: 0.37, leadZ: -0.23 };
        }
    }

    // One short greeting when the rival steps onto a new poster. Each
    // envelope has anticipation, a held key pose and an eased release.
    function entrance(style, t) {
        if (!(t > 0 && t < 1)) return null;
        const cue = (a, b, c, d) => ease((t - a) / (b - a)) - ease((t - c) / (d - c));
        const load = cue(0, 0.21, 0.24, 0.42);
        const hold = cue(0.2, 0.44, 0.64, 1);
        const snap = cue(0.34, 0.42, 0.44, 0.6);
        switch (style) {
            case 'Slugger': {
                // Pull apart, rap the gloves together, let the impact lift the chin.
                const lift = cue(0, 0.27, 0.64, 1);
                const knock = cue(0.25, 0.4, 0.59, 0.88);
                return { rearX: 1.69 * knock - 0.28 * load, rearZ: 1.09 * lift,
                    leadX: 0.56 * lift, leadZ: 0.65 * lift, lean: -0.14 * load + 0.11 * knock,
                    chin: 0.085 * load - 0.14 * knock, jaw: 0.48 * knock, close: snap > 0.6,
                    spark: cue(0.38, 0.4, 0.44, 0.54) };
            }
            case 'Flurry': {
                // Shadowbox two punches straight at the viewer.
                const a = cue(0.07, 0.22, 0.26, 0.46);
                const b = cue(0.46, 0.59, 0.64, 0.91);
                return { rearX: 2.86 * a + 3.03 * b, rearZ: 0.8 * a + 0.73 * b,
                    leadZ: 0.61 * hold, size: 0.32 * a + 0.5 * b,
                    chin: 0.12 * a - 0.11 * b, lean: 0.19 * (a + b), jaw: 0.4 * b };
            }
            case 'Sentinel': {
                // Set a high guard, then peek over the leading glove.
                const shell = cue(0, 0.28, 0.63, 1);
                return { rearX: 0.74 * shell, rearZ: 1.15 * shell, leadZ: 0.85 * hold,
                    roll: -0.94 * shell, chin: 0.14 * shell, lean: -0.23 * hold,
                    level: -0.23 * shell + 0.14 * snap };
            }
            case 'Viper':
                // Fold low, jab the chin forward and flash the teeth.
                return { level: -0.29 * load + 0.14 * snap, lean: -0.3 * load + 0.39 * hold,
                    chin: 0.23 * load - 0.15 * hold, jaw: 1.13 * hold,
                    rearX: -0.62 * hold, leadX: 0.85 * hold, leadZ: 0.48 * hold };
            case 'Phantom': {
                const slip = cue(0, 0.19, 0.3, 0.55);
                return { lean: -0.76 * slip + 0.27 * hold, level: -0.29 * cue(0.14, 0.35, 0.4, 0.62),
                    chin: 0.14 * slip - 0.12 * hold, rearX: 0.57 * hold, rearZ: 0.69 * hold,
                    close: t > 0.2 && t < 0.29 };
            }
            case 'Apex':
                return { level: -0.28 * load + 0.11 * hold, chin: 0.15 * load - 0.26 * hold,
                    rearX: -0.49 * hold, rearZ: 1.12 * hold, leadX: 0.38 * hold,
                    leadZ: 0.78 * hold, jaw: 1.33 * hold, lean: -0.21 * hold };
        }
    }

    function draw(ctx, creature, x, y, height, facingRight = true, pose = {}) {
        const parts = creature.parts;
        const closeUp = !!pose.poster;
        const t = (pose.time || 0) + (facingRight ? 0 : 1.37);
        const action = pose.state || 'idle';
        const p = clamp(pose.progress || 0);
        const heavy = pose.heavy || action === 'special';
        const impact = action === 'strike' || action === 'special';
        // Contact is frame zero of strike, when the simulation enters hitstop.
        const kind = parts.Head.element;
        const armKind = parts.RightArm.element;
        const form = punchForm[armKind] || punchForm.Normal;
        const pursuit = pose.chase && (action === 'windup' || action === 'strike');
        const read = heavy && (action === 'windup' || action === 'strike') && pose.read;
        const palms = read === 'parry';
        const sweep = read === 'evade';
        const power = heavy && !pursuit && !palms && !sweep && pose.move !== 'special' && action !== 'special';
        const release = pursuit ? 0.63 : palms ? 0.79 : sweep ? 0.71
            : power ? (armKind === 'Cybernetic' ? 0.88 : 0.785) : 0.84;
        const launch = action === 'windup' ? ease((p - release) / (1 - release)) : 0;
        const recovery = power && impact ? followThrough(armKind, clamp((p - 0.15) / 0.85)) : null;
        const hit = recovery ? recovery.hit : impact ? 1 - ease((p - 0.15) / 0.85) : launch;
        let load = ease(p * 1.85);
        if (power && armKind === 'Cybernetic') load = 0.62 * ease(p * 4) + 0.38 * ease((p - 0.44) * 6);
        const coil = action === 'windup' ? load * (1 - launch) : 0;
        // The two elite attacks keep their tells across every graft. Open the
        // arms high before the clap, tuck the lead foot in before a low pivot.
        const open = palms ? coil : 0;
        const clap = palms ? hit : 0;
        const tuck = sweep ? coil : 0;
        const kick = sweep ? hit : 0;
        const pivot = tuck + kick;
        const wind = power ? coil : 0;
        const arc = power && action === 'windup' ? Math.sin(launch * Math.PI) : 0;
        const special = action === 'special' || pose.move === 'special' ? hit : 0;
        const rush = parts.Head.element === 'Normal' ? special : 0;
        const venom = parts.Head.element === 'Toxic' ? special : 0;
        const erupt = parts.Head.element === 'Volcanic' ? special : 0;
        const flash = parts.Head.element === 'Cybernetic' ? special : 0;
        const brace = action === 'guard' ? 1 : 0;
        const hurt = action === 'hurt' ? 1 - ease(p) : 0;
        const down = action === 'ko' ? ease(p * 1.45) : 0;
        const dodge = action === 'dodge' ? Math.sin(p * Math.PI) : 0;
        // Put the chest ahead of the feet, then brake into the next swing.
        // Both attacks leave the same low stance but travel in opposite arcs.
        const drive = action === 'chase' ? 1 - ease((p - 0.66) / 0.34) : 0;
        const push = drive && !pose.reduce ? Math.sin(p * Math.PI * 1.5) * drive : 0;
        const upper = pursuit && !heavy ? hit : 0;
        const spike = pursuit && heavy ? hit : 0;
        const loadHigh = pursuit && heavy ? coil : 0;
        const loadLow = pursuit && !heavy ? coil : 0;
        const follow = pursuit && impact ? ease(p * 3.6) * hit : 0;
        const flight = action === 'hurt' ? pose.flight || 0 : 0;
        const fall = flight * clamp(pose.fall || 0);
        const rebound = flight * clamp(pose.rebound || 0);
        const cheer = action === 'victory' ? 0.88 + 0.12 * Math.cos(t * 9) : 0;
        const running = action === 'run';
        const gait = running ? approach(kind, t) : null;
        const stride = gait?.stride || 0,
            lift = gait?.lift || 0;
        const pace = kind === 'Toxic' ? 6.15 : kind === 'Volcanic' ? 2.65 : kind === 'Cybernetic' ? 3.15 : 4;
        const inhale = Math.sin(t * pace);
        const sway = Math.sin(t * pace + 0.9);
        const waiting = action === 'idle' && !closeUp;
        const rest = stance(pose.style, pose.reduce ? 0 : t);
        const intro = closeUp && !pose.reduce && entrance(pose.style, pose.entrance);
        // Blend out before the swing and back in as the recovery ends.
        // The attack silhouette and the exact contact pose stay unchanged.
        const blend = !rest ? 0 : action === 'idle' ? 1 : running ? 0.39
            : action === 'windup' ? 1 - ease(p * 3.25)
            : impact ? ease((p - 0.68) / 0.32) : 0;
        const bias = blend * (closeUp ? 0.33 : 1);
        const settle = waiting
            ? kind === 'Toxic'
                ? -0.21 + 0.09 * inhale
                : kind === 'Cybernetic'
                  ? -0.095
                  : 0
            : 0;
        const hands = waiting
            ? kind === 'Volcanic'
                ? -0.29
                : kind === 'Toxic'
                  ? 0.22
                  : kind === 'Cybernetic'
                    ? 0.15
                    : 0
            : 0;

        const step = hit * (heavy ? 1.03 : 0.8);
        const lean =
            step +
            (bias ? rest.weight * bias : 0) +
            (intro?.lean || 0) +
            flash * 0.12 +
            rush * 0.17 -
            venom * 0.52 +
            (gait?.reach || 0) +
            (recovery?.hip || 0) +
            wind * form.lean -
            coil * 0.47 -
            hurt * 0.61 -
            dodge * 0.93 + drive * 0.67 + loadLow * 0.61 - loadHigh * 0.22 + rebound * 0.66 -
            kick * 1.22;
        const crouch = brace * 0.39 + coil * 0.42 + hit * 0.21 + dodge * 0.73 - erupt * 0.44;
        const bob =
            (gait ? gait.rise : inhale * 0.086) +
            settle +
            (bias ? rest.height * bias : 0) +
            (intro?.level || 0) -
            crouch +
            cheer * 0.28 +
            wind * form.level +
            (recovery?.rise || 0) -
            drive * (kind === 'Toxic' ? 0.81 : 0.63) + push * 0.12 - loadLow * 0.25 + loadHigh * 0.62 +
            upper * 0.56 - spike * (0.12 + follow * 0.35) + open * 0.55 - tuck * 0.43 - kick * 0.63;
        const torsoZ = 2.59 + bob;
        const units = height / 6.29;
        const span = (pose.distance ?? Infinity) / units;
        // At clinching distance plant the hips and punch from the shoulder.
        // Half the gap belongs to each snout, even on simultaneous attacks.
        const crowd = 1 - ease((span - 4.6) / 2.15);
        const pitch =
            lean * (0.22 - crowd * 0.1) +
            brace * 0.11 -
            cheer * 0.06 +
            rush * 0.31 -
            erupt * 0.29 +
            (recovery?.turn || 0) +
            wind * form.turn +
            (gait?.tilt || 0) +
            drive * (kind === 'Volcanic' ? 0.36 : 0.54) + loadLow * 0.34 - loadHigh * 0.28 -
            upper * 0.29 + spike * 0.41 - flight * 0.23 + rebound * 0.48 +
            tuck * 0.51 - kick * 0.29 + clap * 0.17;
        const torsoX = Math.min(lean + sway * 0.06, span / 2 - 2.54 - pitch * 0.55);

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
            const ink =
                !Beasts.sculpted &&
                inkCell(part.element, tile, radius, closeUp, pose.alternate === part.element && tile !== 13);
            const sheet = sheets[part.element] || sheets.Normal;
            if (!ink && !sheet.naturalWidth) return;
            const size = sheet.naturalWidth / 4;
            const r = (size * radius) / 4.8;
            ctx.save();
            ctx.translate(cx, -z);
            ctx.rotate(angle);
            ctx.scale(sx, sz);
            if (ink) ctx.drawImage(ink, -radius, -radius, radius * 2, radius * 2);
            else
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
            const width = bias ? rest.spread * bias : 0;
            const foot = side * (0.77 + width + 0.55 * stride + hit * 0.19 + 0.24 * wind - 0.32 * settle)
                + drive * (near ? -1.04 : 0.25) + side * (spike * 0.36 + push * 0.22)
                + flight * (near ? 0.35 : 0.94) - rebound * 1.1 + side * open * 0.46
                + (near ? -0.65 * pivot : -0.61 * tuck + kick * Math.min(3.42, span - 2.45));
            const ground =
                0.94 + Math.max(0, side * lift * 0.5) + (gait?.hop || 0) + (near ? 0 : wind * 0.18) +
                drive * (near ? (gene?.element === 'Toxic' ? 0.72 : 0.37) : 0.04) +
                (near ? push * (gene?.element === 'Volcanic' ? 0.15 : 0.34) : 0) +
                (near ? upper * 0.36 : loadHigh * 0.55 + tuck * 0.39 + kick * 0.31) +
                flight * (near ? 0.24 : 0.61) - fall * 0.18;
            const twist = stride * side * 0.39 - lean * 0.075 +
                (near ? drive * 0.88 + upper * 0.45 : -0.49 * flight - kick * 1.05);
            const hipX = torsoX * 0.78 + side * 0.45,
                hipZ = torsoZ - 0.53;
            const dx = hipX - foot,
                dz = hipZ - ground;
            // One short crescent off the heel, fading as the leg retracts.
            if (!near && kick && !pose.reduce && gene && !gene.isSevered) {
                const trail = impact ? 1 - ease(p * 2.54) : kick;
                ctx.save();
                ctx.translate(foot, -ground);
                ctx.globalAlpha *= trail;
                ctx.scale(trail, trail);
                for (const [color, drop] of [['#171820', 1.85], ['#ff5637', 1.65], ['#fff3c9', 1.41]]) {
                    ctx.beginPath();
                    ctx.moveTo(0.56, 0.13);
                    ctx.quadraticCurveTo(-0.42, drop, -3.41, 0.97);
                    ctx.quadraticCurveTo(-1.11, 0.84, 0, -0.14);
                    ctx.fillStyle = color;
                    ctx.fill();
                }
                ctx.restore();
            }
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
            const swing = sweep ? 0 : near === Boolean(heavy) ? hit - rush - venom - erupt : clap;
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
            handZ += hands + (gait?.arms || 0);
            if (near) {
                handX += wind * form.pull;
                handZ +=
                    wind * form.raise +
                    (armKind === 'Volcanic' ? 0.87 : armKind === 'Toxic' ? -0.68 : 0.07) * arc;
                if (armKind === 'Toxic' && power) handZ += 0.38 * swing;
                if (kind === 'Cybernetic' && running) handX -= stride * 0.61;
            } else {
                // The free glove protects the lead side during the windup.
                handZ += wind * (armKind === 'Volcanic' ? -0.33 : 0.58);
                handX += wind * (armKind === 'Toxic' ? 0.28 : -0.32);
                if (kind === 'Toxic' && running) handX -= 0.57 * (gait.hop + 0.28);
            }
            if (swing > 0 && Number.isFinite(span)) {
                // Let an extended arm cover the last part of an in-range strike.
                const extension = Math.min(span - 1.32, heavy ? 5.04 : 4.89);
                handX += (extension - handX) * swing;
                handZ -= crowd * 0.24 * swing;
            }
            if (near && recovery) {
                handX += recovery.reach;
                handZ += recovery.height;
            }
            if (near) {
                handX -= 2.64 * drive + 0.21 * push + 1.49 * upper + loadHigh * 0.48 + flight * 1.46;
                handZ += drive * 0.55 + loadHigh * 3.35 + loadLow * 1.12 + spike * 0.92 -
                    (heavy ? 2.37 * follow : 0) + fall * 1.52;
                handX -= open * 1.39 + clap * 0.15 + tuck * 0.82 + kick * 2.14;
                handZ += open * 1.45 - clap * 0.68 - tuck * 0.42 - kick * 0.21;
            } else {
                handX += drive * 0.15 + flight * 0.74 - rebound * 1.28;
                handZ += drive * 0.25 - loadLow * 0.98 + upper * 1.29 + (heavy ? 0 : follow * 0.86) -
                    spike * 0.64 + flight * 0.72 + fall * 0.83;
                handX += open * 0.54 + tuck * 0.26 - kick * 0.19;
                handZ += open * 1.28 + clap * 0.59 + tuck * 0.36 + kick * 0.91;
            }
            if (bias) {
                handX += (near ? rest.rearX : rest.leadX) * bias;
                handZ += (near ? rest.rearZ : rest.leadZ) * bias;
            }
            if (closeUp) {
                handX += near ? -1.29 + (intro?.rearX || 0) : -0.88 + (intro?.leadX || 0);
                handZ += near ? 0.08 + (intro?.rearZ || 0) : -0.3 + (intro?.leadZ || 0);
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

            // Trace the back of the glove, leaving the leading edge and face clear.
            if (pursuit && swing && !pose.reduce && gene && !gene.isSevered) {
                const length = impact ? 1 - ease(p * 1.8) : swing;
                if (length) {
                    ctx.save();
                    ctx.translate(handX, -handZ);
                    ctx.scale(length, heavy ? -length : length);
                    ctx.globalAlpha *= length;
                    for (const [offset, color] of [[0.19, '#171820'], [0.09, '#63dfcf'], [0, '#fffcdb']]) {
                        ctx.beginPath();
                        ctx.moveTo(0.56 + offset, -0.08);
                        ctx.quadraticCurveTo(0.25 + offset, 2.71, heavy ? -3.34 : -1.91, 3.12);
                        ctx.quadraticCurveTo(-0.46 + offset, 2.33, -0.31, 0.13);
                        ctx.fillStyle = color;
                        ctx.fill();
                    }
                    ctx.restore();
                }
            }
            bone(tile, anchorX, anchorZ, elbowX, elbowZ, 1.17);
            bone(tile + 1, elbowX, elbowZ, handX, handZ, 1.04);
            const size = 1.04 + swing * 0.16 + (near ? wind * 0.09 + (intro?.size || 0) : 0);
            sprite(
                gene,
                palms && open + clap > 0.25 ? 8 : tile + 2,
                handX,
                handZ,
                -0.28 -
                    brace * 0.57 +
                    swing * 0.29 -
                    cheer * 0.76 +
                    (near ? -open * 0.86 + clap * 0.28 + pivot * 0.83 : -open * 0.45 - clap * 0.38) +
                    (near ? wind * form.roll + (recovery?.roll || 0) + (intro?.roll || 0) +
                        drive * 0.84 - loadHigh * 1.2 + spike * 0.85 : -0.21 * wind - upper * 1.26),
                size,
                size,
                1.05
            );
        }

        if (action === 'special' && !pose.reduce) {
            superArt(ctx, parts.Head.element, p, pose.distance / units || 5);
        }

        // Tail anchored at the lower back, with a slightly delayed counter-swing.
        const tail = parts.Tail.element;
        const wag =
            Math.sin(t * (tail === 'Toxic' ? 5 : 3.1)) * (tail === 'Cybernetic' ? 0.055 : 0.12) +
            stride * (tail === 'Volcanic' ? 0.09 : 0.21) -
            hit * 0.24 +
            coil * 0.21 -
            (gait?.hop || 0) * 0.46 + drive * 0.33 + fall * 0.31 + kick * 0.54;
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

        const snarl =
            (blend ? rest.jaw * blend : 0) +
            (intro?.jaw || 0) +
            hurt * 0.86 +
            hit * 0.53 +
            cheer * 0.93 +
            coil * 0.35 +
            venom * 0.51 +
            wind * (kind === 'Volcanic' ? 0.8 : 0.22) +
            (gait?.hop || 0) * 0.57;
        const nod =
            (closeUp ? 0.089 : 0) +
            (blend ? rest.chin * blend : 0) +
            (intro?.chin || 0) +
            Math.sin(t * pace - 0.65) * 0.033 +
            wind * (armKind === 'Volcanic' ? -0.12 : armKind === 'Toxic' ? 0.09 : 0) +
            pitch * 0.43 -
            hurt * 0.24 -
            cheer * 0.19 - drive * 0.12 - upper * 0.13 + fall * 0.17;
        const faceX = Math.min(span * 0.5 - 2.08, torsoX + 0.38 + pitch * 0.71 + venom * 0.48 + rush * 0.45);
        const faceZ = torsoZ + 1.67 + inhale * 0.039 - brace * 0.08 - rush * 0.65 -
            drive * 0.51 - spike * 0.25 - tuck * 0.48;
        const blink = down || intro?.close || hurt > 0.56 || (!impact && !pose.reduce && t % 4.9 > 4.79);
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
        if (intro?.spark) {
            ctx.save();
            ctx.translate(torsoX + 1.12, -torsoZ - 0.78);
            ctx.scale(intro.spark, intro.spark);
            ctx.fillStyle = '#fff1cc';
            ctx.strokeStyle = '#171820';
            ctx.lineWidth = 0.033;
            ctx.beginPath();
            for (let i = 0; i < 16; i++) {
                const r = i % 2 ? 0.11 : i % 4 ? 0.34 : 0.6;
                const angle = i * Math.PI / 8 + 0.22;
                ctx.lineTo(r * Math.cos(angle), r * Math.sin(angle));
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
    }

    // The dealer's proof pairs one isolated print with a complete build.
    // Frame each by the actual width of the drawing on its original plate.
    function printPart(ctx, element, slot) {
        const [cell, mag, x, y] = {
            Head: [0, 0.65, 0, 6],
            Torso: [1, 0.8, 10, 0],
            Tail: [2, 0.65, 0, 20],
            LeftArm: [8, 1.31, -10, 0],
            RightArm: [5, 1.31, -10, 0],
            LeftLeg: [10, 1.29, -22, -22],
            RightLeg: [9, 1.29, -22, -22],
        }[slot];
        ctx.save();
        ctx.clearRect(0, 0, 304, 260);
        ctx.translate(152 + x, 130 + y);
        ctx.rotate(-0.13);
        ctx.scale(mag, mag);
        if (cell === 0) {
            InkHeads(ctx, element, 0);
            InkHeads(ctx, element, 11);
        } else InkBody(ctx, element, cell);
        ctx.restore();
    }
    window.Beasts = { ready, draw, alternate, away, printPart };
})();
