(() => {
  'use strict';
  const figure = document.querySelector('#figure.syllogism');
  const find = selector => figure.querySelector(selector);
  const major = find('[name=major]'), minor = find('[name=minor]');
  const outcome = find('.outcome'), source = find('.caseSource');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const cases = JSON.parse(find('script[type="application/json"]').textContent);
  function phrase(selector, index) {
    const node = find(selector);
    node.textContent = index < 0 ? '两端无必然结论' : node.dataset.phrases.split('|')[index];
  }
  function render() {
    const a = major.selectedIndex, b = minor.selectedIndex;
    const [ref, paragraph, result] = cases[a][b];
    const conclusion = result && major.querySelector(`[value="${result}"]`);
    phrase('#majorPhrase', a);
    phrase('#minorPhrase', b);
    outcome.classList.toggle('broken', !result);
    find('.kind').textContent = result ? '结论 · ' + conclusion.text : '不成三段论';
    phrase('.verdict', result ? conclusion.index : -1);
    source.href = '#L' + ref.split('–')[0];
    find('.readCase').href = '#p' + String(paragraph).padStart(2, '0');
    source.setAttribute('aria-label', '读希腊原文 ' + ref);
    source.querySelector('span').textContent = ref;
  }

  // 先画两条前提，中项上下相接。结论只连两端，不成三段论时从中间断开。
  const fans = [...figure.querySelectorAll('.fan')];
  for (const fan of fans) {
    const w = fan.viewBox.baseVal.width;
    const y = outcome.contains(fan) ? 1 : 43;
    for (let i=0; i<=16; i++) {
      const t = i/16, h = (y===1 ? 1 : -1)*(51-43*t);
      const path = document.createElementNS('http://www.w3.org/2000/svg','path');
      path.setAttribute('d', `M0 ${y} c${w*(.07+.44*t)} ${h*1.22} ${w*(.56+.37*t)} ${h*.8} ${w} 0`);
      path.setAttribute('pathLength','1');
      fan.append(path);
    }
  }
  function stop() {
    figure.getAnimations({subtree:true}).forEach(animation => animation.cancel());
    find('#replay').hidden = reduce.matches;
  }
  function replay() {
    stop();
    if (reduce.matches) return;
    const ease = 'cubic-bezier(.25,.6,.25,1)';
    fans.forEach((fan,i) => {
      const broken = i===2 && outcome.classList.contains('broken');
      const strokes = broken ? ['0 1 0 1','.46 .08 .46 1','.32 .36 .32 1'] : ['0 1','1 1'];
      [...fan.children].forEach((line,j) => {
        line.animate({strokeDasharray:strokes}, {duration:broken?600:465,delay:i*350+j*10,easing:ease,fill:'backwards'});
      });
    });
    find('.joint').animate({transform:['scaleY(0)','scaleY(1)']},{duration:300,delay:290,easing:ease,fill:'backwards'});
    outcome.animate({opacity:[0,1]},{duration:250,delay:650,fill:'backwards'});
  }
  for (const choice of [major, minor]) choice.addEventListener('change', () => {render(); replay()});
  find('#replay').onclick = replay;
  reduce.addEventListener('change',stop);
  render();
  if (!location.hash || location.hash==='#top') replay(); else stop();
})();
