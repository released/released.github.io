// Bounded, bilingual pilot. Keep the authored code beside each inert SVG template.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

export const mermaidPilotSources=new Set([
  'slide_boot_loader_for_RA6/architecture.md',
  'slide_simple_renesas_isp_tool/operation.md'
]);

export async function mermaidSpec(root){
  const app=await readFile(join(root,'assets/app.js'),'utf8');
  const url=/script\.src = "(https:\/\/cdn\.jsdelivr\.net\/npm\/mermaid@[^" ]+)";/.exec(app)?.[1];
  const integrity=/script\.integrity = "(sha384-[A-Za-z0-9+/=]+)";/.exec(app)?.[1];
  const config=JSON.parse(/var mermaidConfig = (\{[^\n]+\});/.exec(app)?.[1]||'null');
  assert.ok(url&&integrity&&config?.securityLevel==='strict','Pinned Mermaid renderer required');
  const css=(await readFile(join(root,'assets/style.css'),'utf8')).replace(/\r\n/g,'\n');
  const spec={url,integrity,config:{...config,deterministicIds:true,deterministicIDSeed:'web-guide-static'},css};
  const pin=createHash('sha256').update(JSON.stringify(spec)).digest('hex');
  return {...spec,pin};
}

// Runs only inside the registered authoring Chromium instance, using the same
// pinned CDN dependency as the live reader without sending diagram source away.
async function projectMermaid(body,spec){
  if(!window.mermaid){
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src=spec.url;script.integrity=spec.integrity;script.crossOrigin='anonymous';
      const timer=setTimeout(()=>{script.remove();reject(Error('Pinned Mermaid authoring timed out'));},15000);
      script.onload=()=>{clearTimeout(timer);if(window.mermaid)resolve();else reject(Error('Mermaid authoring unavailable'));};
      script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Pinned Mermaid authoring failed'));};
      document.head.appendChild(script);
    });
    const style=document.createElement('style');style.textContent=spec.css;document.head.appendChild(style);
  }
  const tree=document.createElement('template');tree.innerHTML=body;
  const codes=[...tree.content.querySelectorAll('pre > code.language-mermaid')];
  if(!codes.length)throw Error('Expected pilot diagrams');
  for(const [index,code] of codes.entries()){
    const source=code.textContent;
    if(!/^\s*(?:flowchart\s|sequenceDiagram\b)/.test(source)||/^\s*click\s/m.test(source))throw Error('Pilot supports noninteractive flow and sequence diagrams only');
    window.mermaid.initialize(spec.config);
    const result=await window.mermaid.render('canUdsDiagram'+index,source);
    const template=document.createElement('template');template.setAttribute('data-guide-mermaid','true');template.innerHTML=result.svg;
    const svg=template.content.firstElementChild;
    if(template.content.children.length!==1||svg?.localName!=='svg'||!svg.hasAttribute('viewBox')||svg.querySelector('script,base,meta[http-equiv],iframe,object,embed'))throw Error('Invalid generated Mermaid SVG');
    for(const node of [svg,...svg.querySelectorAll('*')])for(const attribute of node.attributes){
      if(/^on/i.test(attribute.name)||(/^(?:xlink:)?href$/i.test(attribute.name)&&!attribute.value.startsWith('#')))throw Error('Unexpected active or remote SVG reference');
    }
    code.parentElement.after(template);
  }
  return tree.innerHTML;
}

export async function authorMermaidTemplates(body,spec,evaluate){
  const output=await evaluate(`(${projectMermaid.toString()})(${JSON.stringify(body)},${JSON.stringify(spec)})`);
  assert.equal(typeof output,'string','Mermaid authoring output');
  verifyMermaidTemplates(output,true);
  return output;
}

export function verifyMermaidTemplates(body,pilot){
  const templates=[...body.matchAll(/<template data-guide-mermaid="true">\s*<svg\b[^]*?<\/svg>\s*<\/template>/g)];
  const declared=[...body.matchAll(/<template\b[^>]*\bdata-guide-mermaid=/g)].length;
  const definitions=[...body.matchAll(/<pre><code class="language-mermaid">/g)].length;
  assert.equal(templates.length,declared,'Invalid static diagram template');
  if(pilot){assert.ok(definitions>0,'Expected pilot Mermaid definitions');assert.equal(declared,definitions,'Incomplete static diagram projection');}
  else assert.equal(declared,0,'Unexpected pilot diagram outside declared scope');
}
