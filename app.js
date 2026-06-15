import main from './main.js'
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const file = process.argv[2];
if (!file) {
  console.error('usage: <runtime> main.js <path>');
  process.exit(1);
}

main(app)

function sanitize(x) {
  return x
}

function app(store, sandbox) {
  const path = fileURLToPath(new URL(file, import.meta.url));

  readFile(path, 'utf8')
    .then(file => {
      file
        .split('\n')
        .map(line => line ? javascript(sandbox, line) : '')
    })
}

function javascript(sandbox, code, variables) {
  let res
  const vm = sandbox.newContext()

  if(variables) {
    for (const [key, value] of Object.entries(variables)) {
      const handle = vm.newString(value)
      vm.setProp(vm.global, key, handle)
      handle.dispose()
    }
  }

  const evaluation = vm.evalCode(code)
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
      data: sanitize(
        vm.dump(
          evaluation.value
        )
      )
    }
    evaluation.value.dispose()
  }

  vm.dispose()

  console.log(res)
  return res
}
