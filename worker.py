from datetime import datetime
from apscheduler.schedulers.blocking import BlockingScheduler

from app import create_app


app = create_app()


def run_coin_discovery():
    with app.app_context():

        from app.services.discovery import sync_coin_discoveries

        try:
            new_count = sync_coin_discoveries()
            print(f"Coin discovery completed. New coins found: {new_count}", flush=True)
            app.logger.info(
                "Coin discovery completed. New coins found: %s. Time: %s",
                new_count,
                datetime.now().astimezone().isoformat(timespec="seconds")
            )

        except Exception:
            app.logger.exception("Coin discovery sync failed.")


if __name__ == "__main__":

    scheduler = BlockingScheduler()

    scheduler.add_job(
        func=run_coin_discovery,
        trigger="interval",
        hours=24,
        id="coin_discovery_job",
        replace_existing=True
    )

    print("Coin discovery background worker started.", flush=True)

    # Run coin discovery immediately on startup
    run_coin_discovery()

    # Start the 24-hour schedule
    scheduler.start()