# from scratch

just seeing what i'd code a new app like from scratch in 2026

main.js
- things nobody wants to build but everyone expects to exist
  - a secure database
  - a secure runtime

app.js
- loads a file line by line and executes each in an isolated js vm

self.js
- sample js file to teach how javascript executes line by line from scratch

## dev notes

this repository is a polyglot and can be run by node or deno

node
```
node app.js self.js
```

deno
```
deno app.js self.js
```

## sanity

input:
```
undefined;
null;
false;
0;
1;
true;
"hello world";
2+3*4-5/1;
[2,2].join('+');
throw;
let x = 1;x;
const y = 2;y;
(function math(x, y) { return x * y + x * y})(2, 3)
```

output:
```
{ error: null, data: undefined }
{ error: null, data: null }
{ error: null, data: false }
{ error: null, data: 0 }
{ error: null, data: 1 }
{ error: null, data: true }
{ error: null, data: 'hello world' }
{ error: null, data: 9 }
{ error: null, data: '2+2' }
{
  error: {
    name: 'SyntaxError',
    message: "unexpected token in expression: ';'",
    stack: '    at eval.js:1:6\n',
    fileName: 'eval.js',
    lineNumber: 1
  },
  data: null
}
{ error: null, data: 1 }
{ error: null, data: 2 }
{ error: null, data: 12 }
```
