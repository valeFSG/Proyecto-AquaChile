import { useState, useEffect } from 'react'
import { FAMILIAS } from '../data/catalogo'
import { obtenerSolicitudes } from '../services/solicitudes'
import { obtenerEvaluadores } from '../services/evaluadores'
import { filtrar, resumen, porEstado, porEvaluador, listaRetrasos, PLAZOS, SIN_ASIGNAR } from '../lib/indicadores'
import MetricaResumen from '../components/MetricaResumen'
import GraficoBarras from '../components/GraficoBarras'

const PERIODOS = [
  { valor: 0, texto: 'Todo el historial' },
  { valor: 30, texto: 'Últimos 30 días' },
  { valor: 90, texto: 'Últimos 90 días' },
  { valor: 365, texto: 'Último año' },
]

const SERIE_ESTADO = [{ clave: 'total', nombre: 'Solicitudes', clase: 'b-principal' }]
const SERIES_CARGA = [
  { clave: 'alDia', nombre: 'Al día', clase: 'b-principal' },
  { clave: 'atrasadas', nombre: 'Atrasadas', clase: 'b-alerta', icono: 'bi-exclamation-triangle' },
]

function Indicadores() {
  const [solicitudes, setSolicitudes] = useState([])
  const [evaluadores, setEvaluadores] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [filtros, setFiltros] = useState({ familia: '', evaluador: '', periodo: 0 })

  useEffect(() => {
    obtenerSolicitudes()
      .then(setSolicitudes)
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false))
    obtenerEvaluadores().then(setEvaluadores).catch(() => setEvaluadores([]))
  }, [])

  const cambiar = (e) => {
    const { name, value } = e.target
    setFiltros((previos) => ({ ...previos, [name]: name === 'periodo' ? Number(value) : value }))
  }

  const nombres = evaluadores.map((e) => e.nombre)
  const visibles = filtrar(solicitudes, filtros)
  const kpi = resumen(visibles)
  const estados = porEstado(visibles)
  const carga = porEvaluador(visibles, filtros.evaluador ? [] : nombres)
  const retrasos = listaRetrasos(visibles)

  return (
    <>
      <div className="mb-4">
        <h1 className="titulo">Indicadores</h1>
        <p className="subtitulo">Vista de solo lectura del avance de las evaluaciones</p>
      </div>

      {error && <div className="mensaje-error mb-3">{error}</div>}

      <div className="row g-3 mb-4 filtros-indicadores">
        <div className="col-12 col-md-4">
          <label className="campo-label" htmlFor="familia">Familia de cargo</label>
          <select id="familia" name="familia" className="campo-input" value={filtros.familia} onChange={cambiar}>
            <option value="">Todas las familias</option>
            {FAMILIAS.map((f) => <option key={f.id} value={f.nombre}>{f.nombre}</option>)}
          </select>
        </div>
        <div className="col-12 col-md-4">
          <label className="campo-label" htmlFor="evaluador">Evaluador</label>
          <select id="evaluador" name="evaluador" className="campo-input" value={filtros.evaluador} onChange={cambiar}>
            <option value="">Todos los evaluadores</option>
            {nombres.map((n) => <option key={n} value={n}>{n}</option>)}
            <option value={SIN_ASIGNAR}>{SIN_ASIGNAR}</option>
          </select>
        </div>
        <div className="col-12 col-md-4">
          <label className="campo-label" htmlFor="periodo">Período</label>
          <select id="periodo" name="periodo" className="campo-input" value={filtros.periodo} onChange={cambiar}>
            {PERIODOS.map((p) => <option key={p.valor} value={p.valor}>{p.texto}</option>)}
          </select>
        </div>
      </div>

      {cargando ? (
        <p className="subtitulo text-center py-5">Cargando indicadores…</p>
      ) : (
        <>
          <div className="row g-3 mb-4">
            <div className="col-6 col-xl-3">
              <MetricaResumen etiqueta="Solicitudes" valor={kpi.total} nota="Según los filtros" color="cian" />
            </div>
            <div className="col-6 col-xl-3">
              <MetricaResumen etiqueta="En evaluación" valor={kpi.enEvaluacion} nota="Antes del informe" color="violeta" />
            </div>
            <div className="col-6 col-xl-3">
              <MetricaResumen etiqueta="Con informe" valor={kpi.conInforme} nota="Evaluación registrada" color="lima" />
            </div>
            <div className="col-6 col-xl-3">
              <MetricaResumen etiqueta="Atrasadas" valor={kpi.atrasadas} nota="Fuera de plazo" color="ambar" />
            </div>
          </div>

          <div className="row g-3 mb-4">
            <div className="col-12 col-lg-6">
              <section className="bloque h-100">
                <h2 className="bloque-titulo">
                  <i className="bi bi-bar-chart" aria-hidden="true" />
                  Solicitudes por estado
                </h2>
                <GraficoBarras
                  series={SERIE_ESTADO}
                  filas={estados.map((e) => ({ etiqueta: e.etiqueta, valores: { total: e.total } }))}
                />
              </section>
            </div>
            <div className="col-12 col-lg-6">
              <section className="bloque h-100">
                <h2 className="bloque-titulo">
                  <i className="bi bi-person-workspace" aria-hidden="true" />
                  Carga de trabajo por evaluador
                </h2>
                <GraficoBarras
                  series={SERIES_CARGA}
                  unidad="casos en curso"
                  filas={carga.map((f) => ({ etiqueta: f.nombre, valores: f }))}
                />
              </section>
            </div>
          </div>

          <h2 className="bloque-titulo">
            <i className="bi bi-people" aria-hidden="true" />
            Indicadores por evaluador
          </h2>
          <div className="tabla-envoltorio mb-4">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Evaluador</th>
                  <th className="text-end">Asignadas</th>
                  <th className="text-end">En curso</th>
                  <th className="text-end">Atrasadas</th>
                  <th className="text-end">Con informe</th>
                </tr>
              </thead>
              <tbody>
                {carga.map((f) => (
                  <tr key={f.nombre}>
                    <td>{f.nombre}</td>
                    <td className="text-end">{f.asignadas}</td>
                    <td className="text-end">{f.enCurso}</td>
                    <td className="text-end">{f.atrasadas}</td>
                    <td className="text-end">{f.evaluadas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="bloque-titulo">
            <i className="bi bi-exclamation-triangle" aria-hidden="true" />
            Retrasos
          </h2>
          <p className="subtitulo mb-3">
            Plazos: {PLAZOS.agendar} días para agendar la entrevista y {PLAZOS.informe} días para registrar el informe.
          </p>
          {retrasos.length === 0 ? (
            <div className="bloque text-center subtitulo">No hay solicitudes fuera de plazo.</div>
          ) : (
            <div className="tabla-envoltorio">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Candidato</th>
                    <th>Cargo</th>
                    <th>Evaluador</th>
                    <th>Motivo</th>
                    <th className="text-end">Días</th>
                  </tr>
                </thead>
                <tbody>
                  {retrasos.map((r) => (
                    <tr key={r.solicitud.id}>
                      <td>{r.solicitud.candidato?.nombre ?? '—'}</td>
                      <td>{r.solicitud.cargo}</td>
                      <td>{r.evaluador}</td>
                      <td>
                        <span className="pill pill-obs">
                          <i className="bi bi-exclamation-triangle me-1" aria-hidden="true" />
                          {r.motivo}
                        </span>
                      </td>
                      <td className="text-end">{r.dias}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  )
}

export default Indicadores