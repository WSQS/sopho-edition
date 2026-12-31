// 第八节没有另列词项。先借第五节的式，再用同一个数补示两格的取例。
modalFigures(({fig,c})=>{
  function convert(must) {
    const m = must?'必然':'', form = must?'必然':'实然';
    const start = c(2,'当词项以同样方式置放时，无论是在属于还是在必然属于或必然不属于的情形下，能形成与不能形成三段论的情况是一样的');
    const swap = c(2,'因为否定前提以同样方式换位');
    const result = c(2,'差别只在于词项上附加了“必然属于”或“必然不属于”');
    const a = ['大前提','甲乙',form+'全称否定',`每个乙都${m}不是甲。`];
    const b = ['小前提','甲丙',form+'全称肯定',`每个丙都${m}是甲。`];
    const after = ['换位后','乙甲',form+'全称否定',`每个甲都${m}不是乙。`];
    const end = ['结论','乙丙',form+'全称否定',`每个丙都${m}不是乙。`];
    return {name:form,middle:'甲',steps:[
      ['前提',start,'借第五节第二段的式补示。甲在两句里都作谓项，先看左边的两个甲。',a,b,['待证','乙丙','待证','丙和乙有什么关系？']],
      ['换位',swap,'把全称否定句的甲和乙换位。另一条前提原样留下。',a,after,['保留',...b.slice(1)]],
      ['接合',swap,'上行的甲现在是主项。用下行的甲把两句接成第一格。',after,b,['考察两端','乙丙','待证','从丙经甲，能推出什么？']],
      ['结论',result,must?'两个前提都带“必然”，换位和接合后，结论也带“必然”。':'实然前提只说属于或不属于。停在这一步，切到“必然”看哪个词变了。',a,b,end]
    ]};
  }
  fig(2,'同一句怎样换位',convert(false),convert(true));

  function picture(second,i) {
    // 圈只示数的归属。9 始终在整数内、4 的倍数外，第二格在中项外，第三格在中项内。
    const trace = j=>i===j?'traced':'';
    return `<svg class="witnessGraph" viewBox="0 0 336 204" aria-hidden="true">
      <ellipse class="${trace(3)}" cx="168" cy="102" rx="164" ry="98"/>
      <text x="168" y="33">整数</text>
      ${second ? `<ellipse class="middleRange ${trace(1)}" cx="120" cy="111" rx="98" ry="67"/>
        <text class="middleTerm" x="120" y="76">偶数</text>
        <ellipse class="outerRange ${trace(2)}" cx="120" cy="129" rx="71" ry="35"/>
        <text class="outerTerm" x="120" y="136">4 的倍数</text>` :
        `<ellipse class="outerRange ${trace(1)}" cx="121" cy="112" rx="96" ry="65"/>
        <ellipse class="middleRange ${trace(2)}" cx="215" cy="112" rx="96" ry="65"/>
        <text class="outerTerm" x="76" y="114" font-size="18">4 的倍数</text>
        <text class="middleTerm" x="260" y="96" font-size="18">3 的倍数</text>`}
      ${i?`<g class="witnessPoint"><circle cx="258" cy="116" r="5"/><text x="258" y="143">9</text></g>`:''}
    </svg>`;
  }
  function take(second,must) {
    const m = must?'必然':'', form = must?'必然':'实然';
    const kind = second?'第二格':'第三格';
    const source = c(3,second?'但在第二格中，当全称前提为肯定、特称前提为否定时':'以及在第三格中，当全称前提为肯定、特称前提为否定时');
    const part = c(3,'证明不会以同样方式进行，而必须各自举出其所不属于的某个部分');
    const apply = c(3,'针对这一部分作出三段论');
    const back = c(3,'而如果它对于所举出的部分是必然的，那么对于原词项的某一部分也是必然的，因为所举出的部分本身正是原词项的某一部分。');
    const a = second ? ['大前提','甲乙',form+'全称肯定',`每个 4 的倍数都${m}是偶数。`] :
      ['大前提','甲丙',form+'特称否定',`有些 3 的倍数${m}不是 4 的倍数。`];
    const b = second ? ['小前提','甲丙',form+'特称否定',`有些整数${m}不是偶数。`] :
      ['小前提','乙丙',form+'全称肯定',`每个 3 的倍数都${m}是整数。`];
    const nine = ['取出的数','乙丙','取例',second?'9 是整数。':'9 是 3 的倍数。'];
    const outside = ['核对','甲丙','取例',`9 ${m}不是 4 的倍数。`];
    const inside = ['核对','乙丙','取例',`9 ${m}是整数。`];
    const given = second?['核对','甲丙','取例',`9 ${m}不是偶数。`]:outside;
    return {name:kind+' · '+form,picture:i=>picture(second,i),
      middle:second?'甲':'丙',emphasis:second?['偶数','4 的倍数','整数']:['4 的倍数','整数','3 的倍数'],
      compare:second?['第五节的归谬','../第五节/index.html#p08']:['第六节的取例','../第六节/index.html#p09'],steps:[
      ['前提',source,second?'数字为编辑补例。偶数两次作谓项。从小前提里找一个数。':'数字为编辑补例。3 的倍数两次作主项。从大前提里找一个数。',a,b,['待证','甲乙','待证','有些整数和 4 的倍数有什么关系？']],
      ['取出',part,second?'从整数中取一个在偶数圈外的数。这个数就是小前提所说的“有些”中的一个。':'从 3 的倍数中取一个在 4 的倍数圈外的数。始终盯住这个点。',second?b:a,nine,given],
      ['核对',apply,second?'4 的倍数都在偶数圈内。9 在偶数圈外，因而也在 4 的倍数圈外。':'3 的倍数全在整数圈内。刚才取出的 9 也在里面。',second?a:b,second?given:nine,second?outside:inside],
      ['结论',back,must?'9 本身就是一个整数。对它说“必然不是”，就足以对有些整数这样说。':'实然也能这样取例。取出的仍是 9，结论只说“不是”。切回“必然”对读。',second?nine:inside,outside,['结论','甲乙',form+'特称否定',`有些整数${m}不是 4 的倍数。`]]
    ]};
  }
  fig(3,'两格怎样取出同一个数？',take(true,true),take(true,false),take(false,true),take(false,false));
});
