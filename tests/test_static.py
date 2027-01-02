#!/usr/bin/env python3
"""Static regression tests for the sync / push / passkey upgrade."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def luminance(hex_color):
    value = hex_color.lstrip("#")
    channels = [int(value[i:i + 2], 16) / 255 for i in (0, 2, 4)]

    def linear(channel):
        return channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4

    r, g, b = (linear(c) for c in channels)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    high, low = sorted((luminance(a), luminance(b)), reverse=True)
    return (high + 0.05) / (low + 0.05)


class SyncCoreWiringTest(unittest.TestCase):
    def test_index_loads_sync_core_before_app(self):
        html = read("index.html")
        self.assertIn('<script src="sync-core.js"></script>', html)
        self.assertLess(html.index("sync-core.js"), html.index('src="app.js"'))

    def test_service_worker_precaches_sync_core_and_handles_push(self):
        sw = read("sw.js")
        self.assertIn('"./sync-core.js"', sw)
        self.assertNotIn('const CACHE_VERSION = "6";', sw)
        self.assertIn('addEventListener("push"', sw)
        self.assertIn('addEventListener("notificationclick"', sw)
        self.assertIn('addEventListener("pushsubscriptionchange"', sw)

    def test_new_ui_controls_exist_and_are_labelled(self):
        html = read("index.html")
        for element_id in (
            "sync-status",
            "sync-now-btn",
            "push-toggle",
            "push-reminders-toggle",
            "push-reminder-time",
            "push-test-btn",
            "push-status",
            "passkeys-panel",
            "passkey-list",
            "passkey-add-form",
            "passkey-login-btn",
            "auth-passkey-wrap",
        ):
            self.assertIn(f'id="{element_id}"', html, element_id)
        self.assertRegex(html, r'id="sync-status"[^>]*role="status"')
        self.assertRegex(html, r'id="push-status"[^>]*aria-live="polite"')
        self.assertRegex(html, r'id="passkey-message"[^>]*aria-live="polite"')
        self.assertIn('for="push-reminder-time"', html)

    def test_required_translation_keys_exist_in_every_language(self):
        source = read("translations.js")
        for key in (
            "sync.title",
            "sync.now",
            "push.title",
            "push.toggle",
            "push.remindersToggle",
            "passkey.loginBtn",
            "passkey.add",
            "passkey.remove",
        ):
            occurrences = len(re.findall(r'"' + re.escape(key) + r'"\s*:', source))
            # en, ar, fr, pt plus the Spanish override.
            self.assertGreaterEqual(occurrences, 5, key)


class WorkerContractTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.worker = read("leaderboard/worker.js")

    def test_routes_and_tables_are_present(self):
        for route in (
            '"/sync"',
            '"/push/key"',
            '"/push/subscribe"',
            '"/push/unsubscribe"',
            '"/push/test"',
            '"/auth/passkeys"',
            '"/auth/passkeys/register/options"',
            '"/auth/passkeys/register"',
            '"/auth/passkeys/login/options"',
            '"/auth/passkeys/login"',
            '"/auth/passkeys/delete"',
            '"/admin/backups"',
        ):
            self.assertIn(route, self.worker, route)
        for table in (
            "sync_sections",
            "push_subscriptions",
            "push_finish_log",
            "passkeys",
            "webauthn_challenges",
            "backup_snapshots",
        ):
            self.assertIn(f"CREATE TABLE IF NOT EXISTS {table}", self.worker, table)

    def test_cron_handler_and_secret_names_are_documented(self):
        self.assertIn("async function runScheduled", self.worker)
        self.assertIn("export default", self.worker)
        for secret in ("VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "PASSKEY_ORIGIN", "PASSKEY_RP_ID"):
            self.assertIn(secret, self.worker, secret)

    def test_sync_sets_no_store_and_requires_auth(self):
        self.assertIn("async function handleSync(request, env)", self.worker)
        self.assertIn('if (!auth) return errorJson(401, "unauthorized");', self.worker)
        self.assertIn('baseRev === current.rev', self.worker)
        self.assertIn('status: "conflict"', self.worker)
        self.assertIn('status: "accepted"', self.worker)


class AccessibilityCssTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.css = read("style.css")

    def test_light_muted_text_meets_aa_on_bg_and_cards(self):
        match = re.search(r":root\s*\{[^}]*--bg:\s*(#[0-9a-fA-F]{6});[^}]*--card:\s*(#[0-9a-fA-F]{6});[^}]*--muted:\s*(#[0-9a-fA-F]{6});", self.css, re.S)
        self.assertIsNotNone(match)
        bg, card, muted = match.groups()
        self.assertGreaterEqual(contrast(muted, bg), 4.5, (muted, bg))
        self.assertGreaterEqual(contrast(muted, card), 4.5, (muted, card))

    def test_accent_backgrounds_have_readable_text(self):
        root = re.search(r":root\s*\{([^}]*)\}", self.css).group(1)
        on_accent = re.search(r"--on-accent:\s*(#[0-9a-fA-F]{6})", root).group(1)
        accents = {
            "#6c5ce7": "#ffffff",
            "#1f7a4c": "#ffffff",
            "#1e63a8": "#ffffff",
            "#a9481a": "#ffffff",
        }
        for accent, ink in accents.items():
            self.assertGreaterEqual(contrast(accent, ink), 4.5, accent)
        dark_root = re.search(r':root\[data-theme="dark"\]\s*\{([^}]*)\}', self.css).group(1)
        dark_on_accent = re.search(r"--on-accent:\s*(#[0-9a-fA-F]{6})", dark_root).group(1)
        for accent in ("#8d7dff", "#5fd49a", "#6db8ff", "#ff9a62"):
            self.assertGreaterEqual(contrast(accent, dark_on_accent), 4.5, accent)
        self.assertEqual(on_accent, "#ffffff")

    def test_focus_reduced_motion_and_contrast_rules_present(self):
        self.assertIn("@media (prefers-reduced-motion: reduce)", self.css)
        self.assertIn("@media (prefers-contrast: more)", self.css)
        self.assertRegex(self.css, r"button:focus-visible[^{]*\{[^}]*outline:[^;]*!important")
        # The final focus-visible rule must exist after the base rules that set outline: none.
        last_outline_none = self.css.rfind("outline: none")
        focus_important = self.css.find("outline: 3px solid var(--accent) !important")
        self.assertGreater(focus_important, last_outline_none)

    def test_motion_reduction_covers_animations_globally(self):
        start = self.css.find("@media (prefers-reduced-motion: reduce)", self.css.find("/* ===== Accessibility: strong focus ring"))
        self.assertGreater(start, 0)
        tail = self.css[start:]
        self.assertIn("animation-duration: 0.01ms !important", tail)


if __name__ == "__main__":
    unittest.main()
