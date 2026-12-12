const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Genetics = require('../genetics.js');
const {
    EconomyManager,
    DEFAULT_MONEY,
    SCAVENGE_COST,
    MAX_HISTORY_LENGTH,
    calculatePayout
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

describe('Economy: Bankroll, Affordability, Payouts & Scavenging', () => {
    it('calculates betting payouts accurately and rejects invalid inputs', () => {
        assert.equal(calculatePayout(100, 1.5), 150);
        assert.equal(calculatePayout(75, '2.3'), 172);
        assert.equal(calculatePayout(0, 2.0), 0);
        assert.equal(calculatePayout(-50, 2.0), 0);
        assert.equal(calculatePayout(100, -1.5), 0);
        assert.equal(calculatePayout(NaN, 2.0), 0);
        assert.equal(calculatePayout(100, Infinity), 0);
    });

    it('enforces bankroll bounds and affordability checks', () => {
        const storage = createMemoryStorage();
        const economy = new EconomyManager({ storage, genetics: Genetics });

        assert.equal(economy.money, DEFAULT_MONEY);
        assert.equal(economy.canAfford(1000), true);
        assert.equal(economy.canAfford(1001), false);
        assert.equal(economy.canAfford(-10), false);
        assert.equal(economy.canAfford(NaN), false);

        // Reject invalid spend/add (including fractional amounts < 1)
        assert.equal(economy.spendMoney(0), false);
        assert.equal(economy.spendMoney(0.5), false);
        assert.equal(economy.spendMoney(0.99), false);
        assert.equal(economy.spendMoney(-50), false);
        assert.equal(economy.spendMoney(NaN), false);
        assert.equal(economy.spendMoney(Infinity), false);
        assert.equal(economy.spendMoney(5000), false);
        assert.equal(economy.addMoney(-100), false);
        assert.equal(economy.addMoney(0), false);
        assert.equal(economy.addMoney(0.5), false);
        assert.equal(economy.addMoney(0.99), false);
        assert.equal(economy.addMoney(Infinity), false);
        assert.equal(economy.money, DEFAULT_MONEY);

        // Valid spend & add
        assert.equal(economy.spendMoney(250), true);
        assert.equal(economy.money, 750);
        assert.equal(economy.addMoney(125), true);
        assert.equal(economy.money, 875);
    });

    it('scavenges feral biome creatures or scrap credits and blocks when broke', () => {
        const storage = createMemoryStorage();
        const economy = new EconomyManager({ storage, genetics: Genetics });

        // Force feral creature drop (chance > 0.3)
        const swamp = economy.scavenge('toxic-swamp', () => 0.8);
        assert.equal(swamp.success, true);
        assert.ok(swamp.foundCreature);
        assert.equal(swamp.foundCreature.origin, 'feral');
        assert.equal(swamp.foundCreature.generation, 1);
        assert.equal(economy.money, DEFAULT_MONEY - SCAVENGE_COST);

        // Force scrap credits drop (chance <= 0.3)
        let call = 0;
        const scrapRng = () => (call++ === 0 ? 0.1 : 0.5); // 0.5 * 200 + 50 = 150
        const beforeScrap = economy.money;
        const scrap = economy.scavenge('volcanic-crater', scrapRng);
        assert.equal(scrap.success, true);
        assert.equal(scrap.foundMoney, 150);
        assert.equal(economy.money, beforeScrap - SCAVENGE_COST + 150);

        // Drain bankroll below SCAVENGE_COST
        economy.spendMoney(economy.money - 10);
        const denied = economy.scavenge('abandoned-facility', () => 0.9);
        assert.equal(denied.success, false);
        assert.equal(economy.money, 10);
    });

    it('records arena stats and caps history at MAX_HISTORY_LENGTH', () => {
        const storage = createMemoryStorage();
        const economy = new EconomyManager({ storage, genetics: Genetics });

        for (let i = 0; i < MAX_HISTORY_LENGTH + 5; i++) {
            economy.recordArenaMatch({
                timestamp: 1000 + i,
                leftName: `Left-${i}`,
                rightName: `Right-${i}`,
                winnerName: i % 2 === 0 ? `Left-${i}` : `Right-${i}`,
                winnerSide: i % 2 === 0 ? 'left' : 'right',
                betSide: 'left',
                betAmount: 100,
                payout: i % 2 === 0 ? 180 : 0,
                wonBet: i % 2 === 0
            });
        }

        assert.equal(economy.arenaStats.matchesPlayed, MAX_HISTORY_LENGTH + 5);
        assert.equal(economy.arenaStats.betsWon, 13);
        assert.equal(economy.arenaStats.betsLost, 12);
        assert.equal(economy.arenaStats.history.length, MAX_HISTORY_LENGTH);
        // Most recent entry is first
        assert.equal(economy.arenaStats.history[0].leftName, `Left-${MAX_HISTORY_LENGTH + 4}`);
    });
});
