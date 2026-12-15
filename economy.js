// Economy, Roster Management, Arena Stats, and Versioned localStorage Persistence

const STORAGE_KEY = 'muta-brawl:v1';
const LEGACY_STORAGE_KEY = 'mutabrawl_save';
const SCHEMA_VERSION = 1;
const DEFAULT_MONEY = 1000;
const MAX_HISTORY_LENGTH = 20;
const SCAVENGE_COST = 50;
const BREED_COST = 200;
const HEAL_COST = 50;

function resolveGenetics(explicit) {
    if (explicit) return explicit;
    if (typeof window !== 'undefined' && window.Genetics) return window.Genetics;
    if (typeof require === 'function') {
        try {
            return require('./genetics.js');
        } catch (_err) {
            return null;
        }
    }
    return null;
}

function getDefaultStorage() {
    if (typeof window === 'undefined') return null;
    try {
        return window.localStorage || null;
    } catch (_err) {
        return null;
    }
}

function createDefaultArenaStats() {
    return {
        matchesPlayed: 0,
        betsWon: 0,
        betsLost: 0,
        totalWagered: 0,
        totalWon: 0,
        history: []
    };
}

function createDefaultSettings() {
    return {
        muted: false
    };
}

function sanitizeNonNegativeInt(value, fallback = 0) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        return fallback;
    }
    return Math.floor(value);
}

function sanitizeHistoryEntry(entry) {
    if (!entry || typeof entry !== 'object') return null;
    const leftName = typeof entry.leftName === 'string' && entry.leftName.trim()
        ? entry.leftName.trim().slice(0, 60)
        : 'Left Fighter';
    const rightName = typeof entry.rightName === 'string' && entry.rightName.trim()
        ? entry.rightName.trim().slice(0, 60)
        : 'Right Fighter';
    const winnerSide = entry.winnerSide === 'right' ? 'right' : 'left';
    const winnerName = typeof entry.winnerName === 'string' && entry.winnerName.trim()
        ? entry.winnerName.trim().slice(0, 60)
        : (winnerSide === 'left' ? leftName : rightName);
    const betSide = entry.betSide === 'right' ? 'right' : 'left';

    return {
        timestamp: sanitizeNonNegativeInt(entry.timestamp, Date.now()),
        leftName,
        rightName,
        winnerName,
        winnerSide,
        betSide,
        betAmount: sanitizeNonNegativeInt(entry.betAmount, 0),
        payout: sanitizeNonNegativeInt(entry.payout, 0),
        wonBet: Boolean(entry.wonBet)
    };
}

function sanitizeArenaStats(rawStats) {
    const defaults = createDefaultArenaStats();
    if (!rawStats || typeof rawStats !== 'object') return defaults;

    const history = Array.isArray(rawStats.history)
        ? rawStats.history
            .map(sanitizeHistoryEntry)
            .filter(Boolean)
            .slice(0, MAX_HISTORY_LENGTH)
        : [];

    return {
        matchesPlayed: sanitizeNonNegativeInt(rawStats.matchesPlayed, 0),
        betsWon: sanitizeNonNegativeInt(rawStats.betsWon, 0),
        betsLost: sanitizeNonNegativeInt(rawStats.betsLost, 0),
        totalWagered: sanitizeNonNegativeInt(rawStats.totalWagered, 0),
        totalWon: sanitizeNonNegativeInt(rawStats.totalWon, 0),
        history
    };
}

function sanitizeSettings(rawSettings) {
    const defaults = createDefaultSettings();
    if (!rawSettings || typeof rawSettings !== 'object') return defaults;
    return {
        muted: Boolean(rawSettings.muted)
    };
}

function calculatePayout(betAmount, odds) {
    const numericBet = Number(betAmount);
    const numericOdds = Number(odds);
    if (!Number.isFinite(numericBet) || !Number.isFinite(numericOdds)) return 0;
    if (numericBet <= 0 || numericOdds <= 0) return 0;
    return Math.floor(numericBet * numericOdds);
}

function buildSavePayload(state) {
    const roster = Array.isArray(state.roster)
        ? state.roster.map(c => (c && typeof c.toJSON === 'function' ? c.toJSON() : c))
        : [];

    return {
        version: SCHEMA_VERSION,
        money: sanitizeNonNegativeInt(state.money, DEFAULT_MONEY),
        roster,
        arenaStats: sanitizeArenaStats(state.arenaStats),
        settings: sanitizeSettings(state.settings),
        circuit: state.circuit
    };
}

function serializeState(state) {
    return JSON.stringify(buildSavePayload(state));
}

