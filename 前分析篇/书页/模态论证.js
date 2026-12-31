// 第八至二十二节。各节列出逐步读法，图、原句与页行共用同一组步骤。
function modalFigures(compose) {
  'use strict';
  const chapter = Number(document.body.dataset.key.slice(2));
  const letters = '甲乙丙丁己';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const section = n=>document.getElementById('p'+String(n).padStart(2,'0'));
  const diagrams = [], passages = new Map();

  // 先收齐本段所有步骤的起止点。两步可共用半句，词后的「注」始终跟着原词。
  function c(n,quote) {
    const p = section(n).querySelector(':scope > p');
    const text = p.textContent, start = text.indexOf(quote), end = start+quote.length;
    if (!quote || start<0 || start!==text.lastIndexOf(quote)) throw Error(`I.${chapter}.${n} 请核对图示原句 ${quote}`);
    if (!passages.has(p)) passages.set(p,[]);
    const piece = {p,start,end,quote,units:[]};
    passages.get(p).push(piece);
    return [piece];
  }
  function split(p,pieces) {
    const cuts = [...new Set(pieces.flatMap(r=>[r.start,r.end]))].sort((a,b)=>a-b);
    let pos = 0;
    for (const node of [...p.childNodes]) {
      const end = pos+node.textContent.length;
      let rest = node;
      for (const stop of [...cuts.filter(x=>pos<x && x<end),end]) {
        const unit = rest.nodeType===Node.TEXT_NODE ? document.createElement('span') : rest;
        if (unit!==rest) {
          const next = stop===end ? null : rest.splitText(stop-pos);
          rest.before(unit);
          unit.append(rest);
          rest = next;
        } else if (stop!==end) throw Error('请保留完整的译注词 '+node.textContent);
        for (const r of pieces) if (r.start<=pos && stop<=r.end) r.units.push(unit);
        pos = stop;
      }
    }
  }

  // 只连接相邻两行中的同一词项。线条相交时，两词对调了位置。
  function network(rows,names,color) {
    const points = rows.map(([,pair])=>Array.isArray(pair)?pair:[...pair]);
    const xs = [55,281], ys = [26,98,177];
    let paths = '', lines = '';
    for (const [i,pair] of points.entries()) {
      const y = ys[i], relation = rows[i][2];
      const widths = [];
      for (const [j,letter] of pair.entries()) {
        const x = xs[j], name = names[letters.indexOf(letter)] || letter;
        const font = Math.min(24,92/name.length);
        widths.push(font*name.length/2);
        lines += `<text class="${color(letter)}" x="${x}" y="${y+font*.35}" font-size="${font}">${name}</text>`;
        const k = points[i+1]?.indexOf(letter) ?? -1;
        if (k<0) continue;
        const a = y+17, b = ys[i+1]-17, mid = (a+b)/2;
        const d = `M${x} ${a}C${x} ${mid} ${xs[k]} ${mid} ${xs[k]} ${b}`;
        if (k!==j) paths+=`<path class="under" d="${d}"/>`;
        paths += `<path class="${color(letter)}" d="${d}"/>`;
      }
      const gap = Math.min(59,relation.length*8+7);
      const left = xs[0]+widths[0]+5, right = xs[1]-widths[1]-5;
      const short = relation.length>6 ? ' textLength="106" lengthAdjust="spacingAndGlyphs"' : '';
      lines+=`<path class="rule" d="M${left} ${y}H${168-gap}M${168+gap} ${y}H${right}"/>
        <text class="relation" x="168" y="${y+5}"${short}>${relation}</text>`;
    }
    return `<svg class="modalGraph" viewBox="0 0 336 204" aria-hidden="true">${paths}${lines}</svg>`;
  }

  // 一步有时用到相隔数段的几句话。每段只列一次页行，摘句仍取正文原字。
  function excerpts(refs) {
    const block = document.createElement('div');
    const groups = new Map();
    for (const {p,quote} of refs) {
      if (!groups.has(p)) groups.set(p,new Set());
      groups.get(p).add(quote);
    }
    for (const [p,quotes] of groups) {
      const source = p.closest('section').querySelector('.draftSource a');
      const line = document.createElement('div');
      const link = document.createElement('a');
      link.href = source.hash;
      link.textContent = source.textContent.split('　')[0]+' ↗';
      link.setAttribute('aria-label','读本段希腊文 '+link.textContent);
      line.append(link,document.createTextNode([...quotes].join(' …… ')));
      block.append(line);
    }
    return block;
  }

  function draw(n,title,variants) {
    const {figure,counter,terms,ranges,reading,note} = termScene(section(n),title);
    figure.classList.add('modalProof');
    const link = document.createElement('a');
    const toggle = document.createElement('button');
    const quotes = document.createElement('div');
    quotes.className = 'stepQuotes';
    quotes.id = 'quotes-'+n;
    quotes.hidden = true;
    toggle.type = 'button';
    toggle.className = 'quoteToggle';
    toggle.textContent = '本步原句';
    toggle.setAttribute('aria-controls',quotes.id);
    toggle.setAttribute('aria-expanded','false');
    toggle.onclick = ()=>{
      quotes.hidden = !quotes.hidden;
      toggle.setAttribute('aria-expanded',String(!quotes.hidden));
    };
    counter.before(link,toggle);
    figure.querySelector('figcaption').after(quotes);
    const options = document.createElement('div');
    options.className = 'modeOptions';
    options.setAttribute('role','group');
    options.setAttribute('aria-label',title);
    if (variants.length>1) {
      for (const v of variants) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = v.name;
        options.append(b);
      }
      quotes.after(options);
    }
    // 同图不同组和各步共占一格。读者来回切换时，步骤钮留在同一位置。
    const pages = document.createElement('div');
    pages.className = 'modalPages';
    pages.setAttribute('aria-live','polite');
    pages.setAttribute('aria-atomic','true');
    reading.removeAttribute('aria-live');
    reading.replaceWith(pages);
    const labels = variants[0].steps.map(step=>step[0]);
    const common = [10,17,18,19].includes(chapter) ? '甲' : chapter===11 || chapter>=20 ? '丙' : '乙';
    const frames = variants.map(v=>{
      const middle = v.middle || common;
      const outer = middle==='甲'?'乙':'甲';
      const color = l=>l===middle?'middleTerm':l===outer?'outerTerm':'';
      const word = (l,name=l)=>`<b class="${color(l)}" data-term="${letters.indexOf(l)}">${name}</b>`;
      const list = (v.terms || []).map((name,k)=>`<div>${word(letters[k])}<i></i>${word(letters[k],name)}</div>`).join('');
      if (v.steps.length!==labels.length) throw Error(title+' 请核对步数');
      return v.steps.map(([label,refs,tip,...rows],i)=>{
        if (label!==labels[i] || rows.length!==3) throw Error(title+' 请核对步骤 '+label);
        const mapping = Boolean(list && !i);
        const names = !mapping && v.terms || [];
        const tokens = v.emphasis || (names.length ? names : [...letters]);
        const matcher = new RegExp([...tokens].sort((a,b)=>b.length-a.length).join('|'),'g');
        const text = reading.cloneNode(true);
        for (const [j,[heading,,,phrase]] of rows.entries()) {
          const row = text.children[j];
          row.firstElementChild.textContent = heading;
          row.lastElementChild.innerHTML = phrase.replace(matcher,s=>word(letters[tokens.indexOf(s)],s));
        }
        pages.append(text);
        const hint = document.createElement('div');
        hint.textContent = tip;
        if (v.compare) {
          const a = document.createElement('a');
          a.href = v.compare[1];
          a.textContent = v.compare[0]+' ↗';
          hint.append(' ',a);
        }
        note.append(hint);
        const excerpt = excerpts(refs);
        quotes.append(excerpt);
        const graph = v.picture ? v.picture(i) : network(rows,names,color);
        return {text,hint,refs,excerpt,graph,list,mapping};
      });
    });
    let variant = 0;
    function paint(i) {
      const current = frames[variant][i];
      for (const frame of frames.flat()) frame.text.inert = frame.hint.inert = frame.excerpt.inert = frame!==current;
      const {text,excerpt,graph,list,mapping} = current;
      const source = excerpt.querySelector('a');
      link.href = source.hash;
      link.textContent = source.textContent;
      link.setAttribute('aria-label',source.getAttribute('aria-label'));
      counter.textContent = `第 ${i+1} / ${labels.length} 步`;
      [...options.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===variant)));
      terms.innerHTML = list;
      terms.inert = !mapping;
      ranges.inert = !!mapping;
      ranges.innerHTML = graph;
      if (reduced.matches) return;
      if (i===1 && list) animateTerms(terms,text);
      for (const path of ranges.querySelectorAll('.modalGraph path:not(.rule,.under)')) {
        path.setAttribute('pathLength','1');
        path.animate({strokeDasharray:['0 1','1 1']},{duration:430,easing:'ease-in-out'});
      }
      ranges.querySelector('.witnessPoint')?.animate({opacity:[.2,1]},{duration:360});
      text.lastElementChild.animate({opacity:[.28,1]},{duration:350});
    }
    const show = proofSteps(figure,labels,i=>frames[variant][i].refs.flatMap(r=>r.units),paint);
    [...options.children].forEach((button,k)=>button.onclick=()=>{variant=k;show()});
  }
  compose({c,fig:(n,title,...variants)=>diagrams.push({n,title,variants})});
  for (const [p,pieces] of passages) split(p,pieces);
  for (const {n,title,variants} of diagrams) draw(n,title,variants);
  const guide = chapter===12 ? '点步骤，对照原句与结论。' :
    '词项图左列为谓项，右列为主项。连线标出同一词项。点步骤高亮正文，点“本步原句”就地对读。';
  document.querySelector('.draftGuide').append(document.createElement('br'),guide);
}
