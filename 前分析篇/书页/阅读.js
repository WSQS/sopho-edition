(() => {
  'use strict';
  const {chapters,groups,volumes} = priora;
  const {key,root} = document.body.dataset;
  const get = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const toc = get('contents'), open = get('drawerOpen'), pin = get('pin');
  const wide = matchMedia('(min-width:1210px)');
  const here = chapters[key];
  const book = new URL(root+'index.html',location.href);
  const directory = new URL('.',book).href;
  get('shelf').innerHTML = `<a href="${root}index.html">前分析篇　·　封面</a><a href="${root}index.html#map${here?'-'+key:''}">全书图式</a>`+
    Object.entries(volumes).map(([v,name])=>`<details ${v===(here?.vol||key||'I')?'open':''}><summary>${name}</summary><a href="${root}${name}/index.html">卷扉页与目录 ↗</a>${groups.filter(g=>chapters[g.keys[0]].vol===v).map(g=>
      `<div class="shelfTitle">${esc(g.name)}</div>${g.keys.map(k=>`<a href="${root}${chapters[k].path}" ${k===key?'aria-current="page"':''}><i>${k.slice(k.indexOf('.')+1)}</i>${esc(chapters[k].title)}</a>`).join('')}`).join('')}</details>`).join('');

  function isPinned() {return document.body.classList.contains('pinned')}
  function showList(fixed) {
    if(toc.open) toc.close();
    document.body.classList.toggle('pinned', fixed);
    pin.textContent=fixed?'取消固定':'固定目录';
    pin.setAttribute('aria-pressed',fixed);
    if (fixed) toc.show(); else toc.showModal();
    open.setAttribute('aria-expanded',true);
    const selected = get('shelf').querySelector('[aria-current]');
    if (selected) {
      selected.closest('details').open=true;
      const shelf=get('shelf');
      shelf.scrollTop+=selected.getBoundingClientRect().top-shelf.getBoundingClientRect().top-shelf.clientHeight*.38;
    }
  }
  function hideList() {
    toc.close();
    document.body.classList.remove('pinned');
    open.setAttribute('aria-expanded',false);
  }
  open.onclick=()=>toc.open?hideList():showList(false);
  get('dismissList').onclick=hideList;
  toc.addEventListener('cancel', ev=>{ev.preventDefault();hideList()});
  pin.onclick=()=>showList(!isPinned());
  wide.addEventListener('change',()=>{if(!wide.matches && isPinned())hideList()});
  for(const dlg of all('dialog')) dlg.addEventListener('click',ev=>{
    if(ev.target!==dlg || !dlg.matches(':modal')) return;
    const r=dlg.getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom) dlg===toc?hideList():dlg.close();
  });
  // 固定只跟随本次书内翻页，不写入浏览器存储。
  if(wide.matches && new URL(location.href).searchParams.has('toc')) showList(true);
  document.addEventListener('click',ev=>{
    const a=ev.target.closest('a[href]');
    if(!a) return;
    if(toc.contains(a) && !isPinned()) hideList();
    const href=a.getAttribute('href');
    if(ev.defaultPrevented || href.startsWith('#') || ev.altKey || ev.metaKey || ev.ctrlKey || ev.shiftKey || !isPinned()) return;
    const url=new URL(href,location.href);
    if(url.href.startsWith(directory) && url.pathname.endsWith('/index.html')) {
      url.searchParams.set('toc','1');
      ev.preventDefault();
      location.assign(url);
    }
  });
  if(!here) return;

  const annotated=document.body.classList.contains('annotated');
  const marks=all('.verse'), paragraphs=all('.englishText p');
  const menu=get('menu'), dlg=get('paragraphList'), lines=get('lines');
  const source=get('sourceText');
  let mode;
  function read(next) {
    mode=next;
    document.body.dataset.mode=mode;
    get('translation').hidden=mode!=='zh';
    source.hidden=mode==='zh';
    lines.hidden=mode==='zh'||mode==='en';
    source.querySelector('.greekText').hidden=mode==='en';
    source.querySelector('.englishText').hidden=mode==='gr';
    for(const btn of all('.readingModes [data-mode]')) btn.setAttribute('aria-pressed',btn.dataset.mode===mode);
    menu.setAttribute('aria-label',here.label+(mode==='zh'?'，段落':'，页行与段落'));
  }
  function route() {
    const anchor=get(location.hash.slice(1));
    const id=anchor?.id;
    if(id && /^L\d+[ab]\d+$/.test(id)) {
      read('gr');
      if(source.classList.contains('flowing')) lines.click();
    }
    else if(id && /^E\d+$/.test(id)) read('en');
    else if(id && /^p\d+$/.test(id)) read('zh');
    else if(!mode || !id) read('zh');
    else return;
    if(anchor) anchor.scrollIntoView({block:'start'});
  }
  route();
  addEventListener('hashchange',route);
  document.addEventListener('click',ev=>{
    const a=ev.target.closest('a');
    if(a && location.hash && new URL(a.getAttribute('href'), location.href).href===location.href && /^#(L|E)\d/.test(location.hash)) route();
  });
  get('reading').querySelectorAll('button[data-mode]').forEach(button=>{
    button.onclick=()=>{
      if(mode===button.dataset.mode)return;
      if(/^#(L|E|p)\d/.test(location.hash)) history.replaceState(null,'',location.href.split('#')[0]);
      read(button.dataset.mode);
    };
  });
  lines.onclick=()=>{
    const on=source.classList.toggle('flowing');
    lines.textContent=on?'按行读':'连续读';
    lines.setAttribute('aria-pressed',!on);
  };

  // 原精读段落表只在读中文时启用，其他模式按希文的页栏、英文的自然段定位。
  menu.addEventListener('click',event=>{
    if(mode==='zh' && annotated)return;
    event.stopPropagation();
    if(mode==='zh') {
      get('paragraphLinks').innerHTML=all('.draftPassage').map(node=>
        `<a href="#${node.id}"><i>${node.querySelector('summary').textContent}</i><span>${esc(node.querySelector('p').textContent)}</span></a>`).join('');
      dlg.showModal();
      return;
    }
    const passages=marks.filter((mark,i)=>i===0||/([ab]1|[ab]\d*0)$/.test(mark.id));
    get('paragraphLinks').innerHTML=[['希腊文',passages],['英译',paragraphs]].map(([title,nodes])=>
      `<h3>${title}</h3>${nodes.map(node=>`<a href="#${node.id}"><i>${node.firstElementChild.textContent}</i><span>${esc(node.lastElementChild.textContent)}</span></a>`).join('')}`).join('');
    dlg.showModal();
  });
  dlg.querySelector('button').onclick=()=>dlg.close();
  dlg.addEventListener('click',event=>{
    const a=event.target.closest('a');
    if(a){dlg.close();if(a.hash===location.hash)route()}
  });
  if(!annotated) {
    let size=0;
    const resize=delta=>{
      const current=all('.draftPassage,.verse,.englishText p').find(node=>node.getBoundingClientRect().bottom>70);
      const y=current?.getBoundingClientRect().top;
      size=Math.max(-2,Math.min(6,size+delta));
      document.documentElement.style.setProperty('--offset',size+'px');
      get('smaller').disabled=size===-2;
      get('larger').disabled=size===6;
      if(y<85)scrollBy(0,current.getBoundingClientRect().top-y);
    };
    get('larger').onclick=()=>resize(2);
    get('smaller').onclick=()=>resize(-2);
    const progress=()=>{
      const length=document.documentElement.scrollHeight-innerHeight;
      get('progress').style.transform=`scaleX(${Math.min(1,scrollY/Math.max(length,1))})`;
    };
    addEventListener('scroll',progress,{passive:true});
    new ResizeObserver(progress).observe(document.body);
  }
  document.addEventListener('keydown',ev=>{
    if(ev.defaultPrevented||ev.repeat||ev.altKey||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.isComposing)return;
    if(document.querySelector('dialog:modal,#panel:not([hidden])')||ev.target.closest('input,textarea,select,[contenteditable]')||!getSelection().isCollapsed)return;
    if(ev.key==='Escape'&&isPinned()){hideList();open.focus();return}
    if(!['ArrowLeft','ArrowRight'].includes(ev.key))return;
    const link=document.querySelector(ev.key==='ArrowLeft'?'.turns a.earlier':'.turns a.later');
    if(link){ev.preventDefault();link.click()}
  });
})();
