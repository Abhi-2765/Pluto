from datetime import datetime, timezone

def get_timestamp() -> int:
    utc_now = datetime.now(timezone.utc)
    return int(utc_now.timestamp()) 