// 全书图式下按中文段落读前后文。引文有确切段号，审读材料只按希文页行定位。
(() => {
  'use strict';
  const {chapters,edges} = priora;
  const ranges = window.PRIORA_PARAS, refs = window.PRIORA_REFS;
  if (!ranges || !refs) return;
  const pad = n => String(n).padStart(2,'0');
  const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const line = (k,span) => `${chapters[k].path}#L${span.split('–')[0]}`;
  const passage = (k,p) => `${chapters[k].path}#p${pad(p)}`;
  const compare = new Intl.Collator('en',{numeric:true}).compare;
  // 两段共用分界行时，排除仅在首尾相接的段。单行证据保留两种可能。
  function paragraphs(k,span) {
    const [a,b] = span.split('–');
    return (ranges[k] || []).flatMap(([first,last],i)=>{
      const overlap = compare(first,b)<0 && compare(last,a)>0;
      const single = (a===b || first===last) && compare(first,b)<=0 && compare(last,a)>=0;
      return overlap || single ? [i+1] : [];
    });
  }

  const matched = new Set(refs.map(r=>r.edge));
  const links = refs.map(r=>({...r,kind:'回指',here:[r.at],there:r.quotes.filter(q=>q.focus).map(q=>q.p)}));
  for (const e of edges) {
    if (matched.has(e.id)) continue;
    links.push({...e,from:e.after,to:e.before,here:paragraphs(e.after,e.use),there:paragraphs(e.before,e.source)});
  }

  function entry(e) {
    const kind = e.kind==='回指' ? 'recall' : 'apply';
    const caption = (k,list) => `${k} 第 ${list.join('、')} 段`;
    const use = e.cue ? passage(e.from,e.at) : line(e.from,e.use);
    const source = e.cue ? `${chapters[e.to].path}#cite-${e.id}` : line(e.to,e.source);
    const label = e.cue ? (e.from===e.to && e.there.includes(e.at) ? '段内回指' : '回指') : e.kind==='回指' ? '回指待核' : '运用';
    const left = e.cue ? caption(e.from,e.here) : `${e.from}　${e.use}`;
    const right = e.cue ? caption(e.to,e.there) : `${e.to}　${e.source}`;
    return `<div class="paraLink ${kind}" data-link="${e.id}">
      <div class="paraEnds"><a href="${use}" aria-label="${left}，${e.cue?'读回指句所在段落':'读希腊文'}">${left}</a>
        <span>${label}</span><a href="${source}" aria-label="${right}，${e.cue?'读所引原句':'读希腊文'}">${right}</a></div>
      ${e.cue?`<div class="paraCue">${escape(e.cue)}</div>`:''}</div>`;
  }

  // 段号换行后，跨行的弧线从左边绕过中间各行。
  function connect(svg,buttons,local,selected) {
    const points = buttons.map(b=>[b.offsetLeft+b.offsetWidth/2,b.offsetTop+b.querySelector('i').offsetTop+4]);
    const paths = new Map();
    for (const e of local) for (const p of e.there) {
      if (p===e.at) continue;
      const [x,y] = points[e.at-1], [a,b] = points[p-1];
      const rise = Math.min(52,17+Math.abs(a-x)*.085);
      const side = 4+(p%4)*3;
      const d = y===b ? `M${x} ${y}C${x} ${y-rise} ${a} ${y-rise} ${a} ${b}` :
        `M${x} ${y}C${x} ${y-40} ${side} ${y-20} ${side} ${y-40}V${b}C${side} ${b-40} ${a} ${b-40} ${a} ${b}`;
      const muted = selected && selected!==p && selected!==e.at;
      paths.set(d,`<path d="${d}"${muted?' class="muted"':''}/>`);
    }
    svg.innerHTML = [...paths.values()].join('');
  }

  let observer;
  window.PRIORA_PARAGRAPH_MAP = (pick,k) => {
    observer?.disconnect();
    if (!ranges[k]?.length) return;
    const active = links.filter(e=>e.from===k || e.to===k);
    const local = active.filter(e=>e.from===e.to).sort((a,b)=>a.at-b.at);
    const related = p => active.filter(e=>(e.from===k && e.here.includes(p)) || (e.to===k && e.there.includes(p)));
    const map = document.createElement('section');
    map.className = 'paragraphMap';
    map.setAttribute('aria-labelledby','paraHeading');
    const nodes = ranges[k].map(([a,b],i)=>{
      const p = i+1, near = related(p);
      const internal = near.some(e=>e.from===e.to), cross = near.some(e=>e.from!==e.to);
      const label = `第 ${p} 段，${a}–${b}${internal?'，有同节回指':''}${cross?'，有跨节联系':''}`;
      return `<button type="button" data-para="${p}" class="${internal?'internal':''} ${cross?'external':''}" aria-controls="paraDetail" aria-pressed="false" aria-label="${label}" title="${label}"><i></i>${pad(p)}</button>`;
    });
    map.innerHTML = `<div class="paraHeading"><h4 id="paraHeading">${k}　段落图 <small>共 ${nodes.length} 段</small></h4>
      <button type="button" class="allParas" disabled>回到全节</button></div>
      <div class="paraPlot" role="group" aria-label="选择段落"><svg aria-hidden="true"></svg>${nodes.join('')}</div>
      <p class="info">${local.length?'虚线连同节回指，':''}外圈标出有跨节联系的段落。点段号看前后文。</p>
      <div id="paraDetail" aria-live="polite"></div>`;
    (pick.querySelector('.arcs') || pick.querySelector('.facts')).after(map);
    const buttons = [...map.querySelectorAll('[data-para]')];
    const reset = map.querySelector('.allParas'), detail = map.querySelector('#paraDetail');
    const svg = map.querySelector('svg');
    let selected;
    const draw = ()=>connect(svg,buttons,local,selected);
    // 尽量均分每一行，避免长节只余一个段号另起一行。
    function arrange() {
      const cols = Math.max(1,Math.floor((svg.parentElement.clientWidth-32)/42));
      const rows = Math.ceil(nodes.length/cols);
      svg.parentElement.style.gridTemplateColumns = `repeat(${Math.ceil(nodes.length/rows)},1fr)`;
      draw();
    }
    function show(p) {
      selected = p;
      reset.disabled = !p;
      buttons.forEach((button,i)=>{
        button.setAttribute('aria-pressed',i+1===p);
        // 选段后按 Tab 直接读两端，方向键仍能换段。
        button.tabIndex = !p || i+1===p ? 0 : -1;
      });
      draw();
      if (!p) {
        detail.innerHTML = local.length ? `<h5>同节回指　${local.length} 处</h5><p class="info">左读回指所在段，右读所引原句。</p>${local.map(entry).join('')}` :
          '<p class="info">本节暂未收录同节回指。</p>';
        return;
      }
      const span = ranges[k][p-1].join('–');
      const list = related(p);
      const earlier = list.filter(e=>e.from===k && e.here.includes(p));
      const later = list.filter(e=>!earlier.includes(e));
      const group = (name,items)=>items.length ? `<h5>${name}　${items.length} 处</h5>${items.map(entry).join('')}` : '';
      detail.innerHTML = `<div class="paraRead"><a href="${passage(k,p)}">读第 ${p} 段 ↗</a><a href="${line(k,span)}">希腊文　${span}</a></div>
        ${list.some(e=>e.cue)?'<p class="info">左读回指所在段，右读所引原句。</p>':''}
        ${list.some(e=>!e.cue)?'<p class="info">标页行的联系按原文范围推定段落，点页行可查希腊文。</p>':''}
        ${group('本段所据的前文',earlier)}${group('用到本段的后文',later)}
        ${list.length?'':'<p class="info">本段暂未收录联系。</p>'}`;
    }
    for (const [i,button] of buttons.entries()) {
      button.onclick = ()=>{
        show(i+1===selected ? 0 : i+1);
        if (selected && detail.getBoundingClientRect().top>innerHeight-140) button.scrollIntoView({block:'start'});
      };
      button.onkeydown = ev=>{
        if (ev.key==='Escape' && selected) {show(0);return}
        const next = {ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:buttons.length-1}[ev.key];
        if (buttons[next]) {ev.preventDefault();buttons[next].focus()}
      };
    }
    reset.onclick = ()=>{buttons[selected-1].focus({preventScroll:true});show(0)};
    observer = new ResizeObserver(arrange);
    observer.observe(svg.parentElement);
    show(0);
  };
})();
