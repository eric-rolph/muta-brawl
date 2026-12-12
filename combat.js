// Real-time Arena Physics, AI Combat, Limb Severing, and Deterministic Simulation

function recordMatchOutcome(winnerCreature, loserCreature) {
    if (winnerCreature && typeof winnerCreature === 'object') {
        winnerCreature.wins = Math.max(0, Math.floor(winnerCreature.wins || 0)) + 1;
    }
    if (loserCreature && typeof loserCreature === 'object') {
        loserCreature.losses = Math.max(0, Math.floor(loserCreature.losses || 0)) + 1;
    }
}

function isCreatureDefeated(creature) {
    if (!creature || typeof creature !== 'object') return true;
    if (typeof creature.isDefeated === 'function') {
        return creature.isDefeated();
    }
    const parts = creature.parts && typeof creature.parts === 'object' ? creature.parts : null;
    const torso = parts ? parts.Torso : null;
    const head = parts ? parts.Head : null;
    return creature.currentHp <= 0 || !torso || torso.hp <= 0 || !head || head.hp <= 0;
}

class CombatEngine {
    constructor(canvasIdOrElement, options = {}) {
        const opts = options && typeof options === 'object' ? options : {};
        this.canvas = null;
        this.ctx = null;

        if (typeof canvasIdOrElement === 'string' && typeof document !== 'undefined') {
            this.canvas = document.getElementById(canvasIdOrElement);
        } else if (canvasIdOrElement && typeof canvasIdOrElement === 'object' && typeof canvasIdOrElement.getContext === 'function') {
            this.canvas = canvasIdOrElement;
        }

        if (this.canvas && typeof this.canvas.getContext === 'function') {
            this.ctx = this.canvas.getContext('2d');
        }

        this.width = this.canvas ? this.canvas.width : (opts.width || 600);
        this.height = this.canvas ? this.canvas.height : (opts.height || 400);
        this.rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
        this.onEvent = typeof opts.onEvent === 'function' ? opts.onEvent : null;
        this.matchEndDelayMs = typeof opts.matchEndDelayMs === 'number' ? opts.matchEndDelayMs : 1000;
        this.critChance = typeof opts.critChance === 'number' ? opts.critChance : 0.15;

        this.isRunning = false;
        this.matchResolved = false;
        this.lastResult = null;
        this.fighters = [];
        this.floatingTexts = [];
        this.onMatchEnd = null;
        this._endTimer = null;
        this._rafId = null;
    }

    setupFighters(fighter1, fighter2) {
        const groundY = this.height - 155;

        this.fighters = [
            {
                creature: fighter1,
                x: 120,
                y: groundY,
                vx: 0,
                vy: 0,
                facingRight: true,
                state: 'idle', // idle, move, attack, hit, dead
                cooldown: 0,
                side: 'left'
            },
            {
                creature: fighter2,
                x: this.width - 120,
                y: groundY,
                vx: 0,
                vy: 0,
                facingRight: false,
                state: 'idle',
                cooldown: 0,
                side: 'right'
            }
        ];

        this.floatingTexts = [];
        this.matchResolved = false;
        this.lastResult = null;

        fighter1.recalculateStats();
        fighter2.recalculateStats();
    }

    startMatch(fighter1, fighter2, onMatchEndCallback) {
        this.stopMatch();
        this.setupFighters(fighter1, fighter2);

        this.updateHUD();
        this.onMatchEnd = onMatchEndCallback;
        this.isRunning = true;

        if (typeof requestAnimationFrame === 'function') {
            this.lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
            this._rafId = requestAnimationFrame((t) => this.loop(t));
        }
    }

    previewMatch(fighter1, fighter2) {
        if (this.isRunning || this.hasPendingEnd()) return;
        const groundY = this.height - 155;
        this.fighters = [
            { creature: fighter1, x: 140, y: groundY, facingRight: true, state: 'idle' },
            { creature: fighter2, x: this.width - 140, y: groundY, facingRight: false, state: 'idle' }
        ];
        this.floatingTexts = [];
        this.draw();
    }

