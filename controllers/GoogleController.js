import { mensagemBloqueio } from '../services/bloqueio.js';
import {
    atualizarPerfilUsuario,
    buscarUsuarioPorEmail,
    buscarUsuarioPorGoogleId,
    cadastrarUsuario,
    registrarLoginUsuario,
    vincularContaGoogle,
} from '../models/usuarioOperacoes.js';
import { verificarCredencialGoogle } from '../services/autenticacaoGoogle.js';
import { perfilPeloEmail } from '../models/perfis.js';

import { dadosCadastro, opcoesCadastro, validarCadastro } from '../models/usuarioRegras.js';
import {
    renderLogin,
    regenerarSessao,
    salvarSessao,
    usuarioAtivo,
    iniciarSessao,
    iniciarVerificacao,
    loginPrecisaConfirmacao,
    renderCadastroGoogle,
} from './usuarioAuxiliares.js';

async function concluirAcessoGoogle(req, res, usuario) {
    if (!usuario) return renderLogin(req, res, 409, 'Entre novamente com sua conta Google.');
    if (loginPrecisaConfirmacao(req, usuario)) {
        const finalidade = usuario.perfil === 'admin' ? 'admin_login' : 'confirmar_email';
        return iniciarVerificacao(req, res, usuario, finalidade, 'E-mail confirmado e acesso liberado.');
    }
    const atualizado = await registrarLoginUsuario(usuario._id);
    return iniciarSessao(req, res, atualizado, 'Acesso com Google confirmado.');
}

export default class GoogleController {
    constructor() {
        this.loginGoogle = async (req, res, next) => {
            try {
                if (req.modoDemo) {
                    return renderLogin(req, res, 503, 'O login com Google fica disponível quando MongoDB e as credenciais forem configurados.');
                }

                let dadosGoogle;
                try {
                    dadosGoogle = await verificarCredencialGoogle(req.body.credential, req.session.googleNonce);
                } catch (erroGoogle) {
                    if (erroGoogle.code === 'GOOGLE_NAO_CONFIGURADO') return renderLogin(req, res, 503, erroGoogle.message);
                    return renderLogin(req, res, 401, 'Não foi possível confirmar o acesso com Google.');
                }

                const perfil = perfilPeloEmail(dadosGoogle.email);
                if (!perfil) {
                    return renderLogin(req, res, 403, 'Não foi possível identificar o tipo desta conta.', dadosGoogle.email);
                }

                let usuario = await buscarUsuarioPorGoogleId(dadosGoogle.googleId);
                if (!usuario) usuario = await buscarUsuarioPorEmail(dadosGoogle.email);

                if (usuario?.googleId && usuario.googleId !== dadosGoogle.googleId) {
                    return renderLogin(req, res, 401, 'Não foi possível vincular esta conta Google.');
                }
                if (!usuarioAtivo(usuario) && usuario) return renderLogin(req, res, 403, mensagemBloqueio(usuario));

                if (usuario) {
                    if (!usuario.googleId) usuario = await vincularContaGoogle(usuario._id, dadosGoogle.googleId);
                    if (usuario && usuario.perfil !== perfil) usuario = await atualizarPerfilUsuario(usuario._id, perfil);
                    return await concluirAcessoGoogle(req, res, usuario);
                }

                if (perfil === 'admin') {
                    usuario = await cadastrarUsuario({
                        nome: dadosGoogle.nome,
                        email: dadosGoogle.email,
                        perfil: 'admin',
                        googleId: dadosGoogle.googleId,
                        emailVerificado: false,
                        ativo: true,
                    });
                    return await concluirAcessoGoogle(req, res, usuario);
                }

                await regenerarSessao(req);
                req.session.cadastroGoogle = { ...dadosGoogle, perfil };
                await salvarSessao(req);
                return res.redirect('/cadastro/google');
            } catch (erro) {
                if (erro.code === 'EMAIL_NAO_CONFIGURADO') return renderLogin(req, res, 503, erro.message);
                if (erro.code === 11000) return renderLogin(req, res, 409, 'Este e-mail já está ligado a outra conta.');
                return next(erro);
            }
        };

        this.openCadastroGoogle = async (req, res, next) => {
            if (req.session.usuario) return res.redirect('/painel');
            if (!req.session.cadastroGoogle) return res.redirect('/entrar');
            try {
                return await renderCadastroGoogle(res, 200, '', req.session.cadastroGoogle);
            } catch (erro) {
                return next(erro);
            }
        };

        this.cadastroGoogle = async (req, res, next) => {
            const contaGoogle = req.session.cadastroGoogle;
            if (!contaGoogle) return res.redirect('/entrar');
            const dados = dadosCadastro(req.body, contaGoogle.email, contaGoogle.perfil);
            try {
                const opcoes = await opcoesCadastro();
                const erroDados = validarCadastro(dados, opcoes);
                if (erroDados) return renderCadastroGoogle(res, 400, erroDados, dados);

                let usuario = await buscarUsuarioPorEmail(contaGoogle.email);
                if (usuario?.googleId && usuario.googleId !== contaGoogle.googleId) return renderLogin(req, res, 401, 'Não foi possível vincular esta conta Google.');
                if (usuario && !usuarioAtivo(usuario)) return renderLogin(req, res, 403, mensagemBloqueio(usuario));
                if (usuario) usuario = await vincularContaGoogle(usuario._id, contaGoogle.googleId);
                else {
                    usuario = await cadastrarUsuario({
                        ...dados,
                        googleId: contaGoogle.googleId,
                        emailVerificado: false,
                        ativo: true,
                    });
                }

                return await concluirAcessoGoogle(req, res, usuario);
            } catch (erro) {
                if (erro.code === 'EMAIL_NAO_CONFIGURADO') return renderLogin(req, res, 503, erro.message);
                if (erro.code === 11000) return renderLogin(req, res, 409, 'Este e-mail já está ligado a outra conta.');
                return next(erro);
            }
        };

    }
}
