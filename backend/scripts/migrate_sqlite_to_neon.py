import sqlite3
from pathlib import Path, PurePosixPath
import sys

# Ensure the backend root is available when this script runs from scripts/.
BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from sqlalchemy import create_engine, inspect, select, text

from app.database import Base, engine as target_engine
import app.models


BACKEND_ROOT = Path(__file__).resolve().parents[1]
SOURCE_DB = BACKEND_ROOT / "data" / "portfolio.db"

EXPECTED_TABLES = [
    "certificates",
    "inquiries",
    "internships",
    "media_assets",
    "projects",
    "resumes",
]

MEDIA_PATH_FIELDS = {
    "certificates": "certificate_file_path",
    "internships": "supporting_file_path",
    "media_assets": "file_path",
    "resumes": "file_path",
}


def validate_media_path(table_name, row):
    field = MEDIA_PATH_FIELDS.get(table_name)

    if not field or not row.get(field):
        return

    raw_path = str(row[field])
    backend_root = BACKEND_ROOT.resolve()

    # Convert the old absolute Windows internship path.
    if table_name == "internships" and Path(raw_path).is_absolute():
        old_path = Path(raw_path).resolve()
        allowed_root = (backend_root / "media" / "internships").resolve()

        try:
            old_path.relative_to(allowed_root)
        except ValueError:
            raise RuntimeError(
                "Internship file is outside the expected media folder."
            )

        if not old_path.is_file():
            raise RuntimeError(
                f"Internship file is missing: {old_path.name}"
            )

        row[field] = f"media/internships/{old_path.name}"
        print(f"Normalized internship path: {old_path.name}")
        return

    normalized = raw_path.replace("\\", "/")
    relative = PurePosixPath(normalized)

    if (
        relative.is_absolute()
        or not relative.parts
        or relative.parts[0] != "media"
        or any(part in ("", ".", "..") for part in relative.parts)
    ):
        raise RuntimeError(
            f"Invalid stored media path in {table_name}.{field}"
        )

    actual_path = (backend_root / Path(*relative.parts)).resolve()

    try:
        actual_path.relative_to(backend_root)
    except ValueError:
        raise RuntimeError("Media path escapes the backend directory.")

    if not actual_path.is_file():
        raise RuntimeError(
            f"Media file is missing: {table_name}.{field} = {raw_path}"
        )

    row[field] = relative.as_posix()


def main():
    if not SOURCE_DB.is_file():
        raise RuntimeError("Original SQLite database not found.")

    if not str(target_engine.url).startswith("postgresql"):
        raise RuntimeError(
            "Target DATABASE_URL is not PostgreSQL. Migration stopped."
        )

    metadata_tables = set(Base.metadata.tables)

    if not set(EXPECTED_TABLES).issubset(metadata_tables):
        raise RuntimeError("One or more SQLAlchemy models are not registered.")

    print("===== SOURCE DATABASE CHECK =====")

    with sqlite3.connect(
        f"file:{SOURCE_DB.as_posix()}?mode=ro",
        uri=True,
    ) as db:
        integrity = db.execute("PRAGMA integrity_check").fetchone()[0]

        if integrity != "ok":
            raise RuntimeError(f"SQLite integrity check failed: {integrity}")

        source_counts = {}

        for table_name in EXPECTED_TABLES:
            count = db.execute(
                f'SELECT COUNT(*) FROM "{table_name}"'
            ).fetchone()[0]

            source_counts[table_name] = count
            print(f"{table_name}: {count}")

    source_engine = create_engine(
        "sqlite:///" + SOURCE_DB.as_posix(),
        future=True,
    )

    try:
        print("\n===== READING SOURCE RECORDS =====")

        rows_by_table = {}

        with source_engine.connect() as source_conn:
            for table_name in EXPECTED_TABLES:
                table = Base.metadata.tables[table_name]

                rows = [
                    dict(row)
                    for row in source_conn.execute(
                        select(table)
                    ).mappings().all()
                ]

                if len(rows) != source_counts[table_name]:
                    raise RuntimeError(
                        f"Source count mismatch for {table_name}."
                    )

                for row in rows:
                    validate_media_path(table_name, row)

                rows_by_table[table_name] = rows
                print(f"{table_name}: {len(rows)} records loaded")

        print("\n===== NEON PREFLIGHT =====")

        inspector = inspect(target_engine)
        target_tables = set(inspector.get_table_names())

        missing = set(EXPECTED_TABLES) - target_tables

        if missing:
            raise RuntimeError(
                f"Missing Neon tables: {sorted(missing)}"
            )

        with target_engine.connect() as conn:
            for table_name in EXPECTED_TABLES:
                count = conn.execute(
                    text(f'SELECT COUNT(*) FROM "{table_name}"')
                ).scalar_one()

                print(f"{table_name}: {count} existing records")

                if count != 0:
                    raise RuntimeError(
                        f"STOP: Neon table {table_name} is not empty."
                    )

        print("\n===== MIGRATION TRANSACTION =====")

        with target_engine.begin() as conn:
            # Recheck emptiness inside the transaction.
            for table_name in EXPECTED_TABLES:
                count = conn.execute(
                    text(f'SELECT COUNT(*) FROM "{table_name}"')
                ).scalar_one()

                if count != 0:
                    raise RuntimeError(
                        f"Neon table {table_name} changed before migration."
                    )

            for table_name in EXPECTED_TABLES:
                rows = rows_by_table[table_name]

                if rows:
                    table = Base.metadata.tables[table_name]
                    conn.execute(table.insert(), rows)

                print(f"Inserted {len(rows)} records into {table_name}")

            # Reset PostgreSQL auto-increment sequences.
            for table_name in EXPECTED_TABLES:
                sequence = conn.execute(
                    text(
                        "SELECT pg_get_serial_sequence(:table_name, 'id')"
                    ),
                    {"table_name": table_name},
                ).scalar_one()

                if sequence:
                    conn.execute(
                        text(
                            f"""
                            SELECT setval(
                                pg_get_serial_sequence(:table_name, 'id'),
                                COALESCE(MAX(id), 1),
                                MAX(id) IS NOT NULL
                            )
                            FROM "{table_name}"
                            """
                        ),
                        {"table_name": table_name},
                    )

            # Verify counts before committing.
            for table_name in EXPECTED_TABLES:
                actual = conn.execute(
                    text(f'SELECT COUNT(*) FROM "{table_name}"')
                ).scalar_one()

                expected = source_counts[table_name]

                if actual != expected:
                    raise RuntimeError(
                        f"Count mismatch in {table_name}: "
                        f"expected {expected}, found {actual}"
                    )

        print("\n===== POST-MIGRATION VERIFICATION =====")

        with target_engine.connect() as conn:
            total = 0

            for table_name in EXPECTED_TABLES:
                actual = conn.execute(
                    text(f'SELECT COUNT(*) FROM "{table_name}"')
                ).scalar_one()

                expected = source_counts[table_name]

                if actual != expected:
                    raise RuntimeError(
                        f"Final verification failed for {table_name}."
                    )

                total += actual
                print(f"{table_name}: {actual} records verified")

        print(f"\nSUCCESS: {total} records migrated to Neon.")
        print("Original SQLite database was not modified.")

    finally:
        source_engine.dispose()


if __name__ == "__main__":
    main()
