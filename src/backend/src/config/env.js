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
  },
};
