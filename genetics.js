// Genetics and Creature Data Structures
const PART_TYPES = ['Head', 'Torso', 'LeftArm', 'RightArm', 'LeftLeg', 'RightLeg', 'Tail'];

const ELEMENT_TYPES = ['Normal', 'Toxic', 'Volcanic', 'Cybernetic'];

const VALID_ORIGINS = ['starter', 'feral', 'spliced', 'arena', 'grafted'];

const BASE_COLORS = {
    'Normal': '#cda37f',
    'Toxic': '#4caf50',
    'Volcanic': '#ff5722',
    'Cybernetic': '#9e9e9e'
};

const VALID_HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function clampNumber(value, min, max, fallback) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, value));
}

function sanitizeColor(color, element) {
    if (typeof color === 'string' && VALID_HEX_COLOR.test(color)) {
        return color;
    }
    return BASE_COLORS[element] || BASE_COLORS.Normal;
}

// A graft travels with the inherited part, even when its donor leaves the roster.
// Keep just the donor's identity and the swap, never a nested copy of a creature.
function sanitizeGraft(graft) {
    if (!graft || typeof graft.id !== 'string' || typeof graft.name !== 'string') return;
    const id = graft.id.trim().slice(0, 80);
    const name = graft.name.trim().slice(0, 60);
    const { from, generation } = graft;
    if (!id || !name || !ELEMENT_TYPES.includes(from)) return;
    if (!Number.isInteger(generation) || generation < 2 || generation > 9999) return;
    return { id, name, from, generation };
}

function sanitizeExtraction(run) {
    if (!run || !['Cash-out', 'Circuit crown', 'Nemesis crown'].includes(run.result)) return;
    const { result, wins, losses } = run;
    if (!Number.isInteger(wins) || wins < 1 || wins > 6) return;
    if ((wins === 6) !== (result !== 'Cash-out')) return;
    if (losses !== 0 && (losses !== 1 || result === 'Nemesis crown')) return;
    const tier = wins === 6 && ['Rookie', 'Arcade', 'Brutal'].includes(run.tier) ? run.tier : undefined;
    return { result, wins, losses, ...(tier ? {tier} : {}) };
}

class BodyPart {
    constructor(type, element = 'Normal', rng = Math.random) {
        this.type = PART_TYPES.includes(type) ? type : 'Torso';
        this.element = ELEMENT_TYPES.includes(element) ? element : 'Normal';
        this.mutated = false;
        this.generateStats(rng);
    }

    generateStats(rng = Math.random) {
        const rand = typeof rng === 'function' ? rng : Math.random;
        const baseMult = rand() * 0.5 + 0.8; // 0.8 - 1.3

        this.hp = Math.floor(20 * baseMult);
        this.weight = Math.floor(10 * baseMult);
        this.damage = Math.floor(5 * baseMult);
        this.speed = Math.floor(5 * baseMult);

        // Element modifiers
        if (this.element === 'Toxic') { this.damage += 2; this.hp -= 2; }
        if (this.element === 'Volcanic') { this.hp += 5; this.weight += 3; }
        if (this.element === 'Cybernetic') { this.damage += 3; this.speed += 2; }

        // Part specific modifiers
        if (this.type === 'Torso') { this.hp *= 3; this.weight *= 2; this.damage = 0; }
        if (this.type === 'Head') { this.hp *= 1.5; this.damage = 1; }
        if (this.type.includes('Arm')) { this.damage *= 2.5; this.hp *= 0.8; }
        if (this.type.includes('Leg')) { this.speed *= 3; this.weight *= 1.5; this.damage *= 0.5; }

        this.hp = Math.max(1, Math.floor(this.hp));
        this.maxHp = this.hp;
        this.weight = Math.max(1, Math.round(this.weight));
        this.damage = this.type === 'Torso' ? 0 : Math.max(1, Math.round(this.damage));
        this.speed = Math.max(1, Math.round(this.speed));
        this.isSevered = false;

        this.color = this.tweakColor(BASE_COLORS[this.element], rand);
    }

