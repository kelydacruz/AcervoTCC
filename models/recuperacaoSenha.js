import bcrypt from 'bcryptjs';
import { timingSafeEqual } from 'node:crypto';
import Usuario from './usuario.js';
import { gerarCodigo, gerarHash, minutosValidade } from './verificacaoOperacoes.js';
import { enviarCodigoEmail } from '../services/email.js';

const contasAtivas = { ativo: { $ne: false }, removido: { $ne: true }, senha: { $type: 'string', $ne: '' } };

export async function solicitarCodigo(email, identificador) {
    const codigo = gerarCodigo();
    const validade = minutosValidade();
    const recuperacaoSenha = {
        identificador, codigoHash: gerarHash(identificador, codigo),
        expiraEm: new Date(Date.now() + validade * 60000), tentativas: 0,
    };
    const usuario = await Usuario.findOneAndUpdate({ ...contasAtivas, email }, { $set: { recuperacaoSenha } }).select('email');
    // A tela de confirmação não precisa aguardar a entrega pelo SMTP.
    if (!usuario) return;
    enviarCodigoEmail({ destino: usuario.email, codigo, minutosValidade: validade, recuperacao: true })
        .catch(() => console.error('Falha ao enviar o e-mail de recuperação de senha.'));
}

export async function redefinirSenha(identificador, codigo, senha) {
    const filtro = {
        ...contasAtivas, 'recuperacaoSenha.identificador': identificador,
        'recuperacaoSenha.expiraEm': { $gt: new Date() }, 'recuperacaoSenha.tentativas': { $lt: 5 },
    };
    // Reserva uma das cinco tentativas antes de comparar, inclusive em pedidos simultâneos.
    const usuario = await Usuario.findOneAndUpdate(filtro, { $inc: { 'recuperacaoSenha.tentativas': 1 } })
        .select('+recuperacaoSenha').lean();
    if (!usuario) return false;
    const codigoHash = gerarHash(identificador, codigo);
    if (!timingSafeEqual(Buffer.from(codigoHash, 'hex'), Buffer.from(usuario.recuperacaoSenha.codigoHash, 'hex'))) return false;

    const hash = await bcrypt.hash(senha, 10);
    const correto = {
        ...contasAtivas, _id: usuario._id, 'recuperacaoSenha.identificador': identificador,
        'recuperacaoSenha.codigoHash': codigoHash, 'recuperacaoSenha.expiraEm': { $gt: new Date() },
    };
    const resultado = await Usuario.updateOne(correto, {
        $set: { senha: hash }, $unset: { recuperacaoSenha: 1 }, $inc: { versaoSessao: 1 },
    });
    return resultado.modifiedCount === 1;
}
