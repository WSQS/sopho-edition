// 第五、六节。用节首图同一张表确定页行、前提和结论。字母顺序为谓项、主项。
function illustrateArguments(compose) {
  'use strict';
  const second = document.body.dataset.key==='I.5';
  const letters = second ? 'ΜΝΞ' : 'ΠΡΣ';
  const [major,minor,middle] = second ? 'ΝΞΜ' : 'ΠΡΣ';
  const roles = second ? ['中项','大端项','小端项'] : ['大端项','小端项','中项'];
  const pairs = second ? ['ΜΝ','ΜΞ'] : ['ΠΣ','ΡΣ'];
  const ends = major+minor;
  const table = JSON.parse(document.querySelector('#figure script[type="application/json"]').textContent);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const forms = 'AEIO';
  const kinds = ['全称肯定','全称否定','特称肯定','特称否定'];
  const section = n=>document.getElementById('p'+String(n).padStart(2,'0'));
  const color = l=>l===middle?'middleTerm':l===major?'outerTerm':'';
  const word = (l,name=l)=>`<b class="${color(l)}" data-term="${letters.indexOf(l)}">${name}</b>`;
  const mark = (text,names=letters)=>text.replace(/[ΜΝΞΠΡΣ]/g,l=>letters.includes(l)?word(l,names[letters.indexOf(l)]):l);
  const sentence = ([kind,p,s])=>({A:`所有${s}都是${p}`,E:`没有一个${s}是${p}`,I:`有些${s}是${p}`,O:`有些${s}不是${p}`})[kind];
  const premise = (code,i)=>code[i]+pairs[i];
  const convert = ([kind,p,s])=>(kind==='A'?'I':kind)+s+p;

  // 只在中文正文中给分句加标记，原文折叠区、段号和段落表仍取原文。跨段时同一步可指向两段。
  function cite(n,first,last=first) {
    const p = section(n).querySelector(':scope > p');
    if (!p.children.length) {
      const parts = p.textContent.split(/(?<=[，；。])/u).filter(Boolean);
      p.replaceChildren(...parts.map(text=>{
        const span = document.createElement('span');
        span.textContent = text;
        return span;
      }));
    }
    return [...p.children].slice(first-1,last);
  }
  function diagram(code,at,title,instanceRef) {
    const [range,n,result] = table[forms.indexOf(code[0])][forms.indexOf(code[1])];
    const ref = instanceRef || range;
    const scene = termScene(section(at||n),title);
    const link = document.createElement('a');
    link.href = '#L'+ref.split('–')[0];
    link.textContent = ref+' ↗';
    link.setAttribute('aria-label','读希腊原文 '+ref);
    scene.counter.before(link);
    scene.figure.dataset.form = code;
    if (instanceRef) scene.figure.classList.add('byInstance');
    scene.result = result && forms[['all','none','some','someNot'].indexOf(result)]+ends;
    return scene;
  }
  function line(row,label,text) {
    row.firstElementChild.textContent = label;
    row.lastElementChild.innerHTML = text;
  }
  function step(scene,i,tips) {
    scene.counter.textContent = `第 ${i+1} / ${tips.length} 步`;
    // 提示共占一格，换步时以最长的一条为准，避免按钮上下移动。
    if (!scene.note.children.length) scene.note.innerHTML = tips.map(t=>`<div>${t}</div>`).join('');
    [...scene.note.children].forEach((el,j)=>el.inert = i!==j);
    if (i && !reduce.matches) scene.rows[2].animate({opacity:[.25,1]},{duration:320});
  }

  // 交叉线只跟随正在换位的两个字母。接成第一格时，中项上下对齐。
  function network(lines,mode,pending=false) {
    const swap = mode==='换位';
    const positions = mode==='第一格' ? [[24,150],[150,276],[24,276]] : [[37,263],[37,263],[37,263]];
    const heights = swap ? [31,153] : [28,92,156];
    const ink = l=>l===middle?'var(--oxide)':l===major?'var(--blue)':'var(--ink)';
    const term = (l,x,y)=>`<text x="${x}" y="${y+10}" class="${color(l)}">${l}</text>`;
    let paths = '';
    if (swap) {
      paths = `<path stroke="${ink(lines[0][1])}" d="M37 52 C37 94 263 90 263 132"/>
        <path stroke="var(--paper)" stroke-width="8" d="M263 52 C263 94 37 90 37 132"/>
        <path stroke="${ink(lines[0][2])}" d="M263 52 C263 94 37 90 37 132"/>`;
    } else if (mode!=='冲突') {
      const x = mode==='第一格' ? 150 : second ? 37 : 263;
      const joint = ink(mode==='第一格' ? lines[0][2] : middle);
      paths = `<path stroke="${joint}" d="M${x} 47V73"/><circle style="fill:${joint};stroke:none" cx="${x}" cy="60" r="3.5"/>`;
    }
    const shown = swap ? lines.slice(0,2) : lines;
    return `<svg class="proofGraph" viewBox="0 0 300 184" aria-hidden="true">${paths}${shown.map(([kind,p,s],i)=>{
      const [a,b] = positions[i], y = heights[i];
      const gap = (b-a)/2 - 38;
      return `<g>${term(p,a,y)}${term(s,b,y)}
        <path class="hair" d="M${a+16} ${y}H${a+gap}M${b-gap} ${y}H${b-16}"/>
        <text class="pairKind" x="${(a+b)/2}" y="${y+6}">${pending && i===2?'待证':kinds[forms.indexOf(kind)]}</text></g>`;
    }).join('')}</svg>`;
  }
  function proof(scene,pages) {
    scene.figure.classList.add('stepProof');
    scene.terms.remove();
    scene.ranges.inert = false;
    const tips = pages.map(p=>p.tip);
    proofSteps(scene.figure,pages.map(p=>p.name),pages.map(p=>p.cite),i=>{
      const {mode,graph,rows} = pages[i];
      scene.ranges.innerHTML = graph || network(rows.map(r=>r[1]),mode,rows[2][0]==='待证');
      rows.forEach(([label,phrase],j)=>line(scene.rows[j],label,mark(sentence(phrase)||phrase)+'。'));
      step(scene,i,tips);
      if (i && !reduce.matches) {
        const svg = scene.ranges.firstElementChild;
        for (const path of svg.querySelectorAll(':scope > path')) {
          path.setAttribute('pathLength','1');
          path.animate({strokeDasharray:['0 1','1 1']},{duration:420,easing:'ease-in-out'});
        }
        svg.lastElementChild.animate({opacity:[.1,1]},{duration:400});
      }
    });
  }
  function given(scene,code,citations,tip) {
    return {name:'前提',cite:citations,tip,rows:[['大前提',premise(code,0)],['小前提',premise(code,1)],['待证',scene.result]]};
  }
  function conversion(code,title,refs,notes,at) {
    const scene = diagram(code,at,title);
    // 第二格换全称否定。第三格换肯定，保留另一条全称前提。
    const k = second ? code.indexOf('E') : code==='IA'?0:1;
    const before = premise(code,k), after = convert(before), keep = premise(code,1-k);
    const [a,b] = second ? [after,keep] : [keep,after];
    const intermediate = scene.result[0]+a[1]+b[2];
    const reversed = intermediate!==scene.result;
    proof(scene,[given(scene,code,refs[0],notes[0]),
      {name:'换位',mode:'换位',cite:refs[1],tip:notes[1],rows:[[k?'原小前提':'原大前提',before],['换位后',after],['保留',keep]]},
      {name:'接合',mode:'第一格',cite:refs[2],tip:notes[2],rows:[['第一格 · 大前提',a],['第一格 · 小前提',b],[reversed?'先得':'待证',intermediate]]},
      reversed ? {name:'结论',graph:network([intermediate,scene.result],'换位'),cite:refs[3],tip:notes[3],rows:[['先得',intermediate],['依据',second?'全称否定可以换位':'特称肯定可以换位'],['结论',scene.result]]} :
        {name:'结论',mode:'第一格',cite:refs[3],tip:notes[3],rows:[['第一格 · 大前提',a],['第一格 · 小前提',b],['结论',scene.result]]}
    ]);
  }
  function reductio(code,title,refs,notes) {
    const scene = diagram(code,null,title);
    const assumption = 'A'+ends, conflict = premise(code,second?1:0), forced = 'A'+conflict.slice(1);
    const keep = premise(code,second?0:1);
    const pair = second ? [['大前提',keep],['反设',assumption]] : [['反设',assumption],['小前提',keep]];
    proof(scene,[given(scene,code,refs[0],notes[0]),
      {name:'反设',mode:'第一格',cite:refs[1],tip:notes[1],rows:[...pair,['按第一格推出',forced]]},
      {name:'冲突',mode:'冲突',cite:refs[2],tip:notes[2],rows:[['由反设得到',forced],['原前提',conflict],['不能保留的反设',assumption]]},
      {name:'结论',cite:refs[3],tip:notes[3],rows:[['大前提',premise(code,0)],['小前提',premise(code,1)],['结论',scene.result]]}
    ]);
  }
  function instance(code,at,ref,refs) {
    const negative = code==='OA';
    const scene = diagram(code,at,negative?'取出一个不是 Π 的 Σ':'从 Σ 中取出 Ν',ref);
    const x = negative ? 227 : 150;
    function picture(i) {
      return `<svg class="instanceGraph" viewBox="0 0 300 184" aria-hidden="true">
        <ellipse class="outerRange" cx="100" cy="92" rx="94" ry="85"/>
        <ellipse cx="200" cy="92" rx="94" ry="85" fill-opacity=".35"/>
        <text x="55" y="99" class="outerTerm">Π</text><text x="237" y="46">Ρ</text>
        <g><ellipse class="middleRange" cx="${x}" cy="99" rx="${negative?50:34}" ry="46"/>
        <text x="${x}" y="82" class="middleTerm">Σ</text></g>
        ${i ? `<g><circle cx="${x}" cy="99" r="4"/><text x="${x}" y="127">${negative?'这一个':'Ν'}</text></g>`:''}</svg>`;
    }
    const item = negative?'这一个':'Ν';
    const a = negative?'这一个不是Π':'Ν是Π', b = item+'是Ρ';
    const data = [given(scene,code,refs[0],negative?'图只画一种情形。只要有一个 Σ 在 Π 圈外就够了。':'图只画一种情形。两个前提都说到了每一个 Σ。'),
      {name:'取出',cite:refs[1],tip:negative?'按大前提，取一个在 Π 圈外的 Σ。':'原文称这个 Σ 为 Ν。只需取一个，后面始终看同一个点。',rows:[['从中取出',item+'是Σ'],['大前提',premise(code,0)],['小前提',premise(code,1)]]},
      {name:'核对',cite:refs[2],tip:negative?'补示。每个 Σ 都是 Ρ，所以刚取出的这个也是 Ρ。':'Ν 同时在 Π、Ρ 两圈内。现在从 Ρ 这一边看它。',rows:[['取出的一个',item+'是Σ'],['看大前提',a],['看小前提',b]]},
      {name:'结论',cite:refs[3],tip:negative?'这个 Ρ 就是一个不是 Π 的 Ρ。':'有了 Ν，就找到了一个是 Π 的 Ρ。至于别的 Ρ，前提没有说。',rows:[['同一个',b],['又知',a],['结论',scene.result]]}
    ];
    proof(scene,data.map((page,i)=>({...page,graph:picture(i)})));
  }

  // 圈图只画例子里的两个端项，不能从前提的形式断言两圈一定相交或分离。
  function endRanges(names,inside) {
    const a = names[letters.indexOf(major)], b = names[letters.indexOf(minor)];
    const [x,y,w,u,v,r] = inside ? [150,78,115,150,101,76] : [74,78,70,226,78,70];
    return `<svg viewBox="0 0 300 156" role="img" aria-label="例中两端，${b}${inside?'在':'不在'}${a}的范围内。">
      <ellipse class="outerRange" cx="${x}" cy="${y}" rx="${w}" ry="71"/>
      <ellipse cx="${u}" cy="${v}" rx="${r}" ry="${inside?37:71}"/>
      <text class="outerTerm" x="${x}" y="${inside?48:86}">${a}</text><text x="${u}" y="${v+8}">${b}</text></svg>`;
  }
  function example({code,at,title,refs,notes,original,contrast,extra}) {
    const scene = diagram(code,at,title);
    const {figure,terms,ranges,reading,rows} = scene;
    const steps = extra ? ['词项','前提','原例','辨析','借例'] : ['词项','前提','原例','对照'];
    const last = steps.length-1;
    const both = code==='II';
    const options = (both?[0,1]:[]).map(n=>{
      const select = document.createElement('select');
      const label = rows[n].firstElementChild;
      select.setAttribute('aria-label',label.textContent+'句式');
      select.innerHTML = ['I','O'].map(key=>`<option value="${key}">${sentence(key+pairs[n])}</option>`).join('');
      label.append(select);
      return select;
    });
    const group = document.createElement('div');
    group.setAttribute('role','group');
    group.setAttribute('aria-label','比较两端');
    group.innerHTML = `<button type="button">原例</button><button type="button">${steps[last]}</button>`;
    const choose = [...group.children];
    ranges.append(group);
    if (extra) {
      ranges.classList.add('withQualification');
      ranges.insertAdjacentHTML('beforeend',`<div class="qualification">${extra.map(s=>`<div>${mark(s)}</div>`).join('')}</div>`);
    }
    function paint(i) {
      const [names,first,secondLine,fact,inside] = i===last ? contrast : original;
      const active = both ? options.map(s=>s.value).join('') : code;
      const current = i ? names : letters;
      terms.inert = i>=2;
      ranges.inert = i<2;
      terms.innerHTML = roles.map((role,n)=>`<div><small>${role}</small>${word(letters[n])}<i></i>${word(letters[n],names[n])}</div>`).join('');
      ranges.querySelector('svg')?.remove();
      ranges.insertAdjacentHTML('afterbegin',endRanges(names,inside));
      if (extra) {
        group.inert = i===3;
        ranges.firstElementChild.setAttribute('aria-hidden',String(i===3));
        ranges.lastElementChild.inert = i!==3;
      }
      choose.forEach((b,j)=>b.setAttribute('aria-pressed',i===(j?last:2)));
      [first,secondLine].forEach((phrase,n)=>{
        const form = sentence(premise(active,n));
        if (both) {
          for (const opt of options[n].options) opt.text = i ? sentence(opt.value+pairs[n]) : kinds[forms.indexOf(opt.value)];
        } else rows[n].firstElementChild.textContent = (n?'小前提':'大前提')+(i?'　'+form:'');
        const text = both ? phrase[options[n].selectedIndex] : phrase;
        rows[n].lastElementChild.innerHTML = mark(i?text:form,current)+'。';
      });
      const question = i ? `${minor}是不是${major}？` : `${minor}和${major}有什么关系？`;
      line(rows[2],i<2?'考察两端':extra && i===last?'借用前例 · 编辑补示':'原例中的事实',mark(i<2?question:fact+'。',current));
      step(scene,i,notes);
      if (reduce.matches) return;
      if (i===1) animateTerms(terms,reading);
      if (i>=2) ranges.firstElementChild.animate({opacity:[.2,1]},{duration:320});
    }
    const show = proofSteps(figure,steps,refs,paint);
    choose.forEach((button,j)=>button.onclick=()=>show(j?last:2));
    // 节首的四种特称搭配共用这一幅图。从“读论证”进入时沿用刚才选的两句。
    if (both) document.querySelector('#figure .readCase').addEventListener('click',()=>{
      const chosen = [...document.querySelectorAll('#figure select')].map(s=>forms[s.selectedIndex]);
      if (!chosen.every(k=>k==='I'||k==='O')) return;
      options.forEach((select,n)=>select.value=chosen[n]);
      show(0);
    });
    for (const select of options) select.onchange=()=>{
      if (select.selectedIndex<0) select.selectedIndex=0;
      show();
    };
  }
  compose({cite,conversion,reductio,instance,example});
  document.querySelector('.draftGuide').insertAdjacentHTML('beforeend',
    '<br>图中字母按谓项、主项排列。点步骤名，浅蓝底标出对应原句。');
}