    tweakColor(hex, rng = Math.random) {
        const rand = typeof rng === 'function' ? rng : Math.random;
        let r = parseInt(hex.slice(1, 3), 16);
        let g = parseInt(hex.slice(3, 5), 16);
        let b = parseInt(hex.slice(5, 7), 16);

        r = Math.min(255, Math.max(0, r + Math.floor((rand() - 0.5) * 40)));
        g = Math.min(255, Math.max(0, g + Math.floor((rand() - 0.5) * 40)));
        b = Math.min(255, Math.max(0, b + Math.floor((rand() - 0.5) * 40)));

        return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }

    clone() {
        const copy = Object.create(BodyPart.prototype);
        copy.type = this.type;
        copy.element = this.element;
        copy.hp = this.hp;
        copy.maxHp = this.maxHp;
        copy.weight = this.weight;
        copy.damage = this.damage;
        copy.speed = this.speed;
        copy.isSevered = Boolean(this.isSevered);
        copy.color = this.color;
        copy.mutated = Boolean(this.mutated);
        if (this.graft) copy.graft = { ...this.graft };
        return copy;
    }

    toJSON() {
        return {
            type: this.type,
            element: this.element,
            hp: this.hp,
            maxHp: this.maxHp,
            weight: this.weight,
            damage: this.damage,
            speed: this.speed,
            isSevered: Boolean(this.isSevered),
            color: this.color,
            mutated: Boolean(this.mutated),
            ...(this.graft ? { graft: { ...this.graft } } : {})
        };
    }

    static fromData(data, fallbackType, rng = Math.random) {
        const partType = PART_TYPES.includes(fallbackType)
            ? fallbackType
            : (data && PART_TYPES.includes(data.type) ? data.type : 'Torso');

        if (!data || typeof data !== 'object') {
            return new BodyPart(partType, 'Normal', rng);
        }

        const element = ELEMENT_TYPES.includes(data.element) ? data.element : 'Normal';
        const fallback = new BodyPart(partType, element, rng);
        const part = Object.create(BodyPart.prototype);

        part.type = partType;
        part.element = element;
        part.maxHp = Math.max(1, Math.round(clampNumber(data.maxHp, 1, 10000, fallback.maxHp)));
        const canBeSevered = partType !== 'Torso' && partType !== 'Head';
        part.isSevered = canBeSevered && Boolean(data.isSevered);
        part.hp = part.isSevered
            ? 0
            : Math.round(clampNumber(data.hp, 0, part.maxHp, part.maxHp));
        part.weight = Math.max(1, Math.round(clampNumber(data.weight, 1, 10000, fallback.weight)));
        part.damage = partType === 'Torso'
            ? 0
            : Math.max(1, Math.round(clampNumber(data.damage, 1, 10000, fallback.damage)));
        part.speed = Math.max(1, Math.round(clampNumber(data.speed, 1, 10000, fallback.speed)));
        part.color = sanitizeColor(data.color, element);
        part.mutated = Boolean(data.mutated);
        const graft = sanitizeGraft(data.graft);
        if (graft) part.graft = graft;

        return part;
    }
}

function sanitizeLineageEntries(entries, maxCount = 8) {
    if (!Array.isArray(entries)) return [];
    const seen = new Set();
    const cleaned = [];

    for (const item of entries) {
        if (!item || typeof item !== 'object') continue;
        const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : null;
        const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 60) : null;
        if (!name) continue;
        const key = id || name;
        if (seen.has(key)) continue;
        seen.add(key);
        cleaned.push({
            id: id || `anc_${cleaned.length + 1}`,
            name,
            generation: Math.max(1, Math.floor(clampNumber(item.generation, 1, 9999, 1)))
        });
        if (cleaned.length >= maxCount) break;
    }

    return cleaned;
}

