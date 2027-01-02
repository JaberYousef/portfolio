"""Exercise the phone launcher over loopback without opening a LAN port."""
from contextlib import closing
from http.client import HTTPConnection
from pathlib import Path
import sys, threading, unittest
from unittest.mock import patch,MagicMock
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import phone_preview as phone

import runpy
import preview
from http.cookies import CookieError

class PhoneTests(unittest.TestCase):
    def setUp(self):
        self.server=phone.make_server("127.0.0.1",0)
        self.addCleanup(self.server.server_close)
        threading.Thread(target=self.server.serve_forever,args=(.02,),daemon=True).start()
        self.addCleanup(self.server.shutdown)

    def request(self,path,method='GET',**headers):
        with closing(HTTPConnection(self.server.authority,timeout=5)) as c:
            c.request(method,path,headers=headers)
            r=c.getresponse()
            return r.status,dict(r.getheaders()),r.read()

    def pair(self):
        code,headers,_=self.request(self.server.invite)
        self.assertEqual(code,303)
        self.assertEqual(headers['Location'],'/')
        self.assertIn('HttpOnly',headers['Set-Cookie'])
        return headers['Set-Cookie'].split(';')[0]

    def test_private(self):
        for path in ['/','/orbit/','/pair/invalid','/orbit-data/fleet.js']:
            self.assertEqual(self.request(path)[0],403)
        self.assertEqual(self.request('/','HEAD')[0],403)
        self.assertEqual(self.request(self.server.invite,Host='foreign.invalid')[0],403)
        cookie=self.pair()
        self.assertEqual(self.request(self.server.invite)[0],403)
        self.assertEqual(self.request('/',Cookie='orbit_preview=invalid')[0],403)
        self.assertEqual(self.request('/',Cookie=cookie)[0],200)
        self.assertEqual(self.request('/orbit/','HEAD',Cookie=cookie)[0],200)
        self.assertEqual(self.request('/phone_preview.py',Cookie=cookie)[0],404)
        self.assertEqual(self.request('/orbit/', 'POST',Cookie=cookie)[0],501)
        self.server.paired='192.0.2.2'
        self.assertEqual(self.request('/',Cookie=cookie)[0],403)
        self.server.expires=0
        self.assertEqual(self.request(self.server.invite)[0],403)

    def test_routes(self):
        cookie=self.pair()
        for r in ('','tutorial/','mission/','fleet/','signals/','experiments/','autonomy/','architecture/','engineering/'):
            status,_,body=self.request('/orbit/'+r,Cookie=cookie)
            self.assertEqual(status,200)
            self.assertIn(b'<main',body)
        status,headers,body=self.request('/film/last-contact-short.mp4',Cookie=cookie,Range='bytes=0-15')
        self.assertEqual((status,len(body)),(206,16))
        self.assertEqual(self.request('/film/last-contact-short.mp4',Cookie=cookie,Range='bytes=15-1')[0],416)
        self.assertEqual(self.request('/film/',Cookie=cookie)[0],404)

    def test_malformed_cookie_and_external_path(self):
        with patch.object(phone.SimpleCookie,"load",side_effect=CookieError):
            self.assertEqual(self.request("/")[0],403)
        cookie=self.pair()
        with patch.object(phone.Phone,"translate_path",return_value=str(Path.cwd()/"preview.py")):
            self.assertEqual(self.request("/",Cookie=cookie)[0],404)

    def test_reset_and_entry_points(self):
        dummy=object.__new__(preview.Preview)
        with patch("http.server.SimpleHTTPRequestHandler.handle_one_request",side_effect=ConnectionResetError):
            preview.Preview.handle_one_request(dummy)
            self.assertTrue(dummy.close_connection)
        with patch('http.server.ThreadingHTTPServer') as server:
            with patch.object(Path,"is_file",return_value=False),self.assertRaises(SystemExit):
                runpy.run_path(preview.__file__,run_name="__main__")
            server.return_value.__enter__.return_value.serve_forever.side_effect=KeyboardInterrupt
            runpy.run_path(preview.__file__,run_name="__main__")
            server.assert_called_once()
        with patch.object(Path,"is_file",return_value=False),self.assertRaises(SystemExit):
            runpy.run_path(phone.__file__,run_name="__main__")

    def test_network_selection(self):
        with patch.object(phone.socket,'socket') as s, patch.object(phone.socket,'getaddrinfo',return_value=[
            (0,0,0,'',(host,0)) for host in ['192.168.0.2','10.8.0.3','172.16.0.5','127.0.0.1','203.0.113.7']]):
            probe=s.return_value.__enter__.return_value
            probe.getsockname.return_value=('10.8.0.3',0)
            self.assertEqual(phone.addresses(),['10.8.0.3','192.168.0.2','172.16.0.5'])
            probe.connect.side_effect=OSError
            self.assertEqual(phone.addresses(),['192.168.0.2','10.8.0.3','172.16.0.5'])

    def test_start_stop(self):
        with patch.object(phone,'addresses',return_value=[]),self.assertRaises(SystemExit):
            phone.main()
        with patch.object(phone,'SITE',Path('absent')),self.assertRaises(SystemExit):
            phone.main()
        with patch.object(phone,'addresses',return_value=['192.168.0.2']),patch('builtins.input',return_value='0'), self.assertRaises(SystemExit):
            phone.main()
        fake=MagicMock(expires=3)
        with patch.object(phone,'addresses',return_value=['192.168.0.2']),patch('builtins.input',return_value=''),patch.object(phone,'make_server') as make,patch.object(phone.time,'monotonic',side_effect=[1,4]):
            fake.authority='192.168.0.2:4193'
            fake.invite='/pair/test'
            make.return_value.__enter__.return_value=fake
            phone.main()
            fake.handle_request.assert_called_once()

if __name__=='__main__':
    unittest.main()