    hasPendingEnd() {
        return this._endTimer !== null;
    }

    stopMatch() {
        this.isRunning = false;
        if (this._endTimer !== null) {
            clearTimeout(this._endTimer);
            this._endTimer = null;
        }
        if (this._rafId !== null && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
    }

    emitEvent(evt) {
        if (this.onEvent) {
            this.onEvent(evt);
        }
    }

    loop(currentTime) {
        if (!this.isRunning) return;

        const dt = Math.max(0, Math.min((currentTime - this.lastTime) / 1000, 0.1));
        this.lastTime = currentTime;

        this.update(dt);
        this.draw();

        if (this.isRunning && typeof requestAnimationFrame === 'function') {
            this._rafId = requestAnimationFrame((t) => this.loop(t));
        }
    }

    update(dt) {
        if (this.fighters.length < 2) return;
        const f1 = this.fighters[0];
        const f2 = this.fighters[1];

        // Update floating combat text animations
        if (this.floatingTexts.length > 0) {
            this.floatingTexts.forEach(item => {
                item.y -= 35 * dt;
                item.life -= dt;
            });
            this.floatingTexts = this.floatingTexts.filter(item => item.life > 0);
        }

        // Check Win Conditions
        if (this.checkWinCondition()) return;

        // Gravity and Physics
        const groundY = this.height - 155;
        this.fighters.forEach(f => {
            f.vy += 900 * dt; // Gravity
            f.y += f.vy * dt;
            f.x += f.vx * dt;

            // Ground collision (creature feet rest on floor line at height - 50)
            if (f.y > groundY) {
                f.y = groundY;
                f.vy = 0;
                // Friction
                f.vx *= 0.8;
            }

            // Cooldown reduction
            if (f.cooldown > 0) f.cooldown = Math.max(0, f.cooldown - dt);
        });

        // AI Logic
        this.processAI(f1, f2, dt);
        if (this.checkWinCondition()) return;
        this.processAI(f2, f1, dt);
        if (this.checkWinCondition()) return;

        // Update HUD
        this.updateHUD();
    }

    processAI(attacker, defender, _dt) {
        if (attacker.state === 'dead' || isCreatureDefeated(attacker.creature)) return;
        if (defender.state === 'dead' || isCreatureDefeated(defender.creature)) return;

        const dist = Math.abs(attacker.x - defender.x);
        const attackRange = 80;

        // Face opponent
        attacker.facingRight = attacker.x < defender.x;

        if (dist > attackRange) {
            // Move towards
            const speedMod = attacker.creature.effectiveSpeed;
            const moveSpeed = 100 + (speedMod * 5);
            attacker.vx = attacker.facingRight ? moveSpeed : -moveSpeed;
            attacker.state = 'move';
        } else {
            attacker.vx = 0;
            if (attacker.cooldown <= 0) {
                this.executeAttack(attacker, defender);
            } else {
                attacker.state = 'idle';
            }
        }
    }

    executeAttack(attacker, defender) {
        attacker.state = 'attack';
        attacker.cooldown = 1.0 + (this.rng() * 0.5); // 1.0-1.5s cooldown

        // Attack animation jump
        attacker.vy = -150;
        attacker.vx = attacker.facingRight ? 100 : -100;

        // Calculate damage with bounded variance and critical hit chance
        const variance = this.rng() * 0.5 + 0.8; // 0.8x - 1.3x
        const isCrit = this.rng() < this.critChance;
        const critMult = isCrit ? 1.5 : 1.0;
        const baseDamage = Math.max(1, attacker.creature.damage || 1);
        const dmg = Math.max(1, Math.round(baseDamage * variance * critMult));

        // Find random non-severed part to hit
        const parts = Object.values(defender.creature.parts).filter(p => !p.isSevered);
        if (parts.length === 0) return null;

        const targetPart = parts[Math.floor(this.rng() * parts.length)];

        targetPart.hp = Math.max(0, targetPart.hp - dmg);
        defender.state = 'hit';

        // Knockback
        const knockbackX = isCrit ? 340 : 300;
        defender.vx = attacker.facingRight ? knockbackX : -knockbackX;
        defender.vy = isCrit ? -230 : -200;

        // Part severing logic (non-vital parts sever at 0 HP)
        let severed = false;
        if (targetPart.hp <= 0 && targetPart.type !== 'Torso' && targetPart.type !== 'Head') {
            targetPart.hp = 0;
            targetPart.isSevered = true;
            severed = true;
            this.showNotification(`${defender.creature.name}'s ${targetPart.type} was severed!`, 'danger');
        }

        defender.creature.recalculateStats();

        // Floating damage indicator for canvas
        this.floatingTexts.push({
            text: severed ? `SEVERED -${dmg}!` : (isCrit ? `CRIT -${dmg}!` : `-${dmg}`),
            x: defender.x,
            y: defender.y - 65,
            color: severed ? '#ff3333' : (isCrit ? '#ff007f' : '#00ffcc'),
            life: 0.75
        });

        const eventPayload = {
            type: severed ? 'sever' : (isCrit ? 'crit' : 'hit'),
            attackerSide: attacker.side,
            defenderSide: defender.side,
            part: targetPart.type,
            damage: dmg,
            isCrit,
            severed,
            remainingHp: defender.creature.currentHp
        };
        this.emitEvent(eventPayload);
        return eventPayload;
    }

    checkWinCondition() {
        if (this.matchResolved || this.fighters.length < 2) return this.matchResolved;

        const f1 = this.fighters[0];
        const f2 = this.fighters[1];

        let winner = null;
        let loser = null;
        let reason = null;

        const f1KO = isCreatureDefeated(f1.creature);
        const f2KO = isCreatureDefeated(f2.creature);

        // 1. Knockout (Torso/Head or overall HP)
        if (f1KO) {
            f1.state = 'dead';
            winner = f2;
            loser = f1;
            reason = 'knockout';
        } else if (f2KO) {
            f2.state = 'dead';
            winner = f1;
            loser = f2;
            reason = 'knockout';
        } else if (f1.x < -50 || f1.x > this.width + 50) {
            // 2. Ring out
            f1.state = 'dead';
            winner = f2;
            loser = f1;
            reason = 'ringout';
        } else if (f2.x < -50 || f2.x > this.width + 50) {
            f2.state = 'dead';
            winner = f1;
            loser = f2;
            reason = 'ringout';
        }

        if (winner && loser) {
            this.isRunning = false;
            this.matchResolved = true;
            recordMatchOutcome(winner.creature, loser.creature);

            this.lastResult = {
                winnerSide: winner.side,
                winner: winner.creature,
                loser: loser.creature,
                reason
            };

            this.updateHUD();
            this.emitEvent({ type: 'matchEnd', ...this.lastResult });

            if (this.onMatchEnd) {
                if (this.matchEndDelayMs <= 0) {
                    this.onMatchEnd(winner.side, this.lastResult);
                } else {
                    this._endTimer = setTimeout(() => {
                        this._endTimer = null;
                        if (this.onMatchEnd) {
                            this.onMatchEnd(winner.side, this.lastResult);
                        }
                    }, this.matchEndDelayMs);
                }
            }
            return true;
        }
        return false;
    }

    draw() {
        if (!this.ctx) return;

        // Clear background with subtle arena gradient
        const grad = this.ctx.createLinearGradient(0, 0, 0, this.height);
        grad.addColorStop(0, '#141422');
        grad.addColorStop(0.85, '#111118');
        grad.addColorStop(1, '#1a1a28');
        this.ctx.fillStyle = grad;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Draw Arena Grid/Floor
        this.ctx.strokeStyle = 'rgba(0, 255, 204, 0.25)';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.height - 50);
        this.ctx.lineTo(this.width, this.height - 50);
        this.ctx.stroke();

        // Draw Fighters
        const renderer = typeof window !== 'undefined' && window.Genetics ? window.Genetics.GeneticsRenderer : null;
        if (renderer) {
            this.fighters.forEach(f => {
                if (f.state === 'dead') return;

                let yOffset = 0;
                if (f.state === 'move') {
                    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
                    yOffset = Math.sin(now / 100) * 10;
                }

                renderer.drawCreature(
                    this.ctx,
                    f.creature,
                    f.x,
                    f.y + yOffset,
                    1.5,
                    f.facingRight
                );
            });
        }

        // Draw floating damage numbers
        if (this.floatingTexts.length > 0) {
            this.ctx.save();
            this.ctx.font = 'bold 16px Outfit, sans-serif';
            this.ctx.textAlign = 'center';
            this.floatingTexts.forEach(item => {
                this.ctx.globalAlpha = Math.max(0, Math.min(1, item.life / 0.75));
                this.ctx.fillStyle = item.color;
                this.ctx.fillText(item.text, item.x, item.y);
            });
            this.ctx.restore();
        }
    }

