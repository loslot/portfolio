"""Unauthenticated, read-only endpoints used by the public portfolio."""

from fastapi import APIRouter

from app.api.deps import DB
from app.schemas import DocumentsOut, PortfolioOut
from app.services.document_service import DocumentService
from app.services.portfolio_service import PortfolioService

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/portfolio", response_model=PortfolioOut)
def portfolio(db: DB):
    """Everything the public site renders, published items only, in display order."""
    return PortfolioService(db).public_portfolio()


@router.get("/documents", response_model=DocumentsOut)
def documents(db: DB):
    """Saved defaults for the generated CV / cover letter (empty when none were saved yet)."""
    return DocumentService(db).get()
