// 书序由目录给出。图式只显示当前节有页行依据的联系。
(() => {
  'use strict';
  const {chapters, groups, edges, volumes} = priora;
  const {root, key} = document.body.dataset;
  const byId = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const groupNo = i => `论题 ${pad(i+1)}`;
  const inVolume = v => groups.filter(g => chapters[g.keys[0]].vol === v);
  const chapterURL = k => root + chapters[k].path;
  const review = root + '制作/理论结构/审读.html#';
  const atLine = (k, span) => `${chapterURL(k)}#L${span.split('–')[0]}`;
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  // 沿用审读编号与原页行。后经正文核实为明引的旧“运用”，在图中只算一次回指。
  const refs = window.PRIORA_REFS || [];
  const checked = new Set(refs.map(r=>r.edge).filter(Boolean));
  const cross = edges.map(e=>checked.has(e.id) && e.kind==='运用' ? {...e,kind:'回指',revised:true} : e);
  for (const r of refs) {
    if (r.from!==r.to && !r.edge) cross.push({before:r.to,after:r.from,kind:'回指',citation:r});
  }

  // 一条曲线对应一节。按卷等分角度，组与组之间留出空隙。
  function halfPlate(v, sign, cy) {
    const list = inVolume(v);
    const n = list.reduce((sum,g) => sum + g.keys.length, 0);
    const gap = .05, margin = .091;
    const unit = (Math.PI-2*margin-(list.length-1)*gap)/n;
    const xy = (r,a) => `${(300-Math.cos(a)*r).toFixed(2)} ${(cy-sign*Math.sin(a)*r).toFixed(2)}`;
    const curve = (r,a,b) => `M${xy(r,a)}A${r} ${r} 0 0 ${sign===1?1:0} ${xy(r,b)}`;
    let angle = margin;
    return list.map(g => {
      const i = groups.indexOf(g);
      const a = angle, b = a+unit*g.keys.length;
      angle = b+gap;
      const target = key ? `#g${i+1}` : `#map-${g.keys[0]}`;
      const lines = g.keys.map((k,j) => {
        const t = a+(j+.5)*unit, r = 130+68*Math.sin(t);
        return `<path class="ray" style="--n:${Object.keys(chapters).indexOf(k)}" d="M300 ${cy-sign*21}Q${xy(r,t*.59+.41*Math.PI/2)} ${xy(220,t)}"/><path class="tick" d="M${xy(231,t)}L${xy(237,t)}"/>`;
      }).join('');
      return `<a href="${target}" data-plate="${i}" aria-label="${groupNo(i)} ${escape(g.name)}"><title>${g.keys[0]}　${escape(g.name)}</title>${lines}<path class="rim" d="${curve(246,a,b)}"/><path class="hitRim" d="${curve(246,a,b)}"/></a>`;
    }).join('');
  }

  function plate() {
    const cy = key ? 289 : 300;
    const halves = key ? halfPlate(key,1,cy) : halfPlate('I',1,cy)+halfPlate('II',-1,cy);
    const axis = [52,300,548].map((x,i) => `<text x="${x}" y="${cy+12}" class="letter${i===1?' pivot':''}">${'ΑΒΓ'[i]}</text>`).join('');
    byId('plate').innerHTML = `<svg viewBox="0 0 600 ${key?340:600}" aria-label="按论题分组的章节，选择弧线跳转" fill="none">
      <defs><pattern id="pinpoints" width="18" height="18" x="3" y="3" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#bbc6df"/></pattern></defs>
      <rect x="17" y="17" width="566" height="${key?290:566}" fill="url(#pinpoints)"/>
      <g stroke="#a8b7d4" stroke-width=".85"><path d="M14 ${cy}H586M300 8V${key?330:592}" stroke-dasharray="3 5"/>
      ${[115,225,266].map(r=>`<path d="M${300-r} ${cy}a${r} ${r} 0 0 1 ${2*r} 0${key?'':`a${r} ${r} 0 0 1 ${-2*r} 0`}"/>`).join('')}
      <path d="M47 32h12m-6-6v12M541 32h12m-6-6v12${key?'':'M47 568h12m-6-6v12M541 568h12m-6-6v12'}"/></g>
      ${halves}<path stroke="var(--blue)" d="M80 ${cy}H274M326 ${cy}H520"/>${axis}</svg>`;
  }

  // 两端分别给出实际页行。明确回指包含回顾，不能一概称作证明的前提。
  function branch(edge, earlier) {
    const k = earlier ? edge.before : edge.after;
    const there = earlier ? edge.source : edge.use;
    const here = earlier ? edge.use : edge.source;
    const current = earlier ? edge.after : edge.before;
    const name = escape(chapters[k].title);
    if (edge.citation) {
      const r = edge.citation;
      const use = `<a href="${chapterURL(r.from)}#p${pad(r.at)}" title="读回指句所在段落">${r.use}</a>`;
      const source = `<a href="${chapterURL(r.to)}#cite-${r.id}" title="读所引原句">${r.source}</a>`;
      return `<div class="branch recall citationBranch" data-citation="${r.id}">
        <a class="toChapter" href="${chapterURL(k)}"><i>${k}</i>${name}</a>
        <div class="proofLinks">${earlier?use:source}<span class="edgeKind">正文回指</span>${earlier?source:use}</div></div>`;
    }
    const pending = window.PRIORA_REFS && edge.kind==='回指' && !checked.has(edge.id);
    return `<div class="branch ${edge.kind==='回指'?'recall':'apply'}" data-evidence="${edge.id}">
      <a class="toChapter" href="${chapterURL(k)}"><i>${k}</i>${name}</a>
      <div class="proofLinks"><a href="${atLine(current,here)}" title="所选节原文">${here}</a>
      <a class="edgeKind" href="${review}${edge.id}" title="核对两处原文与审读记录 ${edge.id}${edge.revised?'，原列运用，复核后归入回指':''}">${edge.kind}${pending?'待核':''}</a>
      <a href="${atLine(k,there)}" title="关联节原文">${there}</a></div></div>`;
  }

  // 按书序分两行。相同节对的同类用例合画一条弧，逐处证据仍单列。
  function arcs(k) {
    const points = {};
    const labels = Object.keys(volumes).map((v,row) => {
      const list = inVolume(v);
      const y = row ? 143 : 70;
      const n = list.reduce((count,g)=>count+g.keys.length,0);
      const step = 590/(n-1+(list.length-1)*.6);
      let x=44;
      for(const g of list) {
        for(const id of g.keys){points[id]={x,y};x+=step}
        x+=step*.6;
      }
      return `<text class="rowLabel" x="12" y="${y+5}">${v}</text><path class="rule" d="M44 ${y}h590"/>`;
    });
    const here = points[k], connected = new Set(), drawn = new Set();
    const paths = [];
    for(const e of cross) {
      if(k!==e.before && k!==e.after) continue;
      const id = k===e.before?e.after:e.before;
      const token = id+e.kind;
      if(drawn.has(token))continue;
      connected.add(id);
      drawn.add(token);
      const dest=points[id];
      const rise=Math.min(78,Math.sqrt(Math.abs(dest.x-here.x))*5)*(here.y===70?-1:1);
      const shift = e.kind==='回指' ? .78 : 1;
      const a = here.y===dest.y?here.y+rise*shift:here.y+(106-here.y)*shift;
      const d = `M${here.x} ${here.y}C${here.x} ${a} ${dest.x} ${a} ${dest.x} ${dest.y}`;
      paths.push(`<path class="${e.kind==='回指'?'dashed':'solid'}" d="${d}"/>`);
    }
    const dots = Object.entries(points).map(([id,p])=>{
      const active = id===k, marked = connected.has(id);
      const circle = `<circle cx="${p.x}" cy="${p.y}" r="${active?6:marked?4:2.5}"/>`;
      if(!active && !marked)return circle;
      const title = `${id}　${escape(chapters[id].title)}`;
      const n = id.split('.')[1];
      const y = p.y===70 ? (Number(n)>=10 && Number(n)%2===0 ? 105:91) : 131;
      return `<a href="${chapterURL(id)}" class="${active?'chosen':''}" aria-label="${title}"><title>${title}</title>${circle}<text x="${p.x}" y="${y}">${n}</text><rect x="${p.x-6}" y="${p.y-18}" width="12" height="${p.y===70?56:36}" fill="transparent"/></a>`;
    });
    return `<div class="arcs"><svg viewBox="0 0 660 212" aria-label="两卷中的跨节联系，当前节为 ${k}">${labels.join('')}${paths.join('')}${dots.join('')}</svg>
      <div class="arcLegend"><span>${k}　·　${connected.size} 个关联节</span><span>回指</span><span>运用</span></div></div>`;
  }

  function connections(k) {
    const parts = [true,false].map(before => {
      const items = cross.filter(e => (before?e.after:e.before)===k);
      if (!items.length) return '';
      return `<div class="branches"><h4>${before?'本节所据的前文':'用到本节的后文'}　${items.length} 处</h4>${items.map(item=>branch(item,before)).join('')}</div>`;
    }).join('');
    if (!parts) return '<p class="info">本节暂未核定跨节联系。</p>';
    const extra = cross.some(e=>e.citation && (e.before===k || e.after===k));
    const update = cross.some(e=>e.revised && (e.before===k || e.after===k));
    return `${arcs(k)}<p class="info">下表左为 ${k}，右为关联节。点页行读原文，点“回指”或“运用”核对两端依据。${extra?'“正文回指”两端直达译文。':''}${update?`<a href="${root}制作/回指核查/旧号对照.md">原列运用、复核后归入回指的条目 ↗</a>`:''}</p><div class="branchesWrap">${parts}</div>`;
  }

  function facts(k) {
    const c = chapters[k], g = groups[c.group];
    const kin = g.keys.filter(id=>chapters[id].topic===c.topic);
    return `<div class="facts"><div class="minor">编辑整理　/　${escape(c.topic)} ${kin.map(id=>id===k?`<b>${id}</b>`:`<a href="${chapterURL(id)}">${id}</a>`).join(' ')}</div>
      <p>${escape(c.question)}</p><p>${escape(c.role)}</p><div class="references">原文依据 ${c.refs.map(ref=>`<a href="${atLine(k,ref)}">${ref}</a>`).join(' ')}</div></div>`;
  }

  function mapHome() {
    byId('groupList').innerHTML = Object.entries(volumes).map(([v,label])=>`<div class="family"><a href="${label}/index.html">${label} ↗</a>${inVolume(v).map(g=>{
      const i = groups.indexOf(g);
      return `<a class="topicLink" href="#map-${g.keys[0]}"><i>${pad(i+1)}</i>${escape(g.name)}</a>`;
    }).join('')}</div>`).join('');
    function select() {
      const k = location.hash.slice(5);
      if (location.hash && !chapters[k] && byId('selectedGroup').childElementCount) return;
      const c = chapters[k] || chapters['I.1'], g = groups[c.group];
      document.querySelectorAll('.topicLink').forEach((el,i) => el.setAttribute('aria-current', i===c.group));
      document.querySelectorAll('[data-plate]').forEach(el=>el.classList.toggle('chosen',!!chapters[k] && +el.dataset.plate===c.group));
      const pick = byId('selectedGroup');
      const keepFocus = pick.contains(document.activeElement) || document.activeElement?.classList.contains('topicLink');
      pick.innerHTML = `<div class="minor">${volumes[c.vol]}　/　${groupNo(c.group)}</div><h3>${escape(g.name)}</h3><p>${escape(g.role)}</p>
        <div class="siblings">${g.keys.map(id=>`<a href="#map-${id}" aria-current="${id===c.key}">${id}</a>`).join('')}</div>
        <a class="goRead" href="${chapterURL(c.key)}">${c.key}　${escape(c.title)} <span>阅读 →</span></a>${facts(c.key)}${connections(c.key)}`;
      window.PRIORA_PARAGRAPH_MAP?.(pick,c.key);
      if (chapters[k]) {
        const target = innerWidth<820 ? pick : byId('map');
        target.scrollIntoView({block:'start'});
        if (keepFocus) pick.querySelector('[aria-current=true]').focus({preventScroll:true});
      }
    }
    window.addEventListener('hashchange',select);
    // 同一节的扇面和论题链接仍可重复定位。
    document.addEventListener('click', event => {
      const a = event.target.closest('a[href^="#map-"]');
      if (a && a.getAttribute('href')===location.hash) select();
    });
    select();
  }

  function sectionMap() {
    const c = chapters[key], g = groups[c.group], trace = byId('trace');
    const back = byId('mapBack'), play = byId('mapPlay'), end = byId('mapEnd');
    const title = byId('position').querySelector('.placeTitle a');
    // 上排始终留在原处，只有下排各节是翻页链接。
    const volume = i => chapters[groups[i].keys[0]].vol;
    const points = groups.map((_,i)=>17 + i*20 + (volume(i)==='II'?14:0));
    const top = groups.map((group,i) => {
      const x=points[i];
      const fan = group.keys.map((id,j)=>`<path d="M${x-8} 21 Q${x} ${17-26*(j+1)/group.keys.length} ${x+8} 21"/>`).join('');
      return `<g class="arch" role="button" tabindex="0" aria-label="${groupNo(i)}　${escape(group.name)}">${fan}<rect x="${x-10}" width="20" height="28"/></g>`;
    }).join('');
    trace.innerHTML = `<svg viewBox="0 0 408 71" aria-label="上排选择论题，下排进入各节"><path class="baseLine" d="M7 21h${inVolume('I').length*20}m14 0H401"/>${top}<g class="twigs"></g></svg><div class="traceTip" aria-hidden="true" hidden></div>`;
    const arches = [...trace.querySelectorAll('.arch')], twigs = trace.querySelector('.twigs');
    const tip = trace.querySelector('.traceTip');
    let shown, stage, timer, pending, drag;

    function draw(index) {
      const ids = groups[index].keys, stride = Math.min(51,370/ids.length);
      const start = points[index];
      arches.forEach((arch,i)=>{
        arch.classList.toggle('same',volume(i)===volume(index));
        arch.classList.toggle('picked',i===index);
      });
      twigs.innerHTML = ids.map((id,j)=>{
        const x=204+(j-(ids.length-1)/2)*stride;
        return `<path class="twig${id===key?' active':''}" pathLength="1" d="M${start} 23 C${start} 40 ${x} 26 ${x} 45"/>
          <a href="${chapterURL(id)}" class="traceItem${id===key?' active':''}" aria-label="${id}　${escape(chapters[id].title)}"><circle cx="${x}" cy="46" r="3.2"/><text x="${x}" y="64">${id.split('.')[1]}</text><rect x="${x-stride/2}" y="36" width="${stride}" height="34"/></a>`;
      }).join('');
      shown = index;
    }

    const set = (i, auto=false, index=c.group) => {
      clearTimeout(timer);
      pending = null;
      twigs.classList.remove('folding');
      const opening = stage!==undefined && i>=2 && (stage<2 || shown!==index);
      twigs.classList.toggle('opening',opening && !drag?.sliding);
      if (shown!==index) draw(index);
      const vol = volume(index), group = groups[index];
      const names = ['全书',volumes[vol],groupNo(index),key];
      const titles = [`两卷　${groups.length} 个论题`,`${volumes[vol]}　${inVolume(vol).length} 个论题`,group.name,`${key}　${g.name}`];
      stage = i;
      trace.dataset.step = i;
      byId('position').dataset.step = i;
      title.textContent = titles[i];
      title.href = `../../index.html#map-${index===c.group?key:group.keys[0]}`;
      arches.forEach((arch,n)=>arch.setAttribute('aria-expanded',i>=2 && n===index));
      back.disabled = i===0;
      back.title = '退到'+names[Math.max(i-1,0)];
      play.textContent = i===3 ? '↻' : '＋';
      play.title = i===3 ? '重播定位' : '展开到'+names[i+1];
      play.setAttribute('aria-label',play.title);
      end.disabled = i===3;
      if (auto && i<3 && !reduced.matches) timer=setTimeout(()=>set(i+1,true),390);
    };
    // 连点时只收回一次。拖动时直接跟手显示，松开后不再补播经过的论题。
    function showTopic(index) {
      set(index===c.group?3:2,false,index);
    }
    function explore(index) {
      if (stage>=2 && (pending??shown)===index) return;
      clearTimeout(timer);
      if (drag?.sliding || reduced.matches || stage<2 || index===shown) return showTopic(index);
      if (pending===null) {
        twigs.classList.add('folding');
        const fold = twigs.querySelector('.twig').getAnimations?.().find(a=>a.animationName==='fold');
        if (!fold) return showTopic(index);
        fold.onfinish = () => {
          if (pending!==null) showTopic(pending);
        };
      }
      pending = index;
    }
    trace.onclick = event => {
      const arch = event.target.closest('.arch');
      if (arch) explore(arches.indexOf(arch));
    };
    trace.onkeydown = event => {
      const arch = event.target.closest('.arch');
      if (!arch || !['Enter',' '].includes(event.key)) return;
      event.preventDefault();
      explore(arches.indexOf(arch));
    };
    function hint(target) {
      const item = target.closest('.arch,.traceItem');
      tip.hidden = !item;
      if (item) tip.textContent = item.getAttribute('aria-label');
    }
    trace.onpointerover = event => {if (event.pointerType==='mouse' && !drag?.sliding) hint(event.target)};
    trace.addEventListener('focusin',event=>{if (event.target.matches(':focus-visible')) hint(event.target)});
    trace.addEventListener('focusout',()=>{tip.hidden=true});
    trace.onpointerleave = () => {tip.hidden=true};

    trace.onpointerdown = event => {
      const arch = event.target.closest('.arch');
      if (!arch || !event.isPrimary || event.button!==0) return;
      drag = {id:event.pointerId,x:event.clientX,y:event.clientY};
      arch.setPointerCapture(event.pointerId);
    };
    trace.onpointermove = event => {
      if (event.pointerId!==drag?.id) return;
      if (!drag.sliding) {
        const dx = Math.abs(event.clientX-drag.x);
        if (dx<5 || dx<Math.abs(event.clientY-drag.y)) return;
        drag.sliding = true;
        // 将松手后的 click 留在容器上，避免误点起点或下排链接。
        trace.setPointerCapture(event.pointerId);
        tip.hidden = true;
      }
      const rect = trace.getBoundingClientRect();
      const x = (event.clientX-rect.left)*408/rect.width;
      const index = points.findIndex(p=>Math.abs(p-x)<=10);
      if (index>=0) explore(index);
    };
    trace.onpointerup = trace.onpointercancel = event => {
      if (event.pointerId===drag?.id) drag = null;
    };
    back.onclick=()=>set(stage-1,false,shown);
    play.onclick=()=>stage===3?set(0,true):set(stage+1,false,stage===2?c.group:shown);
    end.onclick=()=>set(3);
    reduced.addEventListener('change',()=>set(3));
    set(reduced.matches || location.hash ? 3 : 0,true);
    const box = byId('relations');
    box.innerHTML = `<div class="minor">${volumes[c.vol]}　/　${groupNo(c.group)}　${escape(g.name)}</div><p>${escape(g.role)}</p>
      <div class="siblings">${g.keys.map(id=>`<a aria-current="${id===key}" href="${chapterURL(id)}">${id}</a>`).join('')}</div>
      ${facts(key)}${connections(key)}<div class="mapEnd"><a href="../../index.html#map-${key}">查看全书图式 ↗</a><button>收起 ↑</button></div>`;
    const toggle = byId('locate');
    toggle.onclick=()=>{
      set(3);
      box.hidden = !box.hidden;
      toggle.setAttribute('aria-expanded',!box.hidden);
      toggle.querySelector('span').textContent=box.hidden?'＋':'−';
    };
    box.querySelector('button').onclick=()=>{toggle.click();toggle.focus({preventScroll:true});byId('position').scrollIntoView()};
  }

  if (byId('plate')) plate();
  if (byId('explorer')) mapHome();
  if (byId('position')) sectionMap();
})();
