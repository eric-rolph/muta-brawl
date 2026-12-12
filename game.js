function escapeHtml(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

class GameManager {
    constructor() {
        this.economy = window.Economy;
        this.audio = window.AudioEngine;
        this.combatEngine = new window.CombatEngine('combat-canvas', {
            onEvent: (evt) => this.handleCombatEvent(evt)
        });

        this.selectedLabCreatures = [];
        this.currentView = 'lab';

        this.currentBetAmount = 0;
        this.currentBetSide = null;
        this.currentMatch = null;

        if (this.audio && this.economy) {
            this.audio.setMuted(this.economy.isMuted());
        }

        this.initBindings();
        this.updateMuteButton();
        this.updateLabView();
        this.updateArenaStatsUI();

        window.addEventListener('showNotification', (e) => this.showNotification(e.detail.msg, e.detail.type));
    }

    initBindings() {
        // Navigation
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (this.audio) this.audio.playClick();
                this.switchView(e.currentTarget.dataset.view);
            });
        });

        // Top utilities: Audio Mute & Reset Save
        const muteBtn = document.getElementById('mute-btn');
        if (muteBtn) {
            muteBtn.addEventListener('click', () => this.toggleMute());
        }

        const resetBtn = document.getElementById('reset-save-btn');
        const resetModal = document.getElementById('reset-modal');
        const cancelResetBtn = document.getElementById('cancel-reset-btn');
        const confirmResetBtn = document.getElementById('confirm-reset-btn');

        if (resetBtn && resetModal) {
            resetBtn.addEventListener('click', () => {
                if (this.audio) this.audio.playClick();
                resetModal.classList.remove('hidden');
            });
        }
        if (cancelResetBtn && resetModal) {
            cancelResetBtn.addEventListener('click', () => {
                if (this.audio) this.audio.playClick();
                resetModal.classList.add('hidden');
            });
        }
        if (confirmResetBtn && resetModal) {
            confirmResetBtn.addEventListener('click', () => {
                resetModal.classList.add('hidden');
                this.resetGameSave();
            });
        }
        if (resetModal) {
            resetModal.addEventListener('click', (e) => {
                if (e.target === resetModal) {
                    resetModal.classList.add('hidden');
                }
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && !resetModal.classList.contains('hidden')) {
                    resetModal.classList.add('hidden');
                }
            });
        }

        // Map
        document.querySelectorAll('.location-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.scavengeLocation(e.currentTarget.dataset.loc));
        });
        document.getElementById('close-scavenge-btn').addEventListener('click', () => {
            if (this.audio) this.audio.playClick();
            document.getElementById('scavenge-results').classList.add('hidden');
        });

        // Lab
        document.getElementById('breed-btn').addEventListener('click', () => this.breedSelected());
        document.getElementById('heal-btn').addEventListener('click', () => this.healSelected());

        // Arena
        document.getElementById('bet-left-btn').addEventListener('click', () => this.selectBetSide('left'));
        document.getElementById('bet-right-btn').addEventListener('click', () => this.selectBetSide('right'));
        document.getElementById('confirm-bet-btn').addEventListener('click', () => this.confirmBet());
        document.getElementById('next-match-btn').addEventListener('click', () => this.resetArena());
        document.getElementById('coach-ability-btn').addEventListener('click', () => this.useCoachAbility());

        // Initial matches
        this.generateMatches();
    }

    toggleMute() {
        if (!this.audio) return;
        const muted = this.audio.toggleMute();
        this.economy.setMuted(muted);
        this.updateMuteButton();
        if (!muted) {
            this.audio.playClick();
        }
    }

    updateMuteButton() {
        const muteBtn = document.getElementById('mute-btn');
        if (!muteBtn || !this.audio) return;
        const muted = this.audio.isMuted();
        muteBtn.innerText = muted ? '🔇 Muted' : '🔊 SFX';
        muteBtn.setAttribute('aria-pressed', String(muted));
        muteBtn.classList.toggle('muted', muted);
    }

    resetGameSave() {
        this.combatEngine.stopMatch();
        this.economy.resetSave();
        if (this.audio) {
            this.audio.setMuted(this.economy.isMuted());
            this.updateMuteButton();
            this.audio.playClick();
        }

        this.selectedLabCreatures = [];
        this.currentBetAmount = 0;
        this.currentBetSide = null;
        this.currentMatch = null;

        document.getElementById('scavenge-results').classList.add('hidden');
        document.getElementById('combat-results').classList.add('hidden');
        document.getElementById('coach-ability-btn').disabled = true;
        document.querySelector('.betting-panel h3').innerText = 'Upcoming Matches';
        document.getElementById('match-list').classList.remove('hidden');

        this.updateLabView();
        this.updateArenaStatsUI();
        this.generateMatches();
        this.showNotification('Save data reset. Fresh run started!', 'info');
    }

    handleCombatEvent(evt) {
        if (!evt) return;
        if (evt.type === 'matchEnd') {
            const coachBtn = document.getElementById('coach-ability-btn');
            if (coachBtn) coachBtn.disabled = true;
            return;
        }
        if (!this.audio) return;
        if (evt.type === 'hit') {
            this.audio.playHit(false);
        } else if (evt.type === 'crit' || evt.type === 'sever') {
            this.audio.playHit(true);
        }
    }

    switchView(viewId) {
        document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
        document.getElementById('view-' + viewId).classList.remove('hidden');

        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`.nav-btn[data-view="${viewId}"]`).classList.add('active');

        this.currentView = viewId;
        if (viewId === 'lab') this.updateLabView();
        if (viewId === 'arena') {
            this.updateArenaStatsUI();
            const resultsVisible = !document.getElementById('combat-results').classList.contains('hidden');
            if (!this.combatEngine.isRunning && !this.combatEngine.hasPendingEnd() && !resultsVisible) {
                this.generateMatches();
            }
        }
    }

    // --- MAP LOGIC ---
    scavengeLocation(loc) {
        const result = this.economy.scavenge(loc);
        if (!result.success) {
            this.showNotification(result.message, 'danger');
            return;
        }

        if (this.audio) {
            if (result.foundCreature) {
                this.audio.playBreed();
            } else {
                this.audio.playCoin();
            }
        }

        const list = document.getElementById('scavenge-loot-list');
        list.innerHTML = '';
        result.loot.forEach(item => {
            const li = document.createElement('li');
            li.innerText = item;
            list.appendChild(li);
        });
        document.getElementById('scavenge-results').classList.remove('hidden');
    }

    // --- LAB LOGIC ---
    updateLabView() {
        // Keep only creatures still in roster, and auto-select the first creature if none selected
        this.selectedLabCreatures = this.selectedLabCreatures.filter(c => this.economy.roster.includes(c));
        if (this.selectedLabCreatures.length === 0 && this.economy.roster.length > 0) {
            this.selectedLabCreatures = [this.economy.roster[0]];
        }

        const list = document.getElementById('creature-list');
        list.innerHTML = '';

        this.economy.roster.forEach(creature => {
            const div = document.createElement('div');
            div.className = 'creature-card' + (this.selectedLabCreatures.includes(creature) ? ' selected' : '');

            const mutationCount = Array.isArray(creature.mutations) ? creature.mutations.length : 0;
            const mutationTag = mutationCount > 0
                ? `<span class="mutation-badge">⚡ ${mutationCount} Mut</span>`
                : '';
            const lineageText = typeof creature.getLineageSummary === 'function'
                ? creature.getLineageSummary()
                : `Gen ${creature.generation || 1}`;
            const torsoColor = creature.parts && creature.parts.Torso ? creature.parts.Torso.color : '#00ffcc';

            div.innerHTML = `
                <div>
                    <div class="creature-card-header">
                        <strong>${escapeHtml(creature.name)}</strong>
                        <span class="gen-badge">GEN ${creature.generation || 1}</span>
                        ${mutationTag}
                    </div>
                    <div class="creature-card-meta">HP: ${Math.floor(creature.currentHp)}/${creature.maxHp} | Dmg: ${creature.damage} | W-L: ${creature.wins || 0}-${creature.losses || 0}</div>
                    <div class="creature-card-lineage">${escapeHtml(lineageText)}</div>
                </div>
                <div style="width: 15px; height: 15px; border-radius: 50%; flex-shrink: 0; background: ${escapeHtml(torsoColor)}"></div>
            `;

            div.addEventListener('click', () => this.toggleLabSelection(creature));
            list.appendChild(div);
        });

        const breedBtn = document.getElementById('breed-btn');
        breedBtn.disabled = this.selectedLabCreatures.length !== 2;

        const healBtn = document.getElementById('heal-btn');
        healBtn.disabled = this.selectedLabCreatures.length !== 1;

        if (this.selectedLabCreatures.length > 0) {
            this.drawCreatureDetails(this.selectedLabCreatures[this.selectedLabCreatures.length - 1]);
        } else {
            this.clearCreatureDetails();
        }
    }

    toggleLabSelection(creature) {
        if (this.audio) this.audio.playClick();
        const index = this.selectedLabCreatures.indexOf(creature);
        if (index > -1) {
            this.selectedLabCreatures.splice(index, 1);
        } else {
            if (this.selectedLabCreatures.length >= 2) {
                this.selectedLabCreatures.shift(); // Keep max 2 selected
            }
            this.selectedLabCreatures.push(creature);
        }
        this.updateLabView();
    }

    drawCreatureDetails(creature) {
        const canvas = document.getElementById('creature-canvas');
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        window.Genetics.GeneticsRenderer.drawCreature(ctx, creature, canvas.width / 2, canvas.height / 2 + 20, 2, true);

        const statsDiv = document.getElementById('creature-stats');
        statsDiv.innerHTML = `
            <div class="stat-row"><span>Health</span><span>${Math.floor(creature.currentHp)} / ${creature.maxHp}</span></div>
            <div class="stat-row"><span>Damage</span><span>${creature.damage}</span></div>
            <div class="stat-row"><span>Speed</span><span>${creature.effectiveSpeed}</span></div>
            <div class="stat-row"><span>Weight</span><span>${creature.weight}</span></div>
            <div class="stat-row"><span>Arena Record</span><span>${creature.wins || 0}W - ${creature.losses || 0}L</span></div>
        `;

        const lineageDiv = document.getElementById('creature-lineage');
        if (lineageDiv) {
            const parents = Array.isArray(creature.parents) ? creature.parents : [];
            const ancestry = Array.isArray(creature.ancestry) ? creature.ancestry : [];
            const mutations = Array.isArray(creature.mutations) ? creature.mutations : [];

            const parentsHtml = parents.length > 0
                ? parents.map(p => `${escapeHtml(p.name)} (G${p.generation})`).join(' × ')
                : 'Founder / Wild Origin';

            const ancestryRow = ancestry.length > 0
                ? `<div class="lineage-row"><span class="lineage-label">Ancestry</span><span>${ancestry.map(a => `${escapeHtml(a.name)} (G${a.generation})`).join(', ')}</span></div>`
                : '';

            const mutationsHtml = mutations.length > 0
                ? `<div class="mutation-list">${mutations.map(m => {
                    const pct = Math.round((m.factor - 1) * 100);
                    const sign = pct >= 0 ? `+${pct}%` : `${pct}%`;
                    const cls = m.kind === 'unstable' ? 'mutation-pill unstable' : 'mutation-pill';
                    return `<span class="${cls}">⚡ ${escapeHtml(m.part)} (${sign})</span>`;
                }).join('')}</div>`
                : '<span class="lineage-label">None</span>';

            const originLabel = creature.origin === 'spliced'
                ? 'CRISPR Spliced'
                : (creature.origin === 'feral' ? 'Wasteland Feral' : 'Starter Strain');

            lineageDiv.innerHTML = `
                <div class="lineage-title">Pedigree &amp; Lineage</div>
                <div class="lineage-row"><span class="lineage-label">Generation</span><span>Gen ${creature.generation || 1} · ${originLabel}</span></div>
                <div class="lineage-row"><span class="lineage-label">Parents</span><span>${parentsHtml}</span></div>
                ${ancestryRow}
                <div class="lineage-row"><span class="lineage-label">Mutations</span><div>${mutationsHtml}</div></div>
            `;
        }

        const partsDiv = document.getElementById('creature-parts');
        partsDiv.innerHTML = '';
        window.Genetics.PART_TYPES.forEach(type => {
            const part = creature.parts[type];
            if (part) {
                const p = document.createElement('div');
                p.className = 'part-card' + (part.mutated ? ' mutated' : '');
                p.style.borderColor = part.color;
                p.innerHTML = `
                    <strong>${escapeHtml(type)}</strong><br>
                    Element: ${escapeHtml(part.element)}<br>
                    HP: ${Math.floor(part.hp)}/${part.maxHp}
                    ${part.mutated ? '<br><span class="part-mutated-tag">⚡ MUTATED</span>' : ''}
                    ${part.isSevered ? '<br><span style="color:var(--danger)">SEVERED</span>' : ''}
                `;
                partsDiv.appendChild(p);
            }
        });
    }

    clearCreatureDetails() {
        const canvas = document.getElementById('creature-canvas');
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        document.getElementById('creature-stats').innerHTML = '';
        const lineageDiv = document.getElementById('creature-lineage');
        if (lineageDiv) lineageDiv.innerHTML = '';
        document.getElementById('creature-parts').innerHTML = '';
    }

    breedSelected() {
        if (this.selectedLabCreatures.length !== 2) return;
        const breedCost = window.EconomyUtils ? window.EconomyUtils.BREED_COST : 200;
        if (!this.economy.spendMoney(breedCost)) {
            this.showNotification(`Not enough money to breed ($${breedCost} needed)`, 'danger');
            return;
        }

        const child = window.Genetics.Creature.breed(this.selectedLabCreatures[0], this.selectedLabCreatures[1]);
        this.economy.addCreature(child);

        if (this.audio) {
            this.audio.playBreed();
            if (child.mutations && child.mutations.length > 0) {
                this.audio.playMutation();
            }
        }

        const mutMsg = child.mutations && child.mutations.length > 0
            ? ` (${child.mutations.length} mutation${child.mutations.length > 1 ? 's' : ''}!)`
            : '';
        this.showNotification(`Gen ${child.generation} spliced: ${child.name}${mutMsg}`, 'success');
        this.selectedLabCreatures = [child];
        this.updateLabView();
    }

    healSelected() {
        if (this.selectedLabCreatures.length !== 1) return;
        const target = this.selectedLabCreatures[0];
        const needsHeal = Object.values(target.parts).some(p => p.hp < p.maxHp || p.isSevered);
        if (!needsHeal) {
            this.showNotification(`${target.name} is already at full health.`, 'info');
            return;
        }
        const healCost = window.EconomyUtils ? window.EconomyUtils.HEAL_COST : 50;
        if (!this.economy.spendMoney(healCost)) {
            this.showNotification(`Not enough money to heal ($${healCost} needed)`, 'danger');
            return;
        }

        target.heal();
        this.economy.saveGame();
        if (this.audio) this.audio.playCoin();
        this.updateLabView();
        this.showNotification('Creature fully healed!', 'success');
    }

    // --- ARENA LOGIC ---
    updateArenaStatsUI() {
        const stats = this.economy && this.economy.arenaStats ? this.economy.arenaStats : null;
        if (!stats) return;

        const matchesEl = document.getElementById('stat-matches');
        const wonEl = document.getElementById('stat-bets-won');
        const lostEl = document.getElementById('stat-bets-lost');
        if (matchesEl) matchesEl.innerText = stats.matchesPlayed;
        if (wonEl) wonEl.innerText = stats.betsWon;
        if (lostEl) lostEl.innerText = stats.betsLost;

        const historyList = document.getElementById('arena-history-list');
        if (!historyList) return;
        historyList.innerHTML = '';

        const recent = Array.isArray(stats.history) ? stats.history.slice(0, 5) : [];
        if (recent.length === 0) {
            const li = document.createElement('li');
            li.className = 'history-empty';
            li.innerText = 'No bouts recorded yet.';
            historyList.appendChild(li);
            return;
        }

        recent.forEach(item => {
            const li = document.createElement('li');
            li.className = 'history-item ' + (item.wonBet ? 'won' : 'lost');
            const deltaText = item.wonBet ? `+$${item.payout}` : `-$${item.betAmount}`;
            li.innerHTML = `
                <span>${escapeHtml(item.winnerName)} won</span>
                <strong>${escapeHtml(deltaText)}</strong>
            `;
            historyList.appendChild(li);
        });
    }

    generateMatches() {
        const list = document.getElementById('match-list');
        list.innerHTML = '';
        document.getElementById('betting-interface').classList.add('hidden');
        this.currentMatch = null;
        this.currentBetSide = null;

        const healthyRoster = this.economy.getHealthyRosterCreatures();
        const preferredRoster = this.selectedLabCreatures.find(c => healthyRoster.includes(c)) || healthyRoster[0] || null;

        let firstMatch = null;
        let firstEl = null;
        for (let i = 0; i < 3; i++) {
            const elements = window.Genetics.ELEMENT_TYPES;
            const el1 = elements[Math.floor(Math.random() * elements.length)];
            const el2 = elements[Math.floor(Math.random() * elements.length)];

            const isRosterBout = i === 0 && Boolean(preferredRoster);
            const f1 = isRosterBout
                ? preferredRoster
                : new window.Genetics.Creature(`${el1} Fighter ${Math.floor(Math.random() * 90) + 10}`, true, el1, { origin: 'arena' });
            const f2 = new window.Genetics.Creature(`${el2} Fighter ${Math.floor(Math.random() * 90) + 10}`, true, el2, { origin: 'arena' });

            const match = {
                id: i,
                f1,
                f2,
                isRosterBout,
                odds1: (Math.random() * 1.5 + 1.1).toFixed(1),
                odds2: (Math.random() * 1.5 + 1.1).toFixed(1)
            };

            const div = document.createElement('div');
            div.className = 'match-card';
            const rosterTag = isRosterBout ? '<div class="roster-bout-tag">★ YOUR FIGHTER</div>' : '';
            div.innerHTML = `
                ${rosterTag}
                <div><strong>${escapeHtml(match.f1.name)}</strong></div>
                <span style="color:var(--text-muted);font-size:0.8rem">vs</span>
                <div><strong>${escapeHtml(match.f2.name)}</strong></div>
            `;
            div.addEventListener('click', () => {
                if (this.audio) this.audio.playClick();
                this.selectMatch(match, div);
            });
            list.appendChild(div);
            if (i === 0) {
                firstMatch = match;
                firstEl = div;
            }
        }
        if (firstMatch && firstEl) {
            this.selectMatch(firstMatch, firstEl);
        }
    }

    selectMatch(match, element) {
        document.querySelectorAll('.match-card').forEach(el => el.classList.remove('active'));
        element.classList.add('active');
        this.currentMatch = match;

        const ui = document.getElementById('betting-interface');
        ui.classList.remove('hidden');

        document.getElementById('bet-left-btn').innerText = `${match.f1.name} (${match.odds1}x)`;
        document.getElementById('bet-right-btn').innerText = `${match.f2.name} (${match.odds2}x)`;

        this.currentBetSide = null;
        document.querySelectorAll('.bet-btn').forEach(btn => btn.classList.remove('selected'));

        // Preview both fighters on the arena canvas and HUD
        document.getElementById('fighter-1-name').innerText = match.f1.name;
        document.getElementById('fighter-2-name').innerText = match.f2.name;
        const pct1 = Math.max(0, Math.min(100, (match.f1.currentHp / Math.max(1, match.f1.maxHp)) * 100));
        const pct2 = Math.max(0, Math.min(100, (match.f2.currentHp / Math.max(1, match.f2.maxHp)) * 100));
        document.getElementById('fighter-1-hp').style.width = pct1 + '%';
        document.getElementById('fighter-2-hp').style.width = pct2 + '%';
        document.getElementById('fighter-1-hp').style.backgroundColor = pct1 < 30 ? 'var(--danger)' : 'var(--success)';
        document.getElementById('fighter-2-hp').style.backgroundColor = pct2 < 30 ? 'var(--danger)' : 'var(--success)';
        this.combatEngine.previewMatch(match.f1, match.f2);
    }

    selectBetSide(side) {
        if (this.audio) this.audio.playClick();
        this.currentBetSide = side;
        document.querySelectorAll('.bet-btn').forEach(btn => btn.classList.remove('selected'));
        document.getElementById(`bet-${side}-btn`).classList.add('selected');
    }

    confirmBet() {
        if (!this.currentMatch || !this.currentBetSide) {
            this.showNotification('Select a match and a side to bet on.', 'danger');
            return;
        }

        const amt = parseInt(document.getElementById('bet-amount').value, 10);
        if (isNaN(amt) || amt <= 0) {
            this.showNotification('Enter a valid wager amount.', 'danger');
            return;
        }

        if (!this.economy.spendMoney(amt)) {
            this.showNotification('Not enough money!', 'danger');
            return;
        }

        if (this.audio) this.audio.playCoin();
        this.currentBetAmount = amt;

        // Hide betting interface, start match
        document.getElementById('betting-interface').classList.add('hidden');
        document.getElementById('match-list').classList.add('hidden');
        document.querySelector('.betting-panel h3').innerText = 'Match in Progress...';

        const settlement = {
            match: this.currentMatch,
            betSide: this.currentBetSide,
            betAmount: this.currentBetAmount
        };

        this.combatEngine.startMatch(
            settlement.match.f1,
            settlement.match.f2,
            (winnerSide) => this.handleMatchEnd(winnerSide, settlement)
        );

        document.getElementById('coach-ability-btn').disabled = false;
    }

    useCoachAbility() {
        if (!this.combatEngine.isRunning || this.combatEngine.matchResolved) return;

        // Boost selected fighter (coach adrenaline injection)
        if (this.currentBetSide && this.combatEngine.fighters.length === 2) {
            const target = this.currentBetSide === 'left' ? this.combatEngine.fighters[0] : this.combatEngine.fighters[1];
            let healPool = 20;
            const parts = Object.values(target.creature.parts).filter(p => !p.isSevered && p.hp < p.maxHp);
            for (const part of parts) {
                if (healPool <= 0) break;
                const missing = part.maxHp - part.hp;
                const applied = Math.min(missing, healPool);
                part.hp += applied;
                healPool -= applied;
            }
            target.creature.recalculateStats();
            target.cooldown = 0; // Reset cooldown for immediate attack
            this.combatEngine.updateHUD();

            if (this.audio) this.audio.playAdrenaline();
            this.showNotification('Adrenaline injected!', 'success');

            document.getElementById('coach-ability-btn').disabled = true;

            // Visual effect
            const hud = document.querySelector(`.fighter-hud.${this.currentBetSide}`);
            if (hud) {
                hud.style.boxShadow = '0 0 20px var(--primary)';
                setTimeout(() => { hud.style.boxShadow = 'none'; }, 1000);
            }
        }
    }

    handleMatchEnd(winnerSide, settlement = null) {
        document.getElementById('coach-ability-btn').disabled = true;
        const match = settlement ? settlement.match : this.currentMatch;
        const betSide = settlement ? settlement.betSide : this.currentBetSide;
        const betAmount = settlement ? settlement.betAmount : this.currentBetAmount;
        if (!match) return;

        const resDiv = document.getElementById('combat-results');
        resDiv.classList.remove('hidden');

        const winnerName = winnerSide === 'left' ? match.f1.name : match.f2.name;
        document.getElementById('combat-winner-text').innerText = `${winnerName} Wins!`;

        const wonBet = winnerSide === betSide;
        let payout = 0;

        if (wonBet) {
            const odds = winnerSide === 'left' ? match.odds1 : match.odds2;
            payout = window.EconomyUtils
                ? window.EconomyUtils.calculatePayout(betAmount, odds)
                : Math.floor(betAmount * parseFloat(odds));
            this.economy.addMoney(payout);
            document.getElementById('bet-result-text').innerText = `You won $${payout}!`;
            document.getElementById('bet-result-text').style.color = 'var(--success)';
            if (this.audio) this.audio.playVictory();
        } else {
            document.getElementById('bet-result-text').innerText = `You lost $${betAmount}.`;
            document.getElementById('bet-result-text').style.color = 'var(--danger)';
            if (this.audio) this.audio.playDefeat();
        }

        this.economy.recordArenaMatch({
            timestamp: Date.now(),
            leftName: match.f1.name,
            rightName: match.f2.name,
            winnerName,
            winnerSide,
            betSide,
            betAmount,
            payout,
            wonBet
        });

        this.updateArenaStatsUI();
        this.updateLabView();
    }

    resetArena() {
        if (this.audio) this.audio.playClick();
        document.getElementById('combat-results').classList.add('hidden');
        document.querySelector('.betting-panel h3').innerText = 'Upcoming Matches';
        document.getElementById('match-list').classList.remove('hidden');

        const canvas = document.getElementById('combat-canvas');
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        this.generateMatches();
    }

    showNotification(msg, type = 'info') {
        const container = document.getElementById('notification-container');
        const notif = document.createElement('div');
        notif.className = 'notification';
        if (type === 'danger') notif.style.borderLeftColor = 'var(--danger)';
        if (type === 'success') notif.style.borderLeftColor = 'var(--success)';

        notif.innerText = msg;
        container.appendChild(notif);

        setTimeout(() => {
            notif.style.opacity = '0';
            setTimeout(() => notif.remove(), 300);
        }, 3000);
    }
}

// Init game when DOM is ready
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        window.Game = new GameManager();
    });
}
