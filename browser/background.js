chrome.action.onClicked.addListener(async tab=>{
 if(!tab.id)return;
 try{
  await chrome.scripting.executeScript({target:{tabId:tab.id},world:'MAIN',files:['adapter.js']});
  await chrome.scripting.executeScript({target:{tabId:tab.id},files:['vendor/typescript.js','engine.js','panel.js']});
 }catch(e){console.warn('CodeClarity cannot open on this page:',e);}
});
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
 if(sender.id!==chrome.runtime.id||!sender.tab?.id||!['read','apply','select'].includes(message?.command))return;
 const tabId=sender.tab.id;
 chrome.scripting.executeScript({target:{tabId,frameIds:[sender.frameId||0]},world:'MAIN',func:(command,args)=>window.__codeClarityAdapter?.(command,args),args:[message.command,message.args||{}]})
 .then(results=>reply(results[0]?.result||{error:'Editor adapter unavailable.'})).catch(e=>reply({error:e.message}));return true;
});
