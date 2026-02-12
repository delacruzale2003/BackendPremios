// src/index.ts
import 'dotenv/config';
import Fastify from 'fastify';

import cors from '@fastify/cors';

// CORRECCIÓN: Usar .js (NO .ts)
import { getUploadUrl } from './routes/storage.routes.js';
import { registerAndSpin } from './routes/registration.routes.js';
import { createStore, updatePrizeStock } from './routes/admin.routes.js';

const fastify = Fastify({ logger: true });

// Habilitar CORS
fastify.register(cors, { origin: '*' });

// RUTAS PÚBLICAS
fastify.post('/api/v1/get-upload-url', getUploadUrl);
fastify.post('/api/v1/draw', registerAndSpin);

// RUTAS ADMIN
fastify.post('/api/v1/admin/stores', createStore);
fastify.put('/api/v1/admin/prizes/stock', updatePrizeStock);

const start = async () => {
    try {
        await fastify.listen({ port: Number(process.env.PORT) || 3000, host: '0.0.0.0' });
        console.log("🚀 Servidor encendido y listo en el puerto 3000");
    } catch (err) {
        fastify.log.error(err);
        process.exit(1);
    }
};
start();