function parseAndValidateState(rawString, geneticsModule, rng = Math.random) {
    const Genetics = resolveGenetics(geneticsModule);
    const defaultResult = {
        state: {
            version: SCHEMA_VERSION,
            money: DEFAULT_MONEY,
            roster: [],
            arenaStats: createDefaultArenaStats(),
            settings: createDefaultSettings()
        },
        valid: false,
        recovered: true
    };

    if (typeof rawString !== 'string' || !rawString.trim()) {
        return defaultResult;
    }

    let parsed;
    try {
        parsed = JSON.parse(rawString);
    } catch (_err) {
        return defaultResult;
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return defaultResult;
    }

    const moneyValid = typeof parsed.money === 'number' && Number.isFinite(parsed.money) && parsed.money >= 0;
    const money = moneyValid ? Math.floor(parsed.money) : DEFAULT_MONEY;

    const roster = [];
    if (Array.isArray(parsed.roster) && Genetics && Genetics.Creature) {
        for (const item of parsed.roster) {
            if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
            // Require at least a name or parts object to avoid reviving empty garbage
            if (typeof item.name !== 'string' && (!item.parts || typeof item.parts !== 'object')) continue;
            try {
                const creature = Genetics.Creature.fromData(item, rng);
                roster.push(creature);
            } catch (_err) {
                // Skip unrecoverable creature entries
            }
        }
    }

    const arenaStats = sanitizeArenaStats(parsed.arenaStats);
    const settings = sanitizeSettings(parsed.settings);
    const versionMatches = parsed.version === SCHEMA_VERSION;

    return {
        state: {
            version: SCHEMA_VERSION,
            money,
            roster,
            arenaStats,
            settings,
            circuit: parsed.circuit
        },
        valid: versionMatches && moneyValid,
        recovered: !versionMatches || !moneyValid
    };
}

class EconomyManager {
    constructor(options = {}) {
        const opts = options && typeof options === 'object' ? options : {};
        this.genetics = resolveGenetics(opts.genetics);
        this.storage = opts.storage !== undefined ? opts.storage : getDefaultStorage();
        this.rng = typeof opts.rng === 'function' ? opts.rng : Math.random;

        this.money = DEFAULT_MONEY;
        this.roster = [];
        this.arenaStats = createDefaultArenaStats();
        this.settings = createDefaultSettings();
        this.circuit = undefined;
        this.lastLoadRecovered = false;

        if (opts.autoLoad !== false) {
            this.loadGame();
        }
    }

    _safeGetItem(key) {
        if (!this.storage || typeof this.storage.getItem !== 'function') return null;
        try {
            return this.storage.getItem(key);
        } catch (_err) {
            return null;
        }
    }

    _safeSetItem(key, value) {
        if (!this.storage || typeof this.storage.setItem !== 'function') return false;
        try {
            this.storage.setItem(key, value);
            return true;
        } catch (_err) {
            // Gracefully absorb QuotaExceededError / private browsing errors
            return false;
        }
    }

    _safeRemoveItem(key) {
        if (!this.storage || typeof this.storage.removeItem !== 'function') return false;
        try {
            this.storage.removeItem(key);
            return true;
        } catch (_err) {
            return false;
        }
    }

    canAfford(amount) {
        return typeof amount === 'number'
            && Number.isFinite(amount)
            && amount >= 0
            && this.money >= Math.floor(amount);
    }

    addMoney(amount) {
        if (typeof amount !== 'number' || !Number.isFinite(amount)) {
            return false;
        }
        const wholeAmount = Math.floor(amount);
        if (wholeAmount <= 0) {
            return false;
        }
        this.money += wholeAmount;
        this.updateUI();
        this.saveGame();
        return true;
    }

    spendMoney(amount) {
        if (typeof amount !== 'number' || !Number.isFinite(amount)) {
            return false;
        }
        const wholeAmount = Math.floor(amount);
        if (wholeAmount <= 0) {
            return false;
        }
        if (this.money >= wholeAmount) {
            this.money -= wholeAmount;
            this.updateUI();
            this.saveGame();
            return true;
        }
        return false;
    }

    addCreature(creature) {
        if (!creature) return false;
        this.roster.push(creature);
        this.saveGame();
        return true;
    }

    removeCreature(id) {
        this.roster = this.roster.filter(c => c.id !== id);
        this.saveGame();
    }

    getHealthyRosterCreatures() {
        return this.roster.filter(c => c && typeof c.isDefeated === 'function' ? !c.isDefeated() : c.currentHp > 0);
    }

    recordArenaMatch(entry) {
        const clean = sanitizeHistoryEntry(entry);
        if (!clean) return false;

        this.arenaStats.matchesPlayed += 1;
        this.arenaStats.totalWagered += clean.betAmount;
        this.arenaStats.totalWon += clean.payout;
        if (clean.wonBet) {
            this.arenaStats.betsWon += 1;
        } else {
            this.arenaStats.betsLost += 1;
        }

        this.arenaStats.history.unshift(clean);
        if (this.arenaStats.history.length > MAX_HISTORY_LENGTH) {
            this.arenaStats.history = this.arenaStats.history.slice(0, MAX_HISTORY_LENGTH);
        }

        this.saveGame();
        return true;
    }

