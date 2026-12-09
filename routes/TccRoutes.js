import { limitePdfMb, limitePdfBytes } from '../config/pdf.js';
import OrientacaoController from '../controllers/OrientacaoController.js';
import { validarCsrf } from '../middleware/csrf.js';
import express from 'express';
import multer from 'multer';
import TccController from '../controllers/TccController.js';
import { somenteAutenticado, somenteAluno, somenteProfessor } from '../middleware/autenticacao.js';

const router = express.Router();
const controle = new TccController();
const orientacao = new OrientacaoController();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: limitePdfBytes + 1 },
}).single('pdf');

function receberPdf(req, res, next) {
    upload(req, res, (erro) => {
        if (erro && erro.code !== 'LIMIT_FILE_SIZE') return next(erro);
        const arquivo = req.file;
        if (erro || arquivo?.size > limitePdfBytes) {
            req.erroPdf = `O PDF ultrapassa o limite de ${limitePdfMb} MB. Escolha um arquivo menor.`;
        } else if (arquivo && (arquivo.mimetype !== 'application/pdf' || arquivo.buffer.subarray(0, 5).toString('ascii') !== '%PDF-')) {
            req.erroPdf = 'Escolha um arquivo PDF válido.';
        }
        return next();
    });
}

router.get('/tcc/lst', controle.list);
router.get('/tcc/add', somenteAluno, controle.openAdd);
router.post('/tcc/add', somenteAluno, receberPdf, validarCsrf, controle.add);
router.get('/tcc/detalhes/:id', controle.details);
router.get('/tcc/pdf/:id', controle.pdf);
router.get('/tcc/edt/:id', somenteAluno, controle.openEdt);
router.post('/tcc/edt/:id', somenteAluno, receberPdf, validarCsrf, controle.edt);
router.post('/tcc/del/:id', somenteAluno, controle.del);
router.post('/tcc/comentario/:id', somenteAutenticado, controle.comment);
router.get('/orientacoes', somenteProfessor, orientacao.orientacoes);
router.post('/orientacoes/:id/avaliar', somenteProfessor, orientacao.avaliar);

router.get('/tccs', (req, res) => res.redirect(`/tcc/lst${req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''}`));
router.get('/tccs/:id', (req, res) => res.redirect(`/tcc/detalhes/${req.params.id}`));

export default router;
