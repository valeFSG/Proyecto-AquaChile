// Barras horizontales apiladas hechas con CSS: sin librerías extra.
// series: [{ clave, nombre, clase, icono? }]  filas: [{ etiqueta, valores: { clave: número } }]
function GraficoBarras({ series, filas, unidad = 'solicitudes' }) {
  const totalDe = (fila) => series.reduce((suma, s) => suma + (fila.valores[s.clave] ?? 0), 0)
  const maximo = Math.max(1, ...filas.map(totalDe))

  return (
    <div className="grafico">
      {series.length > 1 && (
        <div className="grafico-leyenda">
          {series.map((s) => (
            <span key={s.clave}>
              <span className={`grafico-muestra ${s.clase}`} />
              {s.icono && <i className={`bi ${s.icono}`} aria-hidden="true" />}
              {s.nombre}
            </span>
          ))}
        </div>
      )}

      {filas.map((fila) => {
        const total = totalDe(fila)
        const detalle = series.map((s) => `${s.nombre}: ${fila.valores[s.clave] ?? 0}`).join(' · ')
        return (
          <div key={fila.etiqueta} className="grafico-fila" title={`${fila.etiqueta} — ${detalle}`}>
            <span className="grafico-etiqueta">{fila.etiqueta}</span>
            <div className="grafico-pista" role="img" aria-label={`${fila.etiqueta}: ${total} ${unidad}. ${detalle}`}>
              {series.map((s) => {
                const valor = fila.valores[s.clave] ?? 0
                return valor > 0 ? (
                  <span key={s.clave} className={`grafico-barra ${s.clase}`} style={{ width: `${(valor / maximo) * 100}%` }} />
                ) : null
              })}
              <span className="grafico-valor">{total}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default GraficoBarras