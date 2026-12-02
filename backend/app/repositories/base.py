"""Repositories: the only layer that builds SQL queries."""

from typing import Any, Generic, TypeVar

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Base

M = TypeVar("M", bound=Base)


class Repository(Generic[M]):
    def __init__(self, model: type[M], db: Session):
        self.model = model
        self.db = db

    def _ordered(self, stmt):
        cols = []
        if hasattr(self.model, "sort_order"):
            cols.append(self.model.sort_order)
        cols.append(self.model.id)
        return stmt.order_by(*cols)

    def list(self, *, published_only: bool = False, **filters: Any) -> list[M]:
        stmt = select(self.model)
        if published_only:
            stmt = stmt.where(self.model.published.is_(True))
        for key, value in filters.items():
            stmt = stmt.where(getattr(self.model, key) == value)
        return list(self.db.scalars(self._ordered(stmt)))

    def get(self, id_: int) -> M | None:
        return self.db.get(self.model, id_)

    def get_by(self, **filters: Any) -> M | None:
        stmt = select(self.model).filter_by(**filters).limit(1)
        return self.db.scalars(stmt).first()

    def add(self, obj: M) -> M:
        self.db.add(obj)
        self.db.flush()
        return obj

    def delete(self, obj: M) -> None:
        self.db.delete(obj)
        self.db.flush()

    def count(self, *, published_only: bool = False) -> int:
        stmt = select(func.count()).select_from(self.model)
        if published_only:
            stmt = stmt.where(self.model.published.is_(True))
        return self.db.scalar(stmt) or 0

    def count_where(self, **filters: Any) -> int:
        stmt = select(func.count()).select_from(self.model).filter_by(**filters)
        return self.db.scalar(stmt) or 0