function sanitizeMutations(entries) {
    if (!Array.isArray(entries)) return [];
    const seenParts = new Set();
    const cleaned = [];
    for (const item of entries) {
        if (!item || typeof item !== 'object') continue;
        if (!PART_TYPES.includes(item.part)) continue;
        if (seenParts.has(item.part)) continue;
        seenParts.add(item.part);
        const factor = Number(clampNumber(item.factor, 0.5, 1.5, 1).toFixed(2));
        cleaned.push({
            part: item.part,
            factor,
            kind: item.kind === 'unstable' || factor < 1 ? 'unstable' : 'beneficial'
        });
        if (cleaned.length >= PART_TYPES.length) break;
    }
    return cleaned;
}

class Creature {
    constructor(name, isFeral = false, dominantElement = 'Normal', options = {}) {
        const opts = options && typeof options === 'object' ? options : {};
        const rand = typeof opts.rng === 'function' ? opts.rng : Math.random;
        const safeElement = ELEMENT_TYPES.includes(dominantElement) ? dominantElement : 'Normal';

        this.id = typeof opts.id === 'string' && opts.id.trim()
            ? opts.id.trim()
            : 'c_' + rand().toString(36).slice(2, 11);
        this.name = (typeof name === 'string' && name.trim())
            ? name.trim().slice(0, 60)
            : 'Mutt-' + Math.floor(rand() * 999);

        this.generation = Math.max(1, Math.floor(clampNumber(opts.generation, 1, 9999, 1)));
        if (typeof opts.origin === 'string' && VALID_ORIGINS.includes(opts.origin)) {
            this.origin = opts.origin;
        } else if (opts.origin === undefined) {
            this.origin = isFeral ? 'feral' : 'starter';
        } else {
            this.origin = 'feral';
        }
        this.parents = sanitizeLineageEntries(opts.parents, 2);
        this.ancestry = sanitizeLineageEntries(opts.ancestry, 8);
        if (this.origin === 'grafted' && this.parents.length === 1) {
            const extraction = sanitizeExtraction(opts.extraction);
            if (extraction) this.extraction = extraction;
        }
        this.mutations = sanitizeMutations(opts.mutations);
        this.wins = Math.max(0, Math.floor(clampNumber(opts.wins, 0, 1000000, 0)));
        this.losses = Math.max(0, Math.floor(clampNumber(opts.losses, 0, 1000000, 0)));

        this.parts = {};
        if (opts.parts && typeof opts.parts === 'object') {
            PART_TYPES.forEach(type => {
                this.parts[type] = BodyPart.fromData(opts.parts[type], type, rand);
            });
        } else {
            PART_TYPES.forEach(type => {
                // Feral creatures might have mixed elements, but mostly dominant
                const el = rand() > 0.7 && isFeral
                    ? ELEMENT_TYPES[Math.floor(rand() * ELEMENT_TYPES.length)]
                    : safeElement;
                this.parts[type] = new BodyPart(type, el, rand);
            });
        }

        this.recalculateStats();
    }

    recalculateStats() {
        this.maxHp = 0;
        this.currentHp = 0;
        this.weight = 0;
        this.damage = 0;
        this.speed = 0;

        Object.values(this.parts).forEach(part => {
            part.hp = Math.min(part.maxHp, Math.max(0, part.hp));
            if (!part.isSevered) {
                this.maxHp += part.maxHp;
                this.currentHp += part.hp;
                this.weight += part.weight;
                this.damage += part.damage;
                this.speed += part.speed;
            } else {
                this.weight += part.weight * 0.5; // Dead weight
            }
        });

        // Modifiers based on holistic build: heavy weight reduces effective speed
        this.maxHp = Math.max(1, Math.round(this.maxHp));
        this.currentHp = Math.min(this.maxHp, Math.max(0, Math.round(this.currentHp * 10) / 10));
        this.weight = Math.max(1, Math.round(this.weight));
        this.damage = Math.max(0, Math.round(this.damage));
        this.speed = Math.max(1, Math.round(this.speed));
        this.effectiveSpeed = Math.max(1, Math.round((this.speed - (this.weight * 0.1)) * 10) / 10);
    }

    isDefeated() {
        const torso = this.parts.Torso;
        const head = this.parts.Head;
        return this.currentHp <= 0 || !torso || torso.hp <= 0 || !head || head.hp <= 0;
    }

