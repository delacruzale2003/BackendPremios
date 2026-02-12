// src/routes/admin.routes.ts
import { FastifyRequest, FastifyReply } from 'fastify';
import { v4 as uuidv4 } from 'uuid';
// CORRECCIÓN: Usar .js (NO .ts)
import pool from '../config/db.js';

// 1. Definimos las interfaces para las peticiones del Admin
interface CreateStoreBody {
    id?: string;
    campaignId: string;
    name: string;
    location?: string;
}

interface UpdateStockBody {
    prizeId: string;
    newInitialStock: number;
}

// --- CREAR TIENDA ---
export const createStore = async (req: FastifyRequest, res: FastifyReply) => {
    const body = req.body as CreateStoreBody;
    const { id, campaignId, name, location } = body;

    try {
        await pool.execute(
            "INSERT INTO stores (id, campaign_id, name, location) VALUES (?, ?, ?, ?)",
            [id || uuidv4(), campaignId, name, location || null]
        );
        return res.status(201).send({ success: true });
    } catch (error) {
        console.error("Error al crear tienda:", error);
        return res.status(500).send({ message: "Error al crear la tienda" });
    }
};

// --- EDITAR STOCK DE PREMIO ---
export const updatePrizeStock = async (req: FastifyRequest, res: FastifyReply) => {
    const body = req.body as UpdateStockBody;
    const { prizeId, newInitialStock } = body;

    try {
        // Primero validamos que no bajen el stock por debajo de lo ya entregado
        const [rows]: any = await pool.execute(
            "SELECT claimed_count FROM prizes WHERE id = ?", 
            [prizeId]
        );
        
        const prize = rows[0];

        if (!prize) {
            return res.status(404).send({ message: "Premio no encontrado" });
        }

        if (newInitialStock < prize.claimed_count) {
            return res.status(400).send({ 
                message: `No puedes poner menos de ${prize.claimed_count} premios porque ya se entregaron esa cantidad.` 
            });
        }

        await pool.execute(
            "UPDATE prizes SET initial_stock = ? WHERE id = ?",
            [newInitialStock, prizeId]
        );

        return res.send({ success: true });
    } catch (error) {
        console.error("Error al actualizar stock:", error);
        return res.status(500).send({ message: "Error interno al actualizar stock" });
    }
};