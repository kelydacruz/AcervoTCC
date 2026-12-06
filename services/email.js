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
    const titulo = recuperacao ? 'Redefina sua senha' : 'Confirme seu acesso';
    const motivo = recuperacao
        ? 'Digite o código abaixo na tela de recuperação de senha do AcervoTCC.'
        : 'Digite o código abaixo na tela de confirmação do AcervoTCC.';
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
            <div lang="pt-BR" style="margin:0;padding:20px 12px;background:#edf4ef;font-family:Arial,sans-serif;color:#193b30">
                <div style="max-width:480px;margin:auto;border:1px solid #cbded4;border-radius:14px;background:#ffffff">
                    <div style="padding:18px 24px;background:#174d3c;color:#ffffff;border-radius:13px 13px 0 0;font-size:22px;font-weight:bold">Acervo<span style="color:#a3e8c7">TCC</span></div>
                    <div style="padding:24px">
                        <h1 style="margin:0 0 12px;font-size:23px">${titulo}</h1>
                        <p style="margin:0;line-height:1.5">${motivo}</p>
                        <p style="margin:20px 0;padding:16px 4px;border:1px solid #cbded4;border-radius:10px;background:#ecf7f0;color:#164e3b;text-align:center;font:bold 30px monospace;letter-spacing:4px">${codigo}</p>
                        <p style="margin:0;line-height:1.5">O código vale por <strong>${minutosValidade} minutos</strong> e só pode ser usado uma vez.</p>
                        <p style="margin:18px 0 0;color:#50665b;font-size:14px;line-height:1.5">Se você não fez essa solicitação, ignore esta mensagem.</p>
                    </div>
                </div>
            </div>
        `,
    };

    if (usarGmail() && emailConfigurado()) {
        await enviarPeloGmail(mensagem);
    } else {
        await obterTransportador().sendMail(mensagem);
    }
}
