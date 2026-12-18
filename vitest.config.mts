import { defineConfig } from 'vitest/config';
import path from 'path';
import { fileURLToPath } from 'url';

export default defineConfig({
    resolve: { alias: { '@': path.dirname(fileURLToPath(import.meta.url)) } },
    test: {
        include: ['testes/**/*.test.ts'],
        environment: 'node',
        // Os testes das rotas usam arquivos JSON numa pasta temporária, nunca o Supabase
        env: { SUPABASE_URL: '', SUPABASE_SERVICE_ROLE_KEY: '', ORIGEM_SAL: 'teste' },
    },
});
