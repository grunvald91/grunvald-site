import contextlib
import os
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
import form_server

class FormTests(unittest.TestCase):
    def setUp(self):
        form_server._rate_store.clear()
        self.calls=[]
        self.result={"ok":True}
        self.patch=patch.multiple(form_server,BOT_TOKEN="123456:synthetic-token",OWNER_CHAT_ID="123",ALLOWED_ORIGIN="https://grunvald.qzz.io")
        self.patch.start()
        @contextlib.asynccontextmanager
        async def fake_client():
            outer=self
            class Client:
                async def post(self,url,json):
                    outer.calls.append((url,json))
                    class Reply:
                        def raise_for_status(self):pass
                        def json(self):return outer.result
                    return Reply()
            yield Client()
        self.client_patch=patch.object(form_server,"telegram_client",fake_client)
        self.client_patch.start()
        self.client=TestClient(form_server.app)
    def tearDown(self):
        self.client_patch.stop()
        self.patch.stop()
    def request(self,origin="https://grunvald.qzz.io",body=None):
        return self.client.post("/api/contact",headers={"Origin":origin},json=body or {"name":"Synthetic","contact":"synthetic","message":"Test only"})
    def test_valid_form(self):
        self.assertEqual(self.request().status_code,200)
        self.assertEqual(len(self.calls),1)
        self.assertEqual(self.calls[0][1]["chat_id"],"123")
    def test_wrong_origin_and_bad_fields_do_not_send(self):
        self.assertEqual(self.request("https://grunvald.qzz.io.attacker.invalid").status_code,403)
        self.assertEqual(self.request(body={"name":"","contact":"x","message":"x"}).status_code,422)
        self.assertEqual(self.calls,[])
    def test_missing_config_and_unconfirmed_delivery_fail(self):
        with patch.object(form_server,"OWNER_CHAT_ID",""):
            self.assertEqual(self.request().status_code,503)
        self.assertEqual(self.calls,[])
        self.result={"ok":False}
        self.assertEqual(self.request().status_code,500)
    def test_health(self):
        self.assertEqual(self.client.get("/api/health").json(),{"status":"ok"})
