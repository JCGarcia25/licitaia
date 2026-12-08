"""Verify the TVEC destination and its database identity before access."""
from uuid import NAMESPACE_URL, uuid5
from sqlalchemy import text
from app.core.config import get_settings
from app.db.models import EvaluationEnvironmentIdentity
from app.services.evaluation_guard import broker_identity, configured_target, database_identity, destination, EnvironmentDenied
from app.services.match_versions import digest


DEPLOYED_ORIGINS = {
    "staging": "https://stg.mysecop.co",
    "production": "https://mysecop.co",
}


def marker_purpose(environment):
    return f"tvec-{environment}" if environment in DEPLOYED_ORIGINS else "isolated-development"


def configuration(*, ingestion=False):
    s = get_settings()
    if not s.tvec_enabled or (ingestion and not s.tvec_ingest_enabled):
        raise EnvironmentDenied('TVEC disabled')
    adapted = s.model_copy(update={'evaluation_dev_targets':s.tvec_dev_targets,
                                   'evaluation_api_origin':s.tvec_api_origin})
    if s.environment in DEPLOYED_ORIGINS:
        origin = DEPLOYED_ORIGINS[s.environment]
        if s.tvec_api_origin.rstrip("/") != origin or s.frontend_url.rstrip("/") != origin:
            raise EnvironmentDenied("TVEC deployment origin differs")
        if len(s.secret_key) < 32:
            raise EnvironmentDenied("TVEC requires an installation secret")
        target = destination(adapted)
        database, broker, _ = target
        if database[:3] != ["postgresql", "db", 5432] or database[-1]:
            raise EnvironmentDenied("TVEC requires the deployment PostgreSQL service")
        if broker != broker_identity("redis://redis:6379/0"):
            raise EnvironmentDenied("TVEC requires the deployment Redis service")
        return s, str(uuid5(NAMESPACE_URL, f"{origin}/tvec")), digest(target)
    identifier,fingerprint = configured_target(adapted,require_evaluation_enabled=False)
    return s,identifier,fingerprint


def require_target(db, *, ingestion=False, origin=None):
    s,identifier,fingerprint = configuration(ingestion=ingestion)
    if origin and origin.rstrip('/') != s.tvec_api_origin.rstrip('/'):
        raise EnvironmentDenied('TVEC request origin differs')
    if database_identity(str(db.get_bind().url)) != database_identity(s.database_url):
        raise EnvironmentDenied('TVEC session destination differs')
    marker = db.get(EvaluationEnvironmentIdentity,identifier)
    if not marker or marker.fingerprint != fingerprint or marker.purpose != marker_purpose(s.environment):
        raise EnvironmentDenied('TVEC deployment identity absent')
    if db.bind.dialect.name == 'postgresql':
        expected=database_identity(s.database_url)[3]
        if db.execute(text('SELECT current_database()')).scalar_one()!=expected:
            raise EnvironmentDenied('TVEC database differs')
    return fingerprint
