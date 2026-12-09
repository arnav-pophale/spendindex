#!/usr/bin/env python3
"""Run against two disposable, already verified SpendIndex accounts. No real financial data."""
import getpass
import http.cookiejar
import json
import urllib.error
import urllib.parse
import urllib.request
import uuid
import sys

BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5173').rstrip('/')
if not (BASE.startswith('https://') or urllib.parse.urlparse(BASE).hostname in ('localhost','127.0.0.1')):
    raise SystemExit('Use HTTPS or localhost.')

class Client:
    def __init__(self):
        self.http = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def request(self, path, method='GET', body=None, csrf=True, form=False):
        headers = {}
        if method not in ('GET','HEAD') and csrf:
            status, protection = self.request('/api/auth/csrf')
            assert status == 200, f'CSRF endpoint: {status}'
            headers[protection['headerName']] = protection['token']
        data = None
        if body is not None:
            headers['Content-Type'] = 'application/x-www-form-urlencoded' if form else 'application/json'
            data = (urllib.parse.urlencode(body) if form else json.dumps(body)).encode()
        req = urllib.request.Request(BASE+path, data=data, headers=headers, method=method)
        try:
            with self.http.open(req, timeout=20) as response:
                raw = response.read()
                return response.status, json.loads(raw) if raw and 'json' in response.headers.get('Content-Type','') else None
        except urllib.error.HTTPError as exc:
            return exc.code, None
    def login(self, email, password):
        status,_=self.request('/api/auth/login','POST',{'email':email,'password':password},form=True)
        assert status==204, f'Login failed: {status}. Verify account first.'
        status,account=self.request('/api/auth/me')
        assert status==200 and account['email']==email.lower(), 'Session lookup failed'
        return account['id']

def expect(result, status, label):
    assert result[0]==status, f'{label}: expected {status}, got {result[0]}'
    print('PASS:',label)
    return result[1]

anon=Client()
expect(anon.request('/api/transactions'),401,'Anonymous access denied')
a,b=Client(),Client()
email_a=input('Verified disposable account A email: ').strip()
email_b=input('Verified disposable account B email: ').strip()
assert email_a.lower()!=email_b.lower(), 'Use distinct accounts'
assert a.login(email_a,getpass.getpass('A password: '))!=b.login(email_b,getpass.getpass('B password: '))
print('PASS: Separate authenticated sessions')
marker='Smoke test '+uuid.uuid4().hex[:12]
transaction={'merchant':marker,'amount':12.34,'category':'Food','transactionDate':'2026-12-08'}
expect(a.request('/api/transactions','POST',transaction,csrf=False),403,'CSRF rejection')
record=expect(a.request('/api/transactions','POST',transaction),201,'Transaction creation')
path=f"/api/transactions/{record['id']}"
try:
    records=expect(b.request('/api/transactions'),200,'Second account list')
    assert all(r['id']!=record['id'] for r in records), 'Account data leaked into second account list'
    expect(b.request(path),404,'Cross-account read denied')
    expect(b.request(path,'PUT',transaction),404,'Cross-account edit denied')
    expect(b.request(path,'DELETE'),404,'Cross-account delete denied')
    expect(a.request(path,'PUT',{**transaction,'amount':14.56}),200,'Owner edit')
finally:
    expect(a.request(path,'DELETE'),204,'Owner delete and cleanup')
expect(a.request('/api/auth/logout','POST'),204,'Logout')
expect(a.request('/api/transactions'),401,'Logged-out access denied')
print('All automated smoke checks passed. Test budgets, CSV, themes, mobile and email links separately.')
