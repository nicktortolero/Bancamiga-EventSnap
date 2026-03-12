/**
 * Bancamiga EventSnap - Google Apps Script Bridge
 * 
 * INSTRUCCIONES:
 * 1. Ve a https://script.google.com
 * 2. Crea un "Nuevo proyecto".
 * 3. Pega este código y guarda.
 * 4. Haz clic en "Implementar" -> "Nueva implementación".
 * 5. Tipo: "Aplicación web".
 * 6. Quién tiene acceso: "Cualquiera" (IMPORTANTE para que los invitados puedan subir sin loguearse).
 * 7. Copia la URL de la aplicación web y pégala en tu archivo app.js.
 */

function doPost(e) {
    try {
        const data = JSON.parse(e.postData.contents);
        const base64Data = data.image.split(',')[1];
        const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), 'image/jpeg', 'Bancamiga_Event_' + new Date().getTime() + '.jpg');

        // Busca la carpeta "fotos" o créala
        let folder;
        const folders = DriveApp.getFoldersByName('fotos');
        if (folders.hasNext()) {
            folder = folders.next();
        } else {
            folder = DriveApp.createFolder('fotos');
        }

        const file = folder.createFile(blob);

        return ContentService.createTextOutput(JSON.stringify({
            status: 'success',
            fileId: file.getId(),
            url: file.getUrl()
        })).setMimeType(ContentService.MimeType.JSON);

    } catch (err) {
        return ContentService.createTextOutput(JSON.stringify({
            status: 'error',
            message: err.toString()
        })).setMimeType(ContentService.MimeType.JSON);
    }
}
