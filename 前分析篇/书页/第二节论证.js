(() => {
  'use strict';
  const article = document.querySelector('body[data-key="I.2"] #translation article');
  if (!article || article.querySelector('.conversion')) return;

  const arrow = '<svg class="icon" aria-hidden="true"><use href="#ico-arrow"/></svg>';
  const citations = {
    p06:[[2],[4],[5,6],[3]],
    p07:[[1],[3],[3],[4],[2]],
    p08:[[2],[4],[4],[2,4],[3]],
    p09:[[2],[3],[1,4]]
  };
  function trace(figure,i) {
    const section = figure.closest('section');
    const refs = citations[section.id][i];
    article.querySelectorAll('.proofSource').forEach(unit=>unit.classList.remove('proofSource'));
    for (const n of refs) section.querySelector(`[data-u="${n}"]`).classList.add('proofSource');
  }
  function steps(figure, names, paint) {
    figure.classList.add('conversion');
    const controls = document.createElement('div');
    controls.className = 'conversionSteps';
    controls.setAttribute('role','group');
    controls.setAttribute('aria-label','图示步骤');
    controls.innerHTML = `<button type="button" aria-label="上一步">${arrow}<span>上一步</span></button>
      ${names.map(name => `<button type="button">${name}</button>`).join('')}
      <button type="button" aria-label="下一步"><span>下一步</span>${arrow}</button>`;
    figure.append(controls);
    const [back, ...choices] = controls.querySelectorAll('button');
    const next = choices.pop();
    let current;
    function show(i, initial=false) {
      if (i < 0 || i >= names.length) return;
      if (!initial) trace(figure,i);
      if (i === current) return;
      current = i;
      figure.dataset.step = i + 1;
      choices.forEach((button,j) => button.setAttribute('aria-pressed',String(i === j)));
      const active = document.activeElement;
      back.disabled = !i;
      next.disabled = i === names.length - 1;
      if ((active === back || active === next) && active.disabled) choices[i].focus({preventScroll:true});
      paint(i);
    }
    back.onclick = () => show(current - 1);
    next.onclick = () => show(current + 1);
    choices.forEach((button,i) => button.onclick = () => show(i));
    show(0, true);
    return show;
  }

  // 乙在左、甲在右。反设与前提分别作图，丙只在第六段的反设中出现。
  const shapes = {
    apart: [[65,60,65,65], [205,60,65,205]],
    shared: [[90,82,66,65], [180,82,66,205]],
    within: [[85,68,54,65], [135,128,77,207]]
  };
  function diagram(id) {
    const drawing = document.createElementNS('http://www.w3.org/2000/svg','svg');
    drawing.setAttribute('viewBox','0 0 270 166');
    drawing.setAttribute('role','img');
    drawing.classList.add('conversionTerms');
    const terms = ['乙','甲'];
    drawing.innerHTML = `<defs>${terms.map((_,k) => `
      <pattern id="${id}-lines${k}" width="8" height="8" patternUnits="userSpaceOnUse">
        <path class="${k ? 'ofA' : 'ofB'}" stroke="currentColor" opacity=".36" fill="none" d="M-2 2L2 -2M0 8L8 0M6 10L10 6"/>
      </pattern>`).join('')}</defs>
      <ellipse class="ofA" cy="83"/><ellipse class="ofB" cy="83"/>
      <text class="ofA" y="92">甲</text><text class="ofB" y="92">乙</text>
      ${id === 'p06' ? `<g class="sameC">
        <path class="ofA" d="M185 82 Q167 56 145 68"/>
        <path class="ofB" d="M85 82 Q103 56 125 68"/>
        <text x="135" y="105">丙</text>
      </g>` : ''}
      <g class="onePoint"><circle r="10"/><circle r="5"/></g>`;
    const outlines = [...drawing.querySelectorAll('ellipse')].reverse();
    const labels = [...drawing.querySelectorAll(':scope > text')].reverse();
    const point = drawing.querySelector('.onePoint');
    function draw(shape, focus) {
      shapes[shape].forEach(([cx,rx,ry,x],k) => {
        const oval = outlines[k];
        oval.setAttribute('cx',cx);
        oval.setAttribute('rx',rx);
        oval.setAttribute('ry',ry);
        oval.style.fill = focus === terms[k] ? `url(#${id}-lines${k})` : '';
        labels[k].setAttribute('transform',`translate(${x} 0)`);
      });
      const named = focus.startsWith('丙');
      const relation = {apart:'乙圈与甲圈分开', shared:'乙圈与甲圈相交', within:'乙圈在甲圈内'}[shape];
      const detail = named ? `丙在两圈内，连线指向${focus[1]}` : focus === '一点' ? '黑点在两圈内' : `斜线标出${focus}`;
      drawing.setAttribute('aria-label',`${relation}。${detail}。`);
      drawing.classList.toggle('withC',named);
      drawing.classList.toggle('fromB',focus === '丙乙');
      point.setAttribute('transform',`translate(${shape === 'within' ? 116 : 135} ${named ? 71 : 83})`);
      point.style.opacity = named || focus === '一点' ? '1' : '0';
    }
    return {drawing, draw};
  }

  function sentence(text) {
    const words = text.match(/^(没有任何|某个|所有|有些)(甲|乙)(都是|是)(甲|乙)$/);
    const mark = s => s.replaceAll('甲','<b class="ofA">甲</b>').replaceAll('乙','<b class="ofB">乙</b>');
    return words ? `<div class="conversionLine" data-quantifier="${words[1]}">${words.slice(1).map(s => `<span>${mark(s)}</span>`).join('')}</div>`
      : `<div class="conversionPhrase">${mark(text)}</div>`;
  }
  // 交叉线的端点对齐第二、四列，颜色始终跟着词项走。
  function join(kind, first) {
    if (kind === '换位') {
      const fromB = first.endsWith('甲');
      return `<svg viewBox="0 0 98 26" preserveAspectRatio="none" aria-hidden="true">
        <path class="${fromB ? 'ofB' : 'ofA'}" d="M49 0C49 13 89 13 89 26"/>
        <path class="gap" d="M89 0C89 13 49 13 49 26"/>
        <path class="${fromB ? 'ofA' : 'ofB'}" d="M89 0C89 13 49 13 49 26"/></svg>`;
    }
    if (kind === '对照') return `<svg viewBox="0 0 98 26" preserveAspectRatio="none" aria-hidden="true">
      <path class="ofB" d="M49 0V26"/><path class="ofA" d="M89 0V26"/>
      <path class="ofA" d="M20 0V5M20 21V26M16 9L24 17M16 17L24 9"/></svg>`;
    return '';
  }
  function proof(id, title, pages) {
    const figure = document.createElement('figure');
    figure.innerHTML = `<figcaption><span>编辑图示 · ${title}</span><span></span></figcaption>
      <div class="conversionScene"><div class="conversionReading" role="status" aria-atomic="true"></div></div>`;
    const {drawing, draw} = diagram(id);
    const reading = figure.querySelector('.conversionReading');
    reading.before(drawing);
    article.querySelector('#'+id).append(figure);
    steps(figure, pages.map(p => p[0]), i => {
      const [, shape, focus, label, first, result, second, kind] = pages[i];
      const supplied = id==='p08' && kind==='对照' ? '补示核对 · ' : '';
      figure.querySelector('figcaption span:last-child').textContent = `${supplied}第 ${i + 1} / ${pages.length} 步`;
      draw(shape, focus);
      reading.dataset.link = kind || '';
      reading.innerHTML = `<small>${label}</small>${sentence(first)}${join(kind,first)}
        <small>${result}</small>${sentence(second)}`;
    });
  }

  const noBA = '没有任何乙是甲', noAB = '没有任何甲是乙', someAB = '有些甲是乙';
  proof('p06','甲中的丙',[
    ['前提','apart','乙','前提',noBA,'待证',noAB],
    ['反设','shared','丙甲','倘若','某个甲是乙','例如','甲中的丙'],
    ['看丙','shared','丙乙','反设中','丙是乙中的一个','不为真',noBA,'冲突'],
    ['结论','apart','甲','前提',noBA,'所以',noAB,'换位']
  ]);
  function affirmative(id, title, premise, shape, focus) {
    proof(id,title,[
      ['前提',shape,focus,'前提',premise,'待证',someAB],
      ['反设','apart','甲','待证',someAB,'倘若',noAB,'反设'],
      ['换位','apart','乙','反设',noAB,'据第六段',noBA,'换位'],
      ['核对',shape,focus,'原前提',premise,'与之冲突',noBA,'对照'],
      ['结论',shape,'一点','前提',premise,'所以',someAB,'换位']
    ]);
  }
  affirmative('p07','全称肯定','所有乙都是甲','within','乙');
  affirmative('p08','特称肯定','有些乙是甲','shared','一点');

  // 原按钮保留原处理函数；前后步与直接试换共用同一个反例。
  const counter = article.querySelector('#counter');
  const swap = counter.querySelector('#try');
  const picture = counter.querySelector('.scene > svg');
  picture.insertAdjacentHTML('beforeend',`<g class="conversionKey" aria-hidden="true" text-anchor="middle">
    <text x="71" y="42" fill="var(--blue)">乙</text><text x="164" y="68" fill="var(--oxide)">甲</text></g>
    <circle class="conversionRing" cx="69" cy="95" r="11" stroke="var(--blue)" fill="none" aria-hidden="true"/>`);
  const show = steps(counter,['词项','原例','核对'],i => {
    if ((i === 2) !== counter.classList.contains('testing')) swap.onclick();
    picture.setAttribute('aria-label',[
      '乙是动物，甲是人。人的范围在动物的范围内。',
      '蓝点在动物的范围内，在人的范围外。有些动物不是人。',
      '所有人都在动物的范围内。找不到一个不是动物的人。'
    ][i]);
  });
  swap.addEventListener('click',() => show(counter.classList.contains('testing') ? 2 : 1));
})();
