// Playwright evaluates this in the game page. Check the original plates
// against their animation crops and look for disconnected limbs on pure
// species and mixed builds. Ignore tiny islands of ink below 66 pixels.
() => {
    let c = document.createElement('canvas');
    c.width = 480;
    c.height = 480;
    let x = c.getContext('2d', { willReadFrequently: true }),
        clips = [],
        gaps = [];
    let names = ['Normal', 'Toxic', 'Volcanic', 'Cybernetic'];
    const radii = [228, 179, 228, 152, 152, 105, 152, 152, 105, 132, 132, 228, 228, 131, 104, 104];
    for (const e of names)
        for (let t = 0; t < 16; t++) {
            const illustrate = [0, 11, 12].includes(t) ? InkHeads : InkBody;
            x.clearRect(0, 0, 480, 480);
            x.save();
            x.translate(240, 240);
            illustrate(x, e, t);
            x.restore();
            let a = x.getImageData(0, 0, 480, 480).data,
                max = 0;
            for (let j = 0; j < 480 * 480; j++)
                if (a[4 * j + 3] > 80)
                    max = Math.max(max, Math.abs((j % 480) - 240), Math.abs(Math.floor(j / 480) - 240));
            if (max >= radii[t] - 1) clips.push([e, t, max, radii[t]]);
        }
    let n = 0;
    const states = [
        'idle',
        'windup',
        'strike',
        'special',
        'guard',
        'hurt',
        'ko',
        'run',
        'victory',
        'dodge',
        'chase',
    ];
    const cases = states.map((state) => ({ state }));
    for (const style of Duel.styles)
        for (const state of ['idle', 'run', 'windup', 'strike', 'poster']) cases.push({ state, style });
    cases.push(
        { state: 'windup', chase: true },
        { state: 'strike', chase: true },
        { state: 'hurt', flight: 1 },
        { state: 'hurt', flight: 1, rebound: 1 }
    );
    for (const read of ['parry', 'evade'])
        for (const state of ['windup', 'strike']) cases.push({ state, read });
    for (const { state, style, chase, flight, rebound, read } of cases) {
        for (let i = 0; i < 8; i++)
            for (let j = 0; j < 12; j++) {
                const parts = {};
                for (const [n, k] of [
                    'Head',
                    'Torso',
                    'Tail',
                    'LeftArm',
                    'RightArm',
                    'LeftLeg',
                    'RightLeg',
                ].entries())
                    parts[k] = { element: names[(i + n * (i >= 4 ? 1 : 0)) % 4] };
                x.clearRect(0, 0, 480, 480);
                Beasts.draw(x, { parts }, 220, 334, 220, true, {
                    time: j * 0.129,
                    state: state === 'poster' ? 'idle' : state,
                    style,
                    poster: state === 'poster',
                    entrance: j / 11,
                    progress: j / 11,
                    heavy: !!read || j % 2 === 0,
                    read,
                    distance: read ? (i % 2 ? 183 : 264) : undefined,
                    chase, flight, rebound, fall: j / 11,
                    crowned: false,
                    reduce: read ? j % 2 === 0 : !style,
                });
                let a = x.getImageData(0, 0, 480, 480).data;
                let sizes = [];
                for (let k = 0; k < 480 * 480; k++) {
                    if (a[4 * k + 3] < 50) continue;
                    const stack = [k];
                    a[k * 4 + 3] = 0;
                    let s = 0;
                    while (stack.length) {
                        let h = stack.pop();
                        s++;
                        for (const n of [h - 1, h + 1, h - 480, h + 480])
                            if (a[n * 4 + 3] >= 50) {
                                a[n * 4 + 3] = 0;
                                stack.push(n);
                            }
                    }
                    if (s >= 66) sizes.push(s);
                }
                if (sizes.length !== 1) gaps.push([state, read || style, i, j, sizes]);
                n++;
            }
    }
    return { clips, n, detached: gaps.length, gaps: gaps.slice(0, 20) };
};
