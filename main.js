import { getQuickJS } from "quickjs-emscripten"

let QuickJS = null;
const queue = [];
const subscribers = {}

function subscribe(callback) {
  Object.keys(subscribers)
    .map(key => subscribers[key](callback))
}

const store = createStore({}, subscribe)

export default async function main(app) {
  const success = await new Promise((resolve, reject) => {
    const timeout = setTimeout(reject, 30 * 1000)
    function check() {
      setTimeout(() => {
        if(QuickJS) {
          clearTimeout(timeout)
          resolve(true)
        } else {
          check()
        }
      }, 100)
    }

    check()
  })

  if(success) {
    app(store, QuickJS)
  }
}

getQuickJS().then(instance => {
  QuickJS = instance;
  queue.forEach(fn => fn());
  queue.length = 0;
});

function secureEval(query, variables, options = {}) {
  const { 
    bypassSecurity=false,
    saneWasher = (x) => x
  } = options

  if(bypassSecurity) {
    try {
      // Create a function with parameters matching your variables
      const paramNames = Object.keys(variables);
      const paramValues = Object.values(variables);

      // Build a function that evaluates the query
      const fn = new Function(...paramNames, `return (${query})`);

      // Execute with the variables as arguments
      const result = fn(...paramValues);
      const washedResult = saneWasher(result);

      return {
        error: null,
        data: washedResult
      };
    } catch (error) {
      return {
        error: error.message,
        data: null
      };
    }
  }

  let res
  const vm = QuickJS.newContext()

  for (const [key, value] of Object.entries(variables)) {
    const handle = vm.newString(value)
    vm.setProp(vm.global, key, handle)
    handle.dispose()
  }

  //console.log('seval: ', query, variables)
  const evaluation = vm.evalCode(query)
  if(evaluation.error) {
    res = {
      error: vm.dump(
        evaluation.error
      ),
      data: null
    }
    evaluation.error.dispose()
  } else {
    res = {
      error: null,
      data: saneWasher(
        vm.dump(
          evaluation.value
        )
      )
    }
    evaluation.value.dispose()
  }

  vm.dispose()

  return res
}

function sandbox({ mergeHandler, parameters, bypassSecurity=false }) {
  const mergeHandlerStr = mergeHandler.toString();
  const paramsStr = JSON.stringify(parameters);

  const result = secureEval(`
    // Build a self-contained function with params baked in
    '(' + ${JSON.stringify(mergeHandlerStr)} + ')' +
      '.apply(null, ' + paramStr + ')';
  `, {
    paramStr: paramsStr,
  }, {
    bypassSecurity
  });

  if (result.error) {
    console.error('Failed to create merge function:', result.error);
    console.error('Handler:', mergeHandlerStr);
    console.error('Params:', parameters);
    return false;
  }

  //console.log('Generated merge function:', result.data);
  return result.data;
}

function createStore(initialState = {}, broadcast = () => null) {
  let state = {
    ...initialState
  };

  return {
    set: function(elf, knowledge, nuance, options={ bypassSecurity: false }) {
      if (!QuickJS) {
        if (typeof nuance === 'function') {
          // Local call: apply once now, never re-queue
          state = { ...state, [elf]: nuance(state[elf] || {}, knowledge) }
          broadcast(elf)
        } else {
          // Network merge needs sandboxing: defer until QuickJS ready
          queue.push(() => this.set(elf, knowledge, nuance, options));
        }
        return;
      }

      let mergeStr;

      if (typeof nuance === 'function') {
        // Local function, already safe
        mergeStr = nuance.toString();
      } else if (typeof nuance === 'string') {
        // String from network, use as-is (will be evaluated in sandbox)
        mergeStr = nuance;
      } else {
        // Object from network, sandbox it first
        const sandboxed = sandbox(nuance);
        if (!sandboxed) {
          console.error('Failed to sandbox merge function');
          return;
        }
        mergeStr = sandboxed;
      }

      const wisdom = secureEval(`
        const localState = JSON.parse(stateStr);
        const knowledge = JSON.parse(knowledgeStr);

        const merge = (0, ${mergeStr});

        const debug = {
          localState,
          knowledge,
        };

        const output = merge(localState || {}, knowledge);

        JSON.stringify({
          debug,
          output
        });
      `, {
        stateStr: JSON.stringify(state[elf] || {}),
        knowledgeStr: JSON.stringify(knowledge),
      }, {
        bypassSecurity: options.bypassSecurity
      });

      if (wisdom.error) {
        throw new Error(`Sandboxed execution failed: ${JSON.stringify(wisdom.error)}`);
      } else {
        state = {
          ...state,
          [elf]: JSON.parse(wisdom.data).output
        };

        broadcast(elf);
      }
    },

    get: function(elf) {
      return state[elf];
    }
  }
}