    isMuted() {
        return Boolean(this.settings && this.settings.muted);
    }

    setMuted(muted) {
        this.settings.muted = Boolean(muted);
        this.saveGame();
        return this.settings.muted;
    }

    saveGame() {
        const serialized = serializeState({
            money: this.money,
            roster: this.roster,
            arenaStats: this.arenaStats,
            settings: this.settings,
            circuit: this.circuit
        });
        return this._safeSetItem(STORAGE_KEY, serialized);
    }

    loadGame() {
        let raw = this._safeGetItem(STORAGE_KEY);
        let migrated = false;

        if (!raw) {
            const legacyRaw = this._safeGetItem(LEGACY_STORAGE_KEY);
            if (legacyRaw) {
                raw = legacyRaw;
                migrated = true;
            }
        }

        if (raw) {
            const result = parseAndValidateState(raw, this.genetics, this.rng);
            this.money = result.state.money;
            this.roster = result.state.roster;
            this.arenaStats = result.state.arenaStats;
            this.settings = result.state.settings;
            this.circuit = result.state.circuit;
            this.lastLoadRecovered = result.recovered;

            if (this.roster.length === 0) {
                this.giveStarterCreature();
            } else if (migrated || result.recovered) {
                this.saveGame();
            }
        } else {
            this.money = DEFAULT_MONEY;
            this.roster = [];
            this.arenaStats = createDefaultArenaStats();
            this.settings = createDefaultSettings();
            this.circuit = undefined;
            this.lastLoadRecovered = false;
            this.giveStarterCreature();
        }

        this.updateUI();
    }

    resetSave() {
        this._safeRemoveItem(STORAGE_KEY);
        this._safeRemoveItem(LEGACY_STORAGE_KEY);
        this.money = DEFAULT_MONEY;
        this.roster = [];
        this.arenaStats = createDefaultArenaStats();
        this.settings = createDefaultSettings();
        this.circuit = undefined;
        this.lastLoadRecovered = false;
        this.giveStarterCreature();
        this.updateUI();
    }

    giveStarterCreature() {
        if (!this.genetics || !this.genetics.Creature) return null;
        const starter = new this.genetics.Creature('Starter Scrapper', false, 'Normal', {
            rng: this.rng,
            origin: 'starter',
            generation: 1
        });
        this.roster.push(starter);
        this.saveGame();
        return starter;
    }

    updateUI() {
        if (typeof document === 'undefined') return;
        const moneyEl = document.getElementById('player-money');
        if (moneyEl) {
            moneyEl.innerText = this.money;
        }
    }

    scavenge(locationType, rngOverride) {
        const rand = typeof rngOverride === 'function' ? rngOverride : this.rng;
        if (!this.spendMoney(SCAVENGE_COST)) {
            return { success: false, message: `Not enough money to travel ($${SCAVENGE_COST} needed).` };
        }

        const chance = rand();
        const loot = [];
        let foundCreature = null;
        let foundMoney = 0;

        if (chance > 0.3 && this.genetics && this.genetics.Creature) {
            let element = 'Normal';
            if (locationType === 'toxic-swamp') element = 'Toxic';
            if (locationType === 'volcanic-crater') element = 'Volcanic';
            if (locationType === 'abandoned-facility') element = 'Cybernetic';

            foundCreature = new this.genetics.Creature('Feral ' + element, true, element, {
                rng: rand,
                origin: 'feral',
                generation: 1
            });
            this.addCreature(foundCreature);
            loot.push(`Found Feral Creature: ${foundCreature.name} (Gen 1)`);
        } else {
            foundMoney = Math.floor(rand() * 200) + 50;
            this.addMoney(foundMoney);
            loot.push(`Found $${foundMoney} in wasteland scrap!`);
        }

        return { success: true, loot, foundCreature, foundMoney };
    }
}

const EconomyAPI = {
    EconomyManager,
    STORAGE_KEY,
    LEGACY_STORAGE_KEY,
    SCHEMA_VERSION,
    DEFAULT_MONEY,
    MAX_HISTORY_LENGTH,
    SCAVENGE_COST,
    BREED_COST,
    HEAL_COST,
    createDefaultArenaStats,
    createDefaultSettings,
    calculatePayout,
    buildSavePayload,
    serializeState,
    parseAndValidateState
};

if (typeof window !== 'undefined') {
    window.EconomyManager = EconomyManager;
    window.EconomyUtils = EconomyAPI;
    window.Economy = new EconomyManager();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EconomyAPI;
}
