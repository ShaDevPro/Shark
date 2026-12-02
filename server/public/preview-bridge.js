function serializeScriptValue(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function buildLocalTextFiles(files) {
  const result = Object.create(null);
  for (const [filePath, content] of Object.entries(files || {})) {
    if (!/\.(?:json|csv|txt|xml|md)$/i.test(filePath) || typeof content !== 'string' || content.startsWith('data:')) continue;
    result[filePath] = content;
    if (filePath.startsWith('public/')) result[filePath.slice('public/'.length)] = content;
  }
  return result;
}

export function addPreviewBridge(html, files = {}, previewToken = '', blankMessage = 'L’aperçu est resté vide après le chargement.') {
  const localFiles = serializeScriptValue(buildLocalTextFiles(files));
  const token = serializeScriptValue(String(previewToken || ''));
  const message = serializeScriptValue(String(blankMessage || ''));
  const bridge = `<script>
    (function(){
      var localFiles=${localFiles};
      var previewToken=${token};
      var warnings=[];
      var active=false,marked=null;
      window.__sharkPreviewWarnings=warnings;
      function send(message){window.parent.postMessage(Object.assign({previewToken:previewToken},message),'*');}
      function addWarning(message){
        var value=String(message||'Erreur d’exécution').replace(/\\s+/g,' ').trim().slice(0,420);
        if(value&&!warnings.includes(value)&&warnings.length<8)warnings.push(value);
      }
      window.addEventListener('error',function(event){
        if(event.target&&event.target!==window){
          var target=event.target;
          addWarning((target.tagName==='SCRIPT'?'Script':'Ressource')+' indisponible'+(target.src||target.href?' : '+(target.src||target.href):''));
        }else if(event.message)addWarning(event.message+(event.filename?' ('+event.filename.split('/').pop()+')':''));
      },true);
      window.addEventListener('unhandledrejection',function(event){
        var reason=event.reason||'Promesse rejetée sans gestion';
        addWarning(reason.message||reason);
      });
      function localFileFor(raw){
        try{
          var base=new URL(document.baseURI),url=new URL(raw,base);
          if(url.origin!==base.origin||/^\\/api(?:\\/|$)/i.test(url.pathname))return null;
          var basePath=base.pathname.replace(/\\/?$/,'/');
          var path=url.pathname.startsWith(basePath)?url.pathname.slice(basePath.length):url.pathname.replace(/^\\//,'');
          path=decodeURIComponent(path).replace(/\\\\/g,'/').replace(/^\\.\\//,'');
          var parts=[];
          path.split('/').forEach(function(part){if(!part||part==='.')return;if(part==='..')parts.pop();else parts.push(part);});
          var key=parts.join('/');
          if(Object.prototype.hasOwnProperty.call(localFiles,key))return {key:key,value:localFiles[key]};
          if(!key.startsWith('public/')&&Object.prototype.hasOwnProperty.call(localFiles,'public/'+key))return {key:'public/'+key,value:localFiles['public/'+key]};
        }catch(error){}
        return null;
      }
      var nativeFetch=window.fetch;
      window.fetch=function(input,init){
        var raw=typeof input==='string'?input:(input&&input.url)||'';
        var local=localFileFor(raw);
        if(local){
          var type=/\\.json$/i.test(local.key)?'application/json':/\\.xml$/i.test(local.key)?'application/xml':/\\.csv$/i.test(local.key)?'text/csv':'text/plain';
          return Promise.resolve(new Response(local.value,{status:200,headers:{'Content-Type':type+'; charset=utf-8'}}));
        }
        return nativeFetch.apply(this,arguments).then(function(response){
          if(response.status>=500)addWarning('La requête a échoué (HTTP '+response.status+').');
          return response;
        },function(error){addWarning(error&&error.message||'Requête réseau impossible');throw error;});
      };
      function clear(){if(marked){marked.style.outline='';marked.style.outlineOffset='';marked=null;}}
      window.addEventListener('message',function(event){
        if(event.source!==window.parent)return;
        var data=event.data||{};
        if(data.previewToken!==previewToken)return;
        if(data.type==='shark-select-mode'){
          active=Boolean(data.enabled);
          document.documentElement.style.cursor=active?'crosshair':'';
          if(!active)clear();
        }
      });
      document.addEventListener('mouseover',function(event){
        if(!active)return;
        var element=event.target;
        if(!element||!element.style)return;
        if(marked&&marked!==element){marked.style.outline='';marked.style.outlineOffset='';}
        marked=element;
        element.style.outline='2px solid #6366f1';
        element.style.outlineOffset='2px';
      },true);
      document.addEventListener('click',function(event){
        if(!active)return;
        event.preventDefault();
        event.stopImmediatePropagation();
        var element=event.target&&event.target.closest('body *');
        if(!element)return;
        var classes=typeof element.className==='string'?element.className:'';
        var info={tag:element.tagName.toLowerCase(),id:element.id||'',classes:classes.split(/\\s+/).filter(Boolean).slice(0,5),text:(element.innerText||element.getAttribute('aria-label')||'').trim().slice(0,180)};
        active=false;
        document.documentElement.style.cursor='';
        clear();
        send({type:'shark-element-selected',element:info});
      },true);
    })();
  </script>`;
  const detector = `<script>
    (function(){
      var message=${message},previewToken=${token},sent=false,started=Date.now(),timer;
      function visible(element){
        if(!element||!element.getClientRects().length)return false;
        for(var node=element;node&&node!==document.body;node=node.parentElement){
          var style=getComputedStyle(node);
          if(style.display==='none'||style.visibility==='hidden'||Number(style.opacity||1)<=.02)return false;
        }
        return true;
      }
      function meaningfulContent(body){
        var candidates=body.querySelectorAll('h1,h2,h3,h4,p,a,button,label,[role="button"],[role="main"],main,article,canvas,img,video,audio,input,select,textarea');
        for(var index=0;index<candidates.length;index++){
          var element=candidates[index];
          if(!visible(element))continue;
          if(/^(CANVAS|IMG|VIDEO|AUDIO|INPUT|SELECT|TEXTAREA)$/.test(element.tagName)||String(element.innerText||'').trim())return true;
        }
        return false;
      }
      function check(){
        if(sent)return;
        var body=document.body,root=document.documentElement;
        if(!body)return;
        if(window.__sharkPreviewBuildError){sent=true;window.parent.postMessage({type:'app-error',previewToken:previewToken,message:String(window.__sharkPreviewBuildError).slice(0,1800),source:location.href},'*');return;}
        if(root.hasAttribute('data-shark-preview-error')||body.hasAttribute('data-shark-preview-error'))return;
        if(meaningfulContent(body)){
          sent=true;
          window.parent.postMessage({type:'app-preview-ready',previewToken:previewToken,source:location.href,warnings:(window.__sharkPreviewWarnings||[]).slice(0,3)},'*');
          clearInterval(timer);
          return;
        }
        if(Date.now()-started<12000)return;
        sent=true;
        var roots=Array.from(body.querySelectorAll('#root,#app,[data-reactroot]')).map(function(element){return {id:element.id,children:element.childElementCount,text:String(element.innerText||'').trim().slice(0,160)};});
        var scripts=Array.from(document.scripts).map(function(element){return element.src||'inline script';}).slice(0,12);
        var details=message+' Diagnostic: '+JSON.stringify({warnings:(window.__sharkPreviewWarnings||[]).slice(0,4),roots:roots,scripts:scripts,bodyText:String(body.innerText||'').trim().slice(0,300)});
        window.parent.postMessage({type:'app-error',previewToken:previewToken,message:details,source:location.href},'*');
        clearInterval(timer);
      }
      function start(){if(timer)return;check();timer=setInterval(check,350);}
      if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
    })();
  </script>`;
  const scripts = `${bridge}${detector}`;
  if (/<head\b[^>]*>/i.test(html)) return html.replace(/<head\b[^>]*>/i, (head) => `${head}${scripts}`);
  return /<body\b[^>]*>/i.test(html) ? html.replace(/<body\b[^>]*>/i, (body) => `${scripts}${body}`) : `${scripts}${html}`;
}
