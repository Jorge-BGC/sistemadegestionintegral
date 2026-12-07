import { useCallback, useEffect, useState } from 'react'
import AgregarUsuario from '../AgregarUsuario/AgregarUsuario'
import Alerta from '../Alerta/Alerta'
import BotonIcono from '../BotonIcono/BotonIcono'
import CambiarContrasena from '../CambiarContrasena/CambiarContrasena'
import Confirmacion from '../Confirmacion/Confirmacion'
import Encabezado from '../Encabezado/Encabezado'
import Icono from '../Icono/Icono'
import TarjetaGrafica from '../TarjetaGrafica/TarjetaGrafica'
import { asignarContrasena, cambiarRol, historialUsuarios, listarUsuarios, quitarAcceso } from '../../services/usuarios'
import type { MovimientoUsuario, Usuario } from '../../services/usuarios'
import { usuarioDe } from '../../utils/usuario'
import './Usuarios.css'

type Props = {
  // Correo del administrador con sesión (no puede quitarse el acceso ni cambiar su rol)
  yo: string
  onVolver: () => void
}

const fecha = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) : null

// Quién puede editar el sitio: agregar personas (con su cuenta), cambiar su rol, asignarles una contraseña nueva
// o quitarles el acceso. Solo administradores (la base lo exige en cada paso).
function Usuarios({ yo, onVolver }: Props) {
  const [usuarios, setUsuarios] = useState<Usuario[] | null>(null)
  const [historial, setHistorial] = useState<MovimientoUsuario[]>([])
  const [error, setError] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const [agregando, setAgregando] = useState(false)
  const [contrasenaDe, setContrasenaDe] = useState<string | null>(null)
  const [quitando, setQuitando] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    try {
      const [u, h] = await Promise.all([listarUsuarios(), historialUsuarios()])
      setUsuarios(u)
      setHistorial(h)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  // Carga inicial
  useEffect(() => {
    let vigente = true
    Promise.all([listarUsuarios(), historialUsuarios()])
      .then(([u, h]) => {
        if (!vigente) return
        setUsuarios(u)
        setHistorial(h)
      })
      .catch((e: Error) => vigente && setError(e.message))
    return () => {
      vigente = false
    }
  }, [])

  async function hacer(email: string, accion: () => Promise<void>) {
    // Un cambio a la vez
    if (ocupado) return
    setOcupado(email)
    setError(null)
    try {
      await accion()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      // También si falló: la lista vuelve a lo que dice la base
      await cargar()
      setOcupado(null)
    }
  }

  // El rol elegido se ve de inmediato (mientras se guarda); si la base lo rechaza, la recarga lo regresa
  function elegirRol(email: string, admin: boolean) {
    if (ocupado) return
    setUsuarios((us) => us?.map((u) => (u.email === email ? { ...u, admin } : u)) ?? us)
    hacer(email, () => cambiarRol(email, admin))
  }

  const admins = usuarios?.filter((u) => u.admin).length ?? 0

  return (
    <main className="dashboard usuarios">
      <Encabezado titulo="Usuarios" inicio={<BotonIcono icono="atras" titulo="Volver" onClick={onVolver} />} />
      <p className="usuarios-contexto">
        Quién puede editar el sitio. Los <strong>editores</strong> capturan, crean y publican; los{' '}
        <strong>administradores</strong> además administran usuarios. Los cambios se aplican de inmediato.
      </p>

      {error && <Alerta>{error}</Alerta>}

      <TarjetaGrafica
        titulo="Personas con acceso"
        descripcion={
          usuarios ? `${usuarios.length} en total · ${admins} administrador${admins === 1 ? '' : 'es'}` : undefined
        }
        extra={
          <button type="button" className="usuarios-agregar" onClick={() => setAgregando(true)}>
            <Icono nombre="mas" />
            Agregar usuario
          </button>
        }
      >
        {!usuarios ? (
          !error && <p className="usuarios-vacio">Cargando…</p>
        ) : (
          <div className="usuarios-tabla-contenedor">
            <table className="usuarios-tabla">
              <thead>
                <tr>
                  <th>Correo</th>
                  <th>Rol</th>
                  <th>Último acceso</th>
                  <th>Acceso dado</th>
                  <th>
                    <span className="usuarios-oculto">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => {
                  const soyYo = u.email === yo.toLowerCase()
                  return (
                    <tr key={u.email}>
                      <td className="usuarios-correo">
                        {u.email}
                        {soyYo && <span className="usuarios-tu">Tú</span>}
                      </td>
                      <td className="usuarios-rol" data-etiqueta="Rol">
                        <select
                          aria-label={`Rol de ${u.email}`}
                          value={u.admin ? 'admin' : 'editor'}
                          disabled={soyYo || ocupado !== null}
                          title={soyYo ? 'Tu propio rol lo cambia otro administrador' : undefined}
                          onChange={(e) => elegirRol(u.email, e.target.value === 'admin')}
                        >
                          <option value="editor">Editor</option>
                          <option value="admin">Administrador</option>
                        </select>
                      </td>
                      <td data-etiqueta="Último acceso">
                        {u.conCuenta ? (
                          (fecha(u.ultimoAcceso) ?? <span className="usuarios-tenue">Nunca ha entrado</span>)
                        ) : (
                          <span className="usuarios-tenue">Sin cuenta todavía</span>
                        )}
                      </td>
                      <td data-etiqueta="Acceso dado">
                        {u.agregado ? (
                          <>
                            {fecha(u.agregado)}
                            {u.agregadoPor && <span className="usuarios-tenue"> · por {usuarioDe(u.agregadoPor)}</span>}
                          </>
                        ) : (
                          <span className="usuarios-tenue">Antes de esta pantalla</span>
                        )}
                      </td>
                      <td className="usuarios-acciones">
                        <button
                          type="button"
                          className="usuarios-accion"
                          disabled={!u.conCuenta || ocupado !== null}
                          title={u.conCuenta ? undefined : 'No tiene cuenta: quítale el acceso y vuelve a agregarlo'}
                          onClick={() => setContrasenaDe(u.email)}
                        >
                          Asignar contraseña
                        </button>
                        {!soyYo && (
                          <button
                            type="button"
                            className="usuarios-accion peligro"
                            disabled={ocupado !== null}
                            onClick={() => setQuitando(u.email)}
                          >
                            {ocupado === u.email ? 'Guardando…' : 'Quitar acceso'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </TarjetaGrafica>

      <TarjetaGrafica titulo="Historial" descripcion="Los últimos 30 movimientos: quién dio, cambió o quitó acceso">
        {historial.length === 0 ? (
          <p className="usuarios-vacio">Todavía no hay movimientos.</p>
        ) : (
          <ul className="usuarios-historial">
            {historial.map((h) => (
              <li key={h.id}>
                <span className="usuarios-historial-que">
                  {h.correo}: {h.accion}
                </span>
                <span>por {usuarioDe(h.usuario)}</span>
                <time dateTime={h.fecha}>{fecha(h.fecha)}</time>
              </li>
            ))}
          </ul>
        )}
      </TarjetaGrafica>

      {agregando && <AgregarUsuario onAgregado={cargar} onCerrar={() => setAgregando(false)} />}
      {contrasenaDe && (
        <CambiarContrasena
          titulo="Asignar contraseña"
          aviso={`Contraseña nueva para ${contrasenaDe}. La anterior deja de servir. Entrégasela por un medio privado y pídele que la cambie en «Mi contraseña».`}
          onGuardar={async (nueva) => {
            await asignarContrasena(contrasenaDe, nueva)
            await cargar()
          }}
          onCerrar={() => setContrasenaDe(null)}
        />
      )}
      {quitando && (
        <Confirmacion
          titulo="Quitar acceso"
          mensaje={`${quitando} ya no podrá editar el sitio (su cuenta se conserva: si vuelves a agregarlo, entra con la misma contraseña).`}
          confirmar="Quitar acceso"
          peligro
          onConfirmar={() => {
            const email = quitando
            setQuitando(null)
            hacer(email, () => quitarAcceso(email))
          }}
          onCancelar={() => setQuitando(null)}
        />
      )}
    </main>
  )
}

export default Usuarios
