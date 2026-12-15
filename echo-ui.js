// Donor selection, recorded inputs and run rewards. The simulation owns timing.
const EchoUI = (() => {
    function boost(c, el) {
        return ['jab', 'heavy']
            .filter((move) => Duel.echoBoost(c, el, move))
            .map((m) => (m === 'jab' ? 'Jab' : 'Heavy'))
            .join(' / ');
    }
    function link() {
        const el = league.donor.parts.Head.element;
        return btn(
            'echoes',
            icon('echo') + 'Echo <span class="' + el + '">' + Duel.echoTrait(el).name + '</span>',
            'detail echo-link',
            'title="Choose an Echo donor"'
        );
    }
    function phrase(clip) {
        if (!clip) return 'Your moves';
        const moves = clip.record.map((m) => (m === 'jab' ? 'Jab' : 'Heavy'));
        if (clip.signature) moves[moves.length - 1] = Echo.signatures[clip.signature].name;
        return moves.join(' · ');
    }
    function timing(clip) {
        if (!clip) return '';
        const hits = Echo.playback(clip)
            .map((beat) => beat.impact.toFixed(2))
            .join(' · ');
        return (
            '<small class="timing">Hits at ' +
            hits +
            ' s</small>' +
            (clip.signature
                ? '<small class="steal">' + Echo.signatures[clip.signature].description + '</small>'
                : '')
        );
    }
    function card(el, donors) {
        const t = Duel.echoTrait(el),
            pair = boost(league.player, el);
        const sources = donors.map((c, i) => ({ c, i })).filter(({ c }) => c.parts.Head.element === el);
        sources.sort((a, b) => Number(b.c === league.donor) - Number(a.c === league.donor));
        if (!sources.length) {
            const enemy = pairRival(el);
            return `<article class="missing"><b class="${el}">${el} · ${t.name}</b><small>${t.description}</small>
            <small>${enemy ? 'Trigger a reaction and beat ' + esc(enemy.name) + ' to borrow this Echo.' : 'Borrow a ' + el + ' rival or recruit one in Scavenge.'}</small></article>`;
        }
        const { c, i } = sources.shift(),
            picked = c === league.donor,
            clip = league.recording(c);
        const attrs = (item) => 'aria-pressed="' + (item === league.donor) + '"';
        return `<article>${btn(
            'donor-' + i,
            `
            ${portrait(c, 76)}
            <span><strong>${esc(c.name)}${picked ? ' ' + icon('check') : ''}</strong>
                <b class="${el}">${el} · ${t.name}</b>
                <small>${t.description}</small>
                ${pair ? '<small class="gold">' + pair + ' boosts to ' + t.boosted + '</small>' : ''}
                <small class="pattern">${data.run?.echoes.includes(c) ? 'Borrow · ' : ''}${phrase(clip)}</small>${timing(clip)}
            </span>`,
            'donor-card' + (picked ? ' picked' : ''),
            attrs(c)
        )}
            ${sources.map(({ c: other, i: j }) => btn('donor-' + j, '<b>Equip</b><span>' + esc(other.name) + ' · ' + phrase(league.recording(other)) + timing(league.recording(other)) + '</span>', 'alt-donor', attrs(other))).join('')}</article>`;
    }
    function pairRival(el) {
        return pair?.[1]?.parts.Head.element === el ? pair[1] : null;
    }
    function choose() {
        const relay = data.run?.relay || [],
            donors = league.donors;
        modal(
            'Echo donor',
            `
            <div class="echo-relay"><b>${relay.length === 4 ? 'Full relay!' : 'Relay ' + relay.length + ' / 4'}</b>${ELEMENT_TYPES.map((el) => '<span class="' + el + '">' + (relay.includes(el) ? '✓ ' : '') + el + '</span>').join('')}</div>
            <div class="echo-scroll"><p class="echo-how">Spend <b>40 meter</b> with <kbd>${Pad.touch ? 'Echo' : Pad.key('echo', 'U')}</kbd> once per fight. <b>Roster</b> repeats your last three jabs and heavies. <b>Borrow</b> locks in the rival’s saved sequence. Try it after a parry, then hit the mark within <b>1.4s</b>.</p>
            ${cloneForecast(true)}
            <div class="echo-choices">${ELEMENT_TYPES.map((el) => card(el, donors)).join('')}</div>
            <p>Trigger a reaction and win to borrow that rival’s moves for this run. Each new reaction adds 25, 50, 75 then 100 credits. Match your left arm to boost a jab reaction, right for heavy.</p></div>
            <div class="actions">${btn('train-echo', 'Practice Echo', 'outline')}${action('close', 'Done')}</div>`,
            'wide echo-menu'
        );
    }
    function panel(e) {
        return (
            '<div class="echo-read" id="echoRead">' +
            (e.borrowed
                ? '<span class="locked-beats" title="Borrowed sequence">' + icon('lock') + '</span>'
                : '') +
            '<span id="echoName"></span><div class="beats"><i></i><i></i><i></i></div><span id="echoCall"></span></div>'
        );
    }
    function opportunity(duel) {
        const [you, foe] = duel.fighters;
        if (
            duel.hazard ||
            foe.armor ||
            foe.invincible ||
            (foe.state === 'guard' && !(duel.echo.signature === 'Viper' && duel.echo.record.length === 1)) ||
            Math.abs(foe.x - you.x) > 440
        )
            return 'wait';
        if (foe.state === 'hurt') return 'open';
        return 'armed';
    }
    function update(duel) {
        const e = duel.echo,
            k = Pad.touch ? 'Echo' : Pad.key('echo', 'U');
        const trait = Duel.echoTrait(e.element);
        const state = e.reacted
            ? 'linked'
            : e.mark
              ? 'marked'
              : e.ghost
                ? 'playing'
                : e.spent
                  ? 'used'
                  : e.ready
                    ? opportunity(duel)
                    : '';
        const read = $('#echoRead');
        const guard = duel.fighters[1].parry || duel.fighters[1].intent || duel.fighters[1].invincible;
        const key = [state, k, e.record.join(), e.cursor, !!guard].join('/');
        if (read.dataset.frame === key) return;
        read.dataset.frame = key;
        read.dataset.state = state;
        textAt('echoName', trait.name);
        textAt(
            'echoCall',
            {
                linked: 'Linked',
                marked: guard ? 'Marked' : 'Strike!',
                playing: 'Live',
                used: 'Spent',
                armed: Pad.touch ? 'Tap Echo' : 'Echo · ' + k,
                wait: 'Wait',
                open: Pad.touch ? 'Echo now!' : 'Now · ' + k,
            }[state] || 'Echo · 40'
        );
        read.querySelectorAll('i').forEach((node, i) => {
            const move = e.record[i];
            const finisher = e.signature && i === e.record.length - 1;
            node.textContent = finisher
                ? e.signature === 'Viper'
                    ? 'AC'
                    : 'GS'
                : move
                  ? Pad.touch
                      ? move === 'jab' ? 'Jab' : 'Heavy'
                      : Pad.key(move, move === 'jab' ? 'J' : 'K')
                  : '·';
            node.className = !move ? '' : e.spent && i < e.cursor ? 'played' : finisher ? e.signature : move;
        });
    }
    function hint(duel, first) {
        const e = duel.echo,
            [fighter, foe] = duel.fighters;
        if (e.mark) {
            if (foe.intent || foe.parry || foe.invincible)
                return 'Marked! Wait out their counter, then strike.';
            if (foe.state === 'guard') return 'Marked! Break their guard with Heavy.';
            const paired = boost(fighter.creature, e.element);
            return (
                'Marked! ' +
                (paired ? paired + ' boosts ' : 'Hit now for ') +
                Duel.echoTrait(e.element).name +
                '!'
            );
        }
        if (e.warning) return 'Your ' + e.warning.name + ' · Keep them in the cyan lane!';
        const call = Pad.touch ? 'Tap Echo' : 'Echo (' + Pad.key('echo', 'U') + ')';
        if (e.ready && e.signature)
            return Echo.signatures[e.signature].name + ' ready · ' + call + ' after a stagger.';
        if (e.ghost && !e.reacted) {
            if (foe.state === 'guard') return 'Guarded! Break through with Heavy.';
            return 'Watch for the mark. Strike with your Echo!';
        }
        if (!first || !e.ready || fighter.meter === 100) return '';
        if (opportunity(duel) === 'open')
            return 'Staggered! ' + call + ' now, then hit the mark.';
        return 'Save Echo for a stagger. Parry or land a heavy first.';
    }
    function relaySummary(r) {
        if (r.relay !== 4) return '';
        return (
            '<div class="full-relay">' +
            icon('echo') +
            ' Full relay · All four reactions · +250 in prizes</div>'
        );
    }
    function reward(d, r) {
        const recap = d.recap ? '<small class="echo-recap">' + esc(d.recap) + '</small>' : '';
        if (!d.reaction) return recap;
        const clip = r.recordings.find((t) => t.id === d.enemy.id);
        const taken = r.borrowed === d.enemy.id;
        const trait = Duel.echoTrait(d.enemy.parts.Head.element);
        const equip =
            r.wins < 5 && r.echoes.some((c) => c.id === d.enemy.id)
                ? btn(
                      'borrow',
                      (taken ? '✓ Equipped ' : 'Equip ') + esc(d.enemy.name) + ' · ' + trait.name,
                      'quick-donor',
                      'aria-pressed="' + taken + '"'
                  )
                : '';
        return (
            (d.bonus === 100 ? relaySummary({ relay: r.relay.length }) : '') +
            `<div class="echo-reward">${icon('echo')} <b class="${d.reaction}">Echo linked · ${Duel.echoTrait(d.reaction).name}</b> · Relay ${r.relay.length}/4${d.bonus ? ' (+' + d.bonus + ')' : ''}${r.wins < 5 ? ' · ' + (clip ? (clip.signature ? 'Stole ' + esc(d.enemy.name) + '’s finisher' : 'Saved ' + esc(d.enemy.name) + '’s sequence') + ' · ' + phrase(clip) : 'Borrow ' + esc(d.enemy.name) + ' for this run') : ''}${equip}</div>${recap}`
        );
    }
    return { link, choose, panel, update, hint, reward, relaySummary, opportunity };
})();
