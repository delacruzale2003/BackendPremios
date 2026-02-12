// src/routes/storage.routes.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from "uuid";

// 1. Definimos la interfaz para el cuerpo de la petición
interface StorageBody {
    fileType: string; // ej: "image/jpeg" o "image/png"
}
console.log("R2 Key:", process.env.R2_ACCESS_KEY_ID ? "Cargada" : "Falta");
const s3Client = new S3Client({
    region: "us-east-1", // CAMBIO 1: Usar una región estándar ayuda a desactivar features exóticos
    endpoint: process.env.R2_ENDPOINT,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
    forcePathStyle: true, // Mantén esto, es vital
    // CAMBIO 2: Desactivamos cálculos automáticos de checksum
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
});

export const getUploadUrl = async (req: FastifyRequest, res: FastifyReply) => {
    try {
        // 2. Tipamos el body para poder acceder a fileType sin errores
        const body = req.body as StorageBody;
        const { fileType } = body;

        if (!fileType) {
            return res.status(400).send({ message: "El campo fileType es requerido" });
        }

        // 3. Generamos la llave del archivo
        const extension = fileType.split('/')[1] || 'jpg';
        const fileKey = `vouchers/${uuidv4()}.${extension}`;

       const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET_NAME,
    Key: fileKey,
    ContentType: fileType,
    // Asegúrate de NO tener ninguna línea que diga "ChecksumAlgorithm" aquí
});

        // 4. Generamos la URL firmada (vence en 60 segundos)
        const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 60 });
        
        // URL pública donde se podrá ver el archivo después de subirlo
        const publicUrl = `${process.env.R2_PUBLIC_URL}/${fileKey}`;

        return res.send({ uploadUrl, publicUrl });
    } catch (error) {
        console.error("Error al generar URL de R2:", error);
        return res.status(500).send({ message: "Error al generar la URL de subida" });
    }
};