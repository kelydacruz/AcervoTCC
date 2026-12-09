import { buscarTccPorId } from '../models/tccOperacoes.js';
import { podeVisualizar } from '../models/tccRegras.js';
import { listarNotificacoes, marcarNotificacaoLida, marcarTodasNotificacoesLidas } from '../models/notificacaoOperacoes.js';

function idUsuario(req) {
    return req.session.usuario.id;
}

export default class NotificacaoController {
    constructor() {
        this.list = async (req, res, next) => {
            try {
                const notificacoes = await listarNotificacoes(idUsuario(req));
                return res.render('notificacao/lst', { title: 'Notificações', notificacoes });
            } catch (erro) {
                return next(erro);
            }
        };

        this.read = async (req, res, next) => {
            try {
                const notificacao = await marcarNotificacaoLida(req.params.id, idUsuario(req));
                if (notificacao?.tipo === 'correcao_solicitada') {
                    const destino = /^\/tcc\/detalhes\/([^/?#]+)$/.exec(notificacao.link);
                    const tcc = destino && await buscarTccPorId(destino[1]);
                    if (!podeVisualizar(req.session.usuario, tcc)) {
                        return res.redirect('/notificacoes?mensagem=' + encodeURIComponent('Este TCC não está mais disponível para a sua conta.'));
                    }
                }
                return res.redirect(notificacao?.link || '/notificacoes');
            } catch (erro) {
                return next(erro);
            }
        };

        this.readAll = async (req, res, next) => {
            try {
                await marcarTodasNotificacoesLidas(idUsuario(req));
                return res.redirect('/notificacoes?mensagem=Notificações marcadas como lidas.');
            } catch (erro) {
                return next(erro);
            }
        };
    }
}
