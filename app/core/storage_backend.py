"""Pluggable StorageBackend abstraction for NotebookLM-Fleet Hub & Cloud Bridge.

Decouples business logic from Windows-only Google Drive for Desktop (`G:\\My Drive`)
so Linux/macOS/VPS deployments can swap in Google Drive REST v3 or rclone mounts
without rewriting callers.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Protocol, runtime_checkable


@dataclass(frozen=True)
class StorageEntry:
    name: str
    relative_path: str
    is_dir: bool
    size: int
    mtime: float


@runtime_checkable
class StorageBackend(Protocol):
    """Minimal safe storage contract shared by local DriveFS and future remote backends."""

    @property
    def kind(self) -> str: ...

    @property
    def root_label(self) -> str: ...

    def is_available(self) -> bool: ...

    def resolve_safe(self, subpath: str = "") -> Path: ...

    def ensure_dir(self, subpath: str = "") -> Path: ...

    def list_entries(self, subpath: str = "") -> list[StorageEntry]: ...

    def write_bytes_atomic(self, subpath: str, data: bytes) -> Path: ...

    def read_bytes(self, subpath: str) -> bytes: ...


class LocalDriveFSBackend:
    """Default local filesystem / Google Drive for Desktop (DriveFS) backend."""

    def __init__(self, root: str | Path) -> None:
        self._root = Path(root)

    @property
    def kind(self) -> str:
        return "local_drivefs"

    @property
    def root_label(self) -> str:
        return str(self._root)

    def is_available(self) -> bool:
        try:
            return self._root.exists() and self._root.is_dir()
        except OSError:
            return False

    def resolve_safe(self, subpath: str = "") -> Path:
        base = self._root.resolve()
        clean = (subpath or "").strip().replace("\\", "/").lstrip("/")
        target = (base / clean).resolve() if clean else base
        if target != base and not target.is_relative_to(base):
            raise ValueError(f"非法路径穿越，禁止越出存储根目录: {subpath!r}")
        return target

    def ensure_dir(self, subpath: str = "") -> Path:
        target = self.resolve_safe(subpath)
        target.mkdir(parents=True, exist_ok=True)
        return target

    def list_entries(self, subpath: str = "") -> list[StorageEntry]:
        target = self.resolve_safe(subpath)
        if not target.is_dir():
            return []
        base = self._root.resolve()
        out: list[StorageEntry] = []
        with os.scandir(target) as it:
            for entry in it:
                try:
                    st = entry.stat(follow_symlinks=False)
                    is_dir = entry.is_dir(follow_symlinks=False)
                except OSError:
                    continue
                rel = Path(entry.path).resolve().relative_to(base).as_posix()
                out.append(
                    StorageEntry(
                        name=entry.name,
                        relative_path=rel,
                        is_dir=is_dir,
                        size=0 if is_dir else int(st.st_size),
                        mtime=float(st.st_mtime),
                    )
                )
        out.sort(key=lambda e: (not e.is_dir, e.name.lower()))
        return out

    def write_bytes_atomic(self, subpath: str, data: bytes) -> Path:
        target = self.resolve_safe(subpath)
        target.parent.mkdir(parents=True, exist_ok=True)
        tmp = target.with_name(f".{target.name}.tmp")
        tmp.write_bytes(data)
        os.replace(tmp, target)
        return target

    def read_bytes(self, subpath: str) -> bytes:
        target = self.resolve_safe(subpath)
        return target.read_bytes()

    def status_dict(self) -> dict[str, Any]:
        return {
            "kind": self.kind,
            "root": self.root_label,
            "available": self.is_available(),
        }


def get_default_storage_backend(root: str | Path) -> LocalDriveFSBackend:
    """Return the active StorageBackend instance for a Hub or Drive library root."""
    return LocalDriveFSBackend(root)
