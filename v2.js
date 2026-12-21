(() => {
  'use strict';
  // Prompt handoff only. No API credentials, account integration, or inference calls.
  const PROVIDERS=[
    {name:'Claude',letter:'A',url:'https://claude.ai/',prefill:'https://claude.ai/new',param:'q'},
    {name:'ChatGPT',letter:'C',url:'https://chatgpt.com/',prefill:'https://chatgpt.com/',param:'prompt'},
    {name:'Gemini',letter:'G',url:'https://gemini.google.com/'},
    {name:'Copilot',letter:'M',url:'https://copilot.microsoft.com/'},
    {name:'Perplexity',letter:'P',url:'https://www.perplexity.ai/'},
    {name:'Grok',letter:'G',url:'https://grok.com/'},
    {name:'DeepSeek',letter:'D',url:'https://chat.deepseek.com/'}
  ];
  // Remove obsolete authorization state from earlier beta builds.
  try{sessionStorage.removeItem('pa-v2-pkce')}catch{}
  function make(tag,attrs={},...children){
    const n=document.createElement(tag);
    for(const[k,v]of Object.entries(attrs)){
      if(k==='class')n.className=v;
      else if(k==='text')n.textContent=v;
      else if(k==='onclick')n.addEventListener('click',v);
      else n.setAttribute(k,v);
    }
    n.append(...children);return n;
  }
  async function copy(text){
    if(!text.trim())return false;
    try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(text);return true;}}catch{}
    const t=make('textarea',{'aria-hidden':'true',tabindex:'-1'});
    t.value=text;t.style.position='fixed';t.style.opacity='0';
    document.body.append(t);t.select();let ok=false;
    try{ok=document.execCommand('copy')}catch{}finally{t.remove()}
    return ok;
  }
  function transferUrl(provider,prompt,allowPrefill){
    if(!allowPrefill||!prompt.trim()||!provider.prefill)return {url:provider.url,prefill:false};
    const url=new URL(provider.prefill);
    url.searchParams.set(provider.param,prompt);
    // Long encoded URLs are unreliable on mobile; clipboard transfer has no URL length limit.
    if(url.href.length>7500)return {url:provider.url,prefill:false,long:true};
    return {url:url.href,prefill:true};
  }
  window.renderAIExecutionPanel=function(promptInput){
    const status=make('p',{class:'run-status',role:'status','aria-live':'polite'});
    const consent=make('input',{type:'checkbox',id:'launch-prefill-consent'});
    const explanation=make('p',{class:'launch-help',role:'status','aria-live':'polite'});
    const entries=[];
    for(const provider of PROVIDERS){
      const action=make('span',{class:'launch-action'});
      const note=make('span',{class:'launch-note'});
      const link=make('a',{class:'launch-card'+(provider.prefill?' launch-featured':''),href:provider.url,target:'_blank',rel:'noopener noreferrer',onclick:event=>{
        const prompt=promptInput.value;
        if(!prompt.trim()){event.preventDefault();status.textContent='Enter or build a prompt first.';return;}
        const target=transferUrl(provider,prompt,consent.checked);
        // Keep the anchor navigation native, preserving mobile app handoff and avoiding popup blockers.
        link.setAttribute('href',target.url);
        copy(prompt).then(ok=>{
          if(target.prefill)status.textContent=ok?'Prompt copied. If '+provider.name+' does not prefill, paste it into the chat.':'If '+provider.name+' does not prefill, return here and copy the prompt manually.';
          else status.textContent=ok?'Prompt copied. Paste it into '+provider.name+' and send when ready.':'Clipboard unavailable. Return here, select and copy the prompt, then paste it into '+provider.name+'.';
        });
      }},
      make('span',{class:'launch-icon','aria-hidden':'true'},provider.letter),
      make('span',{class:'launch-text'},make('span',{class:'launch-name'},provider.name),note,action));
      entries.push({provider,link,action,note});
    }
    function refresh(){
      const prompt=promptInput.value;
      for(const entry of entries){
        const {provider,link,action,note}=entry;
        const target=transferUrl(provider,prompt,consent.checked);
        link.setAttribute('href',target.url);
        link.setAttribute('aria-label',(target.prefill?'Open '+provider.name+' with prompt':'Copy prompt and open '+provider.name));
        action.textContent=target.prefill?'Launch with prompt':'Copy & launch';
        note.textContent=provider.prefill?'Prefill available':'Paste in chat';
      }
      explanation.textContent=consent.checked
        ?(!prompt.trim()?'Enter a prompt first.':entries.some(e=>transferUrl(e.provider,prompt,true).long)?'Prompt too long to prefill. Use Copy & launch.':'')
        :'';
    }
    consent.addEventListener('change',refresh);
    promptInput.addEventListener('input',refresh);
    const panel=make('section',{class:'execution-panel','aria-label':'Launch your AI tool'},
      make('div',{class:'run-heading'},make('h2',{},'Choose your AI tool')),
      make('p',{class:'hint'},'Use your existing AI account.'),
      make('div',{class:'prefill-box'},
        make('label',{class:'prefill-consent',for:'launch-prefill-consent'},consent,make('span',{},'Prefill Claude and ChatGPT (optional). Prompt may appear in link or browser history. Avoid confidential text.')),
        explanation),
      make('div',{class:'launch-grid'},...entries.map(e=>e.link)),
      status,
      make('p',{class:'launch-help'},'If launch fails, use Copy prompt below and paste it into your AI tool.'));
    refresh();return panel;
  };
})();
