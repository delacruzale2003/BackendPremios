// src/routes/registration.routes.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import pool from '../config/db.js'; // Asegúrate de usar .js si usas ESM
import { v4 as uuidv4 } from 'uuid';
import { spinRoulette } from '../services/draw.services.js';

// 1. Definimos la estructura de los datos que vienen en el Body
interface RegisterBody {
    campaignId: string;
    storeId: string;
    fullName?: string;
    dni?: string;
    phone?: string;
    email?: string;
    voucherUrl?: string;
}

export const registerAndSpin = async (req: FastifyRequest, res: FastifyReply) => {
    // 2. Le decimos a TypeScript que trate req.body como nuestra Interface
    const body = req.body as RegisterBody;

    const { 
        campaignId, storeId, 
        fullName, dni, phone, email, voucherUrl 
    } = body;

    try {
        // 1. Ejecutar la lógica de la ruleta
        const winningPrize = await spinRoulette(campaignId, storeId);

        // 2. Guardar el registro del cliente
        const registrationId = uuidv4();
        
        // Usamos cast 'any' en el pool para evitar errores de tipos en la ejecución del query
        await (pool as any).execute(
            `INSERT INTO registrations 
            (id, campaign_id, store_id, prize_id, full_name, dni, phone, email, voucher_url) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                registrationId, campaignId, storeId, winningPrize.id, 
                fullName || null, dni || null, phone || null, email || null, voucherUrl || null
            ]
        );

        // En Fastify es mejor usar res.send() para mantener consistencia
        return res.status(200).send({
            success: true,
            prize: winningPrize.name,
            registrationId
        });

    } catch (error: any) {
        if (error.message === 'NO_STOCK') {
            return res.status(409).send({ message: 'Lo sentimos, ya no hay premios disponibles.' });
        }
        console.error("Error en el registro:", error);
        return res.status(500).send({ message: 'Error interno del servidor.' });
    }
};