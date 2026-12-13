(function(root) {
    function copySelection(stateIds, nfa, nfaview) {
        if (!stateIds || !stateIds.length || !nfa || !nfaview) {
            return null;
        }

        var selectedSet = {};
        var states = [];
        for (var i = 0; i < stateIds.length; ++i) {
            var id = stateIds[i];
            if (!nfa.states[id] || selectedSet[id]) {
                continue;
            }
            selectedSet[id] = true;
            var pos = (nfaview.states[id] && nfaview.states[id].position) || { x: 0, y: 0 };
            states.push({
                id: id,
                position: { x: pos.x, y: pos.y },
                accepting: Boolean(nfa.accept && nfa.accept[id]),
                name: (nfaview.stateName && nfaview.stateName[id]) || id
            });
        }

        if (states.length === 0) {
            return null;
        }

        var transitions = [];
        for (var j = 0; j < states.length; ++j) {
            var from = states[j].id;
            var bySymbol = nfa.transitions[from] || {};
            for (var via in bySymbol) {
                if (!Object.prototype.hasOwnProperty.call(bySymbol, via)) {
                    continue;
                }
                var targets = bySymbol[via] || {};
                for (var to in targets) {
                    if (Object.prototype.hasOwnProperty.call(targets, to) && selectedSet[to]) {
                        transitions.push({ from: from, via: via, to: to });
                    }
                }
            }
        }

        return { states: states, transitions: transitions };
    }

    function pasteClipboard(clipboard, nfa, nfaview, offset, VectorCtor) {
        if (!clipboard || !clipboard.states || clipboard.states.length === 0) {
            return [];
        }

        var dx = offset && typeof offset.x === 'number' ? offset.x : 40;
        var dy = offset && typeof offset.y === 'number' ? offset.y : 40;
        var Vec = VectorCtor || (typeof Vector !== 'undefined' ? Vector : function(x, y) {
            this.x = x;
            this.y = y;
        });

        var idMap = {};
        var pastedIds = [];

        for (var i = 0; i < clipboard.states.length; ++i) {
            var src = clipboard.states[i];
            var newId = 'q_' + nfa.nextNumState;
            while (nfa.states[newId]) {
                ++nfa.nextNumState;
                newId = 'q_' + nfa.nextNumState;
            }
            idMap[src.id] = newId;
            nfa.addState(newId);

            if (nfaview.states[newId]) {
                nfaview.states[newId].position = new Vec(
                    src.position.x + dx,
                    src.position.y + dy
                );
            }
            if (src.accepting) {
                nfa.addAcceptingState(newId);
            }
            if (nfaview.stateName && src.name && src.name !== src.id) {
                nfaview.stateName[newId] = src.name;
            }
            pastedIds.push(newId);
        }

        var transitions = clipboard.transitions || [];
        for (var j = 0; j < transitions.length; ++j) {
            var t = transitions[j];
            var newFrom = idMap[t.from];
            var newTo = idMap[t.to];
            if (newFrom && newTo) {
                nfa.addTransition(newFrom, t.via, newTo);
            }
        }

        return pastedIds;
    }

    var api = {
        copySelection: copySelection,
        pasteClipboard: pasteClipboard
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
    if (root) {
        root.AutomataClipboard = api;
    }
})(typeof window !== 'undefined' ? window : globalThis);
