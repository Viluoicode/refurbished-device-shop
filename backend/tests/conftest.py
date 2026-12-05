"""Give the tests their own database before the app modules load."""
import os
import tempfile
from pathlib import Path

_tmp = tempfile.mkdtemp(prefix="take-test-")
os.environ["TAKE_DB"] = str(Path(_tmp) / "test.db")
