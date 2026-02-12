// services/draw.services.ts
import pool from '../config/db.js';

export const spinRoulette = async (campaignId: string, storeId: string) => {
    // 1. Buscamos premios con stock disponible (initial - claimed > 0)
    const [prizes]: any = await pool.execute(
        `SELECT id, name, (initial_stock - claimed_count) as available 
         FROM prizes 
         WHERE campaign_id = ? AND store_id = ? AND is_active = 1 AND (initial_stock - claimed_count) > 0`,
        [campaignId, storeId]
    );

    if (prizes.length === 0) throw new Error('NO_STOCK');

    // 2. Elegimos uno al azar (weighted random simple)
    const winner = prizes[Math.floor(Math.random() * prizes.length)];

    // 3. ACTUALIZACIÓN ATÓMICA: Evita que dos personas ganen el mismo premio
    const [result]: any = await pool.execute(
        `UPDATE prizes 
         SET claimed_count = claimed_count + 1 
         WHERE id = ? AND claimed_count < initial_stock`,
        [winner.id]
    );

    if (result.affectedRows === 0) throw new Error('RACE_CONDITION');

    return winner;
};