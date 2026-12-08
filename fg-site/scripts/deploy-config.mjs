// Carga las variables de despliegue desde .env.
//
// Existe para que las credenciales vivan en un archivo y no en el codigo ni
// en el historial de git. El .env esta en .gitignore; este archivo solo lo lee.
//
// Uso:
//   import { leerConfigDeploy } from './deploy-config.js'

import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envPath = path.join(projectRoot, '.env')

function parseEnv(contenido) {
  const valores = {}
  for (const linea of contenido.split(/\r?\n/)) {
    const match = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/)
    if (!match) continue
    const clave = match[1]
    const resto = match[2]
    const comilla = resto[0]
    let valor
    if ((comilla === "'" || comilla === '"') && resto.indexOf(comilla, 1) !== -1) {
      // Valor entre comillas: el '#' de adentro es parte del valor, no un comentario.
      valor = resto.slice(1, resto.indexOf(comilla, 1))
    } else {
      valor = resto.replace(/#.*$/, '').trim()
    }
    valores[clave] = valor
  }
  return valores
}

// Devuelve la config de deploy. Falla con un mensaje util si falta algo,
// en lugar de subir medio sitio y romper produccion.
export function leerConfigDeploy() {
  if (!existsSync(envPath)) {
    throw new Error(
      `No existe ${envPath}.\n`
      + 'Copiá .env.example a .env y completalo con los datos del hosting.',
    )
  }

  const env = parseEnv(readFileSync(envPath, 'utf8'))
  const faltantes = []
  const pedir = (clave) => {
    const valor = (env[clave] ?? '').trim()
    if (!valor) faltantes.push(clave)
    return valor
  }

  const config = {
    host: pedir('DEPLOY_HOST'),
    user: pedir('DEPLOY_USER'),
    pass: pedir('DEPLOY_PASS'),
    port: Number(pedir('DEPLOY_PORT')) || 21,
    protocol: (env.DEPLOY_PROTOCOL || 'ftp').trim().toLowerCase(),
    dir: (env.DEPLOY_DIR || '/public_html/').trim(),
    confirm: (env.DEPLOY_CONFIRM || 'NO').trim().toUpperCase() === 'SI',
    checkUrl: (env.DEPLOY_CHECK_URL || 'https://forestalgaruhape.com.ar').trim(),
    verifyCount: Number(env.DEPLOY_VERIFY_COUNT ?? 30) || 0,
  }

  if (faltantes.length > 0) {
    throw new Error(
      `Faltan datos en .env: ${faltantes.join(', ')}.\n`
      + 'Completalos en .env antes de seguir.',
    )
  }

  if (config.protocol !== 'ftp' && config.protocol !== 'sftp') {
    throw new Error(`DEPLOY_PROTOCOL inválido: "${config.protocol}". Usá "ftp" o "sftp".`)
  }

  return config
}

export { envPath, projectRoot }
