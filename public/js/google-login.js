window.receberCredencialGoogle = function receberCredencialGoogle(resposta) {
    const formulario = document.querySelector('#form-google');
    const campoCredencial = document.querySelector('#credencial-google');

    if (!formulario || !campoCredencial || !resposta?.credential) return;
    campoCredencial.value = resposta.credential;
    formulario.submit();
};

let larguraBotaoGoogle = 0;

function renderizarBotaoGoogle() {
    const botao = document.querySelector('#botao-login-google');
    const largura = Math.min(240, Math.floor(botao?.getBoundingClientRect().width || 0));

    if (!botao || !largura || largura === larguraBotaoGoogle || !window.google?.accounts?.id) return;

    larguraBotaoGoogle = largura;
    botao.replaceChildren();
    window.google.accounts.id.renderButton(botao, {
        type: 'standard',
        shape: 'rectangular',
        theme: 'outline',
        text: 'continue_with',
        size: 'large',
        logo_alignment: 'left',
        width: largura,
    });
}

window.addEventListener('load', renderizarBotaoGoogle, { once: true });
window.addEventListener('resize', renderizarBotaoGoogle);
