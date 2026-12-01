import nodemailer from 'nodemailer';

let transportador = null;

function configuracaoEmail() {
    const porta = Number(process.env.SMTP_PORT || 587);

    return {
        host: process.env.SMTP_HOST,
        port: porta,
        secure: process.env.SMTP_SECURE === 'true' || porta === 465,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    };
}

function usarGmail() {
    return Boolean(process.env.GMAIL_CLIENT_ID || process.env.GMAIL_CLIENT_SECRET || process.env.GMAIL_REFRESH_TOKEN);
}

async function enviarPeloGmail(mensagem) {
    const respostaToken = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        body: new URLSearchParams({
            grant_type: 'refresh_token',
            client_id: process.env.GMAIL_CLIENT_ID,
            client_secret: process.env.GMAIL_CLIENT_SECRET,
            refresh_token: process.env.GMAIL_REFRESH_TOKEN,
        }),
    });
    if (!respostaToken.ok) throw new Error('Gmail: falha ao renovar a autorização (' + respostaToken.status + ').');
    const { access_token } = await respostaToken.json();
    if (!access_token) throw new Error('Gmail: token de acesso ausente.');

    const gerador = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'windows' });
    const { message } = await gerador.sendMail(mensagem);
    const resposta = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: { Authorization: 'Bearer ' + access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: message.toString('base64url') }),
    });
    if (!resposta.ok) throw new Error('Gmail: falha ao enviar o código (' + resposta.status + ').');
}

export function emailConfigurado() {
    if (usarGmail()) {
        return Boolean(process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET
            && process.env.GMAIL_REFRESH_TOKEN && process.env.EMAIL_FROM);
    }
    return Boolean(
        process.env.SMTP_HOST
        && process.env.SMTP_USER
        && process.env.SMTP_PASS
        && process.env.EMAIL_FROM,
    );
}

function obterTransportador() {
    if (!emailConfigurado()) {
        const erro = new Error('O envio de e-mail ainda não foi configurado.');
        erro.code = 'EMAIL_NAO_CONFIGURADO';
        throw erro;
    }

    if (!transportador) {
        transportador = nodemailer.createTransport({
            ...configuracaoEmail(),
            disableFileAccess: true,
            disableUrlAccess: true,
        });
    }

    return transportador;
}

export async function enviarCodigoEmail({ destino, codigo, minutosValidade, recuperacao = false }) {
    const remetente = process.env.EMAIL_FROM;
    const assunto = recuperacao ? 'Redefinição de senha do AcervoTCC' : 'Código de acesso ao AcervoTCC';
    const motivo = recuperacao ? 'Recebemos um pedido para redefinir sua senha do AcervoTCC.' : 'Recebemos uma tentativa de acesso à sua conta no AcervoTCC.';
    const texto = [
        motivo,
        `Seu código é: ${codigo}`,
        `Ele expira em ${minutosValidade} minutos e só pode ser utilizado uma vez.`,
        'Se você não fez essa solicitação, ignore esta mensagem.',
    ].join('\n\n');

    const mensagem = {
        from: remetente,
        to: destino,
        subject: assunto,
        text: texto,
        html: `
            <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#14213d">
                <h1 style="font-size:22px;color:#12377a">${recuperacao ? 'Redefina sua senha' : 'Confirme seu acesso'}</h1>
                <p>${motivo}</p>
                <p style="font-size:32px;font-weight:800;letter-spacing:8px;color:#1d4ed8">${codigo}</p>
                <p>O código expira em ${minutosValidade} minutos e só pode ser utilizado uma vez.</p>
                <p style="color:#64748b">Se você não fez essa solicitação, ignore esta mensagem.</p>
            </div>
        `,
    };

    if (usarGmail() && emailConfigurado()) {
        await enviarPeloGmail(mensagem);
    } else {
        await obterTransportador().sendMail(mensagem);
    }
}
