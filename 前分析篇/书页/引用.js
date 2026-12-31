// 正文和引文共用段内的中文位置。保留原有的精读单元、译者补词和论证分句。
(() => {
  'use strict';
  const {key,root} = document.body.dataset;
  const {chapters,volumes} = priora;
  const section = n=>document.getElementById('p'+String(n).padStart(2,'0'));
  function passage(n) {
    const parts = [];
    let text = '';
    // 第一节的分类表另有连续译文，取连续译文，避免重复。
    for (const p of section(n).querySelectorAll(':scope > p,.copy p')) {
      const walker = document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
      for (let node; node=walker.nextNode();) {
        if (node.parentElement.closest('button,.term,[lang=grc],figure')) continue;
        parts.push({node,start:text.length});
        text+=node.data;
      }
    }
    return {parts,text};
  }

  // 校记、术语和精读边界可以落在引文中间。逐个文本节点标出，不挪动原来的按钮。
  window.PRIORA_HIGHLIGHT = item=>{
    document.body.style.removeProperty('--citeTail');
    for (const mark of document.querySelectorAll('#translation mark.citeFocus')) {
      const parent = mark.parentNode;
      mark.replaceWith(...mark.childNodes);
      parent.normalize();
    }
    if (!item) return;
    let first;
    for (const {p,text,focus} of item.quotes) {
      if (!focus) continue;
      const copy = passage(p);
      const context = copy.text.indexOf(text), offset = text.indexOf(focus);
      if (context<0 || offset<0) continue;
      const start = context+offset, end = start+focus.length;
      for (const part of copy.parts) {
        const {node} = part;
        const left = Math.max(0,start-part.start), right = Math.min(node.length,end-part.start);
        if (left>=right) continue;
        const range = document.createRange();
        range.setStart(node,left);
        range.setEnd(node,right);
        const mark = document.createElement('mark');
        mark.className = 'citeFocus';
        range.surroundContents(mark);
        first ||= mark;
      }
    }
    if (!first) return;
    if (document.querySelector('#flow[hidden] .citeFocus')) document.getElementById('toggle').click();
    // 引用常指向节末。只在底部空间不够居中时补足余量，退出引用即撤去。
    const rect = first.getClientRects()[0];
    if (!rect) return;
    const top = scrollY+rect.top+(rect.height-innerHeight)/2;
    const tail = Math.ceil(top+innerHeight-document.documentElement.scrollHeight);
    if (tail>0) document.body.style.setProperty('--citeTail',tail+'px');
    scrollTo({top,behavior:'instant'});
  };

  const refs = (window.PRIORA_REFS || []).filter(item=>item.from===key);
  const glosses = document.querySelectorAll('#translation .gloss');
  if (!refs.length && !glosses.length) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'citePanel';
  dialog.setAttribute('aria-labelledby','citeTitle');
  dialog.innerHTML = `<div class="citeHead"><span id="citeTitle"></span><button type="button" aria-label="关闭引用">×</button></div>
    <div class="citeText" tabindex="0" autofocus role="region" aria-label="引用译文"></div>`;
  document.body.append(dialog);
  const title = dialog.querySelector('#citeTitle'), body = dialog.querySelector('.citeText');
  let anchor;
  function place() {
    if (!dialog.open) return;
    const gap = 10, vh = innerHeight;
    const box = anchor.getBoundingClientRect();
    const bar = document.querySelector('.barTop').getBoundingClientRect();
    const above = box.top-bar.height-2*gap, below = vh-box.bottom-2*gap;
    const room = Math.min(vh-2*gap,Math.max(above,below));
    // 横屏不足一行译文时，优先留出关闭和滚动的位置。
    dialog.style.maxHeight = (room<104 ? vh-2*gap : room)+'px';
    const w = dialog.offsetWidth, h = dialog.offsetHeight;
    const top = below>=h || below>=above ? box.bottom+gap : box.top-h-gap;
    dialog.style.top = Math.max(gap,Math.min(vh-h-gap,top))+'px';
    // 锁定滚动时 Chrome 的 clientWidth 会包含预留的滚动条，按书眉的实际边界排。
    dialog.style.left = Math.max(bar.left+gap,Math.min(bar.right-w-gap,box.left+(box.width-w)/2))+'px';
  }
  addEventListener('resize',place);
  const close = dialog.querySelector('button');
  close.onclick = ()=>dialog.close();
  dialog.addEventListener('click',ev=>{
    if (ev.target!==dialog) return;
    const r = dialog.getBoundingClientRect();
    if (ev.clientX<r.left || ev.clientX>r.right || ev.clientY<r.top || ev.clientY>r.bottom) dialog.close();
  });
  dialog.addEventListener('close',()=>{
    if (!dialog.open) anchor.setAttribute('aria-expanded','false');
  });

  const label = item=>{
    const target = chapters[item.to];
    return volumes[target.vol]+target.label+'　'+item.ref;
  };
  function appendQuote(button,item,single) {
    const link = document.createElement('a');
    const toc = document.body.classList.contains('pinned') ? '?toc=1' : '';
    link.href = root+chapters[item.to].path+toc+'#cite-'+item.id;
    link.textContent = label(item)+' ↗';
    link.className = 'citeLink';
    if (single) link.id = 'citeLink';
    (single ? title : body).append(link);
    link.onclick = ev=>{
      if (ev.button || ev.metaKey || ev.ctrlKey || ev.altKey || ev.shiftKey) return;
      dialog.close();
      window.PRIORA_GO?.(ev,item,button);
    };
    for (const {text,focus} of item.quotes) {
      const p = document.createElement('p');
      const i = focus ? text.indexOf(focus) : -1;
      if (i<0) p.textContent = text;
      else {
        const mark = document.createElement('mark');
        mark.textContent = focus;
        p.append(text.slice(0,i),mark,text.slice(i+focus.length));
      }
      body.append(p);
    }
  }
  // 译注与引用共用随文浮窗。译注只读所点词的资料，不增加跳转记录。
  function show(button,items) {
    if (anchor && anchor!==button) anchor.setAttribute('aria-expanded','false');
    anchor = button;
    dialog.classList.toggle('glossPanel',!items);
    close.setAttribute('aria-label',items ? '关闭引用' : '关闭译注');
    body.setAttribute('aria-label',items ? '引用译文' : '译注内容');
    body.replaceChildren();
    if (items) {
      title.textContent = items.length===1 ? '' : `所引前文　${items.length} 处`;
      for (const item of items) appendQuote(button,item,items.length===1);
    } else {
      const {ref,greek,gloss} = button.dataset;
      title.textContent = '译注 · '+button.closest('.glossAnchor').textContent;
      const source = document.createElement('p'), word = document.createElement('span');
      word.lang = 'grc';
      word.textContent = greek;
      source.append(word,'　'+ref);
      const explanation = document.createElement('p');
      explanation.textContent = gloss;
      body.append(source,explanation);
    }
    button.setAttribute('aria-expanded','true');
    button.focus({preventScroll:true});
    dialog.showModal();
    body.scrollTop = 0;
    place();
  }

  // 精读在文档上监听整句的点击和按键。只让「注」按钮响应这次操作。
  for (const button of glosses) {
    button.onkeydown = ev=>{
      if (ev.key==='Enter' || ev.key===' ') ev.stopPropagation();
    };
    button.onclick = ev=>{
      ev.stopPropagation();
      document.querySelector('#panel:not([hidden]) #dismiss')?.click();
      show(button);
    };
  }

  // 一句可同时回指前两格的证明。共用一个标志，各处引文单列出处。
  const groups = new Map();
  for (const item of refs) {
    const id = item.at+':'+item.cue;
    if (!groups.has(id)) groups.set(id,[]);
    groups.get(id).push(item);
  }
  for (const items of groups.values()) {
    const [item] = items;
    const {parts,text} = passage(item.at);
    const index = text.indexOf(item.cue);
    if (index<0) continue;
    const end = index+item.cue.length;
    const {node,start} = parts.find(part=>part.start+part.node.length>=end);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'citeMark';
    button.dataset.cite = item.id;
    button.dataset.cites = items.map(r=>r.id).join(' ');
    button.setAttribute('aria-label','查看引用，'+items.map(label).join('，'));
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls',dialog.id);
    button.setAttribute('aria-expanded','false');
    button.onclick = ()=>show(button,items);
    const sup = document.createElement('sup');
    sup.className = 'citeAnchor';
    sup.append(button);
    // 精读单元本身可点击。初稿只拆文字，不改变图示按顺序取用的分句元素。
    const unit = node.parentElement.closest('[data-u],[data-form],.glossAnchor');
    if (unit) unit.after(sup);
    else if (end-start===node.length) node.after(sup);
    else node.splitText(end-start).before(sup);
  }
})();
