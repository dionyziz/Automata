const assert = require('node:assert/strict');
const { describe, it } = require('node:test');
const { copySelection, pasteClipboard } = require('../site/js/clipboard.js');

function createMockNFA() {
    const nfa = {
        alphabet: { 'ε': true, a: true, b: true },
        states: {},
        transitions: {},
        accept: {},
        nextNumState: 1,
        addState(id) {
            this.states[id] = true;
            this.transitions[id] = { 'ε': {}, a: {}, b: {}, '$$': {} };
            ++this.nextNumState;
            nfaview.states[id] = { position: { x: 0, y: 0 } };
            nfaview.stateName[id] = id;
        },
        addAcceptingState(id) {
            this.accept[id] = true;
        },
        addTransition(from, via, to) {
            if (!this.transitions[from][via]) {
                this.transitions[from][via] = {};
            }
            this.transitions[from][via][to] = to;
            return true;
        }
    };
    const nfaview = {
        states: {},
        stateName: {}
    };
    return { nfa, nfaview };
}

describe('AutomataClipboard copy/paste', () => {
    it('copies selected states and only internal transitions, then pastes with preserved topology', () => {
        const { nfa, nfaview } = createMockNFA();
        nfa.addState('s');
        nfa.addState('q_1');
        nfa.addState('q_2');
        nfa.addState('q_outside');

        nfaview.states.q_1.position = { x: 100, y: 120 };
        nfaview.states.q_2.position = { x: 220, y: 120 };
        nfaview.stateName.q_1 = 'alpha';
        nfa.addAcceptingState('q_2');

        // Internal transitions among selected nodes (including self-loop)
        nfa.addTransition('q_1', 'a', 'q_2');
        nfa.addTransition('q_2', 'b', 'q_2');
        // External transition that should NOT be copied
        nfa.addTransition('q_2', 'a', 'q_outside');

        const clip = copySelection(['q_1', 'q_2'], nfa, nfaview);
        assert.equal(clip.states.length, 2);
        assert.equal(clip.transitions.length, 2);

        const pasted = pasteClipboard(clip, nfa, nfaview, { x: 40, y: 40 });
        assert.equal(pasted.length, 2);

        const [p1, p2] = pasted;
        assert.notEqual(p1, 'q_1');
        assert.notEqual(p2, 'q_2');

        // Positions shifted by offset
        assert.equal(nfaview.states[p1].position.x, 140);
        assert.equal(nfaview.states[p1].position.y, 160);
        assert.equal(nfaview.states[p2].position.x, 260);
        assert.equal(nfaview.states[p2].position.y, 160);

        // Custom name & accepting state preserved
        assert.equal(nfaview.stateName[p1], 'alpha');
        assert.equal(Boolean(nfa.accept[p1]), false);
        assert.equal(Boolean(nfa.accept[p2]), true);

        // Topology preserved between pasted nodes, external edge excluded
        assert.equal(nfa.transitions[p1].a[p2], p2);
        assert.equal(nfa.transitions[p2].b[p2], p2);
        assert.equal(nfa.transitions[p2].a.q_outside, undefined);
    });

    it('returns null when copying empty selection and [] when pasting empty clipboard', () => {
        const { nfa, nfaview } = createMockNFA();
        assert.equal(copySelection([], nfa, nfaview), null);
        assert.deepEqual(pasteClipboard(null, nfa, nfaview), []);
    });
});