    heal() {
        Object.values(this.parts).forEach(part => {
            part.hp = part.maxHp;
            part.isSevered = false;
        });
        this.recalculateStats();
    }

    getLineageSummary() {
        if (this.origin === 'grafted') {
            const source = this.parents[0] ? 'Grafted from ' + this.parents[0].name : 'Grafted';
            return `Gen ${this.generation} · ${source}${this.extraction ? ' · ' + this.extraction.result : ''}`;
        }
        if (this.parents.length === 2) {
            return `Gen ${this.generation} · ${this.parents[0].name} × ${this.parents[1].name}`;
        }
        if (this.origin === 'feral') {
            return `Gen ${this.generation} · Wild Feral`;
        }
        if (this.origin === 'arena') {
            return `Gen ${this.generation} · Pit Fighter`;
        }
        return `Gen ${this.generation} · Founder Strain`;
    }

    toJSON() {
        const serializedParts = {};
        PART_TYPES.forEach(type => {
            const part = this.parts[type];
            serializedParts[type] = part && typeof part.toJSON === 'function'
                ? part.toJSON()
                : BodyPart.fromData(part, type).toJSON();
        });

        return {
            id: this.id,
            name: this.name,
            generation: this.generation,
            origin: this.origin,
            ...(this.extraction ? { extraction: { ...this.extraction } } : {}),
            parents: this.parents.map(p => ({ id: p.id, name: p.name, generation: p.generation })),
            ancestry: this.ancestry.map(a => ({ id: a.id, name: a.name, generation: a.generation })),
            mutations: this.mutations.map(m => ({ part: m.part, factor: m.factor, kind: m.kind })),
            wins: this.wins,
            losses: this.losses,
            parts: serializedParts
        };
    }

    static fromData(data, rng = Math.random) {
        if (!data || typeof data !== 'object') {
            return new Creature(undefined, false, 'Normal', { rng });
        }
        return new Creature(data.name, data.origin === 'feral', 'Normal', {
            rng,
            id: data.id,
            generation: data.generation,
            origin: data.origin,
            extraction: data.extraction,
            parents: data.parents,
            ancestry: data.ancestry,
            mutations: data.mutations,
            wins: data.wins,
            losses: data.losses,
            parts: data.parts
        });
    }

    static breed(parent1, parent2, options = {}) {
        const opts = options && typeof options === 'object' ? options : {};
        const rand = typeof opts.rng === 'function' ? opts.rng : Math.random;
        const mutationRate = clampNumber(opts.mutationRate, 0, 1, 0.15);

        const p1Gen = Math.max(1, Math.floor(parent1.generation || 1));
        const p2Gen = Math.max(1, Math.floor(parent2.generation || 1));
        const generation = Math.max(p1Gen, p2Gen) + 1;

        const parents = [
            { id: parent1.id, name: parent1.name, generation: p1Gen },
            { id: parent2.id, name: parent2.name, generation: p2Gen }
        ];

        // Collect grandparents and earlier ancestors (deduplicated, bounded)
        const rawAncestry = [
            ...(Array.isArray(parent1.parents) ? parent1.parents : []),
            ...(Array.isArray(parent2.parents) ? parent2.parents : []),
            ...(Array.isArray(parent1.ancestry) ? parent1.ancestry : []),
            ...(Array.isArray(parent2.ancestry) ? parent2.ancestry : [])
        ];
        const ancestry = sanitizeLineageEntries(rawAncestry, 8);

        const childName = typeof opts.name === 'string' && opts.name.trim()
            ? opts.name.trim().slice(0, 60)
            : 'Splice-' + Math.floor(rand() * 9999);

        const childParts = {};
        const mutations = [];

        // CRISPR Splicing Mechanic
        PART_TYPES.forEach(type => {
            const source = rand() > 0.5 ? parent1 : parent2;
            const sourcePart = source.parts && source.parts[type]
                ? BodyPart.fromData(source.parts[type], type, rand)
                : new BodyPart(type, 'Normal', rand);

            const inherited = sourcePart.clone();
            inherited.isSevered = false;
            inherited.hp = inherited.maxHp;
            inherited.mutated = false;

            // Mutation chance (beneficial or unstable, bounded 0.5x to 1.5x)
            if (rand() < mutationRate) {
                const mutationFactor = rand() * 1.0 + 0.5;
                inherited.maxHp = Math.max(1, Math.floor(inherited.maxHp * mutationFactor));
                inherited.hp = inherited.maxHp;
                inherited.damage = type === 'Torso'
                    ? 0
                    : Math.max(1, Math.floor(inherited.damage * mutationFactor));
                inherited.speed = Math.max(1, Math.floor(inherited.speed * mutationFactor));
                inherited.mutated = true;

                // Color mutation
                inherited.color = '#' + Math.floor(rand() * 16777215).toString(16).padStart(6, '0');

                const roundedFactor = Number(mutationFactor.toFixed(2));
                mutations.push({
                    part: type,
                    factor: roundedFactor,
                    kind: roundedFactor >= 1 ? 'beneficial' : 'unstable'
                });
            }

            childParts[type] = inherited;
        });

        const child = new Creature(childName, false, 'Normal', {
            rng: rand,
            generation,
            origin: 'spliced',
            parents,
            ancestry,
            mutations,
            wins: 0,
            losses: 0,
            parts: childParts
        });

        child.recalculateStats();
        return child;
    }
}

