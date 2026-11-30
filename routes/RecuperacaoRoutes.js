import express from 'express';
import rateLimit from 'express-rate-limit';
import { emailConfigurado } from '../services/email.js';
import { emailValido } from '../services/validacao.js';
import { normalizarTexto } from '../services/texto.js';
import { tela, solicitar, redefinir } from '../controllers/RecuperacaoController.js';

const router = express.Router();
const inicio = '/recuperar-senha';

function limite(limit, etapa, opcoes = {}) {
    return rateLimit({
        windowMs: 15 * 60 * 1000, limit, standardHeaders: true, legacyHeaders: false, ...opcoes,
        handler: (req, res) => tela(res, etapa, 'Muitas tentativas. Aguarde alguns minutos para tentar novamente.', 429),
    });
}

router.use((req, res, next) => {
    if (req.session.usuario) return res.redirect('/conta/seguranca');
    if (req.modoDemo || !emailConfigurado()) return tela(res, 'indisponivel');
    return next();
});

router.get('/', (req, res) => tela(res, 'email'));
router.get('/redefinir', (req, res) => req.session.recuperacaoId ? tela(res, 'senha') : res.redirect(inicio));

router.post('/', limite(10, 'email'), (req, res, next) => {
    if (typeof req.body.email !== 'string' || !emailValido(req.body.email)) return tela(res, 'email', 'Informe um e-mail válido.', 400);
    next();
}, limite(3, 'email', { keyGenerator: (req) => normalizarTexto(req.body.email) }), solicitar);
router.post('/redefinir', limite(15, 'senha'), redefinir);

export default router;
