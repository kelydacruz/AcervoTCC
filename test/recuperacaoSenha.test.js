import test from 'node:test';
import assert from 'node:assert/strict';
import Usuario from '../models/usuario.js';
import { gerarHash } from '../models/verificacaoOperacoes.js';
import { redefinirSenha } from '../models/recuperacaoSenha.js';
import bcrypt from 'bcryptjs';

test('recuperação limita tentativas, respeita validade e consome o código com a troca de senha', async (t) => {
    const anterior = process.env.OTP_SECRET;
    process.env.OTP_SECRET = 'segredo-de-teste';
    t.after(() => {
        if (anterior === undefined) delete process.env.OTP_SECRET;
        else process.env.OTP_SECRET = anterior;
    });
    const conta = { _id: 'conta', senha: 'hash-anterior', versaoSessao: 0 };
    function emitir(id) {
        conta.recuperacaoSenha = { identificador: id, codigoHash: gerarHash(id, '001234'), expiraEm: new Date(Date.now() + 60000), tentativas: 0 };
    }
    function corresponde(filtro) {
        const codigo = conta.recuperacaoSenha;
        return codigo && codigo.identificador === filtro['recuperacaoSenha.identificador']
            && codigo.expiraEm > filtro['recuperacaoSenha.expiraEm'].$gt;
    }
    t.mock.method(Usuario, 'findOneAndUpdate', (filtro, update) => ({
        select: () => ({ lean: async () => {
            if (!corresponde(filtro) || conta.recuperacaoSenha.tentativas >= filtro['recuperacaoSenha.tentativas'].$lt) return null;
            conta.recuperacaoSenha.tentativas += update.$inc['recuperacaoSenha.tentativas'];
            return conta;
        } }),
    }));
    t.mock.method(Usuario, 'updateOne', async (filtro, update) => {
        if (!corresponde(filtro) || filtro['recuperacaoSenha.codigoHash'] !== conta.recuperacaoSenha.codigoHash) return { modifiedCount: 0 };
        Object.assign(conta, update.$set);
        conta.versaoSessao += update.$inc.versaoSessao;
        for (const chave of Object.keys(update.$unset)) delete conta[chave];
        return { modifiedCount: 1 };
    });
    emitir('primeiro');
    for (let i = 0; i < 5; i++) assert.equal(await redefinirSenha('primeiro', '999999', 'senha-nova'), false);
    assert.equal(await redefinirSenha('primeiro', '001234', 'senha-nova'), false);
    emitir('segundo');
    conta.recuperacaoSenha.expiraEm = new Date(0);
    assert.equal(await redefinirSenha('segundo', '001234', 'senha-nova'), false);
    emitir('terceiro');
    assert.equal(await redefinirSenha('segundo', '001234', 'senha-nova'), false);
    assert.equal(await redefinirSenha('terceiro', '001234', 'senha-nova'), true);
    assert.equal(await bcrypt.compare('senha-nova', conta.senha), true);
    assert.equal(conta.versaoSessao, 1);
    assert.equal(await redefinirSenha('terceiro', '001234', 'senha-nova'), false);
});
