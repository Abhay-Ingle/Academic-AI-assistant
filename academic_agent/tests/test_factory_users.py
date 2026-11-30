import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

from agent.factory import create_agent
from agent.memory import Memory
from agent.rag import KnowledgeBase
from tests.helpers import ScriptedLLM


class PerUserAgentTest(unittest.TestCase):
    def test_user_memory_and_note_indexes_are_isolated_and_persisted(self):
        first_id = "0123456789abcdef01234567"
        second_id = "abcdef0123456789abcdef01"
        with tempfile.TemporaryDirectory() as temp_dir:
            data_dir = Path(temp_dir)
            with (
                patch("agent.factory.config.DATA_DIR", data_dir),
                patch("agent.factory.config.ensure_dirs"),
                patch(
                    "agent.factory.KnowledgeBase",
                    side_effect=lambda index_dir: KnowledgeBase(index_dir, use_dense=False),
                ),
            ):
                first = create_agent(user_id=first_id, llm=ScriptedLLM([]))
                second = create_agent(user_id=second_id, llm=ScriptedLLM([]))
                first.memory.set_profile(fullName="Student One")
                first.memory.add_deadline("Assignment", date(2026, 12, 1))
                first.kb.add_text("Private notes for student one.", "private.md")

                reopened = create_agent(user_id=first_id, llm=ScriptedLLM([]))
                self.assertEqual(reopened.memory.profile_text(), "fullName: Student One")
                self.assertEqual(reopened.kb.sources(), ["private.md"])
                self.assertEqual(second.memory.profile_text(), "not provided")
                self.assertEqual(second.memory.list_deadlines(date(2026, 11, 1)), [])
                self.assertEqual(second.kb.sources(), [])

    def test_user_id_must_be_a_mongodb_object_id(self):
        with self.assertRaises(ValueError):
            create_agent(user_id="../another-user", llm=ScriptedLLM([]))


class MemoryProfileTest(unittest.TestCase):
    def test_replacing_profile_removes_old_fields(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            memory = Memory(Path(temp_dir) / "memory.json")
            memory.set_profile(university="Old university", program="History")
            memory.set_profile(replace=True, university="New university")
            self.assertEqual(memory.data["profile"], {"university": "New university"})


if __name__ == "__main__":
    unittest.main()
