// Each pair unlocks a technique. Three and four-element builds strengthen its payoff.
// Only the selected technique fires, so extra elements make a choice, not a pile of buffs.
class Fusion {
    static recipes = [
        ['Antidote', 'Parry to recover @ HP.', 'parry', 9],
        ['Wildfire', 'Break a guard or counter a windup to burn for @ damage.', 'counter', 12],
        ['Flashback', 'Evade a strike to gain @ meter and reset dodge.', 'evade', 27],
        ['Meltdown', 'Land a heavy on a burning or poisoned rival for @ bonus damage.', 'heavy', 12],
        ['Neuroshock', 'Hit with a special to steal up to @ meter.', 'special', 27],
        ['Dynamo Kick', 'Finish a three-jab string to bank @ meter and reset dodge.', 'jab', 18],
    ];
    static elements = ['Normal', 'Toxic', 'Volcanic', 'Cybernetic'];
    static pairs = [
        [0, 1],
        [0, 2],
        [0, 3],
        [1, 2],
        [1, 3],
        [2, 3],
    ];
    static list(c) {
        const genes = new Set(Object.values(c.parts).map((p) => p.element));
        return this.recipes
            .map(([name, desc, event, n], id) => {
                const pair = this.pairs[id].map((j) => this.elements[j]);
                if (!pair.every((j) => genes.has(j))) return null;
                const rank = genes.size - 1;
                const amount = n + ((rank - 1) * n) / 3;
                return { id, name, desc: desc.replace('@', amount), event, amount, pair, rank };
            })
            .filter(Boolean);
    }
    static pick(c, id) {
        const list = this.list(c);
        return list.find((r) => r.id === id) || list[0];
    }
    static trigger(ring, type, source, target, info) {
        const f = ring.fighters[0],
            link = f.link;
        if (!link || f.hp <= 0 || f.linkCooldown > 0) return;
        const move = info.move || source.move;
        const hit = type === 'hit' || type === 'break';
        if (link.event === 'evade') {
            if (type !== 'evade' || target !== f) return;
            ring.charge(f, link.amount);
            f.dodgeCooldown = 0;
        } else {
            if (source !== f) return;
            switch (link.event) {
                case 'parry':
                    if (type !== 'parry' || f.hp === f.maxHp) return;
                    ring.heal(f, link.amount);
                    break;
                case 'counter':
                    if (type !== 'break' && !info.counter) return;
                    target.burn = Math.max(target.burn, link.amount / 6);
                    break;
                case 'heavy':
                    if (!hit || move !== 'heavy' || !(target.burn > 0 || target.poison > 0)) return;
                    ring.damage(target, link.amount);
                    info.damage += link.amount;
                    break;
                case 'special': {
                    if (!hit || move !== 'special') return;
                    const drain = Math.min(link.amount, target.meter);
                    target.meter -= drain;
                    ring.charge(f, drain);
                    break;
                }
                case 'jab':
                    if (!hit || move !== 'jab' || !f.attack?.combo) return;
                    ring.charge(f, link.amount);
                    f.dodgeCooldown = 0;
                    break;
            }
        }
        f.linkCooldown = 1.45;
        f.activations++;
        ring.event('fusion', f, { name: link.name });
    }
}
if (typeof module !== 'undefined') module.exports = Fusion;
