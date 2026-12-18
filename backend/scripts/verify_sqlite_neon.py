from pathlib import Path
import sys
from datetime import datetime, timezone

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from sqlalchemy import create_engine, select

from app.database import Base, engine as target_engine
import app.models


SOURCE_DB = BACKEND_ROOT / "data" / "portfolio.db"

TABLES = [
    "certificates",
    "inquiries",
    "internships",
    "media_assets",
    "projects",
    "resumes",
]


def normalize_source_row(table_name, row):
    row = dict(row)

    if table_name == "internships":
        field = "supporting_file_path"
        value = row.get(field)

        if value:
            path = Path(str(value))

            if path.is_absolute():
                row[field] = f"media/internships/{path.name}"

    return row


def values_equal(left, right):
    if isinstance(left, datetime) and isinstance(right, datetime):

        if left.tzinfo is None and right.tzinfo is not None:
            if right.utcoffset().total_seconds() != 0:
                return False
            right = right.astimezone(timezone.utc).replace(tzinfo=None)

        elif right.tzinfo is None and left.tzinfo is not None:
            if left.utcoffset().total_seconds() != 0:
                return False
            left = left.astimezone(timezone.utc).replace(tzinfo=None)

        elif left.tzinfo is not None and right.tzinfo is not None:
            left = left.astimezone(timezone.utc).replace(tzinfo=None)
            right = right.astimezone(timezone.utc).replace(tzinfo=None)

    return left == right


def rows_equal(source, target):
    if source.keys() != target.keys():
        return False

    return all(
        values_equal(source[key], target[key])
        for key in source
    )


def main():
    if not SOURCE_DB.is_file():
        raise RuntimeError("Original SQLite database not found.")

    if not str(target_engine.url).startswith("postgresql"):
        raise RuntimeError("Target is not PostgreSQL. Verification stopped.")

    source_engine = create_engine(
        "sqlite:///" + SOURCE_DB.as_posix(),
        future=True,
    )

    all_passed = True
    total_records = 0

    try:
        print("===== FULL SQLITE vs NEON COMPARISON =====")

        with source_engine.connect() as source_conn:
            with target_engine.connect() as target_conn:

                for table_name in TABLES:
                    table = Base.metadata.tables[table_name]

                    source_rows = [
                        normalize_source_row(table_name, row)
                        for row in source_conn.execute(
                            select(table).order_by(table.c.id)
                        ).mappings().all()
                    ]

                    target_rows = [
                        dict(row)
                        for row in target_conn.execute(
                            select(table).order_by(table.c.id)
                        ).mappings().all()
                    ]

                    total_records += len(source_rows)

                    if len(source_rows) != len(target_rows):
                        print(
                            f"FAIL {table_name}: "
                            f"source={len(source_rows)}, "
                            f"neon={len(target_rows)}"
                        )
                        all_passed = False
                        continue

                    table_passed = True

                    for index, (source, target) in enumerate(
                        zip(source_rows, target_rows)
                    ):
                        if not rows_equal(source, target):
                            differing_fields = [
                                key
                                for key in source
                                if not values_equal(source.get(key), target.get(key))
                            ]

                            print(
                                f"FAIL {table_name}, "
                                f"record index {index}, "
                                f"different fields: {differing_fields}"
                            )

                            table_passed = False
                            all_passed = False

                    if table_passed:
                        print(
                            f"PASS {table_name}: "
                            f"{len(source_rows)} records, all columns match"
                        )

        print("\n===== FINAL RESULT =====")
        print("Records checked:", total_records)

        if all_passed:
            print("SUCCESS: All records and fields match.")
        else:
            raise RuntimeError(
                "Data comparison found mismatches. Do not switch databases yet."
            )

    finally:
        source_engine.dispose()


if __name__ == "__main__":
    main()

