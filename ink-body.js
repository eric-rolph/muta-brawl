/* Hand-drawn cel components for beasts.js.
 * Draw in 100ths of a rig unit, around each joint's bind pose. This runs
 * only when painting the atlas. The far limbs share contours but swap
 * shadow inks and present the inside of the hand.
 */
(() => {
    'use strict';
    const ink = '#171820';
    const paper = '#fff1cc';
    const chalk = '#fffef1';
    const red = '#ef3426';
    const wine = '#802634';
    const amber = '#ff9a27';
    const gold = '#ffd461';

    window.InkBody = function (ctx, element, tile, palette) {
        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        const far = (tile >= 6 && tile <= 8) || tile === 10 || tile === 15;
        const paint = (color, d, border = 0) => {
            const path = new Path2D(d);
            if (color) {
                ctx.fillStyle = palette?.[color] || color;
                ctx.fill(path);
            }
            if (border) {
                ctx.lineWidth = border;
                ctx.strokeStyle = ink;
                ctx.stroke(path);
            }
        };
        const cut = d => paint(ink, d);
        const line = (d, width = 4) => paint(null, d, width);
        const oval = (color, x, y, rx, ry, angle = 0, border = 0) => {
            ctx.beginPath();
            ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
            ctx.fillStyle = palette?.[color] || color;
            ctx.fill();
            if (border) {
                ctx.strokeStyle = ink;
                ctx.lineWidth = border;
                ctx.stroke();
            }
        };
        const bright = far ? '#d4c2a6' : paper;
        const ivory = far ? '#a18b85' : '#d4bf9b';
        const wrapShade = far ? '#5c5059' : '#86746d';
        const ribbon = far ? wine : red;

        function tiger() {
            const light = far ? '#ee8a2b' : gold;
            const fur = far ? '#ce5422' : '#f59a28';
            const shade = far ? wine : '#d95023';
            const dark = far ? '#472032' : wine;
            switch (tile) {
                case 1:
                    // Arched back, staggered pectorals, cream ruff and three slash scars.
                    paint(dark, 'M-53 -122L34 -129Q85 -126 110 -94C133 -76 151 -35 131 -7L143 -7L117 20L129 19Q100 54 97 74L85 109Q26 154 -57 121L-92 98L-105 54L-132 58L-124 37L-160 22L-139 7L-164 -17L-142 -18L-163 -54L-143 -50L-151 -89L-120 -77L-129 -116L-89 -103L-98 -135Z', 11);
                    paint(fur, 'M-109 29L-136 13L-114 15L-144 -9L-120 -14L-146 -41L-111 -40L-137 -77L-77 -58L-114 -102L-54 -84L-79 -117L-15 -85L47 -112Q115 -107 136 -34L118 -32L125 -13L105 -5L114 15L86 51L-44 67L-76 63L-62 31Z');
                    cut('M-141 -42L-91 -56L-119 -79L-64 -63L-32 -79L-14 -64L-29 -36L-96 -24L-142 -39M-88 -118L-17 -97L-40 -75L-60 -82ZM-135 15L-91 -13L-53 2L-107 9L-88 13L-105 27Z');
                    paint(bright, 'M-57 -94Q0 -107 40 -92Q111 -120 134 -70L127 -61L143 -49L132 -45Q135 -21 107 -4L119 2L92 39L98 33L84 66L53 94L4 76L-33 40L-43 5L-67 -4L-96 -46L-73 -45L-82 -73L-64 -69Z', 7);
                    paint(ivory, 'M-80 -40L-24 -14Q6 -15 42 -33Q52 -7 107 -15L94 0L107 0L86 11L69 7L51 16L14 7L5 13L34 25L52 22L63 26L90 15L77 36L66 33L55 37L17 28L30 45L65 49L82 39L68 63L60 76L-1 58L-28 33L-38 0L-65 -8Z');
                    cut('M-75 -45Q-18 4 42 -36Q89 3 133 -42Q119 -2 86 -6L67 -8L43 -22Q16 -3 -19 -7L-45 -14L-35 -3ZM-2 -68Q34 -66 43 -49L47 -34L55 -69L72 -73L44 -73L37 -64ZM0 11L50 20L53 1L56 20L87 16L57 26L38 23ZM31 39L54 45L57 32L62 44L75 42L63 50L58 58L54 49ZM-58 -94Q22 -64 104 -89L58 -56L42 -63L-14 -70Z');
                    paint(shade, 'M92 -65L66 -31L73 -54L60 -42L83 -72L77 -53L108 -71L87 -39L97 -60L86 -54Z');
                    // Frayed crimson sash. Knot offset to stay visible beside the leading paw.
                    paint(wine, 'M-62 45L-106 58L-134 52L-122 72L-166 84L-147 101L-171 129L-121 110L-128 123L-101 111L-64 83ZM-81 44Q18 79 99 38L94 61L100 69L84 90Q-26 119 -91 79L-84 60Z', 7);
                    paint(red, 'M-147 85L-81 62L-75 71L-119 96ZM-68 52Q18 82 90 47L85 64Q67 79 6 80L41 85L-3 91L-68 73Z');
                    paint(red, 'M79 62L111 52L132 66L123 83L148 103L136 101L160 126L139 121L130 129L106 103L102 137L88 145L84 124L79 139L72 104L78 93L59 77Z', 7);
                    paint(wine, 'M93 66L124 68L118 78L95 76L124 106L92 87L89 108L84 90L65 76L79 72L88 80Z');
                    cut('M76 63L104 59L89 67L90 74ZM93 88L111 92L103 87L119 82L97 79L85 86L84 107ZM123 92L142 111L129 102Z');
                    break;
                case 2:
                    // Wide, curling brushstroke with tapering tiger bands.
                    paint(fur, 'M188 -83C79 -86 79 41 -36 25C-95 16 -98 -29 -95 -71C-91 -130 -144 -164 -171 -125C-192 -96 -146 -96 -146 -58C-143 50 -72 93 13 84C98 76 132 7 193 11Z', 11);
                    paint(shade, 'M-158 -121L-145 -129Q-122 -112 -116 -88C-104 59 -5 73 74 25L134 -6L176 -38L191 6Q158 2 110 39C3 125 -131 68 -140 -46Q-142 -78 -161 -97Z');
                    paint(light, 'M-96 -43Q-88 52 20 26L-20 43Q-84 38 -96 -43M60 6Q100 -66 147 -72L112 -41L116 -45Z');
                    cut('M-144 -57L-154 -87L-176 -101Q-186 -139 -142 -143Q-102 -140 -96 -88Q-102 -64 -121 -48L-113 -70ZM-137 -15Q-117 -9 -96 -35L-87 -8Q-101 11 -129 9L-107 3L-125 4ZM-117 37Q-92 31 -80 3L-67 14L-69 18L-61 17Q-63 39 -93 60ZM-62 73Q-30 56 -34 23L-6 24L-12 48L-10 72L-18 61L-30 83ZM19 20Q46 36 36 82L61 72Q73 46 52 36L68 41L42 11ZM75 -20Q111 -20 117 33L140 24L132 3L145 6L129 -19L94 -42Z');
                    paint('#554052', 'M-169 -116Q-153 -145 -126 -125L-118 -111L-144 -119L-149 -114Z');
                    break;
                case 3:
                case 6:
                    // Deltoid, short striped triceps and elbow.
                    paint(dark, 'M-49 -78L-65 -106L-33 -94Q3 -113 44 -83Q84 -52 61 -12L54 -4C72 22 50 40 41 53L42 75L18 88L-23 82L-52 55L-58 20L-78 18L-66 -3L-90 -7L-76 -25L-99 -36L-78 -43L-99 -76L-69 -69L-90 -90Z', 10);
                    paint(fur, 'M-59 -12L-81 -31L-57 -27L-81 -56L-56 -52L-72 -77L-36 -61L-50 -89L-27 -84Q11 -106 46 -74Q77 -54 55 -16Q41 -4 30 -8L38 -3Q61 17 42 34L22 50L-10 50L-41 23L-44 -2L-63 3Z');
                    paint(light, 'M-25 -79Q11 -100 41 -71Q63 -55 58 -38L46 -46L48 -33Q35 -47 5 -50L17 -54L-17 -58L-6 -64L-28 -63L-19 -69L-39 -73ZM27 3Q48 -6 48 17L32 31L36 20L18 26Z');
                    paint(shade, 'M-63 -45L-27 -26L-33 -36L8 -21L40 -24L20 -14L43 -11L-2 5L-13 20L11 27L6 47L-34 44L-48 24L-34 12L-51 12Z');
                    cut('M-50 -88Q-24 -88 4 -53L-27 -70L-18 -59L-57 -69ZM-78 -60Q-41 -62 -6 -28L-37 -41L-29 -32L-65 -36L-74 -50L-55 -45ZM-75 -25L-36 -22L-3 -5L-27 -8L-44 13L-41 -7L-70 -8ZM50 -25Q26 -7 -10 -10Q-22 -7 -28 12L-9 1L12 -3Q5 0 2 24L10 8L31 -5L54 -4L58 -24ZM-26 24L8 44L-40 40L-42 32L-59 30L-41 22Z');
                    line('M-4 -72L9 -64M6 -76L17 -68M39 -42L49 -32M-6 18L-4 12', 2.7);
                    break;
                case 4:
                case 7:
                    // Elbow fur peeks out from under a long, roughly bound wrist.
                    paint(shade, 'M-38 -52L-57 -86L-31 -81L-21 -98L-11 -85Q36 -100 50 -54L56 -10L46 31L51 42L28 74L-26 80L-55 42L-55 0L-74 -12L-57 -24L-83 -54Z', 9);
                    paint(fur, 'M-51 -45L-33 -60L-39 -74L-21 -66Q27 -93 43 -51L41 -36L-5 -7L-52 -28Z');
                    cut('M-72 -48L-35 -43L-4 -55L-20 -42L-12 -38L-44 -24ZM-38 -79L-10 -81L11 -63L-17 -67ZM-59 -9L-38 -5L-56 28L-63 -1Z');
                    paint(ribbon, 'M-54 -33L-2 -29L49 -56L58 -42L50 -32L52 -21L4 -5L-46 -9L-59 -18Z', 6);
                    cut('M-50 -25Q0 -23 25 -36L4 -23L26 -26L-8 -17L-27 -10Z');
                    paint(wrapShade, 'M-53 -19Q12 -9 54 -42L52 -24L60 -16L53 -8L57 8L51 17L53 40L29 69L-33 64L-51 37L-59 22L-55 5L-63 -4Z', 7);
                    paint(ivory, 'M-28 -11Q9 -7 46 -32L49 -19L56 -17L48 -9L52 5L44 13L46 33L14 52L-24 58L-32 37L-49 20L-33 21L-38 16L-27 14L-35 1L-29 4Z');
                    paint(bright, 'M-5 -7Q28 -12 45 -29L49 -14L8 6L34 2L24 8L48 5L45 35L13 42L-9 34L9 23L1 24L15 14L-1 19L6 4L-12 5Z');
                    cut('M-54 -3Q-20 10 51 -21Q2 6 -31 3L-54 5ZM-55 14L20 -8L-5 5L17 12L-15 8ZM-52 31L-17 23L-50 22L-51 19L26 16L50 4L19 22L6 21L-42 38ZM-26 46L46 24L13 41L-13 46Z');
                    line('M-27 13L-20 19M-19 12L-15 16M35 -8L43 -5M33 -3L36 1', 2);
                    break;
                case 5:
                case 8:
                    // Pugilist's fist. Broken edges where the tape stops across the knuckles.
                    paint(wrapShade, 'M-70 -18L-67 -35L-42 -59L-10 -64L1 -73L47 -72Q77 -67 77 -46L72 -36Q88 -23 81 -7L77 -2Q86 19 68 33Q73 53 54 62L31 69L18 78L-27 72L-49 61L-59 35L-73 27Z', 10);
                    paint(fur, 'M-17 -47L3 -68L47 -67Q78 -65 72 -47L65 -33Q86 -22 72 -4L66 -2Q83 9 63 31L61 48Q50 61 21 57L7 42L22 26L13 5L18 -14Z');
                    paint(light, 'M16 -64L51 -62Q71 -58 68 -45L58 -40L22 -52ZM43 -26Q75 -31 72 -15L62 -9L35 -13ZM45 4L69 2L63 14L33 21Z');
                    paint(shade, 'M34 -56L42 -42L67 -36L37 -33L39 -16L50 -5L68 -4L33 3L41 19L60 24L60 40L50 51L21 58L-10 12Z');
                    paint(ivory, 'M-56 -34L-40 -53L5 -57L26 -65L39 -43L32 -33L41 -4L33 0L39 26L26 31L28 52L14 63L-17 54L-43 42L-52 16L-65 4Z', 5);
                    paint(bright, 'M-52 -34L-38 -49L19 -59L9 -51L24 -56L34 -39L26 -34L22 -37L36 -8L29 -4L9 -4L-30 11L-38 0L1 -11L-23 -10L-34 -15L-48 -10ZM-4 17L26 1L30 17L14 25L30 21L24 27L-12 32ZM7 43L23 38L24 50L12 55Z');
                    cut('M74 -41Q59 -31 25 -36L2 -29L34 -29L54 -26L75 -31ZM77 -12L68 -8L37 -5L16 -8L0 1L24 -1L44 3L79 -4ZM71 24L35 23L22 26L6 26L29 31L46 30L65 34ZM-60 -32Q-25 -28 5 -43L-21 -29L32 -41L-7 -24L-54 -15ZM3 -16L35 -28L22 -18L38 -18L7 -8ZM-54 30L23 10L-36 34L25 41L-22 42L-38 55ZM37 -55L52 -54L40 -51ZM39 -19L52 -19L45 -16ZM40 15L52 13L43 18Z');
                    if (far) {
                        paint(shade, 'M-35 44L-10 -27Q7 -35 26 -21L22 -2L13 16L4 46Z', 5);
                        paint(wrapShade, 'M-38 8L-23 5L-8 17L14 11L14 35L-5 47L-28 34Z', 4);
                        paint(ivory, 'M-32 15L-11 20L12 14L10 22L-8 29ZM-16 33L9 27L-12 40Z');
                        cut('M-11 55L2 43L19 38L6 47L-4 57L-28 54L-41 39Z');
                        paint(fur, 'M-60 -23Q-51 -47 -32 -57L-8 -58L33 -39L43 -25Q21 11 -9 -10L-33 16L-56 8Z', 7);
                        paint(light, 'M-31 -43L-8 -52L29 -34L10 -33L2 -25Z');
                        paint(bright, 'M25 -38Q45 -33 57 -16L26 -17Z', 5);
                        cut('M-28 -32Q-9 -41 3 -23L-13 -27L-21 -20ZM45 16L66 11L52 19Z');
                    } else {
                        paint(fur, 'M-53 36L-53 8L-33 -12Q-19 -28 -3 -23L14 -6L18 10L5 29L-7 45L-36 49Z', 7);
                        paint(shade, 'M-45 19L-29 26L5 6L-4 31L-22 40L-41 35Z');
                        paint(light, 'M-24 -9Q-1 -29 7 -5L-7 -5L-25 5Z');
                        paint(bright, 'M-9 36Q12 25 15 -4Q25 27 9 40L-6 44Z', 5);
                        paint(ivory, 'M-65 4L-41 -6L-27 23L-12 40L-21 54L-46 48L-59 32Z', 5);
                        cut('M-53 12L-40 23L-22 35L-48 25L-43 37L-61 21ZM-2 -65L8 -55L0 -57L-9 -53Z');
                    }
                    line('M-27 -42L-20 -37M-19 -44L-14 -39M11 -48L15 -43M17 -49L20 -45M2 49L5 53', 2);
                    break;
                case 9:
                case 10:
                    paint(shade, 'M-43 -22Q-40 -54 4 -55Q38 -55 46 -21L36 11L43 24L79 31L90 61L84 80L54 90L-50 90L-66 78L-66 54L-55 39L-49 5L-59 -11Z', 10);
                    paint(fur, 'M-28 -21Q-15 -41 18 -34L39 -8L29 16L43 44L-4 62L-29 34Z');
                    paint(ribbon, 'M-46 -22L-12 -32L44 -33L49 -8L9 10L-50 9Z', 6);
                    paint(ivory, 'M-52 -15L-11 -8L41 -18L40 -6L47 2L38 14L48 28L10 50L-52 43L-59 27L-51 14L-55 -3Z', 7);
                    paint(bright, 'M-24 -6L33 -11L37 4L27 9L39 18L22 28L-1 26L-17 36L-30 32L-13 19L-30 9Z');
                    paint(wrapShade, 'M-49 -10L-21 1L-25 10L-14 28L-43 37L-51 26L-47 19L-39 13L-48 10Z');
                    cut('M-53 2L-27 6L37 -5L12 4L43 4L7 11L-6 8L-42 13ZM-53 16L-7 24L14 14L-7 19L-24 13L9 14L40 9L26 17L40 14L-4 33L-58 23Z');
                    // Weight rests on the outside heel and three forward claws.
                    paint(fur, 'M-58 63L-40 41L-19 39L-6 29L17 31L24 23L51 23L58 31L71 31Q98 36 94 60L81 77L46 85L-47 84Z', 6);
                    paint(light, 'M-40 60Q-10 31 6 45L15 57L-5 51L-19 55ZM22 39L35 29L47 30L57 45L43 40L32 46ZM64 38Q85 36 87 53L61 44Z');
                    cut('M-58 65L-26 77L0 72L11 55L7 72L21 73L20 51L9 33Q29 35 29 62L54 57L53 42L46 33Q60 34 61 55L80 53L69 83L5 86L-50 84Z');
                    paint(bright, 'M-17 80Q-22 63 -6 57Q12 51 24 85L0 77ZM28 75Q21 57 39 53Q59 52 66 81L48 75L43 82ZM65 69Q59 51 74 50Q94 50 106 78L84 71L83 80Z', 5);
                    paint(ivory, 'M-14 76L-6 61L-5 71L12 78L-2 74ZM29 71L41 57L39 70L56 76L45 74L42 79ZM68 67L75 54L77 66L94 72L82 70L80 75Z');
                    break;
                case 14:
                case 15:
                    paint(shade, 'M-55 -54L-20 -77L23 -73Q65 -63 61 -12L71 14L57 42L40 48L25 76L-28 75L-49 54L-63 24L-76 29L-66 -4L-77 -18L-61 -30Z', 10);
                    paint(fur, 'M-40 -38L1 -58Q60 -61 56 -8L64 14L45 34L23 37L-5 52L-9 33L-43 11L-37 5L-58 -8Z');
                    paint(light, 'M-6 -21Q22 -51 45 -28L55 -2L35 -18L44 3L22 -5L16 -15L-10 -6Z');
                    cut('M-61 -46L-5 -46L39 -30L9 -34L12 -29L-5 -36L-32 -31ZM-69 -26Q-28 -16 -7 13L-48 -5L-58 2L-68 -5ZM-66 10L-33 19L-4 43L-51 24L-48 43L-63 26ZM28 10Q43 5 57 14L38 13L24 30Z');
                    break;
            }
        }

        function oni() {
            const rock = far ? '#272438' : '#303040';
            const edge = far ? '#35344a' : '#515465';
            const flint = far ? '#515465' : '#7c7889';
            const shade = '#211e2c';
            const magma = far ? '#c82422' : '#fc3921';
            const hot = far ? '#ff7927' : '#ffe374';
            const iron = far ? '#5a4753' : '#95808a';
            const steel = far ? '#a27e77' : '#efc5a0';
            function fissure(d, core, white) {
                paint(magma, d);
                if (core) paint(amber, core);
                if (white) paint(hot, white);
            }
            switch (tile) {
                case 1:
                    // Obsidian carapace. A fault in the breastplate exposes a furnace.
                    paint(shade, 'M-70 -115L-107 -150L-102 -112L-161 -121L-128 -64L-171 -72L-136 -12L-159 -7L-117 41L-120 66L-86 104L-51 125L19 129L84 111L107 64L121 50L117 27L142 -18L132 -78L108 -104L44 -121L19 -140Z', 11);
                    paint(rock, 'M-152 -115L-77 -88L-93 -121L-20 -99L28 -128L88 -90L115 -37L108 29L88 60L1 84L-56 57L-87 4L-108 24L-148 -57L-120 -50Z');
                    paint(edge, 'M-148 -113L-99 -94L-81 -63L-114 -68ZM-94 -108L-97 -131L-67 -110ZM-156 -62L-114 -43L-106 -19L-137 -38ZM-136 -4L-107 14L-93 36L-123 27Z');
                    cut('M-101 -66L-39 -87L17 -68L63 -90L128 -61L139 -15L112 16L115 40L97 62L37 91L-27 67L-63 30L-96 24Z');
                    fissure('M-87 -63L-44 -76L24 -62L46 -72L76 -67L129 -28L91 -1L98 8L82 21L88 36L28 73L-14 54L-23 26L-65 22L-34 7L-70 -15Z',
                        'M-38 -44L29 -36L46 -59L97 -29L72 -4L77 10L50 24L39 56L20 43L5 22L-25 12L17 1L5 -21Z',
                        'M-9 -17L20 -14L35 -46L44 -26L67 -31L55 -10L63 -5L43 10L33 34L21 3Z');
                    paint(rock, 'M-80 -50L-23 -87L19 -59L4 -27L-35 -14L-70 -20ZM57 -65L95 -89L124 -72L132 -27L111 -16L87 -33L67 -34ZM-67 1L-20 -10L12 9L-19 10L-46 17ZM85 -12L128 -3L108 17L89 15L69 2ZM-30 35L4 23L29 37L19 56L-5 53ZM59 32L107 16L95 49L45 60Z', 6);
                    paint(edge, 'M-66 -48L-21 -77L9 -58L-9 -42L-31 -46L-41 -34ZM73 -67L98 -79L120 -65L124 -38L103 -51L87 -49ZM101 -6L119 0L102 8L86 -3ZM-20 35L4 28L21 38L-4 42ZM60 37L99 25L71 45Z');
                    paint(flint, 'M95 -77L118 -63L119 -55L108 -66ZM-47 -59L-24 -74L-5 -63L-24 -66Z');
                    paint(wine, 'M-119 -61L-108 -48L-105 -6L-104 -35L-89 -43L-102 -45L-93 -67ZM-66 29L-50 33L-22 67L-63 51Z');
                    // Blackened iron girdle and lock.
                    paint(iron, 'M-67 55L5 77L76 62L102 46L107 68L94 88L52 109L-18 113L-71 86Z', 7);
                    paint(edge, 'M-65 62L-6 84L82 66L94 58L88 79L55 94L-10 108L-61 81Z');
                    paint(steel, 'M-52 65L-11 76L14 79L-4 85ZM39 76L89 57L68 71L42 79Z');
                    paint(rock, 'M12 76L40 60L69 73L62 97L31 116L10 100Z', 7);
                    paint(magma, 'M23 82L41 69L56 78L46 97L34 104L36 91Z');
                    break;
                case 2:
                    // Basalt scales crest a scorpion-shaped tail with a broken lava core.
                    paint(rock, 'M186 -84L121 -67L78 -21L7 11L-57 -4L-100 -57L-145 -27L-120 27L-58 73L13 96L94 65L149 15L201 8Z', 11);
                    fissure('M-111 21L-76 35L-63 6L-51 41L-26 47L-12 19L3 43L22 36L37 16L72 6L92 -20L103 15L142 -39L173 -33L126 15L104 42L69 39L15 71L-39 59L-80 52Z',
                        'M-71 46L-61 27L-58 43L-16 54L-11 37L15 53L69 22L78 32L3 61Z');
                    paint(edge, 'M-83 34L-100 9L-97 -41L-62 -19L-38 6L-53 28L-68 6ZM-31 38L-49 4L-48 -39L-25 -16L2 -16L19 4L11 32L-12 6L-18 21ZM29 33L27 -11L-4 -44L46 -30L77 -14L55 21L46 6ZM80 13L54 -55L102 -45L122 -29L103 -4L91 -17Z', 7);
                    paint(flint, 'M-44 -28L-22 -12L-3 -11L10 6L-19 0ZM9 -34L47 -25L60 -11L47 -11ZM65 -48L104 -37L112 -24L96 -30Z');
                    paint(shade, 'M-101 18L-150 -1L-167 -19L-212 -24L-182 -52L-192 -95L-168 -117L-180 -173L-134 -145L-115 -172L-93 -136L-56 -150L-62 -110L-34 -84L-61 -65L-57 -24Z', 10);
                    paint(edge, 'M-161 -104L-175 -90L-161 -67L-138 -82L-131 -116L-171 -160ZM-95 -126L-65 -140L-79 -104L-99 -101ZM-102 -82L-75 -107L-43 -86L-63 -73L-76 -76L-78 -46L-98 -38L-88 -61ZM-192 -32L-174 -47L-155 -60L-154 -36Z');
                    fissure('M-178 -41L-146 -65L-123 -66L-106 -90L-123 -106L-121 -142L-114 -118L-87 -99L-60 -89L-97 -88L-103 -67L-89 -33L-113 -46L-143 -33L-137 -55Z',
                        'M-143 -62L-115 -73L-101 -85L-111 -65L-99 -45L-120 -58L-132 -48L-129 -58Z',
                        'M-125 -59L-115 -69L-111 -57Z');
                    cut('M-67 67L-38 68L-71 60L-51 51L-27 64L-17 82ZM1 86L18 73L50 59L22 84L31 80L24 93ZM89 66L116 18L116 36L130 18L110 62Z');
                    break;
                case 3:
                case 6:
                    paint(rock, 'M-51 -84L-57 -134L-16 -103L17 -117L49 -93L70 -55L61 -21L78 0L66 28L48 43L43 65L6 86L-29 79L-55 44L-60 15L-87 -5L-80 -36L-113 -86Z', 11);
                    cut('M-53 -2L-11 7L10 -23L74 -22L50 9L48 28L15 50L-33 40L-15 16L-51 19ZM-86 -11L-55 -35L-74 -75L-27 -57L-48 -31L-39 -7Z');
                    paint(edge, 'M-100 -79L-48 -71L-55 -53L-39 -43L-68 -47ZM-49 -122L-22 -101L-36 -86ZM-22 -80L17 -111L45 -86L62 -57L54 -42L40 -47L36 -61L4 -64L11 -55L-19 -48ZM-1 22L16 -7L57 -15L70 1L49 -2L35 19ZM-45 16L-26 23L-37 35L-25 46L-41 45Z');
                    paint(flint, 'M1 -93L16 -105L42 -83L39 -79L29 -85L27 -79ZM-88 -74L-51 -67L-53 -60ZM19 -4L56 -11L61 -6L36 -4L33 5Z');
                    fissure('M-81 -42L-54 -43L-33 -56L-40 -84L-28 -71L-20 -91L-18 -56L2 -29L18 -52L28 -51L31 -69L37 -47L62 -38L34 -37L16 -32L8 -13L-9 -10L-7 11L-25 -15L-46 -15L-27 -24L-42 -37Z',
                        'M-43 -40L-23 -47L-5 -26L6 -24L21 -43L39 -41L20 -37L5 -18L-15 -15L-24 -27Z',
                        'M-27 -40L-7 -23L-13 -19L-21 -27Z');
                    paint(magma, 'M30 34L51 19L54 -2L57 9L73 6L57 20L47 45L49 30L20 45Z');
                    line('M23 -65L28 -72M18 -68L21 -73M-69 -65L-64 -55', 2.4);
                    break;
                case 4:
                case 7:
                    paint(rock, 'M-58 -28L-84 -59L-52 -57L-53 -93L-31 -84L-11 -98L24 -86L54 -52L46 6L34 64L-21 74L-41 48Z', 10);
                    paint(edge, 'M-17 -83L-4 -90L24 -78L40 -51L17 -47L-25 -70Z');
                    fissure('M-53 -65L-20 -47L-11 -64L2 -45L46 -55L29 -40L3 -29L0 -10L-33 -31Z',
                        'M-27 -45L3 -38L28 -45L-1 -30Z');
                    // Bolted furnace cuff.
                    paint(iron, 'M-66 -47Q-9 -27 54 -64L69 -41L63 -29L73 7L61 39L10 63L-59 58L-67 47L-75 18L-68 12L-77 -26Z', 9);
                    paint(rock, 'M-69 -27Q-13 -7 61 -44L64 -35L57 -29L66 6L56 29Q-8 59 -62 37L-61 23L-69 16Z');
                    paint(edge, 'M4 -19L51 -32L58 16L16 31Z');
                    paint(steel, 'M-54 -40L-8 -39L27 -47L56 -57L59 -50L29 -40L39 -40L-2 -30ZM-6 46Q32 44 56 33L53 40L25 51L-5 52Z');
                    cut('M-23 -38L-8 -20L0 41L-17 48L-27 29L-37 -23L-30 -1ZM46 -56L39 -34L52 1L59 -11L54 -29L49 -38ZM-55 44L-26 53L-48 54Z');
                    paint(iron, 'M-5 2L39 -13L43 19L29 30L7 28Z', 5);
                    paint(flint, 'M12 2L35 -7L37 13L30 18L20 18Z');
                    paint(magma, 'M-56 -14L-45 -12L-35 23L-46 20ZM5 -1L29 -31L35 21L13 25Z', 5);
                    paint(hot, 'M9 3L25 -20L22 9L16 17Z');
                    break;
                case 5:
                case 8:
                    // Four chunky, offset plates. Their joints are rivers of fire.
                    paint(shade, 'M-76 -21L-89 -66L-54 -61L-41 -90L-11 -76L9 -91L30 -77L58 -81L87 -64L95 -39L80 -28L94 -7L88 6L97 21L74 39L73 62L39 72L17 81L-21 84L-41 67L-68 59L-75 34L-86 21Z', 10);
                    paint(rock, 'M-77 -24L-26 -54L41 -70L77 -50L72 -15L91 20L58 46L39 60L1 65L-36 53L-69 37Z');
                    fissure('M-68 -39L-19 -30L13 -60L19 -37L46 -31L77 -36L67 -24L44 -21L32 -3L86 -9L70 6L40 8L30 19L75 28L51 40L23 36L7 55L56 59L9 70L-12 42L-31 40L-26 24L-40 13L-30 -19Z',
                        'M-33 -26L-5 -19L17 -33L54 -26L21 -23L15 -5L59 -2L34 5L18 13L22 27L51 31L18 33L0 53L-11 24L-31 12L-11 -3Z',
                        'M-15 -9L8 -22L5 -5L25 1L4 7L12 26L1 35L-5 15L-16 8Z');
                    paint(edge, 'M-80 -59L-33 -48L-56 -35ZM-46 -80L-12 -69L-8 -49L-27 -47ZM-15 -57L7 -84L31 -71L20 -51ZM21 -56L57 -76L82 -58L89 -40L71 -36L44 -45L34 -41ZM50 -16L79 -26L88 -11L77 -10L73 -12L49 -8ZM53 10L82 3L91 20L75 24L51 20ZM37 43L69 38L66 54L43 57Z');
                    cut('M11 -37L38 -56L53 -50L30 -45L60 -39L80 -46L73 -32L40 -33ZM42 -19L80 -30L87 -17L74 -22L48 -12ZM37 10L81 6L59 11L66 17ZM24 42L63 38L40 52L36 60ZM21 62L47 64L19 72Z');
                    paint(flint, 'M37 -60L58 -72L81 -55L70 -56L66 -62L62 -57ZM55 -16L76 -23L83 -17L72 -18ZM61 11L81 8L84 15L75 12ZM46 44L62 41L56 47Z');
                    paint(hot, 'M27 -23L45 -26L29 -20ZM36 -2L63 0L36 2ZM26 29L46 30L37 33Z');
                    line('M-34 -71L-29 -59M-27 -71L-23 -64M54 -50L58 -56M61 -50L64 -54', 2.6);
                    if (far) {
                        paint(rock, 'M-71 -7L-51 -50L-9 -58L36 -37L44 -17L24 0L-14 -12L-43 33L-64 25Z', 7);
                        paint(edge, 'M-45 -44L-8 -50L32 -34L23 -25L-19 -34L-36 -22Z');
                        fissure('M-64 -11L-44 -14L-14 -30L-25 -14L-18 -5L-36 -9L-53 21L-50 -4Z');
                    } else {
                        paint(rock, 'M-70 17L-40 -12L-16 -16L13 14L-4 52L-46 60L-63 44Z', 8);
                        paint(edge, 'M-62 19L-38 -8L-16 -11L4 16L-18 34L-25 16L-44 21Z');
                        paint(flint, 'M-46 7L-20 -6L-8 11L-20 5L-28 14Z');
                        fissure('M-72 37L-44 28L-37 13L-31 32L-11 43L-36 39L-50 48Z', 'M-53 33L-39 29L-41 35Z');
                    }
                    break;
                case 9:
                case 10:
                    paint(shade, 'M-62 -23L-45 -52L-7 -61L33 -46L53 -17L46 15L85 33L103 59L96 82L68 90L-55 89L-76 79L-78 56L-64 29L-74 2L-50 10Z', 10);
                    paint(rock, 'M-42 -35L-13 -54L34 -37L44 -12L34 22L-3 37L-50 22L-39 3Z');
                    paint(edge, 'M-40 -36L-8 -52L33 -34L45 -17L28 -21L13 -8L-16 -18L-16 -28Z');
                    paint(flint, 'M-9 -47L22 -37L11 -29L7 -35L-3 -34Z');
                    fissure('M-53 -19L-10 1L7 -21L10 -10L37 -17L14 0L31 28L-2 12L-12 39L-33 45L-21 14Z',
                        'M-24 0L-7 6L6 -8L0 6L7 11L-12 13Z');
                    paint(iron, 'M-65 12L-30 27L30 16L53 1L59 17L35 41L-25 50L-68 35Z', 6);
                    paint(steel, 'M0 25L30 20L49 9L43 18L29 26L12 29Z');
                    cut('M-62 25L-31 35L-14 32L-13 42L-35 44L-52 34ZM14 36L55 13L32 38Z');
                    paint(magma, 'M-49 73L-4 51L24 60L54 44L91 66L68 76L52 59L39 83L9 63L-9 78Z');
                    paint(edge, 'M-60 59L-37 41L-6 46L-22 62L-30 77L-61 70ZM-8 76L5 52L26 54L39 82L17 76L0 85ZM32 55L52 36L75 48L83 82L58 71L44 80ZM70 34L89 38L114 75L90 79Z', 6);
                    paint(flint, 'M-50 56L-37 45L-18 49L-36 50ZM8 56L22 58L31 74L19 67ZM41 54L50 42L65 48L68 62L57 51ZM79 42L88 43L102 67L90 62Z');
                    break;
                case 14:
                case 15:
                    paint(rock, 'M-59 -36L-36 -74L9 -80L29 -63L48 -64L66 -30L59 10L70 27L52 50L21 76L-32 68L-58 45L-55 16L-77 -19L-56 -14Z', 10);
                    paint(edge, 'M-29 -66L-5 -73L27 -56L44 -57L59 -27L45 -14L13 -23L4 -10L-38 -35Z');
                    cut('M-65 -32L-23 -40L-7 -25L19 -34L-3 -18L-35 -25L-59 -9ZM-63 3L-38 16L-24 44L-13 37L36 48L49 36L29 65L-35 58Z');
                    fissure('M-45 -27L-18 1L3 -2L30 -32L22 -8L59 -2L19 6L31 36L0 12L-21 21L-51 6L-29 6Z',
                        'M-30 -2L-17 5L6 1L18 -12L13 5L-4 9L-21 9Z');
                    paint(flint, 'M30 -50L43 -53L55 -29L46 -31Z');
                    break;
            }
        }

        function toad() {
            const lime = far ? '#5db035' : '#93ce40';
            const lemon = far ? '#a8d932' : '#deef56';
            const glint = far ? '#d4ea61' : '#fbff9a';
            const jade = far ? '#17695b' : '#28935b';
            const teal = far ? '#193748' : '#195668';
            const pink = far ? '#d3336e' : '#ff4381';
            const pulp = far ? '#64204d' : '#a6215d';
            const melon = far ? '#f76469' : '#ff9686';

            // Broken rings of skin pigment with a trail of smaller spots.
            function spot(x, y, r, a = 0) {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(a);
                ctx.scale(r / 18, r / 18);
                paint(lemon, 'M-22 1Q-13 -19 7 -12Q25 -4 18 10Q10 23 -8 18Z');
                paint(teal, 'M-17 -10Q0 -25 17 -8Q26 3 7 13Q-17 20 -19 0Z');
                paint(ink, 'M-14 -7Q-4 -17 6 -10Q17 1 -2 7Q-18 12 -14 -7Z');
                oval(teal, 24, -11, 5, 6);
                oval(ink, 28, 1, 3, 3);
                ctx.restore();
            }

            function pad(x, y, angle, size) {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(angle);
                ctx.scale(size, size);
                paint(pulp, 'M-21 -8C-16 -28 25 -23 23 2Q22 19 -5 18Q-26 17 -21 -8Z', 5);
                paint(pink, 'M-16 -11Q4 -24 18 -7Q19 8 -6 9L0 6L-14 6Z');
                paint(melon, 'M-10 -10Q6 -20 15 -6L0 -9L-4 -6Z');
                oval(bright, 8, -10, 4, 2, .4);
                ctx.restore();
            }

            switch (tile) {
                case 1:
                    // Inflated trapezius and pleated belly. A fin droops over the back.
                    paint(teal, 'M18 -113C-66 -174 -129 -131 -156 -75Q-126 -76 -125 -57Q-154 -49 -165 -9Q-134 -21 -123 7L-132 38L-105 41Q-92 124 -29 133Q61 152 103 95Q128 67 123 27Q155 -3 136 -62Q110 -120 18 -113Z', 10);
                    paint(jade, 'M-143 -82Q-114 -142 -61 -130L-58 -102L-105 -80L-90 -83L-117 -64ZM-153 -20Q-137 -50 -105 -51L-92 -33L-117 -18Z');
                    paint(pink, 'M-140 -82Q-117 -125 -80 -127Q-97 -113 -117 -87ZM-150 -20Q-129 -45 -113 -43L-123 -30Z');
                    paint(lime, 'M-104 -42Q-98 -123 -5 -107L47 -104Q122 -100 137 -39L132 -6L111 30L115 69L93 100L61 117L-30 121Q-69 109 -76 70Q-53 84 -33 71L-52 74Q-103 64 -107 23Q-111 -5 -86 -19Z');
                    paint(jade, 'M-98 5Q-86 42 -41 47Q-61 28 -50 0L-17 -28L34 70L91 81L34 119L-44 114L-57 94L-15 96L-25 85L9 88L-22 66Q-84 84 -98 5Z');
                    paint(lemon, 'M-52 -60Q-9 -111 83 -90Q127 -68 130 -25L101 -47L82 -45L29 -56L-15 -38L1 -53Z');
                    paint('#e7c07a', 'M-40 -9Q-16 -68 71 -57Q149 -46 126 24Q133 87 91 107Q53 126 17 101Q1 96 -3 79Q-28 66 -27 42Q-52 21 -40 -9Z', 7);
                    paint(bright, 'M-29 0Q-15 -50 66 -47Q124 -44 124 1Q99 33 50 26L72 32Q108 34 120 15L116 43Q92 71 25 48Q63 72 115 50Q98 79 53 81L84 83L109 71Q87 116 36 97L21 75L-6 56L-12 33L-1 39L-18 15Z');
                    cut('M-35 2Q20 54 115 16Q82 50 8 36L20 45L-18 30ZM-11 45Q31 76 109 54Q61 80 3 61ZM6 76Q46 97 95 77Q73 97 30 89Z');
                    spot(-77, 27, 14, .8);
                    spot(-46, 49, 8, -.1);
                    oval(lemon, -62, 7, 6, 7);
                    oval(lemon, -50, 22, 4, 4);
                    break;
                case 2:
                    // A tadpole paddle. Deep scallops and coral membranes separate it
                    // from the narrow tiger tail even when seen in profile.
                    paint(teal, 'M182 -79C100 -71 37 39 -39 -7C-86 -33 -57 -105 -135 -140L-131 -115Q-155 -128 -194 -106Q-152 -51 -189 23Q-144 8 -139 87Q-101 58 -71 121Q-29 75 27 99Q75 69 121 60L185 6Z', 11);
                    paint(jade, 'M-182 -102Q-147 -120 -116 -98Q-112 -34 -66 -1L-13 33L104 4L57 51L5 82Q-28 74 -68 107Q-90 55 -134 73Q-132 14 -176 14Q-155 -48 -182 -102Z');
                    paint(pink, 'M-170 -102Q-140 -111 -118 -83L-109 -40L-141 -67L-148 -37L-139 -48L-96 -21L-142 -32L-150 -6L-102 11L-139 2Q-122 17 -123 39L-85 20L-110 51Q-87 51 -70 82L-60 47L-57 82L-27 55L-33 31Q-99 4 -114 -69L-120 -38Z');
                    paint(lime, 'M-161 -103Q-89 -148 -78 -68Q-62 32 37 -4Q92 -41 135 -58L184 -75L178 7Q96 3 36 42C-40 90 -127 13 -126 -55Q-126 -80 -161 -103Z', 8);
                    paint(jade, 'M-139 -99Q-114 -85 -105 -54L-78 5L-82 -8Q-51 39 21 19L-4 34L101 -7L56 28Q-58 97 -112 -29L-119 -62Z');
                    paint(lemon, 'M-123 -106Q-90 -116 -83 -72Q-75 -30 -52 -19L-68 -39L-52 -28Q-89 -102 -123 -106ZM-43 -4Q1 21 54 -11L90 -32L72 -14L101 -23Q25 23 -13 11Z');
                    cut('M-177 -80L-143 -60L-153 -72L-117 -51L-152 -82ZM-157 -32L-116 -22L-143 -22L-169 -6ZM-140 16L-94 10L-112 24L-116 18ZM-99 57L-74 30L-82 58L-91 51Z');
                    spot(-107, -85, 13, 1);
                    spot(-88, -24, 11, .8);
                    spot(-48, 14, 13, .6);
                    spot(12, 28, 15, -.3);
                    spot(69, 2, 11, -.5);
                    break;
                case 3:
                case 6:
                    paint(teal, 'M-42 -79Q-31 -109 -8 -94C52 -106 78 -60 57 -12Q69 -2 62 22L40 49Q47 81 9 87L-27 72Q-43 54 -50 24Q-81 10 -73 -10Q-93 -38 -67 -55L-74 -94L-54 -84Z', 10);
                    paint(jade, 'M-62 -44Q-49 -81 -14 -85Q59 -95 57 -37Q52 -9 38 -6Q61 4 49 27L25 45L-13 59L-44 38L-35 9L-58 2L-70 -23Z');
                    paint(lime, 'M-51 -54Q-19 -111 39 -70Q67 -43 37 -12Q-9 17 -39 -11Q-25 8 -10 13L-3 23Q-32 19 -43 30Q-40 11 -63 -9L-47 -30ZM1 15Q20 -3 37 1Q58 8 36 29L20 38L-6 39L6 32Z');
                    paint(lemon, 'M-22 -75Q11 -99 37 -65L28 -70Q56 -54 45 -30L30 -46L-2 -50L13 -54L-12 -57L-4 -67L-29 -65ZM21 10Q41 -2 42 14L24 21L30 15L12 18Z');
                    cut('M-44 -20Q-28 8 5 2Q37 -2 54 -25L47 -11L54 -13L41 -3Q11 -2 -3 21L-4 10L-19 11ZM-49 24L-30 10L-11 18L-29 17Z');
                    spot(-31, -42, 21, -.65);
                    spot(-52, -15, 9, 1);
                    oval(glint, 25, -65, 12, 5, .5);
                    oval(glint, 8, -73, 4, 3);
                    oval(teal, -9, -62, 6, 5);
                    break;
                case 4:
                case 7:
                    paint(teal, 'M-52 -39L-72 -30L-45 -54Q-29 -92 7 -90Q36 -87 45 -58L75 -31L57 -31L75 6L48 3Q62 42 45 64L-23 76Q-50 36 -42 18L-75 19L-57 -4L-81 -10Z', 9);
                    paint(pink, 'M-69 -11L-46 -33L-38 -3ZM-65 14L-46 -4L-39 9ZM44 -52L64 -36L49 -37L66 -2L44 -7Z');
                    paint(jade, 'M-44 -53Q-2 -127 39 -53L34 -35Q59 -4 39 32L42 58L-16 62Q-21 34 -36 14L-31 -8L-47 -27Z');
                    paint(lime, 'M-33 -61Q14 -111 37 -54L23 -28L36 -14L26 -12Q53 9 26 43L4 51L3 41Q-22 21 -20 -5L-7 -16Q-26 -15 -36 -37Z');
                    paint(lemon, 'M-28 -57Q9 -99 34 -58L19 -60L29 -53L6 -54L-5 -41ZM16 -3L34 2L22 5L38 12L26 33L24 23L17 24Z');
                    cut('M-44 -58Q-39 -20 -11 -15L-13 -11Q-21 -11 -34 10L-30 -9L-56 -28L-37 -20ZM29 -28L31 -36L55 -41L33 -35L42 -28L33 -20Z');
                    spot(-3, 11, 13, 1.1);
                    oval(glint, 23, -66, 9, 4, .7);
                    paint(glint, 'M20 -4L32 1L25 3L36 11L30 19L30 12L23 10Z');
                    break;
                case 5:
                case 8:
                    // Coiled webbed fingers capped by contrasting suction pads.
                    paint(teal, 'M-67 -1Q-76 -35 -48 -47L-26 -53Q-12 -75 14 -70L54 -72Q81 -74 80 -44L73 -35Q97 -17 81 2Q88 23 69 40Q70 65 40 69L-1 76L-47 62L-56 41Q-78 34 -67 -1Z', 10);
                    paint(jade, 'M-54 -32Q-38 -48 -11 -53L50 -67L76 -49L59 -33L78 -5L54 43L18 58L-13 52L-38 43L-45 22L-62 16Z');
                    paint(lime, 'M-32 -42Q-10 -55 4 -60Q43 -76 62 -57L57 -36L24 -30Q70 -37 70 -13Q74 3 46 2Q73 4 57 24L33 32Q69 53 26 56L-3 50L-21 37L-45 30L-24 3Q-52 -9 -45 -24Z');
                    paint(lemon, 'M-24 -40Q13 -69 53 -57L35 -53L52 -47L6 -44L-6 -35L-6 -42ZM11 -23Q31 -35 56 -20L38 -12L15 -13L22 -20L0 -12ZM22 12Q31 -3 51 12L30 21L37 12ZM13 38L30 31L44 37L29 44L31 40Z');
                    cut('M-37 -54Q-32 -43 -44 -16Q-32 -35 -11 -29L14 -25Q26 -32 59 -25L57 -36L22 -34L15 -40L3 -32L-33 -33ZM0 -1L21 -6L26 -3L54 -5L55 6L29 2L18 9L12 2ZM1 29L15 24L21 27L47 24L43 35L24 32L17 36L18 31Z');
                    if (far) {
                        paint(teal, 'M-37 -7L-3 -38Q50 -21 43 33L-1 53L-17 23Z', 5);
                        paint(jade, 'M-22 -5Q1 3 17 -12L13 2L24 4L14 26L-5 37L-20 10L-9 15Z');
                        cut('M-21 8Q-3 23 17 3Q11 17 4 18L12 21L-4 21Z');
                        pad(51, -48, -.06, 1.03);
                        pad(54, -14, -.22, 1.14);
                        pad(46, 16, -.17, .96);
                        pad(32, 44, -.24, .96);
                        paint(lime, 'M-64 -23Q-56 -49 -35 -55Q16 -64 22 -34L-19 -15L-38 6Q-47 16 -60 8Z', 7);
                        paint(lemon, 'M-42 -42Q-12 -59 12 -39L-27 -34L-19 -39Z');
                        pad(10, -23, .52, 1.03);
                    } else {
                        pad(67, -49, -.18, 1);
                        pad(72, -15, -.22, 1.04);
                        pad(67, 16, -.11, .94);
                        pad(53, 46, -.38, .84);
                        paint(lime, 'M-56 38Q-70 24 -57 1L-26 -17Q-10 -28 5 -13Q28 7 -1 30Q-28 64 -56 38Z', 7);
                        paint(jade, 'M-54 24L-31 20L-7 6L2 15Q-25 52 -42 42Z');
                        paint(lemon, 'M-42 3Q-9 -28 5 1L-14 -2L-16 6L-20 1Z');
                        spot(-34, -26, 11, -.9);
                        pad(3, 10, 1.12, .94);
                        oval(glint, 31, -56, 10, 4, -.04);
                    }
                    break;
                case 9:
                case 10:
                    // Wide, planted toe fan. Pink webbing is visible between toes.
                    paint(teal, 'M-47 -14Q-42 -64 -11 -59Q28 -63 48 -18L37 12Q72 35 89 31L104 59L77 73L19 81L-27 89L-65 80Q-92 65 -61 42L-33 12Z', 10);
                    paint(jade, 'M-26 -34Q19 -75 42 -15L27 6L46 28L20 33L-6 67L-51 76L-72 59L-43 37L-21 10L-38 6Z');
                    paint(lime, 'M-22 -35Q21 -65 35 -19L23 4Q21 33 46 38L21 45L-22 62L-55 61L-15 20L-10 1L-33 -13Z');
                    paint(lemon, 'M-25 -23Q-1 -46 24 -27L28 -18L7 -22L19 -12L0 0L4 -16Z');
                    paint(melon, 'M-49 62Q-5 17 38 19Q53 36 82 35L94 56L72 71L11 78L-25 85Z', 6);
                    paint(pink, 'M-15 68Q-5 39 36 35L74 47L82 59L50 59L26 72Z');
                    paint(lime, 'M-45 56L-17 31Q2 28 11 63L-9 79L-25 63L-33 68ZM0 28Q15 11 31 29L56 56L38 70L14 50L14 44L4 46ZM21 18Q31 1 49 12L97 38L91 56L70 52L39 35Z', 5);
                    paint(lemon, 'M-20 39L-8 39L1 59L-16 50ZM10 25L25 26L46 52L25 40ZM37 15L55 19L78 35L56 30Z');
                    spot(-1, 3, 11, -.8);
                    pad(92, 49, .25, 1.14);
                    pad(42, 66, -.1, 1.24);
                    pad(-10, 72, -.22, 1.18);
                    break;
                case 14:
                case 15:
                    // Built for jumping. The thigh balloons beyond the ankle.
                    paint(teal, 'M-60 -49Q-28 -96 26 -69C94 -61 90 41 44 57Q1 98 -50 53C-90 46 -99 -7 -60 -49Z', 10);
                    paint(jade, 'M-63 -36C15 -113 75 -56 71 -9Q69 54 7 59Q-43 62 -69 35Z');
                    paint(lime, 'M-61 -37Q9 -109 59 -39Q85 -5 52 33Q36 53 3 44Q34 41 36 26Q-5 51 -39 23Q-64 8 -61 -37Z');
                    paint(lemon, 'M-18 -51Q26 -74 53 -35L47 -37Q68 -27 60 -4L36 -22L16 -20L30 -32L-13 -23L-4 -36L-35 -31Z');
                    cut('M-52 13Q-16 59 48 13Q19 40 0 38L28 41Q3 52 -33 40Z');
                    spot(-40, -17, 19, -.6);
                    spot(-50, 15, 11, .85);
                    oval(glint, 36, -42, 10, 5, .57);
                    oval(glint, 24, -48, 4, 3);
                    break;
            }
        }

        function rhino() {
            const blue = far ? '#295eae' : '#3987dd';
            const ice = far ? '#699db8' : '#99e6ec';
            const cobalt = far ? '#26386e' : '#284892';
            const navy = far ? '#23243b' : '#283051';
            const steel = far ? '#545970' : '#768da5';
            const frost = far ? '#b8d7dd' : '#d0f3f1';
            const scarlet = far ? '#bf2145' : '#f4273d';
            const crimson = '#881937';

            function hub(x, y, s, lit = false) {
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(s, s);
                paint(steel, 'M-22 -8L-12 -22L12 -21L23 -10L23 10L13 22L-12 22L-23 11Z', 6);
                paint(frost, 'M-19 -5L-9 -19L11 -18L20 -8L19 -1L4 -10L-10 -7L-13 3Z');
                paint(navy, 'M-18 4L2 13L19 4L12 16L-9 18Z');
                oval(lit ? scarlet : navy, 0, 0, 13, 13, 0, 5);
                if (lit) paint(paper, 'M-9 -5L-6 -9L7 -9L9 -6L1 -3L-2 8L-7 6L-4 -4Z');
                else line('M-7 6L7 -6', 6);
                ctx.restore();
            }

            // Alternating hard white and dark bands give the ram shafts their chrome.
            function piston(x, y, angle, sx, sy) {
                ctx.save();
                ctx.translate(x, y);
                ctx.rotate(angle);
                ctx.scale(sx, sy);
                paint(steel, 'M-13 -48H13V55H-13Z', 6);
                paint(frost, 'M3 -46H10V54H3ZM-8 -31L-4 -34V17L-8 21Z');
                cut('M-12 -42H9L-5 -36L-12 -31ZM-4 -39H0V34H-4Z');
                paint(navy, 'M-19 -49L-14 -59H16L19 -53V-31H-19ZM-20 12H19V48L10 59H-13L-20 53Z', 6);
                paint(blue, 'M-6 -55H13V-34H-6ZM-6 18H15V42L5 53H-6Z');
                paint(ice, 'M4 17H14V30L8 37ZM1 -53H13V-48H1Z');
                cut('M-19 23H14L-15 27ZM-19 32H14L-17 36ZM-19 41H8L-16 46Z');
                ctx.restore();
            }

            switch (tile) {
                case 1:
                    // Twin exhaust stacks behind a slotted, two-piece racing cuirass.
                    paint(navy, 'M-118 -101L-53 -125L57 -120L127 -90L143 -42L124 -4L128 19L104 49L99 97L54 130L-34 127L-101 97L-127 27L-150 -35Z', 11);
                    paint(steel, 'M-114 47L-155 -49L-135 -60L-142 -75L-160 -133L-126 -150L-90 -79L-94 -60L-69 -3L-76 11L-50 24Z', 8);
                    paint(frost, 'M-138 -128L-128 -144L-100 -85L-128 -100L-116 -93L-126 -96ZM-132 -46L-115 -48L-88 6L-116 0Z');
                    cut('M-155 -125L-132 -137L-128 -131L-152 -117ZM-150 -113L-126 -125L-122 -118L-147 -104ZM-145 -101L-121 -112L-117 -105L-142 -92ZM-138 -67L-99 -83L-96 -61L-136 -44ZM-144 -24L-111 -37L-133 -14L-99 -23L-125 0Z');
                    piston(-78, 36, -.48, 1.15, 1.19);
                    piston(-48, 19, -.28, 1.2, 1.3);
                    paint(steel, 'M-43 -34L109 -44L123 15L91 81L40 102L-21 67Z', 7);
                    paint(frost, 'M10 2L43 12L118 -7L105 17L52 36L15 29ZM25 39L48 48L101 30L89 50L51 62L30 59Z');
                    cut('M-30 8L49 26L123 1L119 17L53 39L-25 22ZM-21 41L55 56L99 40L96 54L54 68L-27 54ZM-5 75L55 82L88 65L75 87L47 93L-8 87Z');
                    paint(cobalt, 'M-96 -42L-70 -93L-38 -106L59 -92L105 -105L132 -86L146 -45L132 -10L71 7L49 25L16 16L-34 6Z', 9);
                    paint(blue, 'M-63 -78L-21 -97L62 -81L106 -95L128 -74L140 -48L118 -30L72 -18L49 2L37 -4L17 1L-29 -16L-62 -19Z');
                    paint(ice, 'M-53 -77L-26 -89L66 -73L106 -91L125 -68L110 -71L103 -78L77 -63L86 -59L60 -54L43 -64L21 -55L-19 -74ZM129 -61L139 -50L109 -34Z');
                    paint(scarlet, 'M-71 -53L17 -41L38 -24L54 -25L116 -57L134 -55L83 -16L39 5L17 -17L-65 -34Z', 5);
                    paint(paper, 'M13 -36L32 -30L43 -15L76 -34L72 -27L40 -9Z');
                    hub(39, -14, 1.17, true);
                    paint(cobalt, 'M-75 33L25 75L61 74L99 46L106 73L87 100L47 118L-29 107L-78 80Z', 8);
                    paint(blue, 'M-40 59L31 83L62 77L98 57L78 87L42 95L-36 80Z');
                    paint(ice, 'M8 78L54 84L95 60L69 81L50 87L12 85Z');
                    cut('M-4 89L18 91L22 104L5 102ZM30 92L46 92L43 106L30 106ZM56 90L77 84L70 96L53 102Z');
                    break;
                case 2:
                    // Flexible armored line with exposed couplings, ending in a ram.
                    paint(navy, 'M199 -100L133 -79L56 -14L-18 10L-74 -13L-119 -74L-156 -44L-126 15L-56 74L17 85L96 56L172 10L205 9Z', 11);
                    paint(steel, 'M153 -85L174 -7L93 50L45 -5ZM26 0L66 62L8 78L-61 68L-51 -5ZM-62 1L-94 38L-122 10L-86 -23Z', 6);
                    paint(frost, 'M124 -60L142 -76L152 -44L110 -4L94 -18ZM21 8L29 28L-1 31L-4 7ZM-85 -19L-68 0L-78 12L-97 -8Z');
                    paint(cobalt, 'M128 -73L148 -38L149 -9L98 34L76 13L55 -22L99 -71ZM43 -24L64 -11L90 47L77 68L41 79L24 10ZM-66 -13L-18 -10L-10 12L-20 79L-57 76L-77 50L-81 4ZM-144 19L-92 -42L-68 -22L-73 -2L-105 39L-128 40Z', 8);
                    paint(blue, 'M64 -18L104 -66L125 -67L142 -38L116 -12L105 -22L89 -6L73 -9ZM49 -18L64 -2L81 42L63 55L43 20L33 9ZM-62 -7L-24 -5L-17 14L-28 44L-59 20L-70 27ZM-131 9L-95 -35L-77 -24L-90 5L-111 14Z');
                    paint(ice, 'M73 -21L102 -63L120 -63L129 -47L101 -46L74 -15ZM42 -8L51 -9L62 7L41 12ZM-56 -3L-24 1L-27 11L-61 2Z');
                    hub(-43, 34, .7);
                    hub(60, 28, .61);
                    paint(cobalt, 'M-113 2L-165 -15L-174 -39L-210 -63L-211 -92L-173 -94L-154 -123L-129 -138L-101 -139L-53 -105L-69 -59L-85 -23Z', 9);
                    paint(blue, 'M-200 -88L-172 -89L-142 -121L-99 -134L-63 -104L-85 -71L-114 -82L-141 -62L-180 -61Z');
                    paint(ice, 'M-165 -90L-142 -113L-104 -130L-71 -104L-92 -103L-109 -115L-133 -107L-153 -90Z');
                    paint(steel, 'M-180 -88L-211 -152L-142 -110L-126 -86L-157 -63Z', 7);
                    paint(frost, 'M-201 -142L-146 -105L-133 -89L-151 -84L-179 -114L-163 -91Z');
                    cut('M-138 -37L-88 -69L-71 -62L-100 -35L-130 -23Z');
                    paint(scarlet, 'M-122 -39L-91 -61L-83 -60L-107 -40Z');
                    hub(-136, -62, 1.08, true);
                    break;
                case 3:
                case 6:
                    paint(navy, 'M-60 -69L-31 -95L39 -81L65 -42L50 25L22 78L-18 79L-51 53L-68 -9Z', 10);
                    piston(20, 19, .18, 1.36, 1.1);
                    piston(-30, 23, -.06, .92, 1);
                    paint(cobalt, 'M-83 4L-89 -49L-54 -95L-16 -107L42 -96L74 -66L78 -36L53 -13L8 -15L-42 13Z', 10);
                    paint(blue, 'M-80 -48L-50 -89L-17 -100L38 -90L67 -62L70 -43L61 -42L54 -52L1 -39L-29 -19L-61 -18Z');
                    paint(ice, 'M-61 -70L-43 -89L-20 -97L34 -87L60 -65L23 -77L-1 -75L11 -68L-31 -77ZM43 -69L64 -60L67 -51L24 -63Z');
                    cut('M-78 -23L-69 -40L-30 -53L22 -61L-6 -43L-29 -11L-70 4ZM19 -20L32 -42L47 -41L37 -19ZM45 -21L56 -36L69 -34L57 -20Z');
                    paint(scarlet, 'M-69 -23L-59 -36L-20 -47L-6 -51L-32 -24L-64 -11Z');
                    hub(-46, -29, .86);
                    paint(frost, 'M-27 -59L-19 -71L-10 -69L-18 -61ZM-14 -57L-4 -68L4 -63L-3 -59Z');
                    line('M12 -86L21 -78M22 -84L31 -77M-78 -49L-68 -45', 2.5);
                    break;
                case 4:
                case 7:
                    paint(navy, 'M-47 -52L-9 -92L29 -83L52 -58L53 32L32 65L-32 69L-60 49L-62 -17Z', 9);
                    piston(28, -2, -.14, 1.28, 1.36);
                    piston(-20, -17, .09, 1.52, 1.16);
                    paint(cobalt, 'M-75 -32L-54 -67L-29 -58L-37 -28L-28 17L-14 28L31 9L42 -27L58 -40L69 -13L63 40L39 62L-30 72L-56 49Z', 8);
                    paint(blue, 'M-61 -36L-52 -59L-38 -54L-44 -22L-30 23L-46 41ZM-4 30L39 10L50 -29L60 -24L55 24L31 46L-6 53Z');
                    paint(ice, 'M-58 -41L-50 -53L-43 -51L-50 -16ZM33 23L45 9L55 -21L53 18L23 37Z');
                    hub(-38, -49, 1.08, true);
                    break;
                case 5:
                case 8:
                    paint(navy, 'M-83 -20L-79 -49L-58 -62L7 -76L54 -78L77 -66L91 -45L86 -25L95 -12L93 13L84 23L84 42L63 63L31 69L14 80L-28 76L-63 63L-75 45Z', 11);
                    paint(blue, 'M-76 -34L-57 -55L31 -68L60 -41L64 3L39 38L-2 57L-47 50L-60 28Z');
                    paint(ice, 'M-69 -41L-54 -53L17 -64L30 -51L-34 -46L-50 -34Z');
                    cut('M-75 -14L-41 -38L24 -52L38 -26L-39 0L-42 28L-61 30ZM-49 41L33 12L46 35L20 68L-28 64Z');
                    paint(scarlet, 'M-61 -19L-33 -34L26 -45L22 -35L-32 -21L-60 -4ZM-35 44L10 32L11 48L-16 55Z');
                    // Stepped, individually chamfered knuckle guards.
                    for (let i = 0; i < 3; i++) {
                        ctx.save();
                        ctx.translate([49, 54, 45][i], [-48, -9, 30][i]);
                        ctx.rotate([-.11, -.19, -.29][i]);
                        paint(cobalt, 'M-29 -22L-9 -29L20 -25L33 -12L35 9L22 20L-14 20L-27 13Z', 7);
                        paint(steel, 'M-3 -26L21 -23L34 -10L32 12L23 17L6 12L-5 1Z', 5);
                        paint(blue, 'M-26 -17L-9 -23L-11 -3L1 12L-13 9L-22 4Z');
                        paint(frost, 'M1 -21L21 -20L31 -9L31 -4L15 -5L9 -13L15 -10L10 -16Z');
                        cut('M-22 -13L-12 -18L-14 -11L-20 -8ZM15 5L30 -1L30 7L25 10L23 6Z');
                        ctx.restore();
                    }
                    if (far) {
                        paint(cobalt, 'M-60 -35L-40 -56L-3 -58L17 -47L27 -29L16 -8L-15 -11L-41 25L-67 21Z', 7);
                        paint(blue, 'M-46 -39L-36 -50L-5 -51L18 -38L-4 -27L-27 -33L-48 -9Z');
                        paint(steel, 'M-9 -54L13 -47L26 -31L17 -15L-6 -24Z', 5);
                        hub(-30, -33, .67);
                    } else {
                        paint(cobalt, 'M-60 18L-31 -10L-11 -16L13 -9L21 14L6 40L-26 45L-53 40Z', 7);
                        paint(blue, 'M-47 13L-29 -6L-9 -11L8 -4L13 16L-12 28L-24 22Z');
                        paint(steel, 'M-6 -9L11 -6L18 12L9 33L-7 37L-14 21Z', 5);
                        paint(frost, 'M-2 -5L10 -2L15 12L-1 22L-10 17Z');
                        hub(-34, 16, .86);
                    }
                    line('M-57 -46L-50 -41M-52 -49L-43 -43M-47 -49L-40 -44', 2);
                    break;
                case 9:
                case 10:
                    paint(navy, 'M-68 15L-57 -35L-31 -58L20 -58L47 -31L40 8L66 29L95 32L109 57L100 88L-63 89L-78 74L-76 41Z', 10);
                    piston(-40, 7, .23, .99, .84);
                    paint(cobalt, 'M-45 -20L-30 -50L15 -56L47 -35L51 -4L32 16L39 47L-22 55L-43 35Z', 7);
                    paint(blue, 'M-37 -21L-24 -45L12 -48L41 -32L45 -11L25 9L32 29L-5 25L-10 9L-29 12Z');
                    paint(ice, 'M-29 -35L7 -46L37 -30L39 -20L14 -27L15 -20L-9 -28Z');
                    cut('M-28 14L3 3L36 -16L36 -5L12 12L21 20L-15 34Z');
                    hub(-7, -9, 1.02, true);
                    paint(blue, 'M-66 50L-17 38L20 22L66 20L83 44L69 62L20 71L-66 69Z', 6);
                    paint(ice, 'M8 35L22 28L63 24L74 38L36 35L40 41Z');
                    paint(steel, 'M-46 59L-29 46L4 47L21 66L13 82L-45 82ZM18 53L34 41L54 42L70 63L65 79L24 80ZM63 44L71 34L95 37L107 57L102 76L74 79Z', 6);
                    paint(frost, 'M-40 61L-26 50L2 50L12 62L-6 61L-2 56L-15 56L-22 62ZM25 54L36 45L52 46L63 61L45 58L38 53L34 59ZM69 44L76 38L92 41L103 55L82 54Z');
                    cut('M-78 70L-53 68L-45 76L-18 77L-4 69L18 82L54 74L54 67L74 80L102 69L102 87L-65 87Z');
                    paint(scarlet, 'M-66 61L-52 58L-52 73L-71 69Z');
                    break;
                case 14:
                case 15:
                    paint(navy, 'M-66 -27L-40 -70L-4 -79L41 -62L60 -32L54 28L23 76L-18 81L-50 62L-67 34Z', 10);
                    piston(-43, 5, -.16, 1.2, 1.1);
                    piston(17, 18, .2, 1.48, 1.12);
                    paint(cobalt, 'M-42 -50L-2 -73L43 -55L64 -20L60 10L28 31L-28 15L-47 -6Z', 7);
                    paint(blue, 'M-39 -43L-4 -66L37 -50L55 -20L51 1L24 17L-31 -3Z');
                    paint(ice, 'M-34 -45L-1 -60L33 -48L49 -26L24 -38L30 -26L-8 -43Z');
                    cut('M-20 -25L21 -18L52 -3L35 13L3 0L-13 -1Z');
                    paint(scarlet, 'M-12 -17L20 -12L41 -1L31 5L8 -6Z');
                    hub(-21, -11, .92);
                    break;
            }
        }

        function crown() {
            // Burnished gold leaf, chipped facets and a faceted blood ruby.
            paint('#ac4225', 'M-83 19L-110 -47L-59 -19L-53 -63L-26 -29L-6 -80L19 -36L58 -67L56 -30L103 -54L82 21L76 54Q15 33 -61 61L-78 50Z', 9);
            paint(gold, 'M-78 28L-101 -35L-56 -8L-48 -45L-25 -17L-5 -65L17 -23L52 -55L48 -19L95 -41L73 22Q-13 10 -78 28Z');
            paint(amber, 'M-70 18L-87 -14L-49 2L-49 -21L-20 8L-7 -43L7 -5L16 6L42 -31L36 7L80 -20L66 14Z');
            paint(paper, 'M-104 -43L-57 -18L-57 -9L-85 -24L-80 -14ZM-16 -37L-6 -69L14 -31L-3 -45L-10 -22ZM42 -22L54 -53L49 -20L95 -44L72 -20L74 -26L48 -9Z');
            paint(gold, 'M-83 26Q-5 -1 84 14L82 41Q12 28 -75 56Z', 7);
            paint(paper, 'M-76 31Q-9 7 77 17L30 22L24 18L-20 23L-38 33L-47 31L-71 40Z');
            paint(red, 'M-27 14L-6 -15L23 9L4 42Z', 6);
            paint(wine, 'M-17 14L18 8L4 35Z');
            paint(chalk, 'M-19 10L-7 -8L-4 6Z');
            oval(wine, -51, 34, 6, 6, 0, 3);
            oval(wine, 44, 24, 6, 6, 0, 3);
            line('M-70 44L-65 41M57 21L62 19M61 26L69 22', 2.5);
        }

        if (tile === 13) crown();
        else if (element === 'Volcanic') oni();
        else if (element === 'Toxic') toad();
        else if (element === 'Cybernetic') rhino();
        else tiger();
        ctx.restore();
    };
})();
