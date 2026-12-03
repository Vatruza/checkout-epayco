# Checkout ePayco Integration

Integración de una pasarela de pagos utilizando **ePayco**, Node.js y Express. El proyecto implementa diferentes métodos de pago, gestión de sesiones de checkout y recepción de notificaciones para confirmar el estado de las transacciones.

## Tecnologías utilizadas

- **Node.js:** entorno de ejecución.
- **Express 5:** creación del servidor y definición de endpoints.
- **ePayco SDK:** integración con los servicios de pago.
- **JavaScript:** lógica del backend.
- **dotenv:** gestión de variables de entorno.
- **Crypto:** generación y validación de firmas SHA-256.

## Arquitectura del proyecto

El proyecto utiliza una arquitectura cliente-servidor. El frontend se sirve mediante Express desde la carpeta `public`, mientras que el backend centraliza la comunicación con ePayco.

### Estructura de directorios

```text
checkout-epayco/
│
├── public/
│   └── Archivos estáticos del frontend
│
├── server.js
│
├── package.json
│
├── package-lock.json
│
├── .env
│
├── .gitignore
│
└── confirmaciones.txt
```

**Descripción de los componentes:**

| Archivo / Carpeta | Responsabilidad |
|---|---|
| `public/` | Contiene los recursos estáticos de la aplicación. |
| `server.js` | Configuración del servidor, endpoints y lógica de integración con ePayco. |
| `package.json` | Dependencias y configuración del proyecto. |
| `.env` | Variables de entorno y credenciales privadas. |
| `confirmaciones.txt` | Registro local de las notificaciones de pago recibidas. |
| `.gitignore` | Archivos excluidos del control de versiones. |

### Flujo de arquitectura

```mermaid
flowchart TD
    A[Usuario] --> B[Frontend - public]
    B --> C[Backend - Express]
    C --> D[Validación de producto]
    D --> E[Integración ePayco]
    E --> F[Procesamiento del pago]
    F --> G[Confirmación de transacción]
    G --> H[Validación de firma]
    H --> I[Registro de transacción]
    I --> J[Respuesta al sistema de pagos]
```

## Métodos de pago implementados

### 1. Checkout mediante sesión

Se implementa un flujo de creación de sesiones de pago utilizando la API de ePayco.

Proceso:

1. El usuario selecciona un producto.
2. El frontend envía el identificador del producto al backend.
3. El backend valida que el producto exista.
4. Se realiza la autenticación con ePayco.
5. Se solicita la creación de una sesión de checkout.
6. Se obtiene el identificador de sesión (`sessionId`).
7. El frontend puede utilizar este identificador para continuar con el checkout.

Endpoint:

`POST /sesion`

### 2. Pago con tarjeta de crédito

Se utiliza el SDK oficial de ePayco para implementar el flujo de pago con tarjeta.

Proceso:

1. Se reciben los datos del comprador y la información de la tarjeta.
2. Se genera un token de tarjeta.
3. Se registra el cliente en ePayco.
4. Se obtiene el identificador del cliente.
5. Se procesa el cobro utilizando el token y los datos del cliente.
6. Se devuelve la respuesta de la operación.

Endpoint:

`POST /sdk/tarjeta`

### 3. Pago mediante PSE

Se implementa el pago mediante transferencia bancaria utilizando los servicios de ePayco.

Proceso:

1. Se consultan los bancos disponibles.
2. El usuario selecciona su entidad bancaria.
3. Se envían los datos del comprador y del producto.
4. El backend solicita la creación del pago PSE.
5. Se recibe la respuesta de ePayco con la información necesaria para redirigir al usuario al banco.

Endpoints:

- `GET /sdk/bancos`
- `POST /sdk/pse`

## Endpoints disponibles

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/productos` | Consulta los productos disponibles. |
| POST | `/sesion` | Crea una sesión de checkout. |
| POST | `/confirmacion` | Recibe y valida las notificaciones de pago. |
| GET | `/transacciones` | Consulta las transacciones registradas en memoria. |
| POST | `/sdk/tarjeta` | Procesa pagos con tarjeta. |
| GET | `/sdk/bancos` | Consulta los bancos disponibles para PSE. |
| POST | `/sdk/pse` | Crea una solicitud de pago PSE. |

## Confirmación y validación de transacciones

El endpoint `/confirmacion` recibe las notificaciones enviadas por ePayco y realiza las siguientes operaciones:

1. **Validación de firma:** construye la cadena de validación con las credenciales y los datos de la transacción, y genera un hash SHA-256.
2. **Idempotencia:** verifica si la transacción ya fue procesada para evitar registros duplicados.
3. **Procesamiento:** organiza los datos relevantes de la transacción, incluyendo referencia, identificador, estado, valor y medio de pago.
4. **Persistencia:** registra la información en `confirmaciones.txt`.
5. **Respuesta:** devuelve una respuesta HTTP 200 cuando la notificación se procesa correctamente.

## Instalación y ejecución

### Requisitos previos

- Node.js 18 o superior.
- npm.
- Cuenta de desarrollador en ePayco.
- Credenciales de integración de ePayco.

### 1. Clonar el repositorio

```bash
git clone https://github.com/Vatruza/checkout-epayco.git
```

### 2. Ingresar al proyecto

```bash
cd checkout-epayco
```

### 3. Instalar dependencias

```bash
npm install
```

### 4. Configurar variables de entorno

Crear un archivo `.env` en la raíz del proyecto:

```env
PUBLIC_KEY=tu_llave_publica
PRIVATE_KEY=tu_llave_privada
P_CUST_ID_CLIENTE=tu_id_cliente
P_KEY=tu_llave_de_integridad
```

Reemplazar los valores por las credenciales correspondientes de tu cuenta ePayco.

**Importante:** nunca compartir ni subir las credenciales privadas al repositorio.

### 5. Ejecutar el servidor

```bash
node server.js
```

El servidor estará disponible en:

```text
http://localhost:3000
```

### 6. Probar la integración

Con el servidor en ejecución, se pueden probar los endpoints mediante Postman o desde el frontend.

Para probar las notificaciones de pago, es necesario configurar una URL pública accesible por ePayco y establecerla como URL de respuesta y confirmación.

## Seguridad y consideraciones

- Las credenciales deben manejarse exclusivamente mediante variables de entorno.
- Las notificaciones deben validarse mediante firma antes de procesarse.
- La idempotencia permite evitar el procesamiento duplicado de una misma transacción.
- Las credenciales y datos sensibles no deben exponerse al frontend.
- Las URLs de respuesta y confirmación deben configurarse mediante variables de entorno.
- Para producción se recomienda utilizar una base de datos persistente en lugar de almacenamiento en memoria y archivos locales.
- Se debe configurar el modo de pruebas o producción según el entorno de despliegue.

## Objetivo del proyecto

Este proyecto tiene como objetivo demostrar la integración de una pasarela de pagos, el consumo de servicios externos, la gestión de solicitudes HTTP, el procesamiento de transacciones y la validación de notificaciones de pago mediante Node.js y Express.
