# Estado de funcionalidades — responsabilidad 4.4

| Área | Estado | Nota |
|---|---|---|
| Inventario AD30 | UI/API implementadas | Listado, detalle, filtros, carga/error/vacío y paginación. Integración runtime bloqueada por proxy/API actual. |
| HU-037 entradas | API/UI implementadas | Transacción, bloqueo, actor de sesión, cantidad positiva y motivo opcional. MySQL no probado con escritura. |
| HU-038 ventas | API de servicio implementada; integración bloqueada | `descontarParaPedido` valida stock y guarda ventas en la transacción del llamador; checkout no lo invoca. |
| Movimientos | API/UI implementadas | Consulta y registro; no se guardan balances históricos ni claves de reintento. |
| HU-040 merma | API/UI implementadas | Permiso, motivo requerido, transacción y control de saldo. MySQL no probado con escritura. |
| E01, E03–E07 | Parcialmente integradas | Resumen, detalle, movimientos y selección/registro de merma. Algunas especificaciones individuales E04–E06 no se localizaron. |
| HU-039 alertas | Backend/UI implementados | Alerta según umbral existente. |
| P01, P05, AD71–AD72 | Consulta/UI implementadas | Resumen, historial y detalle; sin pantalla para elegir método/crear pago. |
| HU-027/028 | Parcial, pendiente de integración | API Java crea solo PENDIENTE; requiere migración 03 y contrato de sesión/proxy. Sin checkout externo, simulador ni aprobación automática. |
| HU-041 ventas | Implementado en código | Solo pedidos ENTREGADO por fecha real de entrega (RN-48); DB no ejercitada. |
| HU-042 ranking | Implementado en código | Items de pedidos ENTREGADOS (RN-48). |
| HU-043 pedidos por estado | Implementado en código | Conteo por fecha de creación, separado de ventas. |
| AD10 dashboard | UI/API implementadas | Resumen administrativo; runtime pendiente. |
| P02–P04; E04–E06 individuales | No implementadas como pantallas independientes | Ver matriz para rutas parciales y brechas de especificación. |
| Autenticación / sesión | Sin integración extremo a extremo | Frontend usa Bearer token y proxy Node; Java usa cookie y puerto 8080. Login/proxy de main no se modificaron. |

La [matriz](MATRIZ-PANTALLAS.md) registra rutas, API, servicios, tablas, permisos, evidencia y disponibilidad visual.
