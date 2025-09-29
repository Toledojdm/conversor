const express = require('express');
const multer = require('multer');
// REMOVEMOS: const { execa } = require('execa'); // <--- LÍNEA ELIMINADA
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Crear el directorio de subidas si no existe
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR);
}

const upload = multer({ dest: UPLOADS_DIR });

// Endpoint principal para la conversión
app.post('/convert', upload.single('file'), async (req, res) => { // La función ya es async
    if (!req.file) {
        return res.status(400).json({ error: 'No se ha subido ningún archivo.' });
    }
    
    const tempInputPath = req.file.path;
    const tempOutputPath = `${tempInputPath}.pdf`;

    try {
        // --- ¡AQUÍ ESTÁ LA CORRECCIÓN! ---
        // Importamos 'execa' de forma dinámica justo antes de usarlo.
        const { execa } = await import('execa');

        console.log(`Convirtiendo: ${req.file.originalname}`);
        await execa('unoconv', ['-f', 'pdf', '-o', tempOutputPath, tempInputPath], { timeout: 60000 });
        
        console.log('Conversión exitosa. Devolviendo el PDF.');
        res.sendFile(tempOutputPath, (err) => {
            // Limpieza después de enviar el archivo
            fs.unlinkSync(tempInputPath);
            fs.unlinkSync(tempOutputPath);
            if (err) console.error("Error al enviar archivo:", err);
        });
    } catch (error) {
        console.error("Error en conversión:", error.message);
        // Limpieza en caso de error
        fs.unlinkSync(tempInputPath);
        if (fs.existsSync(tempOutputPath)) fs.unlinkSync(tempOutputPath);
        res.status(500).json({ error: 'La conversión falló.' });
    }
});

app.listen(PORT, () => {
    console.log(`Microservicio de conversión escuchando en el puerto ${PORT}`);
});