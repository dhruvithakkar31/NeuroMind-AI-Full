"""Create citations table in the database."""
import sqlite3

DB_PATH = "neuromind.db"

def main():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    # Check if table exists
    cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='citations'")
    if cur.fetchone():
        print("Table 'citations' already exists.")
        # Check columns
        cur.execute("PRAGMA table_info(citations)")
        cols = [row[1] for row in cur.fetchall()]
        print(f"Existing columns: {cols}")

        # Add missing columns
        needed = [
            ("title", "VARCHAR(512) NOT NULL DEFAULT ''"),
            ("authors", "TEXT DEFAULT ''"),
            ("year", "INTEGER"),
            ("doi", "VARCHAR(255)"),
            ("url", "VARCHAR(512)"),
            ("journal", "VARCHAR(255)"),
            ("abstract", "TEXT DEFAULT ''"),
            ("experiment_id", "INTEGER"),
            ("created_at", "DATETIME"),
            ("updated_at", "DATETIME"),
        ]
        for col, dtype in needed:
            if col not in cols:
                cur.execute(f"ALTER TABLE citations ADD COLUMN {col} {dtype}")
                print(f"  Added column: {col}")
        conn.commit()
    else:
        print("Creating 'citations' table...")
        cur.execute("""
            CREATE TABLE citations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title VARCHAR(512) NOT NULL,
                authors TEXT DEFAULT '',
                year INTEGER,
                doi VARCHAR(255),
                url VARCHAR(512),
                journal VARCHAR(255),
                abstract TEXT DEFAULT '',
                experiment_id INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME
            )
        """)
        conn.commit()
        print("Table 'citations' created successfully!")
        cur.execute("PRAGMA table_info(citations)")
        cols = [row[1] for row in cur.fetchall()]
        print(f"Columns: {cols}")

    conn.close()
    print("\nDone!")

if __name__ == "__main__":
    main()