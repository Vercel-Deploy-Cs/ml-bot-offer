# Credenciales de Mercado Libre

## Situación comprobada (4 de diciembre de 2026)

| Prueba | Resultado |
|---|---|
| Búsqueda sin token | `403 forbidden` |
| Web de Mercado Libre desde un programa (incluso con navegador real sin sesión) | Pantalla de «verificación de cuenta» |
| Crear app en developers.mercadolibre.com.ar con una cuenta recién vinculada | Botón deshabilitado: «No tenés permiso para crear aplicaciones. Contactá al equipo de OpenPlatform» |
| Búsqueda con token **válido** de una app existente (de Mercado Pago, misma plataforma; `/users/me` responde 200) | `403 PA_UNAUTHORIZED_RESULT_FROM_POLICIES` (`blocked_by: PolicyAgent`) |

**Conclusión:** no alcanza con tener una app y un token. Mercado Libre bloquea por políticas la búsqueda (`/sites/{id}/search`, `/products/search`, `/highlights`) a las apps que no tienen ese acceso aprobado. Para datos reales hay que pedir el acceso al equipo de **OpenPlatform** de Mercado Libre, o usar otra fuente (ver «Si da 403» → punto 4).

## Por qué hacen falta

En 2023 la búsqueda de Mercado Libre (`/sites/MLA/search`) se podía usar sin identificarse.
**Desde 2025 responde `403 forbidden`** si no se manda un token válido (lo comprobamos en diciembre de 2026). Además, la página web bloquea a los programas con una pantalla de verificación, así que leer la web tampoco es una alternativa.

Sin credenciales, el bot funciona en **modo demo** con datos de ejemplo.

## Opción A (recomendada): app propia, el bot renueva el token solo

1. Entrar a **https://developers.mercadolibre.com.ar** con una cuenta de Mercado Libre.
2. Ir a **Mis aplicaciones → Crear aplicación**.
3. Completar:
   - **Nombre y descripción**: por ejemplo «Bot de ofertas».
   - **URI de redirect**: una URL https cualquiera tuya (ej. `https://github.com/CarlosSalda`). Este bot no la usa.
   - **Permisos (scopes)**: alcanza con **lectura** (`read`).
   - **Tópicos / notificaciones**: ninguno.
4. Guardar. La app muestra el **App ID** (client id) y la **Secret Key** (client secret).
5. Cargarlos en el `.env`:
   ```env
   ML_CLIENT_ID=1234567890123456
   ML_CLIENT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```
6. Correr `pnpm diagnostico`. Si dice `✅ Búsqueda de prueba: N resultados`, ya está.

El bot pide el token con `grant_type=client_credentials` y lo renueva 5 minutos antes de que venza (dura 6 h).

> **No subir la Secret Key al repositorio.** El `.env` está en `.gitignore`.

## Opción B: token fijo (para probar rápido)

Poner un access token en `MELI_ACCESS_TOKEN`. **Vence a las 6 horas**, así que solo sirve para pruebas.

## Si da 403

Mirá el detalle que muestra `pnpm diagnostico`:

- `PA_UNAUTHORIZED_RESULT_FROM_POLICIES` / `PolicyAgent`: el token es válido pero **la app no tiene permiso de búsqueda**. Saltá al punto 3.
- `forbidden` a secas: token inválido o vencido. Revisá en orden:

1. **Credenciales bien copiadas.** `pnpm diagnostico` tiene que decir «Credenciales de la app aceptadas». Si falla ahí, el problema es el App ID o la Secret Key.
2. **Token de usuario en vez de token de app.** Algunas búsquedas solo se permiten con un token que represente a una persona (flujo `authorization_code`):
   1. Abrir en el navegador:
      `https://auth.mercadolibre.com.ar/authorization?response_type=code&client_id=APP_ID&redirect_uri=URI_DE_LA_APP`
   2. Aceptar. Mercado Libre redirige a la URI con `?code=TG-...`.
   3. Canjear el código:
      ```bash
      curl -X POST https://api.mercadolibre.com/oauth/token \
        -d grant_type=authorization_code -d client_id=APP_ID -d client_secret=SECRET \
        -d code=TG-... -d redirect_uri=URI_DE_LA_APP
      ```
   4. Poner el `access_token` en `MELI_ACCESS_TOKEN` y probar con `pnpm diagnostico`.

   Si así funciona, el paso siguiente es que el bot renueve solo ese token con el `refresh_token` (pendiente, ver [CAMBIOS.md](CAMBIOS.md)).
3. **La app no tiene habilitada la búsqueda.** Mercado Libre restringió la búsqueda a apps aprobadas. Hay que pedir el acceso desde el panel de developers o por soporte, explicando el uso (consulta de ofertas, sin vender ni publicar).
4. **Otra fuente.** Si Mercado Libre no lo habilita, el bot ya está preparado para cambiar de fuente sin tocar el resto: alcanza con un nuevo proveedor en `src/ml/` (ver [INTEGRACION.md](INTEGRACION.md#piezas-intercambiables)). Candidatos: el **programa de afiliados** de Mercado Libre (además permite cobrar comisión por las ventas que genere el bot) o los endpoints de catálogo (`/products/search`), que también piden token.

## Qué consulta el bot

```
GET https://api.mercadolibre.com/sites/{SITIO}/search
    ?q=notebook
    &condition=new
    &limit=50
    &price=300000-800000              (si hay rango; "*" = sin límite)
    &promotion_type=deal_of_the_day   (1er intento: ofertas del día)
    &discount=5-100                   (2do intento: con descuento)
    &sort=price_asc                   (3er intento: las más baratas)
Authorization: Bearer <token>
```

De cada resultado usa `id`, `title`, `price`, `original_price` (para calcular el % de descuento), `currency_id`, `permalink` y `shipping.free_shipping`.
