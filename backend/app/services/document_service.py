"""Saved defaults for the generated CV and cover letter (single row, id = 1)."""

from sqlalchemy.orm import Session

from app.models import DocumentSettings
from app.schemas import DocumentsIn, DocumentsOut


class DocumentService:
    def __init__(self, db: Session):
        self.db = db

    def get(self) -> DocumentsOut:
        row = self.db.get(DocumentSettings, 1)
        return DocumentsOut.model_validate(row) if row else DocumentsOut()

    def save(self, payload: DocumentsIn) -> DocumentsOut:
        """Replaces only the documents that are sent; a missing one keeps its saved value."""
        row = self.db.get(DocumentSettings, 1) or DocumentSettings(id=1)
        if payload.cv is not None:
            row.cv = payload.cv.model_dump()
        if payload.cover_letter is not None:
            row.cover_letter = payload.cover_letter.model_dump()
        if payload.certificates is not None:
            row.certificates = [c.model_dump() for c in payload.certificates]
        self.db.add(row)
        self.db.commit()
        self.db.refresh(row)
        return DocumentsOut.model_validate(row)
