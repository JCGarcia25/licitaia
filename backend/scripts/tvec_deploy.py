"""Provision TVEC and queue the first order import during STG/production deploys."""
import sys

from sqlalchemy import select, text

from app.db.models import EvaluationEnvironmentIdentity, TvecSyncRun
from app.db.session import SessionLocal
from app.services.tvec_guard import DEPLOYED_ORIGINS, configuration, marker_purpose, require_target


def provision(db, settings, identifier, fingerprint):
    if db.execute(text("SELECT current_database()")).scalar_one() != db.get_bind().url.database:
        raise RuntimeError("TVEC database differs")
    purpose = marker_purpose(settings.environment)
    if db.scalar(select(EvaluationEnvironmentIdentity.id).where(
        EvaluationEnvironmentIdentity.purpose.in_(
            [marker_purpose(env) for env in DEPLOYED_ORIGINS if env != settings.environment]
        )
    )):
        raise RuntimeError("TVEC database belongs to another deployment")
    if db.get(EvaluationEnvironmentIdentity, identifier) is None:
        db.add(EvaluationEnvironmentIdentity(id=identifier, fingerprint=fingerprint, purpose=purpose))
        db.flush()
    require_target(db)
    db.commit()


def seed(db):
    from app.services.tvec_ingest import create_run, enqueue

    require_target(db, ingestion=True)
    if db.scalar(select(TvecSyncRun.id).where(TvecSyncRun.state == "DONE").limit(1)):
        return
    run = db.scalar(select(TvecSyncRun).order_by(TvecSyncRun.created_at).limit(1))
    if run is None:
        run = create_run(db)
    identifier = run.id
    db.commit()
    enqueue(identifier)


def main(action):
    settings, identifier, fingerprint = configuration()
    if settings.environment not in DEPLOYED_ORIGINS:
        raise RuntimeError("Expected a STG or production deployment")
    with SessionLocal() as db:
        if action == "provision":
            provision(db, settings, identifier, fingerprint)
        elif action == "seed":
            seed(db)
        else:
            raise ValueError("Unknown TVEC deployment action")


if __name__ == "__main__":
    try:
        main(sys.argv[1])
    except Exception as error:
        sys.exit(f"TVEC deployment failed ({type(error).__name__})")
