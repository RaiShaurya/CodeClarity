const assert=require('node:assert/strict');
const engine=require('../shared/engine.js')(require('../browser/vendor/typescript.js'));
let n=0;
function test(label,fn){fn();n++;console.log('PASS',label);}
const issues=(s,l)=>engine.analyse(s,l);
const fixAll=(s,l)=>{for(let k=0;k<20;k++){const i=issues(s,l).find(i=>i.fix);if(!i)return s;s=engine.apply(s,i);}throw Error('Fix loop');};
test('JS assignment and console typo',()=>{let s='let x=1;\nif (x = 2) {cosnole.log(x);}';assert.equal(issues(s,'js').length,2);assert.equal(fixAll(s,'js'),'let x=1;\nif (x === 2) {console.log(x);}');});
test('JS syntax and reparsed delimiter fix',()=>{let s='if (x > 2 { console.log(x); }';assert.ok(issues(s,'javascript').some(i=>i.severity==='error'));assert.equal(fixAll(s,'javascript'),'if (x > 2 ){ console.log(x); }');assert.equal(issues(fixAll(s,'javascript'),'javascript').length,0);});
test('JS strings and comments are ignored by typo rules',()=>assert.equal(issues('// cosnole.log(x)\nconst s="foo.lenght";','javascript').length,0));
test('TypeScript declarations parse',()=>assert.equal(issues('let x: number = 3;','typescript').length,0));
test('Python colon and print typo',()=>assert.equal(fixAll('if x == 3\n    pritn(x)','python'),'if x == 3:\n    print(x)'));
test('Python condition assignment',()=>assert.equal(fixAll('if x = 3:\n    print(x)','python'),'if x == 3:\n    print(x)'));
test('Python comment preserved',()=>assert.equal(fixAll('if x > 3  # check\n    print(x)','python'),'if x > 3:  # check\n    print(x)'));
test('Python multiline strings ignored',()=>assert.equal(issues('s = """\nif x > 3\n"""','python').length,0));
test('C++ fixes',()=>assert.equal(fixAll('#include <iostrem>\nint x = 5\nstd::cout << x\nreturn 0','cpp'),'#include <iostream>\nint x = 5;\nstd::cout << x;\nreturn 0;'));
test('C++ CRLF and comments preserved',()=>assert.equal(fixAll('int x = 5 // hi\r\nreturn 0;','cpp'),'int x = 5; // hi\r\nreturn 0;'));
test('C++ valid statements and multiline comments',()=>assert.equal(issues('/*\nreturn 0\n*/\nreturn 0;','cpp').length,0));
test('Unknown languages ignored',()=>assert.equal(issues('nonsense','ruby').length,0));
console.log(`${n} tests passed.`);
