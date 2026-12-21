import { useState } from 'react'
import Alerta from '../Alerta/Alerta'
import BotonIcono from '../BotonIcono/BotonIcono'
import Encabezado from '../Encabezado/Encabezado'
import Icono from '../Icono/Icono'
import { crearLibro, descargar, nombresHojas, type HojaXlsx } from '../../utils/xlsx'
import './RespaldoExcel.css'

export type TablaRespaldo = {
  // Nombre corto de su hoja ("Riesgos · Manufactura EPS"; Excel admite 31 caracteres)
  hoja: string
  // Ruta completa ("Matriz de Riesgos · Manufactura EPS"): título de la hoja y del índice
  titulo: string
  // Arma su hoja (con hojaDeModulo): con qué nombre de hoja y qué subtítulo
  leer: (nombreHoja: string, subtitulo: string) => Promise<HojaXlsx>
}

type Props = {
  tablas: TablaRespaldo[]
  onVolver: () => void
}

type Resultado = { titulo: string; hoja: string; registros: number | null; error?: string }

const fecha = (d: Date) => d.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' })
const hora = (d: Date) => d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })

// Respaldo de todas las matrices y tablas creadas en un solo Excel (solo editores): una hoja por tabla, con lo
// mismo que da "Exportar a Excel" en cada una (el borrador, sin búsqueda ni filtros), y una hoja "Índice" al inicio
function RespaldoExcel({ tablas, onVolver }: Props) {
  const [avance, setAvance] = useState<{ hecho: number; actual: string } | null>(null)
  const [resultado, setResultado] = useState<{ cuando: Date; lista: Resultado[] } | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function generar() {
    setError(null)
    setResultado(null)
    const hoy = new Date()
    const nombres = nombresHojas(['Índice', ...tablas.map((t) => t.hoja)])
    const subtitulo = `Respaldo del ${fecha(hoy)} a las ${hora(hoy)} · borrador (incluye lo que aún no se publica)`
    const hojas: HojaXlsx[] = []
    const lista: Resultado[] = []
    try {
      // Lo que dibuja las celdas fuera de la vista: si no se puede descargar (p. ej. el sitio se actualizó mientras
      // estaba abierto), falla una vez con un aviso claro en lugar de fallar en cada tabla
      setAvance({ hecho: 0, actual: 'preparando' })
      try {
        await import('react-dom/server')
      } catch {
        throw new Error('no se pudo cargar una parte del sitio. Recarga la página (F5) e inténtalo de nuevo')
      }
      // Una tras otra: son pocas y así no se satura la conexión
      for (const [i, t] of tablas.entries()) {
        setAvance({ hecho: i, actual: t.titulo })
        try {
          const hoja = await t.leer(nombres[i + 1], subtitulo)
          hojas.push(hoja)
          lista.push({ titulo: t.titulo, hoja: nombres[i + 1], registros: hoja.filas.length })
        } catch (e) {
          // Una tabla que no se pudo leer no detiene el respaldo: queda anotada en el índice
          lista.push({ titulo: t.titulo, hoja: '', registros: null, error: (e as Error).message })
        }
      }
      const indice: HojaXlsx = {
        nombre: nombres[0],
        titulo: 'Respaldo del Sistema de Gestión Integral',
        subtitulo,
        grupos: [],
        columnas: ['Hoja', 'Tabla', 'Registros', 'Observaciones'],
        filas: lista.map((r) => [
          { texto: r.hoja },
          { texto: r.titulo },
          { texto: r.registros === null ? '' : String(r.registros) },
          { texto: r.error ? `No se pudo leer: ${r.error}` : '' },
        ]),
      }
      const dia = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`
      descargar(crearLibro([indice, ...hojas]), `Respaldo Sistema de Gestión ${dia}.xlsx`)
      setResultado({ cuando: hoy, lista })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setAvance(null)
    }
  }

  const fallidas = resultado?.lista.filter((r) => r.error) ?? []
  const total = resultado?.lista.reduce((n, r) => n + (r.registros ?? 0), 0) ?? 0

  return (
    <main className="dashboard respaldo-excel">
      <Encabezado
        titulo="Respaldo en Excel"
        inicio={<BotonIcono icono="atras" titulo="Volver" disabled={avance !== null} onClick={onVolver} />}
      />
      <p className="respaldo-excel-contexto">
        Descarga en un solo archivo de Excel todas las matrices y las tablas creadas, cada una en su propia hoja, con
        lo mismo que se ve en pantalla (el borrador, que incluye lo que aún no se publica). La primera hoja es un
        índice con cuántos registros tiene cada tabla. Guárdalo donde la empresa guarde sus respaldos.
      </p>
      <p className="respaldo-excel-contexto">
        Las hojas de las tablas creadas se pueden volver a cargar con «Importar desde Excel» en su tabla.
      </p>

      <div className="respaldo-excel-accion">
        <button type="button" className="respaldo-excel-boton" disabled={avance !== null} onClick={generar}>
          <Icono nombre="descargar" />
          {avance ? 'Preparando el respaldo…' : 'Descargar respaldo'}
        </button>
        <span className="respaldo-excel-estado" role="status">
          {avance
            ? `Leyendo ${avance.hecho + 1} de ${tablas.length}: ${avance.actual}`
            : `${tablas.length === 1 ? '1 tabla' : `${tablas.length} tablas`} en el respaldo`}
        </span>
      </div>

      {error && <Alerta>No se pudo crear el respaldo — {error}</Alerta>}
      {resultado && (
        <p className="respaldo-excel-listo">
          Respaldo descargado ({fecha(resultado.cuando)}, {hora(resultado.cuando)}):{' '}
          {resultado.lista.length - fallidas.length} tablas con {total === 1 ? '1 registro' : `${total} registros`}.
        </p>
      )}
      {fallidas.length > 0 && (
        <Alerta>
          {fallidas.length === 1 ? 'No se pudo leer 1 tabla' : `No se pudieron leer ${fallidas.length} tablas`}:{' '}
          {fallidas
            .slice(0, 3)
            .map((f) => `${f.titulo} (${f.error})`)
            .join('; ')}
          {fallidas.length > 3 && ` y ${fallidas.length - 3} más`}. El índice del archivo dice cuáles; el resto sí quedó
          en el archivo.
        </Alerta>
      )}

      <ul className="respaldo-excel-lista">
        {tablas.map((t) => {
          const r = resultado?.lista.find((x) => x.titulo === t.titulo)
          return (
            <li key={t.titulo}>
              <span>{t.titulo}</span>
              {r && <span className="respaldo-excel-cuenta">{r.error ? 'sin leer' : `${r.registros} registros`}</span>}
            </li>
          )
        })}
      </ul>
    </main>
  )
}

export default RespaldoExcel
