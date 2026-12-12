(()=>{
 if(window.__codeClarityAdapter)return;
 let active=null,seq=0; const ids=new WeakMap();
 const idFor=o=>{if(!ids.has(o))ids.set(o,`editor-${++seq}`);return ids.get(o);};
 function editorFor(el){
  if(!el||el.closest?.('#codeclarity-host'))return null;
  const m=el.closest?.('.monaco-editor');
  if(m){const monaco=window.monaco;const ed=monaco?.editor?.getEditors?.().find(e=>e.getDomNode?.()===m||e.getDomNode?.()?.contains(el));if(ed){const model=ed.getModel();if(model)return {obj:model,type:'Monaco',get:()=>model.getValue(),lang:()=>model.getLanguageId(),set:(start,end,text)=>{const a=model.getPositionAt(start),b=model.getPositionAt(end);ed.pushUndoStop();ed.executeEdits('codeclarity',[{range:{startLineNumber:a.lineNumber,startColumn:a.column,endLineNumber:b.lineNumber,endColumn:b.column},text,forceMoveMarkers:true}]);ed.pushUndoStop();},select:(s,e)=>{const a=model.getPositionAt(s),b=model.getPositionAt(e);ed.setSelection({startLineNumber:a.lineNumber,startColumn:a.column,endLineNumber:b.lineNumber,endColumn:b.column});ed.revealLineInCenter(a.lineNumber);ed.focus();}};}return null;}
  const cm=el.closest?.('.CodeMirror')?.CodeMirror;
  if(cm)return {obj:cm,type:'CodeMirror 5',get:()=>cm.getValue(),lang:()=>{const mode=cm.getOption('mode');return typeof mode==='string'?mode:mode?.name;},set:(s,e,t)=>cm.replaceRange(t,cm.posFromIndex(s),cm.posFromIndex(e),'codeclarity'),select:(s,e)=>{cm.setSelection(cm.posFromIndex(s),cm.posFromIndex(e));cm.scrollIntoView(cm.posFromIndex(s));cm.focus();}};
  const aceEl=el.closest?.('.ace_editor'),ace=aceEl?.env?.editor;
  if(ace){const doc=ace.session.doc;return {obj:ace,type:'Ace',get:()=>ace.getValue(),lang:()=>ace.session.getMode()?.$id?.split('/').pop(),set:(s,e,t)=>{const a=doc.indexToPosition(s,0),b=doc.indexToPosition(e,0);ace.session.replace({start:a,end:b},t);},select:(s,e)=>ace.selection.setSelectionRange({start:doc.indexToPosition(s,0),end:doc.indexToPosition(e,0)})};}
  if(el.closest?.('.cm-editor,.ace_editor,.monaco-editor,.CodeMirror'))return null;
  if(el instanceof HTMLTextAreaElement&&!el.readOnly&&!el.disabled)return {obj:el,type:'Textarea',get:()=>el.value,lang:()=>el.dataset.language||'',set:(s,e,t)=>{el.setRangeText(t,s,e,'preserve');el.dispatchEvent(new Event('input',{bubbles:true}));},select:(s,e)=>{el.focus();el.setSelectionRange(s,e);}};
  return null;
 }
 function capture(event){const ed=editorFor(event.target);if(ed)active=ed;}
 document.addEventListener('focusin',capture,true);document.addEventListener('pointerdown',capture,true);
 active=editorFor(document.activeElement);
 function connected(ed){if(!ed)return false;if(ed.obj instanceof HTMLElement)return ed.obj.isConnected;if(ed.type==='Monaco')return !ed.obj.isDisposed?.();return true;}
 window.__codeClarityAdapter=(command,args={})=>{
  try{
   if(!connected(active))return {error:'Click a supported editor or use Paste mode.'};
   const source=active.get(),id=idFor(active.obj);
   if(command==='read')return {id,source,language:active.lang(),type:active.type};
   if(args.id!==id||args.source!==source)return {error:'Editor changed. Review the refreshed diagnosis before applying.'};
   if(!Number.isInteger(args.start)||!Number.isInteger(args.end)||args.start<0||args.end<args.start||args.end>source.length)return {error:'Invalid edit range.'};
   if(command==='select'){active.select(args.start,args.end);return {ok:true};}
   if(command==='apply'&&typeof args.text==='string'){const expected=source.slice(0,args.start)+args.text+source.slice(args.end);active.set(args.start,args.end,args.text);if(active.get()!==expected)return {error:'The editor rejected or changed the edit. Inspect the source.'};return {ok:true};}
   return {error:'Unknown action.'};
  }catch(e){return {error:String(e.message||e)};}
 };
})();
