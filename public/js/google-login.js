const botaoGoogle = document.getElementById('botao-login-google');
const estadoGoogle = document.getElementById('estado-google');
const identidadeGoogle = window.google?.accounts?.id;

function receberCredencialGoogle(resposta) {
    if (!resposta?.credential) {
        estadoGoogle.textContent = 'O Google não confirmou a conta. Clique no botão para tentar novamente.';
        return;
    }
    estadoGoogle.textContent = 'Conta selecionada. Aguarde enquanto verificamos seu acesso.';
    document.getElementById('credencial-google').value = resposta.credential;
    document.getElementById('form-google').submit();
}

if (identidadeGoogle) {
    identidadeGoogle.initialize({
        client_id: botaoGoogle.dataset.clientId,
        nonce: botaoGoogle.dataset.nonce,
        callback: receberCredencialGoogle,
        auto_select: false,
    });
    identidadeGoogle.renderButton(botaoGoogle, {
        type: 'standard',
        shape: 'rectangular',
        theme: 'outline',
        text: 'continue_with',
        size: 'large',
        logo_alignment: 'left',
        width: Math.min(240, botaoGoogle.clientWidth || 240),
        click_listener: () => {
            estadoGoogle.textContent = 'Escolha uma conta na janela do Google. Se a janela fechar sem concluir, clique novamente para tentar.';
        },
    });
} else {
    estadoGoogle.textContent = 'Não foi possível carregar o login do Google. Atualize a página para tentar novamente.';
}

window.addEventListener('pageshow', (evento) => {
    if (evento.persisted) window.location.reload();
});
