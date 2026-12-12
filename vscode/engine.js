/* CodeClarity: local, deterministic diagnostics. No code execution. */
(function(root, factory){if(typeof module==='object'&&module.exports)module.exports=factory;else root.CodeClarity=factory(root.ts);})(globalThis,function(ts){
'use strict';
const languages=['javascript','typescript','python','cpp'];
const normalise = s => ({js:'javascript',ts:'typescript',py:'python',c:'cpp','c++':'cpp',cc:'cpp'}[String(s||'').toLowerCase()]||String(s||'').toLowerCase());
function analyse(source,language='javascript'){
  language=normalise(language); source=String(source||''); const issues=[]; if(!languages.includes(language))return issues;
  function add(start,end,title,explanation,fix,severity='error',replacementLabel){
    if(start<0||end<start||end>source.length)return;
    const before=source.slice(0,start), line=before.split('\n').length, column=start-before.lastIndexOf('\n');
    if(issues.some(x=>x.start===start&&x.title===title))return;
    issues.push({id:`${start}:${end}:${title}`,start,end,line,column,title,explanation,severity,fix:typeof fix==='string'?{start,end,text:fix,label:replacementLabel||'Apply fix'}:null});
  }
  if((language==='javascript'||language==='typescript')&&ts){
    const sf=ts.createSourceFile(language==='typescript'?'snippet.ts':'snippet.js',source,ts.ScriptTarget.Latest,true,language==='typescript'?ts.ScriptKind.TS:ts.ScriptKind.JS);
    for(const d of sf.parseDiagnostics||[]){
      const start=d.start??0,end=Math.min(source.length,start+(d.length||0)); const message=ts.flattenDiagnosticMessageText(d.messageText,' ');
      let explanation='The parser cannot read this part as valid '+(language==='typescript'?'TypeScript':'JavaScript')+'. Check the highlighted position and the statement immediately before it.';
      if(d.code===1005)explanation='The parser expected a token that is missing or misplaced. Check matching parentheses, braces, commas and the preceding expression.';
      if(d.code===1002)explanation='A string must end with the same quote that opened it. Add the closing quote or escape an interior quote.';
      if(d.code===1109)explanation='An expression needs a value here, such as a variable, literal or function call. Check for an incomplete operator or assignment.';
      // Offer an insertion only if a specific missing delimiter is expected and reparsing improves the result.
      let insertion=null;
      const expected=/^'([)\]};,])' expected\.$/.exec(message);
      if(d.code===1005&&expected){
        const token=expected[1];
        const candidate=source.slice(0,start)+token+source.slice(start);
        const reparsed=ts.createSourceFile(sf.fileName,candidate,ts.ScriptTarget.Latest,true,sf.scriptKind);
        if(reparsed.parseDiagnostics.length<sf.parseDiagnostics.length)insertion=token;
      }
      add(start,insertion===null?end:start,message,explanation,insertion,insertion===null?'error':'error',insertion===null?undefined:'Insert '+insertion);
    }
    const typos={cosnole:'console',consol:'console',cosole:'console'};
    function walk(node){
      if(ts.isPropertyAccessExpression(node)){
        const expr=node.expression, name=node.name;
        if(ts.isIdentifier(expr)&&typos[expr.text]&&name.text==='log')add(expr.getStart(sf),expr.end,'Possible console typo','The standard logging object is console. A misspelled name may cause a ReferenceError.',typos[expr.text],'warning');
        if(ts.isIdentifier(expr)&&expr.text==='console'&&['lgo','lg','loog'].includes(name.text))add(name.getStart(sf),name.end,'Possible console.log typo','console.log prints values for debugging. The misspelled method may not exist.','log','warning');
        if(name.text==='lenght')add(name.getStart(sf),name.end,'Possible length typo','Arrays and strings use the property length. A misspelled property can return undefined.','length','warning');
      }
      if(ts.isIfStatement(node)||ts.isWhileStatement(node)||ts.isDoStatement(node)){
        const e=node.expression; if(ts.isBinaryExpression(e)&&e.operatorToken.kind===ts.SyntaxKind.EqualsToken){const op=e.operatorToken;add(op.getStart(sf),op.end,'Assignment inside a condition','A single = changes the variable instead of comparing values. If you meant a comparison, === checks value and type without changing the variable. Assignment can also be intentional.','===','warning','Replace with ===');}
      }
      ts.forEachChild(node,walk);
    }
    walk(sf);
  }
  if(language==='python'||language==='cpp'){
    let offset=0, inBlock=false, triple=null;
    for(const raw of source.split('\n')){
      const line=raw.replace(/\r$/,''); const trimmed=line.trim();
      // Skip multi-line strings/comments conservatively rather than proposing edits inside them.
      if(language==='python'){
        const triples=line.match(/'''|"""/g)||[];
        if(triple){if(triples.includes(triple))triple=null;offset+=raw.length+1;continue;}
        if(triples.length){if(triples.length%2)triple=triples[0];offset+=raw.length+1;continue;}
      }else{
        if(inBlock){if(line.includes('*/'))inBlock=false;offset+=raw.length+1;continue;}
        if(line.includes('/*')){if(!line.includes('*/'))inBlock=true;offset+=raw.length+1;continue;}
      }
      if(!trimmed||trimmed.startsWith(language==='python'?'#':'//')){offset+=raw.length+1;continue;}
      // Strip inline comments only outside quoted literals; preserve original indices.
      let quote=null,escaped=false,cut=line.length;
      for(let i=0;i<line.length;i++){const c=line[i];if(quote){if(escaped){escaped=false;continue;}if(c==='\\'){escaped=true;continue;}if(c===quote)quote=null;continue;}if(c==='"'||c==="'"){quote=c;continue;}if((language==='python'&&c==='#')||(language==='cpp'&&c==='/'&&line[i+1]==='/')){cut=i;break;}}
      const code=line.slice(0,cut).trimEnd(), end=offset+code.length;
      if(language==='python'){
        const header=/^\s*(?:(?:async\s+)?(?:def|for|with)\s+.+|(?:if|elif|while|class|match|case|except)\s+.+|else|try|finally|except)$/;
        if(header.test(code)&&!quote&&!/[\\([{,:+\-*/=]$/.test(code)&&!code.includes(':')&&!code.includes(';')){
          // Only simple one-line headers, not incomplete multiline expressions.
          let balance=0;for(const c of code){if('([{'.includes(c))balance++;if(')]}'.includes(c))balance--;}
          if(balance===0)add(end,end,'Missing colon after block header','Python starts an indented block with a colon (:). The next statement must be indented.',':');
        }
        const typo=/^\s*(pritn|prnit|pirnt)\s*\(/.exec(code);if(typo){const s=offset+typo.index+typo[0].indexOf(typo[1]);add(s,s+typo[1].length,'Possible print typo','The built-in print() function displays values. A misspelled name can cause NameError.','print','warning');}
        const assignment=/^\s*(?:if|elif|while)\s+[A-Za-z_]\w*\s*(=)(?!=)\s*[^=]+:\s*$/.exec(code);if(assignment){const s=offset+code.indexOf('=');add(s,s+1,'Assignment in condition','Python uses == to compare values. A bare = assigns a value and is invalid in this condition.','==');}
      }else{
        const inc=/^\s*#\s*include\s*<(iostrem|iosteam|stirng|vectro)>\s*$/.exec(code);if(inc){const s=offset+code.indexOf(inc[1]);add(s,s+inc[1].length,'Possible misspelled header','The standard library header must match its exact name or the preprocessor may not find it.',{iostrem:'iostream',iosteam:'iostream',stirng:'string',vectro:'vector'}[inc[1]],'warning');}
        if(!quote&&!/[;{}\\,:+\-*/<>=]$/.test(code)&&!code.includes(';')&&/^\s*(?:(?:std::)?(?:cout|cerr)\s*<<\s*.+|return\s+(?:-?\d+|[A-Za-z_]\w*)|(?:int|double|float|bool|char|long|auto|(?:std::)?string)\s+[A-Za-z_]\w*\s*=\s*(?:-?\d+(?:\.\d+)?|true|false|[A-Za-z_]\w*|"[^"\n]*"))$/.test(code)){
          let balance=0;for(const c of code){if('([{'.includes(c))balance++;if(')]}'.includes(c))balance--;}
          if(balance===0)add(end,end,'Possible missing semicolon','C++ normally ends a declaration, output statement or return statement with a semicolon. Check that this is not a continued expression.',';','warning');
        }
      }
      offset+=raw.length+1;
    }
  }
  return issues.sort((a,b)=>a.start-b.start||a.title.localeCompare(b.title)).slice(0,100);
}
function apply(source,issue){if(!issue||!issue.fix)throw Error('No suggested fix');const {start,end,text}=issue.fix;if(start<0||end<start||end>source.length)throw Error('Invalid edit');return source.slice(0,start)+text+source.slice(end);}
return {analyse,apply,normalise,languages};
});
