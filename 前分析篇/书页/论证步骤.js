// 每步对应同段中的若干原句。先呈现首步，读者操作后再标出原句。
function proofSteps(figure, names, citations, paint) {
  'use strict';
  const section = figure.closest('section');
  const article = section.closest('article');
  const arrow = '<svg class="icon" aria-hidden="true"><use href="#ico-arrow"/></svg>';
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
  // 不传步号时重绘当前步，如在一组原例里换首项或前提。
  function show(i = current, initial=false) {
    if (i < 0 || i >= names.length) return;
    if (!initial) {
      article.querySelectorAll('.proofSource').forEach(unit=>unit.classList.remove('proofSource'));
      const units = typeof citations==='function' ? citations(i) : citations[i];
      for (const n of units) section.querySelector(`[data-u="${n}"]`).classList.add('proofSource');
    }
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
