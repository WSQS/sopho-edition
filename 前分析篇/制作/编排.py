"""从校读本和结构复核材料生成整书。运行方式见项目 README。"""
import csv
import json
import re
from html import escape as esc
from pathlib import Path

import 三格
import 初稿
import 引用
import 精读

WORK = Path(__file__).resolve().parent
BOOK = WORK.parent
REVIEW = WORK / '理论结构'
ASSETS = BOOK / '书页'
ASSETS.mkdir(exist_ok=True)


def data(path):
    return json.loads(path.read_text().split('=', 1)[1].strip().removesuffix(';'))


texts = data(WORK / '底本/希英分节.js')
plan = data(REVIEW / '结构提案.js')
original = data(REVIEW / 'GPT审读.js')
checks = data(REVIEW / '交叉复核.js')['edges']
keys = list(texts)
volumes = {'I': '第一卷', 'II': '第二卷'}
# 前两节沿用独立试读本。其余精读页从采用的译稿和编注排入。
modal_keys = {f'I.{n}' for n in range(8, 23)}
features = {
    **dict.fromkeys(modal_keys, ('论证步骤', '词项图', '模态论证')),
    'I.1': (), 'I.2': ('论证步骤', '第二节论证'),
    'I.3': ('第三节图示',), 'I.4': ('论证步骤', '三格', '词项图', '第四节图示'),
    'I.5': ('论证步骤', '三格', '词项图', '二三格论证'),
    'I.6': ('论证步骤', '三格', '词项图', '二三格论证'),
}
assert keys == [f'{v}.{n+1}' for v, count in zip(volumes, (46, 27)) for n in range(count)]
close_keys = {'I.1', 'I.2', 'I.3', 'I.4'}
drafts = 初稿.load({k: t for k, t in texts.items() if k not in close_keys})


