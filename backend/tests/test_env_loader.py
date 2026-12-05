from __future__ import annotations

from pathlib import Path

from app.core import env as env_mod


def test_load_backend_dotenv_applies_missing_keys(monkeypatch, tmp_path: Path) -> None:
    env_file = tmp_path / ".env"
    env_file.write_text(
        "\n".join(
            [
                "GEMINI_LIVE_MODEL=gemini-3.8-live",
                "GEMINI_LIVE_LANGUAGE=am",
                "GEMINI_LIVE_VOICE=Zephyr",
                "GEMINI_API_KEY=dummy-not-a-real-secret",
            ]
        )
        + "\n",
        encoding="utf-8",
    )

    # Make Path(__file__).resolve().parents[2] / ".env" resolve to tmp env_file.
    fake_module_file = tmp_path / "app" / "core" / "env.py"
    fake_module_file.parent.mkdir(parents=True)
    fake_module_file.write_text("# stub\n", encoding="utf-8")

    monkeypatch.setattr(env_mod, "__file__", str(fake_module_file))
    monkeypatch.delenv("GEMINI_LIVE_MODEL", raising=False)
    monkeypatch.delenv("GEMINI_LIVE_LANGUAGE", raising=False)
    monkeypatch.delenv("GEMINI_LIVE_VOICE", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)

    # Place .env two parents up from app/core/env.py -> tmp_path/.env
    assert (Path(fake_module_file).resolve().parents[2] / ".env") == env_file
    assert env_mod.load_backend_dotenv() is True
    assert env_mod.os.environ["GEMINI_LIVE_MODEL"] == "gemini-3.8-live"
    assert env_mod.os.environ["GEMINI_LIVE_LANGUAGE"] == "am"
    assert env_mod.os.environ["GEMINI_LIVE_VOICE"] == "Zephyr"
    assert bool(env_mod.os.environ.get("GEMINI_API_KEY"))


def test_load_backend_dotenv_preserves_existing_values(
    monkeypatch, tmp_path: Path
) -> None:
    env_file = tmp_path / ".env"
    env_file.write_text("GEMINI_LIVE_VOICE=Puck\n", encoding="utf-8")
    fake_module_file = tmp_path / "app" / "core" / "env.py"
    fake_module_file.parent.mkdir(parents=True)
    fake_module_file.write_text("# stub\n", encoding="utf-8")
    monkeypatch.setattr(env_mod, "__file__", str(fake_module_file))
    monkeypatch.setenv("GEMINI_LIVE_VOICE", "Zephyr")
    assert env_mod.load_backend_dotenv() is True
    assert env_mod.os.environ["GEMINI_LIVE_VOICE"] == "Zephyr"
