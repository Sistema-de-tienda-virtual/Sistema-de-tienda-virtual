import { Router } from 'express';
import { autenticar } from '../../middlewares/autenticacion.js';
import { validar } from '../../comun/validar.js';
import { config } from '../../config/env.js';
import * as esquemas from './esquemas.js';
import * as servicio from './servicio.js';

/**
 * Módulo acceso: HU-001 a HU-005. Ver README.md de esta carpeta.
 */
const router = Router();

// HU-001 Registro (A03)
router.post('/auth/registro', validar({ body: esquemas.registro }), async (req, res) => {
  res.status(201).json(await servicio.registrar(req.body));
});

// HU-002 Iniciar sesión (A01, A04, A05)
router.post('/auth/login', validar({ body: esquemas.login }), async (req, res) => {
  res.json(await servicio.iniciarSesion(req.body));
});

// HU-003 Cerrar sesión (AD81). Invalida el token en el servidor (RN-32).
router.post('/auth/logout', autenticar, (req, res) => {
  servicio.cerrarSesion(req.token);
  res.status(204).end();
});

// HU-005 Recuperar contraseña (A06, A07): siempre la misma respuesta (RN-05).
router.post('/auth/recuperar', validar({ body: esquemas.solicitudRecuperacion }), async (req, res) => {
  const enlace = await servicio.solicitarRecuperacion(req.body);
  const respuesta = {
    mensaje: 'Si el correo está registrado, te enviamos un enlace para crear una nueva contraseña. Revisa tu bandeja de entrada.',
  };
  // Solo en desarrollo, para probar sin servidor de correo.
  if (config.recuperacion.mostrarEnlace && enlace) respuesta.enlaceDesarrollo = enlace;
  res.status(202).json(respuesta);
});

// HU-005: comprobar el enlace antes de mostrar A08 (si no sirve, A09).
router.get('/auth/recuperar/:token', validar({ params: esquemas.tokenParam }), async (req, res) => {
  await servicio.validarEnlace(req.params.token);
  res.json({ valido: true });
});

// HU-005 Nueva contraseña (A08)
router.post('/auth/restablecer', validar({ body: esquemas.restablecer }), async (req, res) => {
  await servicio.restablecerContrasena(req.body);
  res.json({ mensaje: 'Tu contraseña se actualizó. Ya puedes iniciar sesión.' });
});

// HU-004 Perfil (AD80, R08 / C12)
router.get('/usuarios/me', autenticar, async (req, res) => {
  res.json(await servicio.obtenerPerfil(req.usuario.id));
});

router.put('/usuarios/me', autenticar, validar({ body: esquemas.perfil }), async (req, res) => {
  res.json(await servicio.actualizarPerfil(req.usuario.id, req.body));
});

router.put('/usuarios/me/contrasena', autenticar, validar({ body: esquemas.cambioContrasena }), async (req, res) => {
  await servicio.cambiarContrasena(req.usuario.id, req.body);
  res.json({ mensaje: 'Tu contraseña se actualizó.' });
});

export default router;
