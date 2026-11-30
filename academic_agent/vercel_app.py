import os
from importlib import import_module

os.environ.setdefault("DATA_DIR", "/tmp/scholar-data")
os.environ.setdefault("OUTPUT_DIR", "/tmp/scholar-outputs")
os.environ.setdefault("USE_DENSE", "false")

app = import_module("ai_service").app
