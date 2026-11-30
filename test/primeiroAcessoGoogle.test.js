import assert from 'node:assert/strict';
import test from 'node:test';
import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import { OAuth2Client } from 'google-auth-library';
import GoogleController from '../controllers/GoogleController.js';
import ContaController from '../controllers/ContaController.js';
import { loginPrecisaConfirmacao } from '../controllers/usuarioAuxiliares.js';
import Usuario from '../models/usuario.js';
import Verificacao from '../models/verificacaoLogin.js';
import Curso from '../models/curso.js';
import Area from '../models/areaAtuacao.js';

test('conta Google antiga precisa confirmar o código no próximo login', () => {
    const usuario = { perfil: 'colaborador', googleId: 'google-teste', emailVerificado: true };
    assert.equal(loginPrecisaConfirmacao({ modoDemo: false }, usuario), true);
    assert.equal(loginPrecisaConfirmacao({ modoDemo: false }, { ...usuario, codigoEmailConfirmadoEm: new Date() }), false);
});

test('primeiro acesso Google exige o código e o segundo abre o painel', async (t) => {
    // Serviços externos simulados. O controller e a validação do código são reais.
    const env = { SMTP_HOST: 'smtp.example.test', SMTP_USER: 'teste', SMTP_PASS: 'teste',
        EMAIL_FROM: 'teste@example.test', OTP_SECRET: 'teste-local', GOOGLE_CLIENT_ID: 'app-teste' };
    const anteriores = Object.fromEntries(Object.keys(env).map((chave) => [chave, process.env[chave]]));
    Object.assign(process.env, env);
    t.after(() => {
        for (const [chave, valor] of Object.entries(anteriores)) {
            if (valor === undefined) delete process.env[chave];
            else process.env[chave] = valor;
        }
    });
    Object.defineProperty(mongoose.connection, 'readyState', { configurable: true, get: () => 1 });
    t.after(() => { delete mongoose.connection.readyState; });
    const conta = { email: 'pessoa@example.test', nome: 'Pessoa Teste', perfil: 'colaborador', googleId: 'google-teste' };
    let usuario, registro;
    const codigos = [];
    for (const modelo of [Curso, Area]) t.mock.method(modelo, 'find', () => ({ sort: () => ({ lean: () => [] }) }));
    t.mock.method(Usuario, 'findOne', () => ({ select: () => usuario }));
    t.mock.method(Usuario, 'create', async (dados) => (usuario = { ...dados, _id: new mongoose.Types.ObjectId() }));
    t.mock.method(Usuario, 'findByIdAndUpdate', async (id, dados) => Object.assign(usuario, dados));
    t.mock.method(Verificacao, 'updateMany', async () => {});
    t.mock.method(Verificacao, 'create', async (dados) => (registro = { ...dados, usado: false, tentativas: 0, save: async () => {} }));
    t.mock.method(Verificacao, 'findOne', ({ identificador }) => ({
        select: () => registro.identificador === identificador && !registro.usado ? registro : null,
    }));
    t.mock.method(nodemailer, 'createTransport', () => ({
        sendMail: async ({ text }) => codigos.push(text.match(/Seu código é: (\d{6})/)[1]),
    }));
    t.mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => ({
        getPayload: () => ({ sub: conta.googleId, email: conta.email, email_verified: true, nonce: 'teste' }),
    }));
    const req = { body: { nome: conta.nome }, modoDemo: false };
    function novaSessao() {
        return { regenerate(cb) { req.session = novaSessao(); cb(); }, save(cb) { cb(); } };
    }
    req.session = { ...novaSessao(), cadastroGoogle: conta };
    const res = { redirect: (url) => url };
    const next = (erro) => { throw erro; };
    const google = new GoogleController();
    assert.equal(await google.cadastroGoogle(req, res, next), '/confirmar-codigo');
    assert.equal(usuario.emailVerificado, false);
    assert.equal(req.session.usuario, undefined);
    assert.equal(codigos.length, 1);
    req.body = { codigo: codigos[0] };
    assert.match(await new ContaController().confirmarCodigo(req, res, next), /^\/painel/);
    assert.ok(usuario.codigoEmailConfirmadoEm);
    req.session = { ...novaSessao(), googleNonce: 'teste' };
    req.body = { credential: 'teste' };
    assert.match(await google.loginGoogle(req, res, next), /^\/painel/);
    assert.equal(codigos.length, 1);
});
