import json
import threading
import unittest
import urllib.error
import urllib.request

import server


class ServerMultiplayerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd, cls.port = server.create_server(18800)
        cls.base_url = f"http://127.0.0.1:{cls.port}"
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def _req(self, path, method="GET", body=None):
        url = self.base_url + path
        data = json.dumps(body).encode("utf-8") if body is not None else None
        headers = {"Content-Type": "application/json"} if body is not None else {}
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        with urllib.request.urlopen(req, timeout=5) as resp:
            raw = resp.read().decode("utf-8")
            return resp.status, resp.headers, raw

    def test_static_assets_served(self):
        for path, expected_ct in [
            ("/", "text/html"),
            ("/index.html", "text/html"),
            ("/css/terminal.css", "text/css"),
            ("/js/main.js", "application/javascript"),
            ("/js/net/multiplayer.js", "application/javascript"),
        ]:
            status, headers, raw = self._req(path)
            self.assertEqual(status, 200)
            self.assertIn(expected_ct, headers.get("Content-Type", ""))
            self.assertTrue(len(raw) > 20)

    def test_server_info(self):
        status, headers, raw = self._req("/api/server-info")
        self.assertEqual(status, 200)
        self.assertIn("no-store", headers.get("Cache-Control", ""))
        info = json.loads(raw)
        self.assertTrue(info["serverMode"])
        self.assertEqual(info["port"], self.port)

    def test_room_lifecycle_reconnect_and_anti_peek(self):
        # 1. Host creates room
        status, _, raw = self._req("/api/rooms", method="POST", body={"name": "Alice"})
        self.assertEqual(status, 201)
        created = json.loads(raw)
        code = created["roomCode"]
        host_token = created["hostToken"]
        self.assertEqual(len(code), 5)
        self.assertEqual(created["seatIndex"], 0)

        # 2. Guest joins room
        status, _, raw = self._req(f"/api/rooms/{code}/join", method="POST", body={"name": "Bob"})
        self.assertEqual(status, 200)
        joined = json.loads(raw)
        guest_token = joined["clientToken"]
        self.assertEqual(joined["seatIndex"], 1)
        self.assertEqual(joined["role"], "guest")

        # 3. Guest reconnects with reconnectToken -> restores exact seatIndex 1
        status, _, raw = self._req(
            f"/api/rooms/{code}/join",
            method="POST",
            body={"name": "Bob", "reconnectToken": guest_token},
        )
        rejoined = json.loads(raw)
        self.assertEqual(rejoined["seatIndex"], 1)
        self.assertEqual(rejoined["clientToken"], guest_token)

        # 4. Host updates lobby config & Guest syncs it
        _, _, raw = self._req(
            f"/api/rooms/{code}/lobby",
            method="POST",
            body={
                "clientToken": host_token,
                "seatCount": 3,
                "config": {"seed": "42", "expansions": {"abbot": True, "river": True}},
            },
        )
        lobby_resp = json.loads(raw)
        self.assertEqual(len(lobby_resp["lobby"]["seats"]), 3)

        _, _, raw = self._req(f"/api/rooms/{code}/sync?token={guest_token}&sinceVersion=0")
        sync_guest = json.loads(raw)
        self.assertEqual(sync_guest["lobby"]["config"]["seed"], "42")

        # 5. Host starts match with sanitized state (no mainDeck tile IDs)
        sanitized_state = {
            "phase": "PLACE_TILE",
            "currentPlayerIndex": 1,
            "remainingMain": 70,
            "remainingRiver": 10,
            "mainDeck": [],
            "riverDeck": [],
            "board": [["0,0", {"x": 0, "y": 0, "tileId": "RIV-01", "rot": 0}]],
        }
        _, _, raw = self._req(
            f"/api/rooms/{code}/start",
            method="POST",
            body={"clientToken": host_token, "state": sanitized_state},
        )
        self.assertEqual(json.loads(raw)["version"], 1)

        # 6. Guest submits action -> Host polls actionQueue -> Host pushes version 2
        _, _, raw = self._req(
            f"/api/rooms/{code}/action",
            method="POST",
            body={"clientToken": guest_token, "action": {"type": "PLACE_TILE", "payload": {"x": 0, "y": 1, "rot": 0}}},
        )
        seq = json.loads(raw)["seq"]
        self.assertEqual(seq, 1)

        _, _, raw = self._req(f"/api/rooms/{code}/sync?token={host_token}&sinceVersion=1&sinceSeq=0")
        host_sync = json.loads(raw)
        self.assertEqual(len(host_sync["actions"]), 1)
        self.assertEqual(host_sync["actions"][0]["seatIndex"], 1)

        # Host pushes updated state & acks seq=1
        sanitized_state["currentPlayerIndex"] = 0
        _, _, raw = self._req(
            f"/api/rooms/{code}/state",
            method="POST",
            body={"clientToken": host_token, "state": sanitized_state, "lastProcessedSeq": 1},
        )
        self.assertEqual(json.loads(raw)["version"], 2)

        # Guest polls sync with sinceVersion=1 -> receives version 2 and empty mainDeck
        _, _, raw = self._req(f"/api/rooms/{code}/sync?token={guest_token}&sinceVersion=1")
        guest_sync = json.loads(raw)
        self.assertTrue(guest_sync["changed"])
        self.assertEqual(guest_sync["version"], 2)
        self.assertEqual(guest_sync["state"]["mainDeck"], [])
        self.assertEqual(guest_sync["state"]["remainingMain"], 70)


if __name__ == "__main__":
    unittest.main()
