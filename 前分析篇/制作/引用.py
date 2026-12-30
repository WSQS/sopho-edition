"""从采用稿核对回指，给正文与图式生成同一份离线引文表。"""
import json
from pathlib import Path
import re


SOURCE = Path(__file__).resolve().parent / '回指核查' / '引用.json'


def limits(span):
    first, _, end = span.partition('–')
    if end.isdigit():
        end = re.sub(r'\d+$', end, first)
    return first, end or first


def passages(draft, panel):
    if draft:
        return [(first, last, zh) for first, last, _, zh, *_ in draft]
    # 精读页的浮窗资料保留原译，正文另有括注、表格和校记按钮。
    rows, _ = json.JSONDecoder().raw_decode(panel.split('const paragraphs = ', 1)[1])
    return [(*limits(row['ref']), ''.join(unit['zh'] for unit in row['units'])) for row in rows]


def verify(items, book, texts, edges):
    keys = list(texts)
    old = {e['id']: (e['after'], e['before']) for e in edges}
    seen = set()
    # 同一行可以跨段。分别核对使用处、重点句和浮窗所带的上下文。
    def check_lines(rid, key, spans, numbers):
        lines = list(texts[key]['greek'])
        try:
            intervals = [(lines.index(a), lines.index(b)) for a, b in map(limits, spans)]
        except ValueError as error:
            raise ValueError(f'{rid} 请核对 {key} 页行 {spans}') from error
        if any(a > b for a, b in intervals):
            raise ValueError(f'{rid} 页行顺序有误 {key} {spans}')
        for n in numbers:
            first, last, _ = book[key][n-1]
            if not any(lines.index(first) <= b and lines.index(last) >= a for a, b in intervals):
                raise ValueError(f'{rid} 页行与所标段落不符 {key}.{n:02} {spans}')

    for item in items:
        rid, here, there = item['id'], item['from'], item['to']
        at, cue, quotes = item['at'], item['cue'], item['quotes']
        if not re.fullmatch(r'[A-Za-z0-9-]+', rid) or rid in seen:
            raise ValueError(f'引用编号无效或重复 {rid}')
        seen.add(rid)
        if item.get('edge') and old.get(item['edge']) != (here, there):
            raise ValueError(f'{rid} 请核对跨节联系 {item["edge"]}')
        if not 1 <= at <= len(book[here]) or not cue or book[here][at-1][2].count(cue) != 1:
            raise ValueError(f'{rid} 请核对 {here}.{at:02} 的回指句 {cue}')
        if not item['ref'] or not any(q['focus'] for q in quotes):
            raise ValueError(f'{rid} 缺少出处或高亮语句')
        previous = 0
        for q in quotes:
            p, text, focus = q['p'], q['text'], q['focus']
            if not previous < p <= len(book[there]) or not text or book[there][p-1][2].count(text) != 1:
                raise ValueError(f'{rid} 请核对 {there}.{p:02} 的引文 {text}')
            if focus and text.count(focus) != 1:
                raise ValueError(f'{rid} 请核对 {there}.{p:02} 的高亮范围 {focus}')
            if here == there and p == at:
                zh = book[here][at-1][2]
                if zh.index(text) + len(text) > zh.index(cue):
                    raise ValueError(f'{rid} 所引文字须在回指句之前')
            previous = p
        if keys.index(there) > keys.index(here) or (here == there and previous > at):
            raise ValueError(f'{rid} 出处须在前文')
        check_lines(rid, here, [item['use']], [at])
        check_lines(rid, there, [item['source']], [q['p'] for q in quotes if q['focus']])
        check_lines(rid, there, item['ref'].split('；'), [q['p'] for q in quotes])


def export(path, book, texts, edges):
    items = json.loads(SOURCE.read_text())
    verify(items, book, texts, edges)
    ranges = {k: [(a, b) for a, b, _ in rows] for k, rows in book.items()}
    path.write_text('window.PRIORA_PARAS = ' + json.dumps(ranges) + ';\n' +
                    'window.PRIORA_REFS = ' + json.dumps(items, ensure_ascii=False, indent=1) + ';\n')
    return len(items)
