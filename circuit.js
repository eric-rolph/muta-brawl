// A run owns a copy of its entrant. Grafts become permanent only at extraction.
// All settlement (including a pending gene draft) is saved in the wallet transaction.
(function (root) {
    const {
        Creature,
        PART_TYPES: parts,
        ELEMENT_TYPES: elements,
    } = typeof module !== 'undefined' ? require('./genetics.js') : root.Genetics;
    const names = [
        ['Knuckles', 'Rumble', 'Tusk', 'Boulder', 'Moxie', 'Fang'],
        ['Sludge', 'Venom', 'Gecko', 'Vex', 'Hex', 'Thorn'],
        ['Cinder', 'Magma', 'Blaze', 'Kiln', 'Brimstone', 'Scoria'],
        ['Bolt', 'Chroma', 'Circuit', 'Echo', 'Zero', 'Relay'],
    ];
    const styles = ['Slugger', 'Flurry', 'Sentinel', 'Viper', 'Phantom', 'Apex'];
    function random(seed) {
        let state = seed >>> 0;
        return () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
    }
    const count = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);
    const newSeed = () => Math.floor(Math.random() * 2147483646) + 1;
    const pick = (a, rng) => a[Math.floor(rng() * a.length)];
    function shuffled(a, rng) {
        const b = [...a];
        for (let i = b.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [b[i], b[j]] = [b[j], b[i]];
        }
        return b;
    }
    const tendencies = ['pressure', 'power', 'special', 'defense', 'elusive'];
    function habits(raw = {}) {
        return Object.fromEntries(tendencies.map((k) => [k, count(raw?.[k])]));
    }
    function restore(raw, entrant) {
        if (!raw || !entrant || raw.base !== entrant.id || !raw.fighter?.parts) return null;
        const fighter = Creature.fromData(raw.fighter);
        const draft = raw.draft;
        return {
            base: entrant.id,
            fighter,
            reserve: raw.reserve === true,
            habits: habits(raw.habits),
            elites: count(raw.elites),
            grafts: count(raw.grafts),
            catalyst: Math.min(3, count(raw.catalyst)),
            wins: Math.min(5, count(raw.wins)),
            pot: count(raw.pot),
            losses: Math.min(1, count(raw.losses)),
            route: raw.route === 1 ? 1 : 0,
            draft:
                draft?.enemy?.parts &&
                Array.isArray(draft.options) &&
                draft.options.length <= 3 &&
                draft.options.every((p) => parts.includes(p))
                    ? {
                          enemy: Creature.fromData(draft.enemy),
                          options: draft.options,
                          amount: count(draft.amount),
                          activations: count(draft.activations),
                          time: count(draft.time),
                          combo: count(draft.combo),
                          parries: count(draft.parries),
                      }
                    : null,
        };
    }

    class Circuit {
        static random = random;
        static names = names;
        constructor(economy) {
            this.wallet = economy;
            const s = economy.circuit || {};
            if (!economy.circuit && economy.roster.length === 1) {
                if (economy.roster[0].name === 'Starter Scrapper') economy.roster[0].name = names[0][0];
                economy.roster.push(
                    new Creature('Thorn', false, 'Toxic'),
                    new Creature('Bolt', false, 'Cybernetic')
                );
            }
            // The old pit saved injuries. Circuit contenders get a fresh body every bout.
            for (const c of economy.roster) c.heal();
            const entrant = economy.roster.find((c) => c.id === s.active) || economy.roster[0];
            this.data = economy.circuit = {
                fusion: Math.min(5, count(s.fusion)),
                revenge: !!(s.revenge && s.champion?.parts),
                memory: tendencies.includes(s.memory) ? s.memory : 'pressure',
                champion: s.champion?.parts ? Creature.fromData(s.champion) : null,
                defended: count(s.defended),
                mastery: Array.from({ length: 6 }, (_, i) => count(s.mastery?.[i])),
                clearIds: Array.isArray(s.clearIds)
                    ? [
                          ...new Set(
                              s.clearIds.filter((id) =>
                                  ['combo', 'guard', 'cross', 'super', 'bait', 'quake'].includes(id)
                              )
                          ),
                      ]
                    : [],
                live: s.live || null,
                replay: s.replay || null,
                seed: count(s.seed) || newSeed(),
                active: entrant.id,
                run: restore(s.run, entrant),
                wins: count(s.wins),
                losses: count(s.losses),
                best: Math.min(6, count(s.best)),
                crowns: count(s.crowns),
                streak: count(s.streak),
                bestCombo: count(s.bestCombo),
                pitSeed: count(s.pitSeed) || newSeed(),
                hunts: count(s.hunts),
                difficulty: [0.75, 1, 1.2].includes(s.difficulty) ? s.difficulty : 1,
                reduce: s.reduce === true,
                music: s.music !== false,
                guide: s.guide !== false,
                history: Array.isArray(s.history)
                    ? s.history
                          .filter(
                              (x) =>
                                  x &&
                                  typeof x.name === 'string' &&
                                  typeof x.rival === 'string' &&
                                  Number.isFinite(x.time)
                          )
                          .slice(0, 24)
                    : [],
            };
            this.save();
        }
        save() {
            return this.wallet.saveGame();
        }
        get entrant() {
            return this.wallet.roster.find((c) => c.id === this.data.active);
        }
        get player() {
            return this.data.run?.fighter || this.entrant;
        }
        get level() {
            return 1 + (this.data.run?.wins || 0);
        }

        rival(route = 0, n = this.level) {
            const boss = n === 6;
            const rng = random(this.data.seed + 7211 * n);
            // Both branches have predictable, different combat styles and body plans.
            const order = shuffled([0, 1, 2, 3], rng);
            if (n === 1) {
                order.splice(order.indexOf(2), 1);
                order.unshift(2);
            }
            const e = order[boss ? 0 : route];
            const element = elements[e];
            const style = boss ? 'Apex' : styles[(n - 1 + route * (1 + Math.floor(rng() * 3))) % 5];
            let enemy = new Creature(boss ? 'Overlord' : names[e][n - 1], false, element, {
                rng,
                origin: 'arena',
            });
            const grafts = shuffled(parts.slice(1), rng);
            for (const slot of grafts.slice(0, boss ? 5 : n - 1)) {
                const other = pick(
                    elements.filter((v) => v !== element),
                    rng
                );
                enemy.parts[slot] = new Creature('Donor', false, other, { rng }).parts[slot];
            }
            if (this.data.revenge) {
                const legacy = this.data.champion;
                if (boss) {
                    enemy = Creature.fromData(legacy);
                    enemy.origin = 'arena';
                } else for (const key of grafts.slice(0, n)) enemy.parts[key] = legacy.parts[key].clone();
            }
            enemy.recalculateStats();
            return {
                enemy,
                style,
                amount: (boss ? 700 : 80 * n + 100 * route) * (this.data.revenge ? 2 : 1),
                elite: !boss && !!route,
            };
        }
        preview(route = 0) {
            const { enemy } = this.rival(route);
            const rng = random(this.data.seed + this.level * 43 + route * 399);
            const diff = (key) => this.player.parts[key].element !== enemy.parts[key].element;
            const pool = shuffled(parts, rng).sort((a, b) => Number(diff(b)) - Number(diff(a)));
            if (diff('Head')) pool.unshift(...pool.splice(pool.indexOf('Head'), 1));
            return pool.filter(diff).slice(0, 3);
        }
        start(route) {
            const d = this.data;
            if (d.run?.draft) return false;
            if (!d.run) {
                d.run = {
                    base: d.active,
                    fighter: Creature.fromData(this.entrant),
                    wins: 0,
                    losses: d.revenge ? 1 : 0,
                    pot: 0,
                    catalyst: 0,
                    elites: 0,
                    grafts: 0,
                    habits: habits(),
                };
            }
            d.run.route = this.level < 6 && route === 1 ? 1 : 0;
            this.save();
            return true;
        }
        finish(won, { time = 0, combo = 0, parries = 0, duel, stylePoints } = {}) {
            const d = this.data,
                r = d.run;
            if (!r || r.draft) return;
            const { enemy, amount } = this.rival(r.route);
            const hero = duel?.fighters[0],
                activations = hero?.activations || 0;
            r.reserve = false;
            const result = {
                time,
                combo,
                parries,
                activations,
                amount: 0,
                won,
                name: r.fighter.name,
                rival: enemy.name,
                nemesis: d.revenge && this.level === 6,
                level: this.level,
            };
            d.history.unshift(result);
            d.history.length = Math.min(24, d.history.length);
            d.bestCombo = Math.max(combo, d.bestCombo);
            const stat = won ? 'wins' : 'losses';
            d[stat]++;
            r.fighter[stat]++;
            this.entrant[stat]++;
            d.streak = won ? d.streak + 1 : 0;
            if (won) {
                for (const k of tendencies) r.habits[k] += count(stylePoints?.[k]);
                d.best = Math.max(d.best, this.level);
                if (r.route === 1) r.elites++;
                if (activations && hero.link) d.mastery[hero.link.id]++;
                r.pot += amount;
                result.amount = amount;
                r.draft = {
                    enemy,
                    options: this.preview(r.route),
                    amount,
                    time,
                    combo,
                    parries,
                    activations,
                };
            } else if (++r.losses >= 2) {
                result.busted = true;
                result.lost = r.pot;
                this.next();
            }
            this.save();
            return result;
        }
        graft(slot) {
            const r = this.data.run;
            if (!r?.draft) return false;
            const bonus = slot === 'reserve' && !r.draft.options.length && r.wins < 5;
            if (slot && !bonus && !r.draft.options.includes(slot)) return false;
            if (bonus) r.reserve = true;
            else if (slot) {
                r.grafts++;
                const part = r.draft.enemy.parts[slot].clone();
                part.mutated = true;
                r.fighter.parts[slot] = part;
                r.fighter.mutations = r.fighter.mutations.filter((m) => m.part !== slot);
                r.fighter.mutations.push({ part: slot, factor: 1, kind: 'beneficial' });
                r.fighter.recalculateStats();
            } else r.pot += 50;
            r.draft = null;
            r.wins++;
            r.route = 0;
            if (r.wins === 6) return this.bank();
            this.save();
            return true;
        }
        next() {
            this.data.run = null;
            this.data.live = null;
            this.data.seed = newSeed();
        }
        bank() {
            const r = this.data.run;
            if (!r || r.draft) return;
            const champion = r.wins === 6;
            if (champion) {
                this.data.crowns++;
                if (this.data.revenge) this.data.defended++;
            }
            this.wallet.money += r.pot;
            const changed = parts.some(
                (p) => JSON.stringify(r.fighter.parts[p]) !== JSON.stringify(this.entrant.parts[p])
            );
            if (changed) {
                const c = r.fighter;
                c.id = 'c_' + newSeed().toString(36);
                c.name = c.name.split(' MK')[0].slice(0, 12) + ' MK' + (this.wallet.roster.length + 1);
                this.wallet.roster.push(c);
                this.data.active = c.id;
            }
            if (champion) {
                this.data.champion = Creature.fromData(r.fighter);
                this.data.memory = tendencies.reduce((best, k) => (r.habits[k] > r.habits[best] ? k : best));
            }
            this.next();
            this.save();
            return {
                champion,
                elites: r.elites,
                grafts: r.grafts,
                losses: r.losses,
                amount: r.pot,
                fighter: this.entrant,
                changed,
            };
        }
    }
    if (typeof module !== 'undefined') module.exports = Circuit;
    else root.Circuit = Circuit;
})(globalThis);