    updateHUD() {
        if (typeof document === 'undefined' || this.fighters.length < 2) return;
        const f1 = this.fighters[0].creature;
        const f2 = this.fighters[1].creature;

        const name1 = document.getElementById('fighter-1-name');
        const name2 = document.getElementById('fighter-2-name');
        const hp1 = document.getElementById('fighter-1-hp');
        const hp2 = document.getElementById('fighter-2-hp');

        if (name1) name1.innerText = f1.name;
        if (name2) name2.innerText = f2.name;

        const pct1 = Math.max(0, Math.min(100, (f1.currentHp / Math.max(1, f1.maxHp)) * 100));
        const pct2 = Math.max(0, Math.min(100, (f2.currentHp / Math.max(1, f2.maxHp)) * 100));

        if (hp1) {
            hp1.style.width = pct1 + '%';
            hp1.style.backgroundColor = pct1 < 30 ? 'var(--danger)' : 'var(--success)';
        }

        if (hp2) {
            hp2.style.width = pct2 + '%';
            hp2.style.backgroundColor = pct2 < 30 ? 'var(--danger)' : 'var(--success)';
        }
    }

    showNotification(msg, type = 'info') {
        if (typeof window === 'undefined' || typeof CustomEvent !== 'function') return;
        window.dispatchEvent(new CustomEvent('showNotification', { detail: { msg, type } }));
    }
}

