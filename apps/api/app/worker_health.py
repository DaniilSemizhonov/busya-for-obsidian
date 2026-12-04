from .db import Account, database_sessions, utc_stamp


if __name__ == "__main__":
    sessions = database_sessions()
    with sessions() as db:
        state = db.get(Account, 1)
        healthy = state and (
            state.checked_at >= utc_stamp() - 150 or (state.flood_until or 0) > utc_stamp()
        )
    raise SystemExit(0 if healthy else 1)
