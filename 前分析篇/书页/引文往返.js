// 一次查引文只增加一个历史条目。出发处的状态留在原条目，逐级返回沿用浏览器的后退。
(() => {
  'use strict';
  const {key} = document.body.dataset;
  const {chapters,volumes} = priora;
  const refs = (window.PRIORA_REFS || []).filter(r=>r.to===key);
  const get = id=>document.getElementById(id);
  const all = selector=>[...document.querySelectorAll(selector)];
  const fontSize = ()=>parseInt(document.documentElement.style.getPropertyValue('--offset')) || 0;
  const pinned = ()=>document.body.classList.contains('pinned');
  const groups = ['#figure .choices','#figure .modalKinds','.whiteThings > [role=group]','.scopeLines','.modeOptions'];
  const choices = ()=>all(groups.map(group=>group+' button[aria-pressed]').join(','));
  const premises = ()=>all('#figure select,.conversion select');
  const proofs = ()=>all('.conversionSteps');
  const units = ()=>all('#translation [data-u],.draftPassage > p > span');
  const details = ()=>all('.draftPassage > details,#shelf details');
  const quotes = ()=>all('.modalProof .quoteToggle');
  const isPressed = button=>button.getAttribute('aria-pressed')==='true';
  const back = document.createElement('button');
  back.type = 'button';
  back.id = 'citeBack';
  back.hidden = true;
  back.onclick = ()=>history.go(-(history.state?.prioraCite?.distance || 1));
  document.querySelector('.tools .spring').before(back);

  function snapshot(anchor) {
    return {
      y:scrollY, height:innerHeight, top:anchor.getBoundingClientRect().top, mark:anchor.dataset.cite,
      size:fontSize(), pinned:pinned(), shelf:get('shelf').scrollTop, open:details().map(d=>d.open),
      relations:!get('relations').hidden, stage:+get('trace').dataset.step,
      group:all('#trace .arch').findIndex(a=>a.classList.contains('picked')),
      flowing:get('sourceText').classList.contains('flowing'),
      flow:get('flow')?.hidden, negative:get('linkWord')?.textContent, words:get('words')?.textContent,
      frame:key==='I.1' && get('replay').getAttribute('aria-label'),
      pressed:choices().map(isPressed), premises:premises().map(s=>s.selectedIndex),
      quotes:quotes().map(button=>button.getAttribute('aria-expanded')==='true'),
      steps:proofs().map(row=>[...row.children].findIndex(isPressed)),
      sources:units().flatMap((unit,i)=>unit.classList.contains('proofSource') ? [i] : [])
    };
  }

  // 通过原控件恢复，保证再放大、切换前提或点下一步时从读者选过的状态继续。
  function resize(size) {
    const diff = size-fontSize();
    for (let i=0; i<Math.abs(diff); i+=2) get(diff>0?'larger':'smaller').click();
  }
  function restore(view) {
    resize(view.size);
    if (view.pinned!==pinned() && matchMedia('(min-width:1210px)').matches) {
      get(view.pinned?'pin':'dismissList').click();
    }
    details().forEach((d,i)=>d.open=view.open[i]);
    get('shelf').scrollTop = view.shelf;
    if (view.relations===get('relations').hidden) get('locate').click();
    const trace = get('trace'), arches = all('#trace .arch');
    get('mapEnd').click();
    if (!arches[view.group]?.classList.contains('picked')) {
      // 从卷级展开指定论题，无需等上一个论题的收拢动画。
      get('mapBack').click();
      get('mapBack').click();
      arches[view.group]?.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    }
    for (let n=+trace.dataset.step; n>view.stage; n--) get('mapBack').click();
    if (view.flowing!==get('sourceText').classList.contains('flowing')) get('lines').click();
    if (get('flow')?.hidden!==view.flow) get('toggle').click();
    if (get('linkWord')?.textContent!==view.negative) get('negate').click();
    if (get('words')?.textContent!==view.words) get('words').click();
    if (view.frame && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const replay = get('replay');
      for (let n=0; n<4 && replay.getAttribute('aria-label')!==view.frame; n++) replay.click();
    }
    choices().forEach((button,i)=>{
      if (isPressed(button)!==view.pressed[i] && (view.pressed[i] || button.closest('.scopeLines'))) button.click();
    });
    premises().forEach((select,i)=>{
      select.selectedIndex = view.premises[i];
      select.dispatchEvent(new Event('change'));
    });
    quotes().forEach((button,i)=>{
      if ((button.getAttribute('aria-expanded')==='true')!==Boolean(view.quotes?.[i])) button.click();
    });
    proofs().forEach((row,i)=>{
      const button = row.children[view.steps[i]];
      if (button && !isPressed(button)) button.click();
    });
    // 一页可以有多幅图，正文只标出最后操作的那幅图的依据。
    units().forEach((unit,i)=>unit.classList.toggle('proofSource',view.sources.includes(i)));
    for (const figure of all('#figure,.conversion,.scopeLines')) {
      figure.getAnimations({subtree:true}).forEach(a=>a.cancel());
    }
  }

  function returnTo(view) {
    const anchor = all('.citeMark').find(button=>button.dataset.cite===view.mark);
    // 节首图式和阅读栏改变正文位置。测量时清掉旧锚点，避免 Firefox 在定位后再次补滚。
    const style = document.documentElement.style, previous = style.overflowAnchor;
    style.overflowAnchor = 'none';
    const rect = anchor?.getBoundingClientRect();
    const top = innerHeight===view.height ? view.top : Math.min(view.top,innerHeight-60);
    const y = rect?.height && view.top>=0 && view.top<view.height ? scrollY+rect.top-top : view.y;
    scrollTo({top:y,behavior:'instant'});
    style.overflowAnchor = previous;
    anchor?.focus({preventScroll:true});
  }

  // 只把这次跳转的编号和字号交给下一页。旧浏览器用一次性片段，落地就恢复可分享的网址。
  const nav = window.navigation;
  const remember = prioraCite=>history.replaceState({...history.state,prioraCite},'');
  function arrival() {
    const fragment = location.hash.match(/^#cite-([a-zA-Z0-9-]+)~(-2|[0246])$/);
    if (fragment) {
      history.replaceState(history.state,'','#cite-'+fragment[1]);
      if (history.length>1) return {id:fragment[1],size:+fragment[2]};
    }
    if (nav?.currentEntry) return nav.entries()[nav.currentEntry.index-1]?.getState()?.prioraLink;
  }
  const link = arrival();
  if (link && location.hash==='#cite-'+link.id && !history.state?.prioraCite) {
    remember(link);
  }

  window.PRIORA_GO = (event,item,anchor)=>{
    if (event.button || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const url = new URL(event.currentTarget.href);
    const view = snapshot(anchor);
    remember({...history.state?.prioraCite,view});
    const target = {id:item.id,size:view.size,keyboard:event.detail===0};
    if (item.to===key) {
      const same = new URL(location.href);
      same.hash = url.hash;
      if (view.pinned) same.searchParams.set('toc','1');
      else same.searchParams.delete('toc');
      history.pushState({prioraCite:target},'',same);
      route();
    } else {
      if (nav?.currentEntry) {
        nav.updateCurrentEntry({state:{...nav.currentEntry.getState(),prioraLink:target}});
      } else url.hash+='~'+target.size;
      location.assign(url);
    }
  };

  // 查阅中仍可点本节的段号和原文。普通后退按页行走，临时入口一次退到引出处。
  let current, following;
  document.addEventListener('click',event=>{
    if (!current?.id || event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // 阅读.js 切换文本时会清掉 #L、#E、#p 和当前条目的 state。
    if (event.target.closest('.readingModes [data-mode]') && !history.state?.prioraCite) remember(current);
    const a = event.target.closest('a[href^="#"]');
    if (a && a.hash!==location.hash && !a.hash.startsWith('#cite-')) {
      following = {url:a.href,state:{id:current.id,size:fontSize(),distance:(current.distance || 1)+1}};
    }
  });
  addEventListener('hashchange',event=>{
    if (following?.url===event.newURL && !history.state?.prioraCite) remember(following.state);
    following = null;
    schedule();
  });

  let active, pending;
  function route() {
    const item = refs.find(r=>'#cite-'+r.id===location.hash);
    current = history.state?.prioraCite;
    const view = current?.view;
    const origin = refs.find(r=>r.id===current?.id);
    if (!item && !active && !view && !origin && back.hidden) return;
    active = item;
    back.hidden = !origin;
    if (origin) {
      const from = chapters[origin.from];
      const volume = from.vol===chapters[key].vol ? '' : volumes[from.vol];
      back.textContent = '↩ 返回'+volume+from.label+'　'+origin.use.split('–')[0];
    }
    if ((item || view) && document.body.dataset.mode!=='zh') document.querySelector('.readingModes [data-mode=zh]').click();
    if (view) {
      // 返回后再从图式或地址栏打开同一条引文，不沿用上一次的来源。
      const state = nav?.currentEntry?.getState();
      if (state?.prioraLink) {
        delete state.prioraLink;
        nav.updateCurrentEntry({state});
      }
      restore(view);
    } else if (origin) resize(current.size);
    window.PRIORA_HIGHLIGHT(item || null);
    if (view) returnTo(view);
    else if (item && current?.keyboard) back.focus({preventScroll:true});
  }
  // 阅读脚本也会按 #p、#L 路由。等浏览器恢复表单和段落位置后，最后按原来的“引”校准。
  function schedule() {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(route);
  }
  addEventListener('pageshow',schedule);
  addEventListener('popstate',schedule);
  document.fonts.ready.then(schedule);
})();
