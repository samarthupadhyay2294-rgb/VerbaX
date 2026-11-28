from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database.connection import get_db, init_db
from app.database.models import Translation
from app.schemas.translation import TranslateResponse
from app.utils.response import error_response, success_response

router = APIRouter(tags=["history"])


def _build_history_items(rows):
    """Build history item dicts from database rows."""
    return [
        {
            "id": row.id,
            "source_text": row.source_text,
            "translated_text": row.translated_text,
            "source_language": row.source_language,
            "target_language": row.target_language,
            "detected_language": row.detected_language,
            "created_at": row.created_at.isoformat() if row.created_at else None,
            "character_count": row.character_count,
        }
        for row in rows
    ]


@router.get("/history", include_in_schema=False)
async def list_history(
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(50, ge=1, le=500, description="Items per page"),
    search: str | None = Query(None, description="Search in source or translated text"),
    source_lang: str | None = Query(None, description="Filter by source language code"),
    target_lang: str | None = Query(None, description="Filter by target language code"),
    sort_by: str = Query("created_at", description="Sort field"),
    sort_dir: str = Query("desc", description="Sort direction: asc or desc"),
) -> dict:
    """List translation history with pagination, search, and filtering.

    Supports:
    - Pagination (page, page_size).
    - Search by source_text or translated_text (case-insensitive partial match).
    - Filter by source_language.
    - Filter by target_language.
    - Sorting by creation date.
    """
    query = db.query(Translation)

    # Apply filters
    if search:
        search_lower = f"%{search.lower()}%"
        query = query.filter(
            (Translation.source_text.ilike(search_lower))
            | (Translation.translated_text.ilike(search_lower))
        )

    if source_lang:
        query = query.filter(Translation.source_language == source_lang)

    if target_lang:
        query = query.filter(Translation.target_language == target_lang)

    # Apply sorting
    sort_column = getattr(Translation, sort_by, Translation.created_at)
    if sort_dir == "desc":
        query = query.order_by(sort_column.desc())
    else:
        query = query.order_by(sort_column.asc())

    # Apply pagination
    total = query.count()
    rows = query.offset((page - 1) * page_size).limit(page_size).all()

    return {
        "success": True,
        "data": {
            "history": _build_history_items(rows),
            "count": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    }


@router.get("/history/stats", include_in_schema=False)
async def history_stats(db: Session = Depends(get_db)) -> dict:
    """Get statistics about translation history."""
    total = db.query(Translation).count()

    # Count by source language
    source_counts = (
        db.query(Translation.source_language, func.count(Translation.id))
        .group_by(Translation.source_language)
        .all()
    )

    # Count by target language
    target_counts = (
        db.query(Translation.target_language, func.count(Translation.id))
        .group_by(Translation.target_language)
        .all()
    )

    return success_response(
        {
            "total_translations": total,
            "source_language_distribution": {
                sl: c for sl, c in source_counts if sl is not None
            },
            "target_language_distribution": {
                tl: c for tl, c in target_counts if tl is not None
            },
        }
    )


@router.get("/history/{translation_id}", include_in_schema=False)
async def get_history_item(
    translation_id: int,
    db: Session = Depends(get_db),
) -> dict:
    """Retrieve a single translation history record by ID."""
    row = db.get(Translation, translation_id)
    if row is None:
        raise HTTPException(
            status_code=404,
            detail=error_response("not_found", "Translation history record not found")["error"],
        )

    return success_response(
        {
            "id": row.id,
            "source_text": row.source_text,
            "translated_text": row.translated_text,
            "source_language": row.source_language,
            "target_language": row.target_language,
            "detected_language": row.detected_language,
            "created_at": row.created_at.isoformat() if row.created_at else None,
            "character_count": row.character_count,
        }
    )


@router.delete("/history/{translation_id}", include_in_schema=False)
async def delete_history_item(
    translation_id: int,
    db: Session = Depends(get_db),
) -> dict:
    """Delete a single translation history record by ID."""
    row = db.get(Translation, translation_id)
    if row is None:
        raise HTTPException(
            status_code=404,
            detail=error_response("not_found", "Translation history record not found")["error"],
        )

    db.delete(row)
    db.commit()

    return success_response({"deleted": True, "id": translation_id})


@router.delete("/history", include_in_schema=False)
async def clear_history(db: Session = Depends(get_db)) -> dict:
    """Clear all translation history records."""
    db.query(Translation).delete()
    db.commit()

    return success_response({"cleared": True})