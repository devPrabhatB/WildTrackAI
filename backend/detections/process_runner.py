import os
import signal
import subprocess
import sys
import threading
from pathlib import Path
from typing import Optional

class LiveDetectorProcess:
    """
    Manages a single detect_live.py process.
    Not multi-tenant: one process per server instance by design.
    """
    _lock = threading.Lock()
    _proc: Optional[subprocess.Popen] = None
    _last_cmd: Optional[list] = None

    @classmethod
    def start(cls, python_exec: str, script_path: str, cwd: str | None = None, env: dict | None = None) -> int:
        with cls._lock:
            if cls._proc and cls._proc.poll() is None:
                # already running
                return cls._proc.pid

            if not Path(script_path).exists():
                raise FileNotFoundError(f"detect_live.py not found at: {script_path}")

            cmd = [python_exec, script_path]
            cls._last_cmd = cmd
            # Use a new process group so we can terminate children cleanly
            if sys.platform == "win32":
                creationflags = subprocess.CREATE_NEW_PROCESS_GROUP
                preexec_fn = None
            else:
                creationflags = 0
                preexec_fn = os.setsid

            cls._proc = subprocess.Popen(
                cmd,
                cwd=cwd or str(Path(script_path).parent),
                env=env or os.environ.copy(),
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                preexec_fn=preexec_fn,
                creationflags=creationflags,
            )
            return cls._proc.pid

    @classmethod
    def status(cls) -> dict:
        with cls._lock:
            if cls._proc is None:
                return {"running": False, "pid": None, "returncode": None, "cmd": cls._last_cmd}
            rc = cls._proc.poll()
            return {
                "running": rc is None,
                "pid": cls._proc.pid,
                "returncode": rc,
                "cmd": cls._last_cmd,
            }

    @classmethod
    def stop(cls) -> bool:
        with cls._lock:
            if cls._proc is None:
                return False
            if cls._proc.poll() is not None:
                cls._proc = None
                return False

            try:
                if sys.platform == "win32":
                    # Send CTRL-BREAK / terminate
                    cls._proc.terminate()
                else:
                    # Terminate entire process group (OpenCV windows)
                    os.killpg(os.getpgid(cls._proc.pid), signal.SIGTERM)
            except Exception:
                pass
            finally:
                cls._proc.wait(timeout=5)
                cls._proc = None
            return True
