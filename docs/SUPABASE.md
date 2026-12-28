# Configurar Supabase

Se hace una sola vez. Al terminar, los datos quedan guardados en la nube y disponibles desde cualquier dispositivo.

## 1. Crear el proyecto

1. Entrá a <https://supabase.com>, creá una cuenta y elegí **New project**.
2. Elegí un nombre, una contraseña para la base (guardala en un lugar seguro) y la región más cercana, por ejemplo São Paulo.

## 2. Crear las tablas

1. En el menú, abrí **SQL Editor** y creá una consulta nueva.
2. Pegá todo el contenido de [`supabase/schema.sql`](../supabase/schema.sql) y tocá **Run**.

El archivo crea las tablas, las relaciones, el historial automático y las políticas de seguridad. Se puede ejecutar de nuevo sin perder datos.

## 3. Crear la cuenta de acceso

1. En **Authentication > Users**, elegí **Add user > Create new user**.
2. Cargá el email y la contraseña, y marcá **Auto Confirm User**.
3. En la configuración de **Authentication**, **desactivá los registros nuevos** ("Allow new users to sign up"). Así nadie más puede crear cuentas.

## 4. Indicar la dirección de la app

En **Authentication > URL Configuration**:

- **Site URL**: la dirección publicada, por ejemplo `https://usuario.github.io/planner/`.
- **Redirect URLs**: agregá esa misma dirección y `http://127.0.0.1:5500/` para usar Live Server.

Hace falta para que funcione el enlace de "Olvidé mi contraseña".

## 5. Conectar la app

En la configuración del proyecto, dentro de las secciones de API, copiá la **Project URL** y la clave **publishable** (o la clave **anon** en proyectos anteriores). Pegalas en `js/config.js`:

```js
SUPABASE_URL: 'https://xxxxxxxx.supabase.co',
SUPABASE_KEY: 'sb_publishable_...',
```

Con esos dos datos, el modo demostración se desactiva solo.

> **Importante:** nunca uses la clave `secret` ni `service_role`. Da acceso total a la base sin respetar las políticas. La app se niega a iniciar si detecta una.

## 6. Comprobar

1. Abrí la app e ingresá con la cuenta creada. Tiene que aparecer la agenda vacía.
2. Registrá un evento y recargá la página: tiene que seguir ahí.
3. Ingresá desde el celular y verificá que también aparezca.

## Cómo se organizan los datos

| Tabla | Contenido | Relación |
|---|---|---|
| `clientes` | Nombre, teléfono y email | Pertenece a una cuenta (`user_id`) |
| `eventos` | La ficha completa y las fechas bloqueadas | `cliente_id` → `clientes.id` |
| `historial_eventos` | Fecha, descripción y contenido de cada cambio | `evento_id` → `eventos.id` |

- **Seguridad (RLS):** cada cuenta ve y modifica solo sus propios datos. Sin iniciar sesión no se accede a nada.
- **Historial:** lo escribe la base en cada cambio. No se puede editar; se elimina solo junto con su evento.
- **Fechas bloqueadas:** son filas de `eventos` con estado `bloqueado` y sin cliente.
- **Duplicados:** la base rechaza dos clientes con el mismo email o teléfono, y dos eventos con el mismo nombre en la misma fecha.
- **Ediciones simultáneas:** la columna `version` evita que un dispositivo pise los cambios de otro sin avisar.

## Mantenimiento

Los proyectos gratuitos de Supabase pueden pausarse después de un tiempo sin uso; se reactivan desde el panel. Conviene descargar cada tanto una copia desde **Configuración > Descargar copia**.
