import { randomUUID } from 'node:crypto';
import { formatoCodigoValido } from '../models/verificacaoOperacoes.js';
import { solicitarCodigo, redefinirSenha } from '../models/recuperacaoSenha.js';
import { textoComTamanho } from '../services/validacao.js';
import { normalizarTexto } from '../services/texto.js';
import { regenerarSessao, salvarSessao } from './usuarioAuxiliares.js';

export function tela(res, etapa, erro = '', status = 200) {
    return res.status(status).render('usuario/recuperar-senha', { title: 'Recuperar senha', etapa, erro });
}

export async function solicitar(req, res, next) {
    try {
        const email = normalizarTexto(req.body.email);
        const identificador = randomUUID();
        await solicitarCodigo(email, identificador);
        await regenerarSessao(req);
        req.session.recuperacaoId = identificador;
        await salvarSessao(req);
        return res.redirect('/recuperar-senha/redefinir');
    } catch (erro) { return next(erro); }
}

export async function redefinir(req, res, next) {
    const identificador = req.session.recuperacaoId;
    if (!identificador) return res.redirect('/recuperar-senha');
    const { codigo, senha, confirmacao } = req.body;
    if (typeof senha !== 'string' || !textoComTamanho(senha, 8, 72) || Buffer.byteLength(senha) > 72 || senha !== confirmacao) {
        return tela(res, 'senha', 'Informe uma senha de 8 a 72 caracteres (até 72 bytes) e repita a mesma senha.', 400);
    }
    const invalido = () => tela(res, 'senha', 'Código inválido ou expirado. Confira os seis números ou solicite outro código.', 400);
    if (typeof codigo !== 'string' || !formatoCodigoValido(codigo)) return invalido();
    try {
        if (!await redefinirSenha(identificador, codigo.trim(), senha)) return invalido();
        await regenerarSessao(req);
        return res.redirect('/entrar?mensagem=' + encodeURIComponent('Senha atualizada. Entre com sua nova senha.'));
    } catch (erro) { return next(erro); }
}
