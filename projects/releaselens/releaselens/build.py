"""Compile three pinned upstream releases into a static compatibility workbench."""
import argparse
import ast
import hashlib
import inspect
import json
import re
from pathlib import Path
import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import normalize

HERE = Path(__file__).resolve().parent
PAIRS = {'click': ('8.1.8', '8.2.0'), 'flask': ('2.2.5', '2.3.0'), 'werkzeug': ('2.2.3', '2.3.0')}
KEY = inspect.Parameter
MISS = {'blueprints.Blueprint.__init__': 'An empty blueprint name now raises ValueError.',
        'wrappers.request.Request.get_json': 'For a non-JSON request, callers expecting HTTP 400 now receive HTTP 415.'}
MIGRATIONS = {
    'testing.CliRunner.__init__': ('CliRunner()', 'Remove mix_stderr. Read result.stderr and result.stdout separately, or result.output for the combined stream.', 'tests/test_testing.py', 'def test_stderr('),
    'app.Flask.before_first_request': ('setup(app)  # inside the application factory', 'Move one-time setup into the application factory. Check whether it needs an application context.', None, None),
    'wrappers.request.Request.get_json': ('if request.is_json:\n    data = request.get_json()', 'Handle a non-JSON content type explicitly. Review any handler that depends on the old 400 status.', 'tests/test_wrappers.py', 'def test_bad_content_type('),
    'config.Config.from_file': ('config.from_file("app.json", load=json.load)', 'Existing text loaders still bind. The new text option also permits binary loaders.', 'tests/test_config.py', 'def test_config_from_file_json(')
}

def extract(root, pkg, symbol, tag):
    parts = symbol.split('.')
    for i in range(len(parts)-1,0,-1):
        folder = root/'src'/pkg
        path = folder.joinpath(*parts[:i]).with_suffix('.py')
        if not path.exists(): path = folder.joinpath(*parts[:i], '__init__.py')
        if not path.exists(): continue
        tree = ast.parse(path.read_bytes())
        for name in parts[i:]:
            nodes = [n for n in tree.body if getattr(n,'name',None)==name]
            if not nodes: return None
            tree = next((n for n in nodes if any(ast.unparse(d)=='property' for d in n.decorator_list)), nodes[-1])
        args=tree.args
        positional=args.posonlyargs+args.args
        defaults=[None]*(len(positional)-len(args.defaults))+list(args.defaults)
        params=[]
        def add(arg, kind, default=None):
            if arg.arg in ('self','cls'): return
            val=KEY.empty if default is None else ast.unparse(default)
            params.append(KEY(arg.arg,kind,default=val))
        for j,(arg,default) in enumerate(zip(positional,defaults)):
            add(arg, KEY.POSITIONAL_ONLY if j<len(args.posonlyargs) else KEY.POSITIONAL_OR_KEYWORD,default)
        if args.vararg:add(args.vararg,KEY.VAR_POSITIONAL)
        for arg,default in zip(args.kwonlyargs,args.kw_defaults):add(arg,KEY.KEYWORD_ONLY,default)
        if args.kwarg:add(args.kwarg,KEY.VAR_KEYWORD)
        sig=inspect.Signature(params)
        signature=ast.unparse(args)
        # Display caller-facing defaults without type annotations.
        for arg in [*positional,*args.kwonlyargs,args.vararg,args.kwarg]:
            if arg:arg.annotation=None
        short=ast.unparse(args)
        short=re.sub(r'^self(?:, )?', '',short)
        url=f'https://github.com/pallets/{pkg}/blob/{tag}/{path.relative_to(root)}#L{tree.lineno}'
        return sig, {'signature':symbol+'('+short+')','url':url,'path':str(path.relative_to(root)),'line':tree.lineno}
    return None

def sections(root,pkg,tag):
    lines=(root/'CHANGES.rst').read_text().splitlines()
    end=next(i for i,s in enumerate(lines) if i>5 and s.startswith('Version '))
    bullets=[]
    for i,s in enumerate(lines[:end]):
        if s.lstrip().startswith('-   '):
            bullets.append([i+1,s.strip()[4:]])
        elif bullets and s.strip():bullets[-1][1]+=' '+s.strip()
    return [{'text':s,'url':f'https://github.com/pallets/{pkg}/blob/{tag}/CHANGES.rst#L{i}'} for i,s in bullets]

def build(cache,output):
    records=[]
    for pkg,(old,new) in PAIRS.items():
        left,right=(cache/f'{pkg}-{v}' for v in (old,new))
        notes=sections(right,pkg,new)
        for line in (HERE/'cases.tsv').read_text().splitlines():
            if not line.startswith(pkg+'|'):continue
            _,symbol,caller,expected=line.split('|')
            before,after=extract(left,pkg,symbol,old),extract(right,pkg,symbol,new)
            assert before, symbol
            expr=ast.parse(caller,mode='eval').body
            def bind(entry):
                if not entry:return 'Definition missing at the tracked source path.'
                if isinstance(expr,ast.Call):
                    try:entry[0].bind(*[None]*len(expr.args),**{k.arg:None for k in expr.keywords})
                    except TypeError as e:return str(e)
                return ''
            assert not bind(before),(symbol,bind(before))
            reason=bind(after)
            pieces=symbol.split('.')
            key=pieces[-2] if pieces[-1]=='__init__' else pieces[-1]
            hits=[n for n in notes if re.search(r'\b'+re.escape(key)+r'\b',n['text'],re.I)]
            baseline=any(re.search(r'remov|no longer|rais|instead',n['text'],re.I) for n in hits)
            replacement,guidance,testpath,needle=MIGRATIONS.get(symbol,(None,None,None,None))
            if reason.startswith("missing a required argument: 'ctx'"):
                replacement=caller[:-1]+(', ' if expr.args or expr.keywords else '')+'ctx)';guidance='Supply the active Click context when rendering this parameter.'
            test=None
            if testpath:
                num=next(i for i,s in enumerate((right/testpath).read_text().splitlines(),1) if needle in s)
                test=f'https://github.com/pallets/{pkg}/blob/{new}/{testpath}#L{num}'
            records.append(dict(pkg=pkg,old=old,new=new,symbol=symbol,caller=caller,expected=bool(int(expected)),flag=bool(reason),reason=reason,
                baseline=baseline,before=before[1],after=after[1] if after else None,
                note=hits[0]['url'] if hits else None, test=test, replacement=replacement,guidance=guidance,behavior=MISS.get(symbol)))
    assert len(records)==50
    # Unsupervised index over evidence descriptions. Labels and split are excluded.
    texts=[' '.join(filter(None,[r['pkg'],r['symbol'],r['caller'],r['reason'],r['guidance'],r['before']['signature']])).lower() for r in records]
    vector=TfidfVectorizer(token_pattern=r'[a-z0-9]+',sublinear_tf=True)
    x=vector.fit_transform(texts)
    svd=TruncatedSVD(n_components=24,random_state=17)
    embeddings=normalize(svd.fit_transform(x))
    model=dict(vocab=vector.vocabulary_,idf=vector.idf_.round(6).tolist(),projection=svd.components_.T.round(6).tolist(),docs=embeddings.round(6).tolist())
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(json.dumps(dict(records=records,model=model),separators=(',',':'),default=int))
    for pkg in PAIRS:
        subset=[r for r in records if r['pkg']==pkg]
        print(pkg,len(subset),'expected breaks',sum(r['expected'] for r in subset),'flags',sum(r['flag'] for r in subset))
if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('cache',type=Path)
    cli.add_argument('output',type=Path)
    args=cli.parse_args()
    build(args.cache,args.output)
