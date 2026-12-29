(() => {
  'use strict';
  const fig = document.querySelector('#figure.modalities');
  const buttons = [...fig.querySelectorAll('.modalKinds button')];
  const lines = [...fig.querySelectorAll('g')];
  const replay = fig.querySelector('#replay');
  const source = fig.querySelector('a');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const readings = [
    ['全称否定换位仍是全称否定。特称否定不换位。','25a27–36','#p01'],
    ['人和马、衣服和白，原文说这两例的换位同前。','25b3–14','#p04'],
    ['全称否定不换位，特称否定换位。','25b14–19','#p06']
  ];
  let selected = 0;
  function render(current, animate = true) {
    selected = current;
    buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(i === current)));
    const [note,ref,target] = readings[current];
    source.href = target;
    source.textContent = ref + ' ↘';
    source.setAttribute('aria-label','读正文 ' + ref);
    fig.querySelector('.modalNote').textContent = note;
    const cross = current === 2;
    // 只有“通常与本性”这一用法改变去向。两线在交点处留出一线纸色。
    lines.forEach((group,k) => {
      const y = k ? 93 : 31, end = cross ? 124-y : y;
      group.replaceChildren();
      for (let j=-7; j<=7; j++) {
        const path = document.createElementNS('http://www.w3.org/2000/svg','path');
        const h = j*3.1, x = cross ? 114 : 72;
        path.setAttribute('d',`M4 ${y} C${x} ${y+h} ${240-x} ${end+h} 236 ${end}`);
        path.setAttribute('pathLength','1');
        if (cross && k===0) path.style.strokeDasharray='.398 .204 .398 1';
        group.append(path);
        if (!reduce.matches && animate) path.animate(
          {strokeDasharray:cross && !k?['0 1 0 1','.398 .204 .398 1']:['0 1','1 1']},
          {duration:720,delay:(j+7)*18+120*k,easing:'cubic-bezier(.25,.6,.25,1)',fill:'backwards'});
      }
    });
    replay.hidden = reduce.matches;
  }
  buttons.forEach((button,i) => button.onclick=()=>render(i));
  replay.onclick=()=>render(selected);
  reduce.addEventListener('change',()=>render(selected,false));
  render(0,!location.hash || location.hash==='#top');

  const compare = document.querySelector('.scopeLines');
  const toggle = compare.querySelector('button');
  toggle.onclick = () => {
    const pressed = toggle.getAttribute('aria-pressed') !== 'true';
    toggle.setAttribute('aria-pressed',String(pressed));
    toggle.textContent = pressed ? '回到概说' : '对照两例';
    for (const row of compare.querySelectorAll('.scopeGroup')) row.hidden = (row.dataset.example==='true')!==pressed;
    if (!reduce.matches) compare.querySelectorAll('.scopeGroup:not([hidden])').forEach(row=>row.animate({opacity:[.35,1]},{duration:270}));
  };
})();