def numeral(n):
    digits = '一二三四五六七八九'
    return (digits[n//10-1] if n >= 20 else '') + ('十' if n >= 10 else '') + (digits[n%10-1] if n%10 else '')


def check_span(key, span):
    lines = list(texts[key]['greek'])
    a, b = span.split('–')
    assert lines.index(a) <= lines.index(b), (key, span)


def build_catalogue():
    groups, chapters, edges, table = [], {}, [], []
    for i, region in enumerate(plan['regions']):
        members = keys[keys.index(region['first']):keys.index(region['last']) + 1]
        groups.append(dict(name=region['name'], role=region['role'], keys=members))
        for k in members:
            t = texts[k]
            vol, n = k.split('.')
            label = f'第{numeral(int(n))}节'
            def field(name, plural):
                return plan[plural].get(k, original['sections'][k][name])
            entry = chapters[k] = dict(key=k, vol=vol, label=label, path=f'{volumes[vol]}/{label}/index.html',
                title=field('title', 'titles'), group=i, topic=field('group', 'groups'),
                question=field('question', 'questions'), role=field('role', 'roles'), refs=field('refs', 'refs'),
                first=t['first'], last=t['last'], gr=t['greekWords'], en=t['englishWords'])
            assert (entry['first'], entry['last']) == (next(iter(t['greek'])), list(t['greek'])[-1])
            for span in entry['refs']:
                check_span(k, span)
            table.append([k, entry['title'], t['first'], t['last'], t['greekWords'], t['englishWords'], region['name'],
                          entry['topic'], entry['question'], entry['role'], '、'.join(entry['refs']), plan['notes'].get(k, '')])
    assert [row[0] for row in table] == keys
    for idx, pair in enumerate(original['relations'], 1):
        rid = f'R{idx:03}'
        _, _, kind, _, source, use = checks[rid]
        if kind not in ('运用', '回指'):
            continue
        before, after = pair['fromSection'], pair['toSection']
        assert keys.index(before) < keys.index(after)
        check_span(before, source)
        check_span(after, use)
        edges.append(dict(id=rid, kind=kind, before=before, after=after, source=source, use=use))
    tsv = REVIEW / '分节目录.tsv'
    header = tsv.read_text().splitlines()[0].split('\t')
    with tsv.open('w', newline='') as stream:
        writer = csv.writer(stream, delimiter='\t', lineterminator='\n')
        writer.writerows([header, *table])
    payload = dict(chapters=chapters, groups=groups, edges=edges, volumes=volumes)
    (ASSETS / '目录.js').write_text('const priora = ' + json.dumps(payload, ensure_ascii=False, indent=1) + ';\n')
    return chapters, groups, edges


chapters, groups, edges = build_catalogue()
SEAL = '''<svg viewBox="0 0 32 32" class="seal" fill="none" aria-hidden="true"><path d="M3 10Q9 0 16 10M16 17Q23 7 29 17M3 22Q16 32 29 22" stroke="currentColor" stroke-width="1.75"/><g fill="currentColor"><circle cx="3" cy="10" r="2.5"/><circle cx="29" cy="17" r="2.5"/></g><path d="M16 10v7" stroke="var(--oxide)" stroke-width="1.4"/><g fill="var(--oxide)"><circle cx="16" cy="10" r="2.6"/><circle cx="16" cy="17" r="2.6"/></g></svg>'''
ARROW = '<svg viewBox="0 0 24 24" class="arr" aria-hidden="true"><path d="M2 12h19m-7-7 7 7-7 7"/></svg>'
TOOLS = '''<button id="drawerOpen" aria-controls="contents" aria-expanded="false" aria-label="全书目录" title="全书目录"><svg viewBox="0 0 24 24" class="arr" aria-hidden="true"><path d="M4 5h16M4 12h16M4 19h16"/></svg><span>目录</span></button>'''


def layout(path, title, root, body, page, current='', styles='', icons='', extra=''):
    destination = BOOK / path
    destination.parent.mkdir(parents=True, exist_ok=True)
    # 封面先注册段落图，再绘制全书图式。正文的引文定位在阅读模式就绪后运行。
    assets = ()
    scripts = ['目录', '图式', '阅读']
    if page == 'cover':
        assets = ('段落图式',)
        scripts[1:1] = ['引文表', *assets]
    elif current in chapters:
        assets = ('引用', '引文往返')
        scripts.insert(1, '引文表')
        scripts.extend(assets)
    sheets = ''.join(f'\n<link rel="stylesheet" href="{root}书页/{name}.css">' for name in assets)
    includes = '\n'.join(f'<script src="{root}书页/{name}.js"></script>' for name in scripts)
    destination.write_text(f'''<!doctype html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)} · 前分析篇</title>
{styles}<link rel="stylesheet" href="{root}书页/字体.css">
<link rel="stylesheet" href="{root}书页/版式.css">{sheets}
</head>
<body class="{page}" data-key="{current}" data-root="{root}" id="top">
{icons}<a class="jumpText" href="#reading">跳到正文</a>
{body}
<dialog id="contents" aria-label="全书目录"><div class="drawerHead"><strong>全书目录</strong><button id="pin" aria-pressed="false">固定目录</button><button id="dismissList" aria-label="关闭目录">×</button></div><div id="shelf"></div></dialog>
{extra}
{includes}
</body>
</html>
''')


def metadata(items):
    return f'{len(items)} 节　·　希腊文 {sum(c["gr"] for c in items):,} 词　·　英译 {sum(c["en"] for c in items):,} 词'


def limits(items):
    return items[0]['first'] + ' – ' + items[-1]['last']


def volume_items(v):
    return [entry for entry in chapters.values() if entry['vol'] == v]


def section_link(item, root):
    mark = '<small>精读</small>' if item['key'] in close_keys else ''
    return f'''<a class="entry" href="{root}{item['path']}"><span>{item['key']}</span><b>{esc(item['title'])}{mark}</b><i>{item['first']} – {item['last']}</i><em>{item['gr']:,} / {item['en']:,}</em></a>'''


def title_page(v=None):
    root = '../' if v else ''
    name = volumes.get(v, '前分析篇')
    items = volume_items(v) if v else list(chapters.values())
    path = root and f'{name}/index.html' or 'index.html'
    parent = f'<a class="wordmark" href="{root}index.html">{SEAL}前分析篇</a>' if v else f'<a class="wordmark" href="../index.html">{SEAL}Sopho Edition</a>'
    label = (f'卷　{v}' if v else '亚里士多德') + '　·　中文初稿'
    subtitle = 'Ἀναλυτικὰ πρότερα' if not v else ('Βιβλίον Αʹ' if v == 'I' else 'Βιβλίον Βʹ')
    alternate = ('第二卷' if v == 'I' else '第一卷') if v else '编译说明'
    target = f'../{alternate}/index.html' if v else '#edition'
    jump = '#list' if v else '#map'
    chapter_list = ''
    if v:
        for i, g in enumerate(groups):
            if chapters[g['keys'][0]]['vol'] != v:
                continue
            rows = ''.join(section_link(chapters[k], root) for k in g['keys'])
            chapter_list += f'''<div class="bundle" id="g{i+1}"><div><a href="../index.html#map-{g['keys'][0]}">论题 {i+1:02}　↗</a><h3>{esc(g['name'])}</h3><p>{esc(g['role'])}</p></div><div>{rows}</div></div>'''
        chapter_list = f'''<div id="list" class="blockTitle"><h2>卷内目录</h2><span>贝克尔页行　·　词数按希腊文 / 英译排列</span></div>{chapter_list}'''
    else:
        for key, volume in volumes.items():
            seq = volume_items(key)
            chapter_list += f'''<a class="volumeLink" href="{volume}/index.html"><span>{key}</span><b>{volume}</b><i>{limits(seq)}</i><small>{metadata(seq)}</small>{ARROW}</a>'''
        chapter_list += '''<div id="map" class="blockTitle"><h2>全书图式</h2><span>编辑分组　·　选论题，再选节号查看联系</span></div>
<div id="explorer"><div id="groupList"></div><div id="selectedGroup"></div></div>
<div id="edition" class="blockTitle"><h2>编译说明</h2><span>两卷 73 节　·　中文初稿</span></div>
<div class="imprint"><div><h3>底本与参照</h3><p>亚里士多德《前分析篇》两卷。希腊文据 Bibliotheca Augustana 所录 W. D. Ross 校本（牛津，1964）。英译据 A. J. Jenkinson 的 <i>Prior Analytics</i>，取自 The Internet Classics Archive。英文保留原译分段，按节与希腊文对照。</p><p>页行依贝克尔本。已核查节界及部分异文，尚未逐字校勘全部影印页。<a href="制作/底本/版本核查.md">版本核查 ↗</a></p></div>
<div><h3>译校与图式</h3><p>两卷均有中文，Gemini 据希腊文翻译和修订，GPT 审校。第一卷前四节可逐句精读，余下 69 节为按段对照的初稿，尚待共读校订。点段旁页行号可展开希腊原文，校本删括另列附译。<a href="制作/初稿/README.md">初稿与核查记录 ↗</a></p><p>点正文中的「引」重读前文，点出处看高亮原句。连续查阅后可逐级返回。<a href="制作/回指核查/README.md">回指核查 ↗</a></p><p>节题、论题、图式与提要均由编辑整理，可随共读修订。图中两卷分列，线条分别标记回指和运用。选节后点段号可看前后文。<a href="制作/理论结构/审读.html">审读记录 ↗</a></p></div></div>'''
    title = name if v else '亚里士多德'
    body = f'''<header class="barTop"><div class="tools">{parent}<div class="spring"></div><a href="{jump}">{'卷内目录' if v else '全书图式'}</a><a href="{target}">{alternate}</a>{TOOLS}</div></header>
<main id="reading" class="titlePage">
<div class="jacket"><div class="mast"><div class="byline">{label}</div><h1>{name}</h1><i lang="grc">{subtitle}</i>
<div class="extent">{('全二卷　·　' if not v else '')}{len(items)} 节　｜　{limits(items)}</div>
<a class="begin" href="{root}{items[0]['path']}">{'从本卷读起' if v else '开始阅读'} {ARROW}</a></div>
<div class="dial"><div id="plate"></div><div class="plateKey">{'点弧线定位论题' if v else '上弧第一卷，下弧第二卷'}<span>每一线为一节</span></div></div></div>
{chapter_list}
<div class="colophon"><span>{metadata(items)}</span><a href="#top">回到{'卷首' if v else '封面'} ↑</a></div></main>'''
    layout(path, title, root, body, 'volume' if v else 'cover', v or '')


def trial_pages(key):
    """只取试读本的图、译文、凡例与对照程序，另排全书导航。"""
    label = '第一卷' + chapters[key]['label']
    version = '第二版' if key == 'I.1' else ''
    raw = (WORK / f'分节试读/{label}/前分析篇-{label}-精读{version}.html').read_text().replace('卷首', '节首')
    styles = raw[raw.index('<style>'):raw.index('</style>')+8]
    icons = raw[raw.index('<svg width="0"'):raw.index('<header>')]
    art = raw[raw.index('<figure id="figure"'):raw.index('</figure>')+9]
    copy = raw[raw.index('<div class="legend"'):raw.index('<footer>')]
    panel = raw[raw.index('<div id="panel"'):raw.index('</script>')+9]
    return styles, icons, art, copy, panel


def section_content(key):
    if key in drafts:
        styles, icons, art, copy, panel = '', '', '', 初稿.render(drafts[key]), ''
    elif key in ('I.1', 'I.2'):
        styles, icons, art, copy, panel = trial_pages(key)
    else:
        styles, icons, art, copy, panel = 精读.prepare(chapters[key], texts[key], trial_pages('I.2'))
    if key == 'I.2':
        panel = panel.replace('篇末还可以在原例中试一次。', '第六至九段可逐步查看论证，点步骤名可以直接跳转，浅蓝底标出相应原句。第八段的“核对”由编辑接续前文补示。圆圈标出词项的范围，图示只画其中一种可能的情形。第六段的丙始终是反设中的同一个对象。')
    if key in 三格.CASES:
        art = 三格.render(key, texts[key]['greek'], copy)
    for name in features.get(key, ()):
        styles += f'\n<link rel="stylesheet" href="../../书页/{name}.css">'
        panel += f'\n<script src="../../书页/{name}.js"></script>'
    if key in ('I.5', 'I.6') or key in modal_keys:
        panel += f'\n<script src="../../书页/{chapters[key]["label"]}论证.js"></script>'
    if features.get(key):
        styles += '\n'
    return styles, icons, art, copy, panel


def direction(idx, delta, full=False):
    label = '上一节' if delta < 0 else '下一节'
    near = 'earlier' if delta < 0 else 'later'
    if not 0 <= idx+delta < len(keys):
        if not full:
            return f'<span class="{near} absent" aria-hidden="true">{ARROW}</span>'
        return f'<a class="{near}" href="../index.html">{ARROW}<span>回到{volumes[chapters[keys[idx]]["vol"]]}目录</span></a>'
    c = chapters[keys[idx+delta]]
    title = esc(f'{label}　{c["key"]}　{c["title"]}')
    caption = f'<span><small>{label}　{c["key"]}</small>{esc(c["title"])}</span>' if full else ''
    return f'<a class="{near}" href="../../{c["path"]}" title="{title}" aria-label="{title}">{ARROW}{caption}</a>'


def source_columns(t):
    result = []
    for line, text in t['greek'].items():
        # 分行模式完整保留电子本。连续阅读只隐藏断词符，不改变锚点与行文。
        token = esc(text[:-1])+'<span class="breakHyphen">-</span>' if text.endswith('-') else esc(text)+' '
        result.append(f'<span id="L{line}" class="verse"><a href="#L{line}" lang="en">{line}</a><span>{token}</span></span>')
    english = ''.join(f'<p id="E{i}"><a href="#E{i}">{i:02}</a><span>{esc(p)}</span></p>' for i,p in enumerate(t['english'],1))
    return f'''<div id="sourceText"><div class="greekText" lang="grc"><div class="sourceName">W. D. Ross <span lang="zh-Hans">校本</span></div>{''.join(result)}</div>
<div class="englishText" lang="en"><div class="sourceName">A. J. Jenkinson <span lang="zh-Hans">英译</span></div>{english}</div></div>'''


def reader(index, key):
    item = chapters[key]
    vol, title, label = volumes[item['vol']], esc(item['title']), item['label']
    close = key in close_keys
    styles, icons, art, copy, panel = section_content(key)
    # 中文精读的段落与凡例仍使用原浮窗，底本另有按语言生成的段落表。
    manual = '<button id="guide" aria-haspopup="dialog">凡例</button>' if close else ''
    chinese = '中文精读' if close else '中文初稿'
    actions = '<button id="about">版本与译校</button>' if close else ''
    group = groups[item['group']]
    location = f'''<div id="position">
<div id="trace"></div><div class="placeTitle"><a href="../../index.html#map-{key}" title="回到全书图式">{esc(group['name'])}</a>
<button id="locate" aria-controls="relations" aria-expanded="false">本节位置与联系 <span>＋</span></button></div>
<div class="stepControls"><button id="mapBack" aria-label="上一级图式" title="上一级图式">−</button><button id="mapPlay" aria-label="重播定位" title="重播定位">↻</button><button id="mapEnd" aria-label="直接到本节" title="直接到本节">↘</button></div></div>
<div id="relations" hidden></div>'''
    heading = title
    if key == 'I.3' or key in 三格.CASES:
        first, sep, last = title.partition('与')
        heading = f'<span>{first}</span><span>{sep}{last}</span>'
    details = f'''<div class="titles"><div class="kicker">{vol}　{label}</div><h1>{heading}</h1>
<div class="measure">{limits([item])}<span>希腊文 {item['gr']:,} 词　·　英译 {item['en']:,} 词</span></div></div>'''
    body = f'''<header class="barTop"><div class="tools">
{TOOLS}<div class="crumbs"><a href="../../index.html">{SEAL}前分析篇</a><a href="../index.html">{vol}</a><button id="menu" aria-haspopup="dialog" title="本节段落">{label} ﹀</button></div>
<div class="spring"></div>{manual}<div class="sizes"><button id="smaller" aria-label="缩小字号">字<sup>−</sup></button><button id="larger" aria-label="放大字号">字<sup>+</sup></button></div>
<div class="turns">{direction(index,-1)}{direction(index,1)}</div></div><div id="progress"></div></header>
<main class="leaf">{location}<div class="front">{details}{art}</div>
<div id="reading" tabindex="-1"><div class="readingModes" role="group" aria-label="阅读文本"><button data-mode="zh" aria-pressed="true">{chinese}</button><button data-mode="gr" aria-pressed="false">希腊文</button><button data-mode="en" aria-pressed="false">英译</button><button data-mode="both" aria-pressed="false">希英并读</button><button id="lines" aria-pressed="true" hidden>连续读</button></div>
<div id="translation">{copy}</div>{source_columns(texts[key])}</div>
<div class="notesLine"><a href="../../index.html#edition">编译说明</a>{actions}<a href="#top">回到节首 ↑</a></div>
<div class="turnFoot">{direction(index,-1,True)}{direction(index,1,True)}</div></main>
<dialog id="paragraphList" aria-label="本节段落"><div class="drawerHead"><strong>{label}　页行与段落</strong><button aria-label="关闭段落">×</button></div><div id="paragraphLinks"></div></dialog>'''
    page = 'annotated' if close else 'illustrated' if art else 'baseText'
    layout(item['path'], vol+label+'　'+title, '../../', body, 'sectionPage '+page, key, styles, icons, panel)
    return 引用.passages(drafts.get(key), panel)


title_page()
for v in volumes:
    title_page(v)
book = {key: reader(index, key) for index, key in enumerate(keys)}
count = 引用.export(ASSETS / '引文表.js', book, texts, edges)
print(f'{len(keys)} 节，{len(groups)} 组，{len(edges)} 处原审读联系，{count} 处正文引用')
