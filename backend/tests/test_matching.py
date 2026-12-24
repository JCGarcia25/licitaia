"""Agente 1: puntaje de compatibilidad con razones verificables (sin invenciones)."""
from app.services.matcher import score_opportunity

PERFIL_TECH = {
    "sector": "Tecnologías de la información",
    "actividades": "Desarrollo de software y soporte de aplicaciones",
    "productos_servicios": "Sistemas de información, interoperabilidad, transformación digital",
    "keywords": ["desarrollo de software", "sistemas de información", "interoperabilidad", "modernización tecnológica"],
    "unspsc_codes": ["81101500"],
    "departamentos": ["Bogotá D.C.", "Cundinamarca", "Valle del Cauca"],
    "presupuesto_min": 100_000_000,
    "presupuesto_max": 5_000_000_000,
    "modalidades": ["Licitación Pública", "Contratación Directa"],
    "experiencia": "10 años en proyectos públicos",
    "capacidades": "30 ingenieros",
    "certificaciones": ["ISO 9001"],
}

OPP_TECH = {
    "objeto": "Adquisición de licencias y desarrollo de software para la modernización tecnológica y el sistema de información",
    "descripcion": "Modernización del sistema de información, interoperabilidad entre plataformas y mantenimiento de aplicaciones.",
    "modalidad": "Licitación Pública",
    "tipo_contrato": "Compra y Venta",
    "unspsc_code": "81101500",
    "departamento": "Bogotá D.C.",
    "valor": 2_000_000_000,
    "estado": "En proceso",
    "cancelled": False,
    "_vector": None,
}

OPP_FARMA = {
    "objeto": "Suministro de medicamentos e insumos hospitalarios",
    "descripcion": "Compra de insumos de bajo y alto costo.",
    "modalidad": "Licitación Pública",
    "tipo_contrato": "Compra y Venta",
    "unspsc_code": "51400000",
    "departamento": "Antioquia",
    "valor": 1_200_000_000,
    "estado": "En proceso",
    "cancelled": False,
    "_vector": None,
}


def test_alta_compatibilidad_con_razones():
    result = score_opportunity(PERFIL_TECH, OPP_TECH)
    assert 60 <= result.score <= 100
    factores = {r["factor"] for r in result.reasons}
    assert "Palabras clave" in factores
    assert "Ubicación" in factores
    assert "Cuantía" in factores
    # toda razón tiene evidencia citada (nada inventado)
    assert all(r.get("evidencia") for r in result.reasons)


def test_baja_compatibilidad_para_sector_distinto():
    result = score_opportunity(PERFIL_TECH, OPP_FARMA)
    assert result.score < 40


def test_palabras_genericas_no_acreditan_afinidad():
    unrelated = {**OPP_FARMA, 'objeto': 'Prestación de servicios profesionales de fisioterapia', 'descripcion': 'Servicios de apoyo para la entidad'}
    result = score_opportunity(PERFIL_TECH, unrelated, profile_vector=[0.0])
    assert not any(reason['factor'] == 'Palabras clave' for reason in result.reasons)


def test_proceso_cancelado_penalizado():
    result = score_opportunity(PERFIL_TECH, {**OPP_TECH, "cancelled": True, "estado": "Cancelado"})
    assert result.score < 30
    assert any(r["factor"] == "Riesgo" for r in result.reasons)


def test_rango_por_fuera_baja_puntaje():
    bajo = score_opportunity(PERFIL_TECH, {**OPP_TECH, "valor": 10_000_000})
    en_rango = score_opportunity(PERFIL_TECH, OPP_TECH)
    assert bajo.score < en_rango.score


def test_estado_cerrado_reducido():
    cerrado = score_opportunity(PERFIL_TECH, {**OPP_TECH, "estado": "Adjudicado"})
    abierto = score_opportunity(PERFIL_TECH, OPP_TECH)
    assert cerrado.score < abierto.score


def test_frase_riego_recupera_proceso_publicado_sin_promover_acompanamiento_generico():
    profile = {
        "productos_servicios": "Venta de mangueras y accesorios para riego",
        "keywords": ["mangueras", "sistema de riego", "acompañamiento técnico a productores"],
        "departamentos": ["Tolima", "Huila"],
        "presupuesto_max": 250_000_000,
    }
    base = {"estado": "Publicado", "departamento": "Tolima", "valor": 33_000_000}
    riego = {**base, "objeto": "Prestar servicios en el sistema de riego de una granja"}
    hospital = {**base, "objeto": "Acompañamiento técnico para equipos de un hospital"}
    relevant = score_opportunity(profile, riego, profile_vector=[0.0])
    assert relevant.score >= 40
    assert any(r["factor"] == "Frase del rubro" for r in relevant.reasons)
    assert score_opportunity(profile, hospital, profile_vector=[0.0]).score < 40
    indirecto = {**base, "objeto": "Compra de plántulas de cacao",
                 "descripcion": "Proyecto de investigación que utiliza un sistema de riego"}
    assert score_opportunity(profile, indirecto, profile_vector=[0.0]).score < 40
    assert score_opportunity(profile, {**riego, "estado": "Cerrado"}, profile_vector=[0.0]).score < 40


def test_match_usa_codigo_v1_del_registro_original():
    result = score_opportunity(
        {"unspsc_codes": ["70171604"]},
        {"estado": "Publicado", "unspsc_code": None,
         "raw_json": {"codigo_principal_de_categoria": "V1.70171604"}},
        profile_vector=[0.0],
    )
    assert any(reason["factor"] == "Código UNSPSC" for reason in result.reasons)
