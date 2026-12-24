# Invitaciones de aniversario

## Publicar en Netlify
1. Descomprime el ZIP. Crea una cuenta en github.com, un repositorio **privado** y usa "Add file > Upload files" para arrastrar todo el contenido de la carpeta.
2. En app.netlify.com: Add new project > Import an existing project > GitHub > tu repositorio. No cambies nada y pulsa Deploy.
3. No uses "arrastrar y soltar" de Netlify: así no funciona el servidor.

## Configurar el administrador
En Netlify: Project configuration > Environment variables. Crea:
- `ADMIN_EMAIL`: tu correo
- `ADMIN_PASSWORD`: contraseña larga (14 caracteres o más) y única
- `SECRET`: 32 o más letras y números al azar
Luego: Deploys > Trigger deploy. El panel está en `tu-sitio.netlify.app/admin/`.

## Crear y administrar invitaciones
1. Entra al panel y pulsa **Nueva invitación**.
2. Llena los datos, sube foto y música, elige colores.
3. **Guardar borrador** (nadie más la ve) y **Vista previa**.
4. **Publicar** muestra el enlace para WhatsApp. Para un invitado: `.../invitacion/maria-perez?invitado=Familia%20López`
5. Si editas una publicada, el público ve los cambios solo cuando vuelves a pulsar **Publicar**.
6. Para otra persona: **Duplicar** o **Nueva invitación**. Cada una es independiente.
7. **Despublicar** la oculta sin borrarla. **Eliminar** la borra para siempre.

## Probar en tu computadora (opcional)
Instala Node.js, crea un archivo `.env` con las tres variables y ejecuta `npm install` y `npx netlify-cli dev`. No subas `.env` a GitHub.
