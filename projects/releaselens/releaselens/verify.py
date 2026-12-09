"""Run against one upstream checkout on PYTHONPATH. No user code is executed."""
import ast
import importlib
import inspect
import sys
import warnings
from pathlib import Path
warnings.simplefilter('ignore',DeprecationWarning)
pkg,phase=sys.argv[1:3]
def resolve(symbol):
    mod=pkg
    obj=importlib.import_module(mod)
    for name in symbol.split('.'):
        try:obj=getattr(obj,name)
        except AttributeError:
            mod+='.'+name
            try:obj=importlib.import_module(mod)
            except ModuleNotFoundError:raise AttributeError(name) from None
        else:mod+='.'+name
    return obj
for row in Path(__file__).with_name('cases.tsv').read_text().splitlines():
    if not row.startswith(pkg+'|'):continue
    _,symbol,caller,label=row.split('|')
    expr=ast.parse(caller,mode='eval').body
    try:
        fn=resolve(symbol)
        if symbol=='blueprints.Blueprint.__init__':
            from flask import Blueprint
            Blueprint('',__name__)
        elif symbol=='wrappers.request.Request.get_json':
            from werkzeug.wrappers import Request
            from werkzeug.exceptions import HTTPException
            try:Request.from_values(content_type='text/plain',data='abc').get_json()
            except HTTPException as e:
                if e.code!=400:raise ValueError(f'HTTP {e.code}')
            else:raise AssertionError('Expected HTTP error')
        elif isinstance(expr,ast.Call):
            sig=inspect.signature(fn)
            implicit=int(next(iter(sig.parameters),'') in ('self','cls'))
            sig.bind(*[None]*(len(expr.args)+implicit),**{k.arg:None for k in expr.keywords})
        broken=False
    except (TypeError,AttributeError,ValueError):broken=True
    assert broken==(phase=='new' and label=='1'),(symbol,phase,broken)
print(pkg,phase,'verified')
