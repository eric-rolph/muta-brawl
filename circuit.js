// A run owns a copy of its entrant. Grafts become permanent only at extraction.
// All settlement (including a pending gene draft) is saved in the wallet transaction.
(function (root) {
    const {
        Creature,
        BodyPart,
        PART_TYPES: parts,
        ELEMENT_TYPES: elements,
    } = typeof module !== 'undefined' ? require('./genetics.js') : root.Genetics;
    const Double = typeof module !== 'undefined' ? require('./echo.js') : root.Echo;
    const archive = (t) => (typeof module !== 'undefined' ? require('./tape.js') : FightTape).archive(t);
    const fusionIndex = (i) => (Number.isInteger(i) && i >= 0 && i < 6 ? i : null);
    const names = [
        ['Knuckles', 'Rumble', 'Tusk', 'Boulder', 'Moxie', 'Fang'],
        ['Sludge', 'Venom', 'Gecko', 'Vex', 'Hex', 'Thorn'],
        ['Cinder', 'Magma', 'Blaze', 'Kiln', 'Brimstone', 'Scoria'],
        ['Bolt', 'Chroma', 'Circuit', 'Pixel', 'Zero', 'Relay'],
    ];
    const styles = ['Slugger', 'Flurry', 'Sentinel', 'Viper', 'Phantom', 'Apex'];
    // All permutations of the five styles that stay at least two slots
    // from their teaching order. Either path can follow either previous pick.
    const eliteCards = [
        [2, 3, 4, 0, 1],
        [2, 3, 4, 1, 0],
        [3, 4, 0, 1, 2],
        [4, 3, 0, 1, 2],
    ];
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
    const signatureFields = (style) => (['Viper', 'Phantom'].includes(style) ? { signature: style } : {});
    const tiers = ['Rookie', 'Arcade', 'Brutal'];
    const lessons = ['combo', 'guard', 'cross', 'super', 'bait', 'quake', 'echo', 'chase', 'escape'];
    const sequence = (key) => typeof key === 'string' && /^[JK]{3}$/.test(key);
    function inheritance(raw) {
        if (!raw || !['Viper', 'Phantom'].includes(raw.signature) || typeof raw.name !== 'string')
            return null;
        return { signature: raw.signature, name: raw.name.slice(0, 24) };
    }
    function championRecord(raw) {
        if (!raw || typeof raw.name !== 'string') return null;
        return {
            name: raw.name.slice(0, 24),
            tier: tiers.includes(raw.tier) ? raw.tier : null,
            medal: raw.medal === true,
            eliteMedal: raw.medal === true && raw.eliteMedal === true,
            fusion: fusionIndex(raw.fusion),
            memory: tendencies.includes(raw.memory) ? raw.memory : null,
            sequence: sequence(raw.sequence) ? raw.sequence : null,
            inheritance: inheritance(raw.inheritance),
        };
    }
    function strings(input) {
        return Object.fromEntries(Object.entries(input || {}).filter(([k, v]) => sequence(k) && count(v)));
    }
    function habits(raw = {}) {
        return Object.fromEntries(tendencies.map((k) => [k, count(raw?.[k])]));
    }
    function hybridName(source, roster) {
        const suffix = / MK(\d{1,6})$/;
        const stem = source.name.replace(suffix, '').slice(0, 12).trimEnd();
        let mark = Math.max(roster.length + 1, Number(source.name.match(suffix)?.[1] || 0) + 1);
        while (roster.some((c) => c.name === stem + ' MK' + mark)) mark++;
        return stem + ' MK' + mark;
    }
    // One physical part travels to the next elite. Never carry the donor's
    // history into the rival, or reroll its stats when the game resumes.
    function carriedPart(level, source) {
        if (
            level < 2 ||
            level > 5 ||
            !parts.includes(source?.type) ||
            source.type === 'Head' ||
            !elements.includes(source.element) ||
            source.isSevered
        )
            return null;
        const part = BodyPart.fromData(source, source.type, () => 0);
        delete part.graft;
        if (Object.keys(part).some((key) => part[key] !== source[key])) return null;
        return { level, part };
    }
    function transfer(enemy, level, part) {
        if (enemy.parts[part.type].element === part.element) return null;
        return { slot: part.type, element: part.element, level, name: enemy.name };
    }
    function restore(raw, entrant) {
        if (!raw || !entrant || raw.base !== entrant.id || !raw.fighter?.parts) return null;
        const fighter = Creature.fromData(raw.fighter);
        const draft = raw.draft;
        const wins = Math.min(5, count(raw.wins));
        const handoff = raw.handoff?.level === wins + 1 ? carriedPart(wins + 1, raw.handoff.part) : null;
        const bounty = !!handoff && raw.route === 1 && draft?.bounty === true;
        return {
            base: entrant.id,
            // Keep the opponent order of campaigns begun before rotating defenses.
            rotating: raw.rotating === true,
            varied: raw.varied === true,
            relay: [
                ...new Set(Array.isArray(raw.relay) ? raw.relay.filter((e) => elements.includes(e)) : []),
            ],
            echoes: Array.isArray(raw.echoes)
                ? raw.echoes
                      .filter((c) => c?.parts?.Head)
                      .slice(0, 5)
                      .map((c) => Creature.fromData(c))
                : [],
            recordings: Array.isArray(raw.recordings)
                ? raw.recordings
                      .slice(0, 5)
                      .filter((t) => typeof t?.id === 'string' && Double.validPattern(t))
                      .map(({ id, record, times, signature }) => ({
                          id,
                          record,
                          times,
                          ...signatureFields(signature),
                      }))
                : [],
            borrowed: typeof raw.borrowed === 'string' ? raw.borrowed : null,
            fighter,
            handoff,
            reserve: draft ? bounty : raw.reserve === true,
            inheritance: inheritance(raw.inheritance),
            finalFusion: fusionIndex(raw.finalFusion),
            finalActivated: raw.finalActivated === true,
            habits: habits(raw.habits),
            strings: strings(raw.strings),
            elites: count(raw.elites),
            grafts: count(raw.grafts),
            catalyst: Math.min(3, count(raw.catalyst)),
            wins,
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
                          recap: typeof draft.recap === 'string' ? draft.recap.slice(0, 96) : '',
                          priorEcho: typeof draft.priorEcho === 'string' ? draft.priorEcho : null,
                          options: draft.options,
                          amount: count(draft.amount),
                          activations: count(draft.activations),
                          reaction: elements.includes(draft.reaction) ? draft.reaction : null,
                          bonus: count(draft.bonus),
                          bounty,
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

        // A grudge is decided by a confirmed combat event. Never award one
        // for pressing a button, absorbing a hit or seeing a rival do it.
        static goal(slot) {
            return {
                LeftArm: 'Land a Chase jab',
                RightArm: 'Land a Chase heavy',
                Torso: 'Link an Echo',
                LeftLeg: 'Evade a strike',
                RightLeg: 'Evade a strike',
                Tail: 'Parry a strike',
            }[slot];
        }
        static earned(slot, e) {
            switch (slot) {
                case 'LeftArm':
                case 'RightArm':
                    return e.source === 0 && e.chase === true && !e.armored &&
                        (e.type === 'hit' || e.type === 'break') &&
                        e.move === (slot === 'LeftArm' ? 'jab' : 'heavy');
                case 'Torso':
                    return e.source === 0 && e.type === 'echoReact';
                case 'Tail':
                    return e.source === 0 && e.type === 'parry';
                case 'LeftLeg':
                case 'RightLeg':
                    return e.target === 0 && e.type === 'evade';
                default:
                    return false;
            }
        }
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
                donor: typeof s.donor === 'string' ? s.donor : null,
                relays: count(s.relays),
                fusion: Math.min(5, count(s.fusion)),
                revenge: !!(s.revenge && s.champion?.parts),
                bothElite: !!(s.revenge && s.champion?.parts && s.bothElite === true),
                firstRoute: s.firstRoute === 1 ? 1 : 0,
                previous: championRecord(s.previous),
                lastMedal: s.lastMedal === true,
                lastEliteMedal: s.lastMedal === true && s.lastEliteMedal === true,
                // One best finish per technique per difficulty. An ordinary medal
                // can never erase a clear through all five elite rivals.
                chimeraMarks: tiers.map((_, i) =>
                    Array.from({ length: 6 }, (_, id) => {
                        const mark = s.chimeraMarks?.[i]?.[id];
                        return mark === 1 || mark === 2 ? mark : 0;
                    })
                ),
                medals: tiers.map((_, i) => count(s.medals?.[i])),
                titleFusion: fusionIndex(s.titleFusion),
                titleTape: s.champion?.parts && s.titleTape ? archive(s.titleTape) : null,
                previousTape: s.previous?.name && s.previousTape ? archive(s.previousTape) : null,
                inheritance: inheritance(s.inheritance),
                sequence: sequence(s.sequence) ? s.sequence : null,
                memory: tendencies.includes(s.memory) ? s.memory : 'pressure',
                champion: s.champion?.parts ? Creature.fromData(s.champion) : null,
                defended: count(s.defended),
                mastery: Array.from({ length: 6 }, (_, i) => count(s.mastery?.[i])),
                clearIds: Array.isArray(s.clearIds)
                    ? [...new Set(s.clearIds.filter((id) => lessons.includes(id)))]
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
                lastTier: tiers.includes(s.lastTier) ? s.lastTier : null,
                titles: tiers.map((_, i) => [0, 1].map((k) => count(s.titles?.[i]?.[k]))),
                streak: count(s.streak),
                bestCombo: count(s.bestCombo),
                pitSeed: count(s.pitSeed) || newSeed(),
                hunts: count(s.hunts),
                difficulty: [0.75, 1, 1.2].includes(s.difficulty) ? s.difficulty : 1,
                reduce: s.reduce === true,
                sculpted: s.sculpted === true,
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
            // The last two champions can predate the medal book. Recover
            // only achievements with both a known title tier and technique.
            const d = this.data;
            function rememberMedal(tier, fusion, elite) {
                const row = d.chimeraMarks[tiers.indexOf(tier)];
                if (row && fusion != null) row[fusion] = Math.max(row[fusion], elite ? 2 : 1);
            }
            if (d.champion && d.lastMedal) rememberMedal(d.lastTier, d.titleFusion, d.lastEliteMedal);
            if (d.previous?.medal) rememberMedal(d.previous.tier, d.previous.fusion, d.previous.eliteMedal);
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
        get donors() {
            return this.wallet.roster.concat(this.data.run?.echoes || []);
        }
        get donor() {
            const d = this.data;
            return (
                d.run?.echoes.find((c) => c.id === d.run.borrowed) ||
                this.wallet.roster.find((c) => c.id === d.donor) ||
                this.wallet.roster.find((c) => c.parts.Head.element === 'Toxic') ||
                this.entrant
            );
        }
        recording(c) {
            const r = this.data.run;
            if (!r?.echoes.includes(c)) return;
            const t = r.recordings.find((t) => t.id === c.id);
            if (t) return { record: t.record, times: t.times, ...signatureFields(t.signature) };
        }
        chooseDonor(index) {
            const c = this.donors[index];
            if (!c) return;
            const temporary = index >= this.wallet.roster.length;
            if (this.data.run) this.data.run.borrowed = temporary ? c.id : null;
            if (!temporary) this.data.donor = c.id;
            this.save();
        }
        get tierIndex() {
            return [0.75, 1, 1.2].indexOf(this.data.difficulty);
        }
        get tier() {
            return tiers[this.tierIndex];
        }
        // The defense bonus follows the actual final loadout and results.
        // Count a slot only once, and remove it if restored to its old element.
        changedSlots(offer = null, slot = null) {
            const current = this.player;
            const original = this.entrant;
            return parts.filter((k) => {
                const item = k === slot && offer ? offer : current;
                return item.parts[k].element !== original.parts[k].element;
            });
        }
        challenge(slot = null) {
            const d = this.data,
                r = d.run;
            if (!d.revenge || !r) return null;
            const slots = this.changedSlots(r.draft?.options.includes(slot) ? r.draft.enemy : null, slot);
            const pattern = this.leadingSequence;
            const tell = !!pattern && pattern !== d.sequence;
            const fusion = r.finalActivated && r.finalFusion != null && r.finalFusion !== d.titleFusion;
            return { slots, tell, fusion, earned: slots.length >= 3 && tell && fusion };
        }
        get leadingSequence() {
            const counts = this.data.run?.strings;
            if (!counts) return null;
            return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || null;
        }
        get level() {
            return 1 + (this.data.run?.wins || 0);
        }

        get rotating() {
            return this.data.run?.rotating ?? (this.data.revenge && this.data.defended > 0);
        }
        lineup(route, n, rng) {
            if (n < 6 && this.rotating) {
                // Deal every style and element on both paths. The offsets
                // prevent repeats in adjacent bouts even when switching sides.
                const draw = random(Math.imul(this.data.seed, 0x9e3779b1));
                const schedule = shuffled(styles.slice(0, 5), draw);
                const offset = draw() < 0.5 ? 2 : 3;
                const strains = shuffled([0, 1, 2, 3], draw);
                return {
                    e: strains[(n - 1 + route * 2) % strains.length],
                    style: schedule[(n - 1 + route * offset) % schedule.length],
                };
            }
            // Keep the opening lesson and the random draws of earlier saves.
            const order = shuffled([0, 1, 2, 3], rng);
            if (n === 1) {
                order.splice(order.indexOf(2), 1);
                order.unshift(2);
            }
            if (n === 6) return { e: order[0], style: 'Apex' };
            // Always consume the original draw to keep the same bodies,
            // graft previews and ordinary encounters for a given seed.
            const original = (n - 1 + route * (1 + Math.floor(rng() * 3))) % 5;
            if (route === 1 && this.data.run?.varied !== false) {
                const card = pick(eliteCards, random(Math.imul(this.data.seed, 0x9e3779b1)));
                return { e: order[route], style: styles[card[n - 1]] };
            }
            return { e: order[route], style: styles[original] };
        }
        get openingElite() {
            return !this.data.revenge && this.data.run?.varied !== false;
        }
        handoff(slot) {
            const r = this.data.run;
            if (!r?.draft?.options.includes(slot) || slot === 'Head' || r.wins >= 4) return null;
            const level = this.level + 1;
            const part = r.fighter.parts[slot];
            if (part.isSevered) return null;
            return transfer(this.rival(1, level).enemy, level, part);
        }
        rival(route = 0, n = this.level) {
            const boss = n === 6;
            // Promoting the standard opponent must not draw another rival
            // or change which of its parts were offered in the preview.
            const elite = !boss && (route === 1 || (this.data.revenge && this.data.bothElite));
            const rng = random(this.data.seed + 7211 * n);
            const { e, style } = this.lineup(route, n, rng);
            const element = elements[e];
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
            // Offer two distinct builds even in a mirror opener. These are
            // the arms the elite actually fights with, chosen before the bell.
            if (n === 1 && route === 1 && this.openingElite) {
                const available = shuffled(elements.filter((v) => v !== element), rng);
                for (const slot of ['LeftArm', 'RightArm']) {
                    const old = this.entrant.parts[slot].element;
                    const [kind] = available.splice(available.findIndex((v) => v !== old), 1);
                    enemy.parts[slot] = new BodyPart(slot, kind, rng);
                }
            }
            if (this.data.revenge) {
                const legacy = this.data.champion;
                if (boss) {
                    enemy = Creature.fromData(legacy);
                    enemy.origin = 'arena';
                } else for (const key of grafts.slice(0, n)) enemy.parts[key] = legacy.parts[key].clone();
            }
            // Overlay after the seeded draw and champion genes. Both previews
            // and settlement see the same body, including on a last-life retry.
            const carry = this.data.run?.handoff;
            const handoff =
                route === 1 && carry?.level === n && !boss ? transfer(enemy, n, carry.part) : null;
            if (handoff) enemy.parts[handoff.slot] = carry.part.clone();
            enemy.recalculateStats();
            return {
                enemy,
                style,
                handoff,
                amount: (boss ? 700 : 80 * n + (elite ? 100 : 0)) * (this.data.revenge ? 2 : 1),
                elite,
            };
        }
        preview(route = 0) {
            const { enemy } = this.rival(route);
            const rng = random(this.data.seed + this.level * 43 + route * 399);
            const diff = (key) => this.player.parts[key].element !== enemy.parts[key].element;
            if (this.level === 1 && route === 1 && this.openingElite)
                return ['Head', 'LeftArm', 'RightArm'].filter(diff);
            const pool = shuffled(parts, rng).sort((a, b) => Number(diff(b)) - Number(diff(a)));
            if (diff('Head')) pool.unshift(...pool.splice(pool.indexOf('Head'), 1));
            // Lead with a fresh slot and put reversions last.
            const rank = (k) =>
                this.player.parts[k].graft?.generation > this.entrant.generation
                    ? enemy.parts[k].element === this.entrant.parts[k].element
                        ? 2
                        : 1
                    : 0;
            const candidates = pool.filter(diff);
            const offers = candidates.slice(0, 3).sort((a, b) => rank(a) - rank(b));
            // Rivals inherit the same champion's genes. When possible, make
            // the right route distinct without trading down or losing a head.
            if (this.data.revenge && route === 1 && candidates.length > 3) {
                const left = this.rival(0).enemy;
                const shared = this.preview(0).filter(
                    (k) => left.parts[k].element === enemy.parts[k].element
                );
                const spare = candidates
                    .slice(3)
                    .filter((k) => !shared.includes(k))
                    .sort((a, b) => rank(a) - rank(b));
                for (const [i, key] of offers.entries()) {
                    if (!spare.length) break;
                    if (key !== 'Head' && shared.includes(key) && rank(spare[0]) <= rank(key))
                        offers[i] = spare.shift();
                }
                offers.sort((a, b) => rank(a) - rank(b));
            }
            return offers;
        }
        start(route) {
            const d = this.data;
            if (d.run?.draft) return false;
            if (!d.run) {
                d.run = {
                    base: d.active,
                    rotating: this.rotating,
                    varied: true,
                    fighter: Creature.fromData(this.entrant),
                    wins: 0,
                    losses: d.revenge ? 1 : 0,
                    pot: 0,
                    catalyst: 0,
                    handoff: null,
                    reserve: false,
                    elites: 0,
                    grafts: 0,
                    inheritance: null,
                    finalFusion: null,
                    finalActivated: false,
                    habits: habits(),
                    strings: {},
                    relay: [],
                    echoes: [],
                    recordings: [],
                    borrowed: null,
                };
            }
            d.run.route = this.level < 6 && route === 1 ? 1 : 0;
            this.save();
            return true;
        }
        finish(won, { time = 0, combo = 0, parries = 0, duel, stylePoints, bounty } = {}) {
            const d = this.data,
                r = d.run;
            if (!r || r.draft) return;
            const { enemy, amount, style, elite, handoff } = this.rival(r.route);
            const hero = duel?.fighters[0],
                activations = hero?.activations || 0;
            // Consume the opening charge even on a loss. The next charge must
            // be earned against the actual carrier, even with Both elite on.
            r.reserve = !!(won && handoff && bounty === true);
            const result = {
                time,
                combo,
                parries,
                activations,
                amount: 0,
                bounty: r.reserve,
                won,
                tier: this.tier,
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
                // Only a landed finisher can change a clone's repertoire. A
                // later miss, a loss or an early bank cannot overwrite it.
                if (this.level === 6) {
                    r.finalFusion = fusionIndex(hero?.link?.id);
                    r.finalActivated = activations > 0;
                }
                const assist = duel?.echo;
                if (assist?.finale === 'hit') {
                    const landed = inheritance({
                        signature: assist.signature,
                        name: assist.donor?.name || this.donor.name,
                    });
                    if (landed) r.inheritance = landed;
                }
                for (const [key, n] of Object.entries(strings(duel?.strings)))
                    r.strings[key] = (r.strings[key] || 0) + n;
                for (const k of tendencies) r.habits[k] += count(stylePoints?.[k]);
                d.best = Math.max(d.best, this.level);
                if (elite) r.elites++;
                if (activations && hero.link) d.mastery[hero.link.id]++;
                // Each new donor element earns a larger prize, still at risk until extraction.
                const reaction =
                    duel?.echo?.reacted && elements.includes(duel.echo.element) ? duel.echo.element : null;
                let bonus = 0;
                if (reaction) {
                    if (this.level < 6) {
                        r.echoes.push(enemy);
                        const clip = {
                            id: enemy.id,
                            record: duel.echo.rivalRecord,
                            times: duel.echo.rivalTimes,
                            ...signatureFields(style),
                        };
                        if (Double.validPattern(clip)) r.recordings.push(clip);
                    }
                    if (!r.relay.includes(reaction)) {
                        r.relay.push(reaction);
                        bonus = 25 * r.relay.length;
                        if (r.relay.length === elements.length) d.relays++;
                    }
                }
                result.reaction = reaction;
                result.bonus = bonus;
                result.amount = amount + bonus;
                r.pot += result.amount;
                r.draft = {
                    enemy,
                    priorEcho: r.borrowed,
                    recap: duel?.echo?.recap || '',
                    options: this.preview(r.route),
                    amount: result.amount,
                    reaction,
                    bonus,
                    bounty: result.bounty,
                    time,
                    combo,
                    parries,
                    activations,
                };
            } else if (++r.losses >= 2) {
                result.busted = true;
                result.lost = r.pot;
                result.grafts = r.grafts;
                this.next();
            }
            this.save();
            return result;
        }
        toggleReward() {
            const r = this.data.run,
                offer = r?.draft;
            if (!offer || !r.echoes.some((c) => c.id === offer.enemy.id)) return false;
            r.borrowed = r.borrowed === offer.enemy.id ? offer.priorEcho : offer.enemy.id;
            this.save();
            return true;
        }
        graft(slot) {
            const r = this.data.run;
            if (!r?.draft) return false;
            const bonus = slot === 'reserve' && !r.draft.options.length && !r.draft.bounty && r.wins < 5;
            if (slot && !bonus && !r.draft.options.includes(slot)) return false;
            const next = this.handoff(slot);
            r.handoff = next ? carriedPart(next.level, r.fighter.parts[slot]) : null;
            if (bonus) r.reserve = true;
            else if (slot) {
                r.grafts++;
                const part = r.draft.enemy.parts[slot].clone();
                part.mutated = true;
                part.graft = {
                    id: r.draft.enemy.id,
                    name: r.draft.enemy.name,
                    from: r.fighter.parts[slot].element,
                    generation: Math.min(9999, this.entrant.generation + 1),
                };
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
            this.data.bothElite = false;
            this.data.firstRoute = 0;
            this.data.live = null;
            this.data.seed = newSeed();
        }
        bank() {
            const r = this.data.run;
            if (!r || r.draft) return;
            const champion = r.wins === 6;
            const medal = !!(champion && this.challenge()?.earned);
            if (champion) {
                const d = this.data;
                d.previous = championRecord(
                    d.champion && {
                        name: d.champion.name,
                        medal: d.lastMedal,
                        eliteMedal: d.lastEliteMedal,
                        fusion: d.titleFusion,
                        tier: d.lastTier,
                        memory: d.memory,
                        sequence: d.sequence,
                        inheritance: d.inheritance,
                    }
                );
                d.previousTape = d.titleTape;
                d.titleTape = d.replay ? archive(d.replay) : null;
                d.lastMedal = medal;
                d.lastEliteMedal = medal && r.elites === 5;
                d.titleFusion = r.finalFusion;
                if (medal) {
                    d.medals[this.tierIndex]++;
                    const marks = d.chimeraMarks[this.tierIndex];
                    marks[r.finalFusion] = Math.max(marks[r.finalFusion], d.lastEliteMedal ? 2 : 1);
                    r.pot += 750;
                }
                d.inheritance = inheritance(r.inheritance);
                this.data.crowns++;
                this.data.lastTier = this.tier;
                this.data.titles[this.tierIndex][Number(this.data.revenge)]++;
                if (this.data.revenge) this.data.defended++;
            }
            this.wallet.money += r.pot;
            const source = this.entrant;
            // Provenance alone must not create a duplicate when a series of
            // grafts restores the same physical build.
            const body = (part) =>
                JSON.stringify(part, (key, value) => (key === 'graft' ? undefined : value));
            const changed = parts.some((p) => body(r.fighter.parts[p]) !== body(source.parts[p]));
            if (changed) {
                // The entrant already received its wins and losses in finish().
                // The new fighter has a formation record but no bouts of its own.
                const extraction = {
                    ...(champion ? { tier: this.tier } : {}),
                    result: champion ? (this.data.revenge ? 'Nemesis crown' : 'Circuit crown') : 'Cash-out',
                    wins: r.wins,
                    losses: this.data.revenge ? 0 : r.losses,
                };
                r.fighter = new Creature(hybridName(source, this.wallet.roster), false, 'Normal', {
                    id: 'c_' + newSeed().toString(36),
                    origin: 'grafted',
                    generation: source.generation + 1,
                    parents: [source],
                    ancestry: [...source.parents, ...source.ancestry],
                    parts: r.fighter.parts,
                    mutations: r.fighter.mutations,
                    extraction,
                });
                this.wallet.roster.push(r.fighter);
                this.data.active = r.fighter.id;
            }
            if (champion) {
                this.data.champion = Creature.fromData(r.fighter);
                this.data.sequence = this.leadingSequence;
                this.data.memory = tendencies.reduce((best, k) => (r.habits[k] > r.habits[best] ? k : best));
            }
            this.next();
            this.save();
            return {
                champion,
                medal,
                relay: r.relay.length,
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
