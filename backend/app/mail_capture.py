import os
from html import escape
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import urlencode

from .profiles import TEST_IDENTITIES

CAPTURE_EMAILS = frozenset(email for email, _, _ in TEST_IDENTITIES)


class CapturedInbox:
    def __init__(self, directory: Path, reset_url: str):
        self.directory = directory
        self.reset_url = reset_url

    def deliver(self, email: str, token_hash: str) -> None:
        if email not in CAPTURE_EMAILS:
            return
        self.directory.mkdir(mode=0o700, parents=True, exist_ok=True)
        fragment = urlencode({"token_hash": token_hash})
        url = escape(f"{self.reset_url}#{fragment}", quote=True)
        message = (
            '<!doctype html><html lang="en"><meta charset="utf-8">'
            '<meta name="referrer" content="no-referrer">'
            '<title>Lifecycle Hub password reset</title>'
            '<h1>Lifecycle Hub password reset</h1>'
            f"<p>Requested for {escape(email)}.</p>"
            f'<p><a rel="noreferrer" href="{url}">Reset your password</a></p></html>'
        )
        # Write the replacement privately before publishing it to the local inbox.
        with NamedTemporaryFile(dir=self.directory, delete=False) as temporary:
            source = Path(temporary.name)
            try:
                temporary.write(message.encode("utf-8"))
                temporary.close()
                os.replace(source, self.directory / f"{email}.html")
            finally:
                temporary.close()
                source.unlink(missing_ok=True)
