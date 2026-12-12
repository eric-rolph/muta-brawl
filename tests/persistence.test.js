const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Genetics = require('../genetics.js');
const {
    EconomyManager,
    STORAGE_KEY,
    LEGACY_STORAGE_KEY,
    SCHEMA_VERSION,
    DEFAULT_MONEY,
    serializeState,
    parseAndValidateState
} = require('../economy.js');

function createMemoryStorage() {
    const store = new Map();
    return {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => { store.set(k, String(v)); },
        removeItem: (k) => { store.delete(k); },
        _store: store
    };
}

function createSeededRng(seed = 77) {
    let state = seed >>> 0;
    return () => {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        return state / 0x100000000;
    };
}

describe('Persistence: Serialization, Validation, Recovery & Reset', () => {
    it('round-trips full game state including lineage, wins/losses, arena stats, and mute setting', () => {
        const storage = createMemoryStorage();
        const rng = createSeededRng(31415);
        const econ1 = new EconomyManager({ storage, genetics: Genetics, rng });

        econ1.addMoney(450);
        econ1.setMuted(true);

        const p1 = econ1.roster[0];
        const p2 = new Genetics.Creature('Feral Toxic', true, 'Toxic', { rng });
        econ1.addCreature(p2);

        const child = Genetics.Creature.breed(p1, p2, { rng, mutationRate: 1, name: 'Neon-Child' });
        child.wins = 3;
        child.losses = 1;
        econ1.addCreature(child);

        econ1.recordArenaMatch({
            timestamp: 1700000000000,
            leftName: 'Neon-Child',
            rightName: 'Rival-9',
            winnerName: 'Neon-Child',
            winnerSide: 'left',
            betSide: 'left',
            betAmount: 200,
            payout: 360,
            wonBet: true
        });

        // Confirm stored under versioned key
        const raw = storage.getItem(STORAGE_KEY);
        assert.ok(raw);
        const parsed = JSON.parse(raw);
        assert.equal(parsed.version, SCHEMA_VERSION);

        // Reload in a fresh EconomyManager instance
        const econ2 = new EconomyManager({ storage, genetics: Genetics, rng });
        assert.equal(econ2.money, DEFAULT_MONEY + 450);
        assert.equal(econ2.isMuted(), true);
        assert.equal(econ2.roster.length, 3);
        assert.equal(econ2.arenaStats.matchesPlayed, 1);
        assert.equal(econ2.arenaStats.betsWon, 1);
        assert.equal(econ2.arenaStats.history[0].winnerName, 'Neon-Child');

        const reloadedChild = econ2.roster.find(c => c.name === 'Neon-Child');
        assert.ok(reloadedChild);
        assert.equal(reloadedChild.generation, 2);
        assert.equal(reloadedChild.parents.length, 2);
        assert.equal(reloadedChild.mutations.length, child.mutations.length);
        assert.equal(reloadedChild.wins, 3);
        assert.equal(reloadedChild.losses, 1);
    });

    it('recovers gracefully from corrupt JSON and malformed schema payloads', () => {
        const corrupt = parseAndValidateState('{bad-json', Genetics);
        assert.equal(corrupt.valid, false);
        assert.equal(corrupt.recovered, true);
        assert.equal(corrupt.state.money, DEFAULT_MONEY);
        assert.deepEqual(corrupt.state.roster, []);

        const malformed = parseAndValidateState(JSON.stringify({
            version: 999,
            money: -500,
            roster: [null, 42, {}, { name: 'ValidSurvivor' }],
            arenaStats: { matchesPlayed: -10, betsWon: 'nope', history: 'not-an-array' },
            settings: { muted: 'yes' }
        }), Genetics);

        assert.equal(malformed.recovered, true);
        assert.equal(malformed.state.money, DEFAULT_MONEY);
        assert.equal(malformed.state.roster.length, 1);
        assert.equal(malformed.state.roster[0].name, 'ValidSurvivor');
        assert.equal(malformed.state.arenaStats.matchesPlayed, 0);
        assert.equal(malformed.state.arenaStats.betsWon, 0);
        assert.deepEqual(malformed.state.arenaStats.history, []);
        assert.equal(malformed.state.settings.muted, true);

        // EconomyManager loading corrupt JSON never throws and provides starter creature
        const storage = createMemoryStorage();
        storage.setItem(STORAGE_KEY, '%%%NOT_JSON%%%');
        const econ = new EconomyManager({ storage, genetics: Genetics });
        assert.equal(econ.money, DEFAULT_MONEY);
        assert.equal(econ.roster.length, 1);
        assert.equal(econ.lastLoadRecovered, true);
    });

    it('migrates legacy mutabrawl_save data to versioned muta-brawl:v1 key', () => {
        const storage = createMemoryStorage();
        const legacyCreature = new Genetics.Creature('Legacy-Vet', false, 'Volcanic', { rng: createSeededRng(11) });
        storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify({
            money: 2222,
            roster: [legacyCreature]
        }));

        const econ = new EconomyManager({ storage, genetics: Genetics });
        assert.equal(econ.money, 2222);
        assert.equal(econ.roster.length, 1);
        assert.equal(econ.roster[0].name, 'Legacy-Vet');
        assert.equal(econ.roster[0].generation, 1);

        // Migrated save written under versioned key
        const v1Raw = storage.getItem(STORAGE_KEY);
        assert.ok(v1Raw);
        assert.equal(JSON.parse(v1Raw).version, SCHEMA_VERSION);
    });

    it('survives QuotaExceededError and storage access errors without crashing', () => {
        const hostileStorage = {
            getItem() { throw new Error('SecurityError: storage blocked'); },
            setItem() { throw new DOMException('Quota exceeded', 'QuotaExceededError'); },
            removeItem() { throw new Error('SecurityError: storage blocked'); }
        };

        assert.doesNotThrow(() => {
            const econ = new EconomyManager({ storage: hostileStorage, genetics: Genetics });
            assert.equal(econ.money, DEFAULT_MONEY);
            assert.equal(econ.roster.length, 1);
            assert.equal(econ.saveGame(), false);
            assert.equal(econ.spendMoney(100), true);
            assert.equal(econ.money, DEFAULT_MONEY - 100);
            econ.resetSave();
            assert.equal(econ.money, DEFAULT_MONEY);
        });
    });

    it('resets save cleanly and clears previous roster, bankroll, and arena stats', () => {
        const storage = createMemoryStorage();
        const econ = new EconomyManager({ storage, genetics: Genetics });
        econ.addMoney(900);
        econ.setMuted(true);
        econ.addCreature(new Genetics.Creature('Extra', true, 'Cybernetic'));
        econ.recordArenaMatch({
            leftName: 'A',
            rightName: 'B',
            winnerName: 'A',
            winnerSide: 'left',
            betSide: 'left',
            betAmount: 100,
            payout: 200,
            wonBet: true
        });

        econ.resetSave();
        assert.equal(econ.money, DEFAULT_MONEY);
        assert.equal(econ.roster.length, 1);
        assert.equal(econ.roster[0].name, 'Starter Scrapper');
        assert.equal(econ.arenaStats.matchesPlayed, 0);
        assert.deepEqual(econ.arenaStats.history, []);
        assert.equal(econ.isMuted(), false);

        // Serialized save reflects clean reset
        const raw = serializeState(econ);
        const check = parseAndValidateState(raw, Genetics);
        assert.equal(check.valid, true);
        assert.equal(check.state.money, DEFAULT_MONEY);
        assert.equal(check.state.roster.length, 1);
    });

    it('sanitizes tampered thousands-of-mutations payloads and unknown creature origins', () => {
        const tamperedMutations = [];
        for (let i = 0; i < 5000; i++) {
            const part = i % 10 === 0
                ? 'InjectedPart'
                : Genetics.PART_TYPES[i % Genetics.PART_TYPES.length];
            tamperedMutations.push({
                part,
                factor: 1.25,
                kind: 'beneficial'
            });
        }

        const payload = JSON.stringify({
            version: SCHEMA_VERSION,
            money: 1200,
            roster: [
                {
                    name: 'Tampered-1',
                    origin: 'admin_cheat_origin',
                    mutations: tamperedMutations
                },
                {
                    name: 'Tampered-2',
                    origin: '',
                    mutations: [{ part: 'Head', factor: 999 }, { part: 'Head', factor: 0.1 }]
                }
            ]
        });

        const result = parseAndValidateState(payload, Genetics, createSeededRng(99));
        assert.equal(result.state.roster.length, 2);

        const c1 = result.state.roster[0];
        assert.equal(c1.origin, 'feral');
        assert.equal(c1.mutations.length, Genetics.PART_TYPES.length);
        const uniqueParts = new Set(c1.mutations.map(m => m.part));
        assert.equal(uniqueParts.size, Genetics.PART_TYPES.length);

        const c2 = result.state.roster[1];
        assert.equal(c2.origin, 'feral');
        assert.equal(c2.mutations.length, 1);
        assert.equal(c2.mutations[0].part, 'Head');
        assert.equal(c2.mutations[0].factor, 1.5);
    });
});
