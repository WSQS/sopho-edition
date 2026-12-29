const audit = prioraCollation;
const {sections,regions:original}=prioraReview;
const {regions,decisions,notes}=prioraPlan;
const keys=Object.keys(sections), main=document.querySelector('main');
const sequence=r=>keys.slice(keys.indexOf(r.first),keys.indexOf(r.last)+1);
const range=r=>r.first===r.last?r.first:`${r.first}–${r.last}`;
const groupOf=(list,k)=>list.find(r=>sequence(r).includes(k));
const count=n=>n.toLocaleString('en-US');
const escapeText=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const titleFor=k=>prioraPlan.titles[k]||sections[k].title;
const relations=prioraReview.relations.map((item,i)=>{
 const id='R'+String(i+1).padStart(3,'0');
 const [verdict,comment,result,reason,source,use]=audit.edges[id];
 return {...item,id,verdict,comment,result,reason,source,use};
});
const differences=relations.filter(r=>r.kind!==r.verdict);
const byKind=k=>relations.filter(r=>r.result===k).length;
function quote(key,span){
 const text=prioraTexts[key].greek, lines=Object.keys(text), [a,b]=span.split('–');
 return `<blockquote class="greek" lang="grc">${lines.slice(lines.indexOf(a),lines.indexOf(b)+1).map(n=>`<div><span>${n}</span> ${escapeText(text[n])}</div>`).join('')}</blockquote>`;
}
function fragment(k,span){return `<a href="#${k}">${k}　${span}</a>${quote(k,span)}`}
function evidence(k,span){return `<details><summary>${k}　${span}</summary>${quote(k,span)}</details>`}
function decisionsPanel(){
 return decisions.map(([label,title,why,refs],i)=>`<details class="choice" id="choice${i+1}"><summary><span class="num">${label}</span><b>${title}</b></summary><p>${why}</p>
 <div class="compare">${refs.map(([k,span])=>`<div>${fragment(k,span)}</div>`).join('')}</div></details>`).join('');
}
function overview(){
 let html=`<section class="intro"><div class="cap">亚里士多德　/　前分析篇　/　制作材料</div><h1>全书结构审读</h1>
 <p class="warn">双向核查稿　·　已用于整书试读，可随共读修订</p>
 <p>两卷 73 节，现分为 ${regions.length} 组。GPT 初稿分为 ${original.length} 组，Gemini 在其中 6 组里多划了 7 道分界。两稿的卷次和节次完全一致。</p>
 <div class="jump"><a href="#outline">${regions.length} 组总览 ↓</a><a href="#vol1">第一卷 46 节 ↓</a><a href="#vol2">第二卷 27 节 ↓</a><a href="#differences">${differences.length} 处分歧 ↓</a><a href="#I.2">查看前提换位的用例 →</a></div></section>
 <details class="outline" id="outline"><summary>全书分组提案</summary><div class="compare">${['I.','II.'].map((volume,i)=>{
  const list=regions.filter(r=>r.first.startsWith(volume));
  return `<div><h3>第${i?'二':'一'}卷　<small>${list.length} 组</small></h3>${list.map(r=>`<div class="group-line"><a href="#row-${r.first}">${range(r)}</a> ${r.name}</div>`).join('')}</div>`;
 }).join('')}</div><p class="context">点节号范围查看该组各节和分组理由。</p></details>
 <section><h2>七处分界</h2><p class="context">展开可并读分界两侧的希腊文。点节号查看完整希英底本和双方意见。分组用来查找论题，跨节联系另据原文判定。</p>
 <div class="choices">${decisionsPanel()}</div>
 <details id="groups"><summary>对照两份独立分组　·　GPT ${original.length} 组　/　Gemini ${audit.regions.length} 组</summary>
 <div class="compare">${[original,audit.regions].map((list,i)=>`<div><h3>${i?'Gemini':'GPT'} 独立稿</h3>${list.map(r=>`<div class="group-line"><a href="#${r.first}">${range(r)}</a> ${escapeText(r.name)}<p class="context">${escapeText(r.role)}</p></div>`).join('')}</div>`).join('')}</div></details>
 <details><summary>哪些联系可以进入图式</summary>
 <p>GPT 的 200 条候选经 Gemini 逐条复查，暂取回指 ${byKind('回指')} 处、运用 ${byKind('运用')} 处。另有 ${byKind('待核')} 处暂缓、${byKind('撤回')} 处撤回。相同两节可以有多处用例。</p>
 <p>Gemini 分批提出的 ${audit.batchCount} 条线索和通读后提出的 ${audit.wholeCount} 条联系另列在各节“补充核对”中。两份清单有重叠，不能相加。只在一方原稿出现的条目也保留来源与处理意见。</p>
 <p><a href="#R193">II.22 → II.23</a> 后文明说先前已经证明，称作“回指”。<a href="#R008">I.2 → I.5</a> 后文实际交换了全称否定前提的词项，称作“运用”。同一处同时符合两项时只记回指。</p></details>
 <details id="differences"><summary>逐条核对 ${differences.length} 处分类分歧</summary>
 <p class="context">先列 GPT 初判和 Gemini 复核，再列本轮建议。点击编号可读两端原文和取舍理由。待核与撤回的记录均不进入图式。</p>
 ${differences.map(x=>`<a class="dispute" href="#${x.id}"><span class="num">${x.id}</span><span>${x.fromSection} → ${x.toSection}</span><span>${x.kind} / ${x.verdict}</span><span class="warn">建议${x.result}</span></a>`).join('')}</details></section>`;
 for(const r of regions){
  if(r.first==='I.1'||r.first==='II.1'){
   const vol=r.first==='I.1'?1:2;
   html+=`<h2 class="volume" id="vol${vol}" tabindex="-1">第${vol===1?'一':'二'}卷<span class="cap">${vol===1?'24a10–52b34':'52b38–70b38'}</span></h2>`;
  }
  html+=`<section class="row"><div><div class="label">${range(r)}</div><h2>${r.name}</h2><p class="context">${r.role}</p></div><div>`;
  for(const k of sequence(r))html+=`<a id="row-${k}" class="chapter" href="#${k}"><span class="num">${k}</span><span>${titleFor(k)}</span><span class="loc">${range(prioraTexts[k])}</span></a>`;
  html+='</div></section>';
 }
 return html;
}
function linkRow(item,from){
 const {id,fromSection:a,toSection:b,source,use,kind,note,verdict,comment,result,reason}=item, other=from?a:b;
 return `<details id="${id}"><summary><span class="tag ${['待核','撤回'].includes(result)?'warn':''}">${result}</span>${other}　${titleFor(other)} <small>　${id}</small></summary>
 ${reason?`<p class="note">建议${result}　${escapeText(reason)}</p>`:''}<p>GPT 初判 · ${kind}　${escapeText(note)}</p><p>Gemini 复核 · ${verdict}　${escapeText(comment)}</p>
 ${kind!==verdict?'<a href="#differences">回到分类分歧</a>':''}
 <div class="compare"><div>${fragment(a,source)}</div><div>${use?fragment(b,use):'<p class="warn">分节修正后，候选用例已归入前节。</p>'}</div></div></details>`;
}
function supplemental([id,entry,decision,reason],locationKey){
 const [kind,a,source,use]=decision.split(' ');
 const other=relations.find(item=>item.id===kind);
 return `<details id="${id}" class="extra"><summary><span class="num">${id}　</span>${other?`对照 ${kind}（${other.result}）`:kind}${a?' · '+a:''}　${escapeText(reason)}</summary><p class="context">Gemini 原记录　${escapeText(entry)}</p>
 ${other?`<button type="button" data-target="${kind}">展开 ${kind} 核对${other.use?'两端':'分节修正'}</button>`:a?`<div class="compare"><div>${fragment(a,source)}</div><div>${fragment(locationKey,use)}</div></div>`:''}</details>`;
}
function parallelNotes(k){
 const d=sections[k],g=audit.sections[k];
 return `<section><h2>两方复核</h2><div class="compare">${[g.gpt,g.gemini].map(([verdict,comment],i)=>`<div><small>${i?'Gemini 复核 GPT':'GPT 复核 Gemini'}　·　${verdict}</small><p>${escapeText(comment)}</p></div>`).join('')}</div>
 <details><summary>GPT 独立稿　·　${d.title}</summary><p class="context">${groupOf(original,k).name}　/　${d.group}</p><p>${d.question}</p><p>${d.role}</p></details>
 <details><summary>Gemini 独立稿　·　${escapeText(g.title)}</summary><p class="context">${escapeText(groupOf(audit.regions,k).name)}　/　${escapeText(g.group)}</p><p>${escapeText(g.question)}</p><p>${escapeText(g.role)}</p>${g.refs.map(span=>evidence(k,span)).join('')}</details></section>`;
}
function chapter(k){
 const d=sections[k],v=prioraTexts[k],r=groupOf(regions,k),i=keys.indexOf(k),extra=audit.sections[k].items;
 const prev=keys[i-1],next=keys[i+1];
 const nav=`<div class="pager">${prev?`<a href="#${prev}">← ${prev}</a>`:'<span></span>'}<a href="#row-${k}">回到目录中的 ${k}</a>${next?`<a href="#${next}">${next} →</a>`:'<span></span>'}</div>`;
 const keep=x=>['回指','运用'].includes(x.result);
 const incoming=relations.filter(x=>x.toSection===k&&keep(x)), outgoing=relations.filter(x=>x.fromSection===k&&keep(x));
 const doubts=relations.filter(x=>(x.toSection===k||x.fromSection===k)&&!keep(x));
 const part=(label,items,from)=>items.length?`<h3 class="other">${label}　<small>${items.length} 处</small></h3>`+items.map(x=>linkRow(x,from??x.toSection===k)).join(''):'';
 const gr=`https://www.tha.de/~harsch/graeca/Chronologia/S_ante04/Aristoteles/ari_a${v.augustana}.html`;
 const page=`https://api.digitale-sammlungen.de/iiif/image/v2/bsb10215530_${String(parseInt(v.first)+14).padStart(5,'0')}/full/1600,/0/default.jpg`;
 const group=prioraPlan.groups[k]||d.group;
 return `<article class="detail">${nav}<section class="intro"><div class="label">编辑分组　·　<a href="../../index.html#map-${k}">在全书图式中查看 ${k}</a></div><p class="cap">${r.name}${group===r.name?'':'　/　'+group}</p><h1>${k}　${titleFor(k)}</h1>
 <div class="cap">${range(v)}　·　希腊文 ${count(v.greekWords)} 词　·　英文 ${count(v.englishWords)} 词</div><p class="role">${prioraPlan.questions[k]||d.question}</p><p>${prioraPlan.roles[k]||d.role}</p>${notes[k]?`<p class="note">${notes[k]}</p>`:''}</section>
 ${parallelNotes(k)}<section><h2>本节证据</h2><p class="cap">展开查阅希腊文。短横线连接跨行的同一词。</p>${(prioraPlan.refs[k]||d.refs).map(span=>evidence(k,span)).join('')}</section>
 <section><h2>跨节联系</h2><p class="note">“回指”有明确的前文提示，也包括对先前结果的总结。“运用”指沿用定义、规则或推导步骤。节号均由编辑定位，展开可核对原文与两方意见。</p>
 ${part('本节引用或使用的前文',incoming,true)}${part('后文引用或使用本节的地方',outgoing,false)}${part('暂不连线',doubts)}${!incoming.length&&!outgoing.length&&!doubts.length?'<p>本轮没有标出跨节用例。</p>':''}
 ${extra.length?`<h3 class="other">补充核对　<small>${extra.length} 条</small></h3><p class="context">以下按后文归档。G 为 Gemini 分批原稿，W 为全书复查。展开可核对 GPT 的处理和原记录，补充用例暂不并入主图。</p>${extra.map(x=>supplemental(x,k)).join('')}`:''}</section>
 <section><h2>核对底本</h2><details><summary>希腊文全节　${range(v)}</summary>${quote(k,range(v))}</details><details><summary>A. J. Jenkinson 英译全节</summary><div class="english" lang="en">${v.english.map(x=>`<p>${escapeText(x)}</p>`).join('')}</div></details>
 <p class="cap">英译仅供参照。行号按贝克尔版定位，文字依 Ross 系电子转录整理，有移文、删括与补字。详见<a href="../底本/版本核查.md">底本核查记录</a>。</p>
 <div class="jump"><a href="${page}">贝克尔本起始页 ↗</a><a href="${gr}">Augustana ↗</a><a href="https://classics.mit.edu/Aristotle/prior.mb.txt">MIT 英译 ↗</a></div></section>${nav}</article>`;
}
function show(){
 const hash=location.hash.slice(1);
 const key=relations.find(x=>x.id===hash)?.toSection || keys.find(k=>k===hash||audit.sections[k].items.some(([id])=>id===hash));
 document.title=(key?`${key} ${titleFor(key)}`:'全书结构')+' · 前分析篇审读';
 main.innerHTML=key?chapter(key):overview();
 const target=hash&&hash!==key?document.getElementById(hash):null;
 if(target){if(target.tagName==='DETAILS')target.open=true;target.scrollIntoView({block:hash.startsWith('row-')?'center':'start'});(target.querySelector('summary')||target).focus({preventScroll:true})}
 else{window.scrollTo(0,0);main.focus({preventScroll:true})}
}
main.addEventListener('click',event=>{
 const link=event.target.closest('a');
 if(link?.hash && link.hash===location.hash){event.preventDefault();show();return}
 const id=event.target.dataset.target;
 if(!id)return;
 const target=document.getElementById(id);target.open=true;target.querySelector('summary').focus();target.scrollIntoView({block:'start'});
});
window.addEventListener('hashchange',show);show();
