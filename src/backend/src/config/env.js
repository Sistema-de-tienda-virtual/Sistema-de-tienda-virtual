import 'dotenv/config';

function leer(nombre, porDefecto) {
  const valor = process.env[nombre];
  if (valor === undefined || valor === '') {
    if (porDefecto === undefined) {
      throw new Error(`Falta la variable de entorno ${nombre}. Revise src/backend/.env.example`);
    }
    return porDefecto;
  }
  return valor;
}

function leerEntero(nombre, porDefecto) {
  const valor = Number.parseInt(leer(nombre, String(porDefecto)), 10);
  if (Number.isNaN(valor)) throw new Error(`La variable ${nombre} debe ser un número entero`);
  return valor;
}

const entorno = leer('NODE_ENV', 'development');

export const config = {
  entorno,
  esProduccion: entorno === 'production',
  puerto: leerEntero('PUERTO', 3000),
  origenFrontend: leer('ORIGEN_FRONTEND', 'http://localhost:5173'),
  urlFrontend: leer('URL_FRONTEND', 'http://localhost:5173'),
  db: {
    host: leer('DB_HOST', 'localhost'),
    puerto: leerEntero('DB_PUERTO', 3310),
    usuario: leer('DB_USUARIO', 'root'),
    contrasena: leer('DB_CONTRASENA'),
    nombre: leer('DB_NOMBRE', 'floristeria_db'),
  },
  jwt: {
    secreto: leer('JWT_SECRETO'),
    expiraEn: leer('JWT_EXPIRA_EN', '8h'),
  },
  login: {
    maxIntentos: leerEntero('LOGIN_MAX_INTENTOS', 5),
    minutosBloqueo: leerEntero('LOGIN_MINUTOS_BLOQUEO', 15),
  },
  recuperacion: {
    minutos: leerEntero('RECUPERACION_MINUTOS', 30),
    // Solo desarrollo: devuelve el enlace en la respuesta porque no hay servidor de correo.
    mostrarEnlace: entorno !== 'production' && leer('RECUPERACION_MOSTRAR_ENLACE', 'false') === 'true',
    // Por cuenta (en la base): máximo de enlaces por hora y espera entre dos solicitudes.
    maxPorHora: leerEntero('RECUPERACION_MAX_POR_HORA', 5),
    esperaSegundos: leerEntero('RECUPERACION_ESPERA_SEGUNDOS', 60),
  },
  // Límites por dirección IP (middlewares/limite-solicitudes.js).
  limites: {
    loginFallidosPorMinuto: leerEntero('LIMITE_LOGIN_FALLIDOS_POR_MINUTO', 10),
    recuperacionPorHora: leerEntero('LIMITE_RECUPERACION_POR_HORA', 20),
    registrosPorHora: leerEntero('LIMITE_REGISTROS_POR_HORA', 20),
  },
  // Activar solo detrás de un proxy de confianza (ver app.js).
  confiarProxy: leer('CONFIAR_PROXY', 'false') === 'true',
};
