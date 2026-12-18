from pathlib import Path
import sys
from datetime import datetime
from sqlalchemy import create_engine, select
from sqlalchemy.sql.sqltypes import DateTime

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from app.database import Base, engine as target_engine
import app.models

SOURCE_DB = BACKEND_ROOT / "data" / "portfolio.db"

source_engine = create_engine(
    "sqlite:///" + SOURCE_DB.as_posix(),
    future=True,
)

try:
    print("===== TIMESTAMP DIAGNOSTICS =====")

    with source_engine.connect() as src:
        with target_engine.connect() as dst:

            for table_name in [
                "certificates",
                "inquiries",
                "internships",
                "media_assets",
                "projects",
                "resumes",
            ]:
                table = Base.metadata.tables[table_name]

                date_columns = [
                    column.name
                    for column in table.columns
                    if isinstance(column.type, DateTime)
                ]

                if not date_columns:
                    continue

                source_rows = src.execute(
                    select(table).order_by(table.c.id)
                ).mappings().all()

                target_rows = dst.execute(
                    select(table).order_by(table.c.id)
                ).mappings().all()

                print(f"\n--- {table_name} ---")

                for source, target in zip(source_rows, target_rows):
                    for field in date_columns:
                        a = source[field]
                        b = target[field]

                        if a != b:
                            print(f"ID: {source['id']} | Field: {field}")
                            print(f"SQLite: {a!r} | Type: {type(a).__name__}")
                            print(f"Neon:   {b!r} | Type: {type(b).__name__}")

                            if isinstance(a, datetime):
                                print("SQLite timezone:", a.tzinfo)

                            if isinstance(b, datetime):
                                print("Neon timezone:", b.tzinfo)

finally:
    source_engine.dispose()
    target_engine.dispose()