function simulateMatch(fighter1, fighter2, options = {}) {
    const opts = options && typeof options === 'object' ? options : {};
    const dt = typeof opts.dt === 'number' && Number.isFinite(opts.dt) && opts.dt > 0
        ? opts.dt
        : (1 / 60);
    const rawMaxSteps = typeof opts.maxSteps === 'number' && Number.isFinite(opts.maxSteps)
        ? Math.floor(opts.maxSteps)
        : 0;
    const maxSteps = rawMaxSteps > 0 ? rawMaxSteps : 6000;
    const events = [];

    const engine = new CombatEngine(null, {
        width: opts.width || 600,
        height: opts.height || 400,
        rng: opts.rng,
        critChance: opts.critChance,
        matchEndDelayMs: 0,
        onEvent: (evt) => {
            events.push(evt);
            if (typeof opts.onEvent === 'function') {
                opts.onEvent(evt);
            }
        }
    });

    engine.setupFighters(fighter1, fighter2);
    engine.isRunning = true;

    let steps = 0;
    while (engine.isRunning && steps < maxSteps) {
        engine.update(dt);
        steps += 1;
    }

    return {
        winnerSide: engine.lastResult ? engine.lastResult.winnerSide : null,
        winner: engine.lastResult ? engine.lastResult.winner : null,
        loser: engine.lastResult ? engine.lastResult.loser : null,
        reason: engine.lastResult ? engine.lastResult.reason : 'timeout',
        steps,
        events
    };
}

if (typeof window !== 'undefined') {
    window.CombatEngine = CombatEngine;
    window.CombatUtils = { simulateMatch, recordMatchOutcome };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CombatEngine, simulateMatch, recordMatchOutcome };
}
