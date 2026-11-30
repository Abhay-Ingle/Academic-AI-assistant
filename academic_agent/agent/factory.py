"""Wires everything together (used by the CLI and the Streamlit app)."""
import re

from . import config
from .core import AcademicAgent
from .llm import LLMClient
from .memory import Memory
from .rag import KnowledgeBase
from .tools import build_tools


def create_agent(on_event=None, llm=None, user_id: str | None = None) -> AcademicAgent:
    config.ensure_dirs()
    if user_id is not None:
        if not re.fullmatch(r"[a-fA-F0-9]{24}", user_id):
            raise ValueError("user_id must be a MongoDB ObjectId.")
        user_dir = config.DATA_DIR / "users" / user_id.lower()
        kb = KnowledgeBase(index_dir=user_dir / "index")
        memory = Memory(path=user_dir / "memory.json")
        outdir = user_dir / "outputs"
    else:
        kb = KnowledgeBase()
        memory = Memory()
        outdir = config.OUTPUT_DIR
    llm = llm or LLMClient()
    return AcademicAgent(llm, build_tools(llm, kb, memory, outdir=outdir), kb=kb, memory=memory,
                         on_event=on_event)