// Rendering Logic for Canvas
const GeneticsRenderer = {
    drawCreature: (ctx, creature, x, y, scale = 1, facingRight = true) => {
        ctx.save();
        ctx.translate(x, y);
        if (!facingRight) {
            ctx.scale(-1, 1);
        }
        ctx.scale(scale, scale);

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, 68, 34, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Drawing order: Back Arm/Leg, Tail, Torso, Head, Front Arm/Leg
        const drawPart = (type, drawFn) => {
            const part = creature.parts[type];
            if (!part || part.isSevered) return;
            ctx.fillStyle = part.color;
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            drawFn();
            ctx.fill();
            ctx.stroke();
        };

        // Tail
        drawPart('Tail', () => {
            ctx.beginPath();
            ctx.moveTo(-20, 10);
            ctx.quadraticCurveTo(-50, 40, -40, 60);
            ctx.quadraticCurveTo(-30, 30, -15, 20);
            ctx.closePath();
        });

        // Left Arm (Back)
        drawPart('LeftArm', () => {
            ctx.beginPath();
            ctx.roundRect(-15, -10, 15, 45, 8);
        });

        // Left Leg (Back)
        drawPart('LeftLeg', () => {
            ctx.beginPath();
            ctx.roundRect(-10, 20, 20, 40, 10);
        });

        // Torso
        drawPart('Torso', () => {
            ctx.beginPath();
            ctx.ellipse(0, 5, 25, 35, 0, 0, Math.PI * 2);
        });

        // Head
        const headPart = creature.parts['Head'];
        if (headPart && !headPart.isSevered) {
            ctx.fillStyle = headPart.color;
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(5, -35, 20, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Eye sclera
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(12, -38, 6.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Pupil
            ctx.fillStyle = '#ff2244';
            ctx.beginPath();
            ctx.arc(14, -38, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        // Right Leg (Front)
        drawPart('RightLeg', () => {
            ctx.beginPath();
            ctx.roundRect(-5, 25, 22, 45, 10);
        });

        // Right Arm (Front)
        drawPart('RightArm', () => {
            ctx.beginPath();
            ctx.roundRect(-5, -5, 18, 50, 8);

            // Claw/Fist
            ctx.moveTo(14, 50);
            ctx.arc(4, 50, 10, 0, Math.PI * 2);
        });

        ctx.restore();
    }
};

const GeneticsAPI = {
    Creature,
    BodyPart,
    GeneticsRenderer,
    PART_TYPES,
    ELEMENT_TYPES,
    VALID_ORIGINS,
    BASE_COLORS
};

if (typeof window !== 'undefined') {
    window.Genetics = GeneticsAPI;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = GeneticsAPI;
}
